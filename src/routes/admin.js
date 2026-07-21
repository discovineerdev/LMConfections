// ─────────────────────────────────────────────────────────────
// Admin routes: login/logout, dashboard, menu CRUD, submissions
// ─────────────────────────────────────────────────────────────
import express from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import db from '../db/index.js';
import { requireLogin, setFlash } from '../middleware/auth.js';
import { verifyCsrf } from '../middleware/csrf.js';
import { getSettings, saveSettings, DEFAULTS } from '../db/settings.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const router = express.Router();

// ── Image upload config ──────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype);
    cb(ok ? null : new Error('Only image files are allowed'), ok);
  },
});

// Wrap multer so an upload problem (wrong file type, file too large, corrupt
// upload) becomes a friendly message + redirect instead of an ugly 500 page.
function uploadImage(field) {
  const handler = upload.single(field);
  return (req, res, next) => {
    handler(req, res, (err) => {
      if (!err) return next();
      let msg = 'Sorry, that image could not be uploaded. Please try a different file.';
      if (err.code === 'LIMIT_FILE_SIZE') msg = 'That image is too large — please use one under 5 MB.';
      else if (err.message === 'Only image files are allowed') msg = 'Please upload an image file (JPG, PNG, WEBP, or GIF).';
      setFlash(req, 'error', msg);
      return res.redirect(req.get('referer') || '/admin/menu');
    });
  };
}

function clean(v, max = 2000) {
  return String(v ?? '').trim().slice(0, max);
}
function dietaryFromBody(b) {
  const codes = [];
  if (b.diet_gf) codes.push('gf');
  if (b.diet_v) codes.push('v');
  if (b.diet_nf) codes.push('nf');
  if (b.diet_df) codes.push('df');
  return codes.join(',');
}

// ── Login / logout ───────────────────────────────────────────
router.get('/login', (req, res) => {
  if (req.session.adminId) return res.redirect('/admin');
  res.render('admin/login', { title: 'Owner Login', error: null, layout: false });
});

router.post('/login', (req, res) => {
  const email = clean(req.body.email, 200).toLowerCase();
  const password = clean(req.body.password, 200);
  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);

  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    return res.status(401).render('admin/login', {
      title: 'Owner Login',
      error: 'Incorrect email or password.',
      layout: false,
    });
  }
  req.session.regenerate((err) => {
    if (err) return res.status(500).render('admin/login', { title: 'Owner Login', error: 'Something went wrong, please try again.', layout: false });
    req.session.adminId = admin.id;
    req.session.adminEmail = admin.email;
    res.redirect('/admin');
  });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/admin/login'));
});

// Everything below requires login -----------------------------
router.use(requireLogin);

// ── Dashboard ────────────────────────────────────────────────
router.get('/', (req, res) => {
  const counts = {
    items: db.prepare('SELECT COUNT(*) AS c FROM menu_items').get().c,
    specials: db.prepare('SELECT COUNT(*) AS c FROM menu_items WHERE is_special = 1').get().c,
    newOrders: db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status = 'new'").get().c,
    newContacts: db.prepare("SELECT COUNT(*) AS c FROM contacts WHERE status = 'new'").get().c,
  };
  // "Needs attention" = new (unhandled) orders/messages + items sold out + upcoming pickups
  const upcoming = db.prepare(
    "SELECT * FROM orders WHERE status != 'done' AND needed_date >= date('now') ORDER BY needed_date LIMIT 5"
  ).all();
  const soldOutCount = db.prepare('SELECT COUNT(*) AS c FROM menu_items WHERE sold_out = 1').get().c;
  const needsAttention = {
    newOrders: counts.newOrders,
    newContacts: counts.newContacts,
    soldOut: soldOutCount,
    upcoming,
  };
  const recentOrders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 5').all();
  const recentContacts = db.prepare('SELECT * FROM contacts ORDER BY created_at DESC LIMIT 5').all();
  res.render('admin/dashboard', { title: 'Dashboard', counts, recentOrders, recentContacts, needsAttention });
});

// ── Menu management ──────────────────────────────────────────
router.get('/menu', (req, res) => {
  const items = db
    .prepare(
      `SELECT m.*, c.name AS category_name FROM menu_items m
       LEFT JOIN categories c ON c.id = m.category_id
       ORDER BY m.is_special DESC, c.sort_order, m.sort_order, m.id`
    )
    .all();
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order, id').all();
  res.render('admin/menu', { title: 'Manage Menu', items, categories });
});

router.get('/menu/new', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order, id').all();
  res.render('admin/menu-form', { title: 'Add Item', categories, item: {}, action: '/admin/menu/new' });
});

router.post('/menu/new', uploadImage('imageFile'), verifyCsrf, (req, res) => {
  const image = req.file ? `/uploads/${req.file.filename}` : clean(req.body.image, 300);
  db.prepare(
    `INSERT INTO menu_items
      (name, description, price, category_id, image, is_special, special_label, is_available, sort_order, dietary)
     VALUES (@name, @description, @price, @category_id, @image, @is_special, @special_label, @is_available, @sort_order, @dietary)`
  ).run({
    name: clean(req.body.name, 160),
    description: clean(req.body.description, 2000),
    price: clean(req.body.price, 60),
    category_id: req.body.category_id ? Number(req.body.category_id) : null,
    image,
    is_special: req.body.is_special ? 1 : 0,
    special_label: clean(req.body.special_label, 40),
    is_available: req.body.is_available ? 1 : 0,
    sort_order: Number(req.body.sort_order) || 0,
    dietary: dietaryFromBody(req.body),
  });
  setFlash(req, 'success', 'Menu item added.');
  res.redirect('/admin/menu');
});

router.get('/menu/:id/edit', (req, res) => {
  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
  if (!item) return res.redirect('/admin/menu');
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order, id').all();
  res.render('admin/menu-form', {
    title: 'Edit Item',
    categories,
    item,
    action: `/admin/menu/${item.id}/edit`,
  });
});

router.post('/menu/:id/edit', uploadImage('imageFile'), verifyCsrf, (req, res) => {
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
  if (!existing) return res.redirect('/admin/menu');
  const image = req.file
    ? `/uploads/${req.file.filename}`
    : clean(req.body.image, 300) || existing.image;
  db.prepare(
    `UPDATE menu_items SET
      name=@name, description=@description, price=@price, category_id=@category_id,
      image=@image, is_special=@is_special, special_label=@special_label,
      is_available=@is_available, sort_order=@sort_order, dietary=@dietary
     WHERE id=@id`
  ).run({
    id: existing.id,
    name: clean(req.body.name, 160),
    description: clean(req.body.description, 2000),
    price: clean(req.body.price, 60),
    category_id: req.body.category_id ? Number(req.body.category_id) : null,
    image,
    is_special: req.body.is_special ? 1 : 0,
    special_label: clean(req.body.special_label, 40),
    is_available: req.body.is_available ? 1 : 0,
    sort_order: Number(req.body.sort_order) || 0,
    dietary: dietaryFromBody(req.body),
  });
  setFlash(req, 'success', 'Menu item updated.');
  res.redirect('/admin/menu');
});

router.post('/menu/:id/delete', (req, res) => {
  db.prepare('DELETE FROM menu_items WHERE id = ?').run(req.params.id);
  setFlash(req, 'success', 'Menu item deleted.');
  res.redirect('/admin/menu');
});

// Toggle sold-out (keeps the item visible but blocks ordering)
router.post('/menu/:id/toggle-soldout', (req, res) => {
  const it = db.prepare('SELECT sold_out FROM menu_items WHERE id = ?').get(req.params.id);
  if (it) db.prepare('UPDATE menu_items SET sold_out = ? WHERE id = ?').run(it.sold_out ? 0 : 1, req.params.id);
  res.redirect('/admin/menu');
});

// Quick toggle for "special" straight from the list
router.post('/menu/:id/toggle-special', (req, res) => {
  const it = db.prepare('SELECT is_special FROM menu_items WHERE id = ?').get(req.params.id);
  if (it) db.prepare('UPDATE menu_items SET is_special = ? WHERE id = ?').run(it.is_special ? 0 : 1, req.params.id);
  res.redirect('/admin/menu');
});

// ── Submissions: orders ──────────────────────────────────────
router.get('/orders', (req, res) => {
  const all = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
  const pipeline = {
    new: all.filter((o) => o.status === 'new'),
    seen: all.filter((o) => o.status === 'seen'),
    done: all.filter((o) => o.status === 'done'),
  };
  res.render('admin/orders', { title: 'Order Requests', orders: all, pipeline });
});
router.get('/orders/:id/ticket', (req, res) => {
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!o) return res.redirect('/admin/orders');
  res.render('admin/ticket', { title: `Order #${o.id}`, o, layout: false });
});

router.post('/orders/:id/status', (req, res) => {
  const status = ['new', 'seen', 'done'].includes(req.body.status) ? req.body.status : 'new';
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  res.redirect('/admin/orders');
});
router.post('/orders/:id/delete', (req, res) => {
  db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  res.redirect('/admin/orders');
});

// ── Submissions: contacts ────────────────────────────────────
router.get('/contacts', (req, res) => {
  const contacts = db.prepare('SELECT * FROM contacts ORDER BY created_at DESC').all();
  res.render('admin/contacts', { title: 'Contact Messages', contacts });
});
router.post('/contacts/:id/status', (req, res) => {
  const status = ['new', 'seen', 'done'].includes(req.body.status) ? req.body.status : 'new';
  db.prepare('UPDATE contacts SET status = ? WHERE id = ?').run(status, req.params.id);
  res.redirect('/admin/contacts');
});
router.post('/contacts/:id/delete', (req, res) => {
  db.prepare('DELETE FROM contacts WHERE id = ?').run(req.params.id);
  res.redirect('/admin/contacts');
});

// ── Site settings (business info, SEO, social) ───────────────
router.get('/settings', (req, res) => {
  res.render('admin/settings', { title: 'Site Settings', settings: getSettings(), keys: Object.keys(DEFAULTS) });
});
router.post('/settings', (req, res) => {
  saveSettings(req.body);
  setFlash(req, 'success', 'Settings saved.');
  res.redirect('/admin/settings');
});

// ── Testimonials ─────────────────────────────────────────────
router.get('/testimonials', (req, res) => {
  const items = db.prepare('SELECT * FROM testimonials ORDER BY sort_order, id').all();
  res.render('admin/testimonials', { title: 'Reviews', items });
});
router.post('/testimonials/new', (req, res) => {
  db.prepare(`INSERT INTO testimonials (name, location, quote, rating, is_published, sort_order)
    VALUES (@name, @location, @quote, @rating, @is_published, @sort_order)`).run({
    name: clean(req.body.name, 120), location: clean(req.body.location, 120),
    quote: clean(req.body.quote, 1000), rating: Math.min(5, Math.max(1, Number(req.body.rating) || 5)),
    is_published: req.body.is_published ? 1 : 0, sort_order: Number(req.body.sort_order) || 0,
  });
  setFlash(req, 'success', 'Review added.');
  res.redirect('/admin/testimonials');
});
router.post('/testimonials/:id/edit', (req, res) => {
  db.prepare(`UPDATE testimonials SET name=@name, location=@location, quote=@quote,
    rating=@rating, is_published=@is_published, sort_order=@sort_order WHERE id=@id`).run({
    id: Number(req.params.id), name: clean(req.body.name, 120), location: clean(req.body.location, 120),
    quote: clean(req.body.quote, 1000), rating: Math.min(5, Math.max(1, Number(req.body.rating) || 5)),
    is_published: req.body.is_published ? 1 : 0, sort_order: Number(req.body.sort_order) || 0,
  });
  setFlash(req, 'success', 'Review updated.');
  res.redirect('/admin/testimonials');
});
router.post('/testimonials/:id/delete', (req, res) => {
  db.prepare('DELETE FROM testimonials WHERE id = ?').run(req.params.id);
  res.redirect('/admin/testimonials');
});

// ── Instagram-style feed ─────────────────────────────────────
router.get('/instagram', (req, res) => {
  const posts = db.prepare('SELECT * FROM insta_posts ORDER BY sort_order, id').all();
  res.render('admin/instagram', { title: 'Photo Feed', posts });
});
router.post('/instagram/new', uploadImage('imageFile'), verifyCsrf, (req, res) => {
  const image = req.file ? `/uploads/${req.file.filename}` : clean(req.body.image, 300);
  db.prepare('INSERT INTO insta_posts (image, caption, link, sort_order) VALUES (?, ?, ?, ?)')
    .run(image, clean(req.body.caption, 300), clean(req.body.link, 400), Number(req.body.sort_order) || 0);
  setFlash(req, 'success', 'Photo added.');
  res.redirect('/admin/instagram');
});
router.post('/instagram/:id/delete', (req, res) => {
  db.prepare('DELETE FROM insta_posts WHERE id = ?').run(req.params.id);
  res.redirect('/admin/instagram');
});

// ── Newsletter subscribers ───────────────────────────────────
router.get('/subscribers', (req, res) => {
  const subs = db.prepare('SELECT * FROM subscribers ORDER BY created_at DESC').all();
  res.render('admin/subscribers', { title: 'Newsletter', subs });
});
router.get('/subscribers/export.csv', (req, res) => {
  const subs = db.prepare('SELECT email, created_at FROM subscribers ORDER BY created_at DESC').all();
  const csv = 'email,subscribed_at\n' + subs.map((s) => `${s.email},${s.created_at}`).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="subscribers.csv"');
  res.send(csv);
});
router.post('/subscribers/:id/delete', (req, res) => {
  db.prepare('DELETE FROM subscribers WHERE id = ?').run(req.params.id);
  res.redirect('/admin/subscribers');
});

// ── FAQs ─────────────────────────────────────────────────────
router.get('/faqs', (req, res) => {
  const items = db.prepare('SELECT * FROM faqs ORDER BY sort_order, id').all();
  res.render('admin/faqs', { title: 'FAQs', items });
});
router.post('/faqs/new', (req, res) => {
  db.prepare('INSERT INTO faqs (question, answer, sort_order, is_published) VALUES (?, ?, ?, ?)').run(
    clean(req.body.question, 300), clean(req.body.answer, 2000),
    Number(req.body.sort_order) || 0, req.body.is_published ? 1 : 0);
  setFlash(req, 'success', 'FAQ added.');
  res.redirect('/admin/faqs');
});
router.post('/faqs/:id/edit', (req, res) => {
  db.prepare('UPDATE faqs SET question=?, answer=?, sort_order=?, is_published=? WHERE id=?').run(
    clean(req.body.question, 300), clean(req.body.answer, 2000),
    Number(req.body.sort_order) || 0, req.body.is_published ? 1 : 0, req.params.id);
  setFlash(req, 'success', 'FAQ updated.');
  res.redirect('/admin/faqs');
});
router.post('/faqs/:id/delete', (req, res) => {
  db.prepare('DELETE FROM faqs WHERE id = ?').run(req.params.id);
  res.redirect('/admin/faqs');
});

// ── Analytics ────────────────────────────────────────────────
router.get('/analytics', (req, res) => {
  const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
  const since = `-${days} days`;
  const W = `created_at >= datetime('now', ?)`;
  const q = (sql, ...p) => db.prepare(sql).all(...p);
  const one = (sql, ...p) => db.prepare(sql).get(...p);

  const totals = {
    views: one(`SELECT COUNT(*) AS c FROM page_views WHERE ${W}`, since).c,
    visitors: one(`SELECT COUNT(DISTINCT visitor_id) AS c FROM page_views WHERE ${W}`, since).c,
    identified: one(`SELECT COUNT(*) AS c FROM visitors WHERE email <> ''`).c,
  };
  const topPages = q(`SELECT path, COUNT(*) AS views FROM page_views WHERE ${W} GROUP BY path ORDER BY views DESC LIMIT 10`, since);
  const sources = q(`SELECT source, COUNT(*) AS views FROM page_views WHERE ${W} GROUP BY source ORDER BY views DESC LIMIT 8`, since);
  const devices = q(`SELECT device, COUNT(*) AS views FROM page_views WHERE ${W} GROUP BY device ORDER BY views DESC`, since);
  const browsers = q(`SELECT browser, COUNT(*) AS views FROM page_views WHERE ${W} GROUP BY browser ORDER BY views DESC LIMIT 6`, since);
  const locations = q(`SELECT city, region, country, COUNT(*) AS views FROM page_views WHERE ${W} AND (city <> '' OR country <> '') GROUP BY city, region, country ORDER BY views DESC LIMIT 10`, since);
  const daily = q(`SELECT substr(created_at,1,10) AS day, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS visitors FROM page_views WHERE ${W} GROUP BY day ORDER BY day`, since);
  const recent = q(`SELECT pv.*, v.email FROM page_views pv LEFT JOIN visitors v ON v.visitor_id = pv.visitor_id WHERE ${W} ORDER BY pv.created_at DESC LIMIT 40`, since);
  const identifiedVisitors = q(`SELECT v.email, v.visit_count, v.last_seen,
      (SELECT COUNT(*) FROM page_views p WHERE p.visitor_id = v.visitor_id) AS views
      FROM visitors v WHERE v.email <> '' ORDER BY v.last_seen DESC LIMIT 25`);

  res.render('admin/analytics', {
    title: 'Analytics', days, totals, topPages, sources, devices, browsers,
    locations, daily, recent, identifiedVisitors,
  });
});

// ── Account: change password ─────────────────────────────────
router.get('/account', (req, res) => {
  res.render('admin/account', { title: 'Account', error: null, success: null });
});
router.post('/account', (req, res) => {
  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.session.adminId);
  const current = clean(req.body.current, 200);
  const next = clean(req.body.next, 200);
  if (!bcrypt.compareSync(current, admin.password_hash)) {
    return res.render('admin/account', { title: 'Account', error: 'Current password is incorrect.', success: null });
  }
  if (next.length < 8) {
    return res.render('admin/account', { title: 'Account', error: 'New password must be at least 8 characters.', success: null });
  }
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(next, 12), admin.id);
  res.render('admin/account', { title: 'Account', error: null, success: 'Password updated.' });
});

export default router;
