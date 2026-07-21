// ─────────────────────────────────────────────────────────────
// Public-facing routes: pages + order/contact form submissions
// ─────────────────────────────────────────────────────────────
import express from 'express';
import db from '../db/index.js';
import { setFlash } from '../middleware/auth.js';
import { linkVisitor } from '../middleware/analytics.js';

const router = express.Router();

// Helpers ------------------------------------------------------
function getSpecials() {
  return db
    .prepare(
      `SELECT m.*, c.name AS category_name, c.slug AS category_slug
       FROM menu_items m LEFT JOIN categories c ON c.id = m.category_id
       WHERE m.is_special = 1 AND m.is_available = 1
       ORDER BY m.sort_order, m.id`
    )
    .all();
}

function getMenuByCategory() {
  const cats = db.prepare('SELECT * FROM categories ORDER BY sort_order, id').all();
  return cats
    .map((cat) => ({
      ...cat,
      items: db
        .prepare(
          `SELECT * FROM menu_items
           WHERE category_id = ? AND is_available = 1
           ORDER BY sort_order, id`
        )
        .all(cat.id),
    }))
    .filter((cat) => cat.items.length > 0);
}

function isEmail(v) {
  return typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}
function clean(v, max = 2000) {
  return String(v ?? '').trim().slice(0, max);
}

// Pages --------------------------------------------------------
router.get('/', (req, res) => {
  const specials = getSpecials();
  const featured = db
    .prepare(
      `SELECT m.*, c.name AS category_name FROM menu_items m
       LEFT JOIN categories c ON c.id = m.category_id
       WHERE m.is_available = 1 AND m.is_special = 0
       ORDER BY m.sort_order, m.id LIMIT 6`
    )
    .all();
  const testimonials = db.prepare(
    'SELECT * FROM testimonials WHERE is_published = 1 ORDER BY sort_order, id LIMIT 6'
  ).all();
  const instaPosts = db.prepare(
    'SELECT * FROM insta_posts ORDER BY sort_order, id LIMIT 8'
  ).all();
  const faqs = db.prepare('SELECT * FROM faqs WHERE is_published = 1 ORDER BY sort_order, id').all();
  res.render('home', { title: 'Handmade with love', specials, featured, testimonials, instaPosts, faqs });
});

router.get('/menu', (req, res) => {
  res.render('menu', {
    title: 'Our Menu',
    categories: getMenuByCategory(),
    specials: getSpecials(),
  });
});

router.get('/gallery', (req, res) => {
  const items = db
    .prepare(
      `SELECT * FROM menu_items WHERE is_available = 1 ORDER BY is_special DESC, sort_order, id`
    )
    .all();
  res.render('gallery', { title: 'Gallery', items });
});

router.get('/about', (req, res) => {
  res.render('about', { title: 'Our Story' });
});

router.get('/order', (req, res) => {
  const items = db
    .prepare('SELECT name FROM menu_items WHERE is_available = 1 ORDER BY is_special DESC, name')
    .all();
  const prefill = req.query.item ? { item: clean(req.query.item, 200) } : {};
  res.render('order', { title: 'Request an Order', items, values: prefill });
});

router.get('/contact', (req, res) => {
  res.render('contact', { title: 'Get in Touch', values: {} });
});

// Form submissions --------------------------------------------
router.post('/order', (req, res) => {
  const data = {
    name: clean(req.body.name, 120),
    email: clean(req.body.email, 200),
    phone: clean(req.body.phone, 60),
    item: clean(req.body.item, 200),
    quantity: clean(req.body.quantity, 120),
    needed_date: clean(req.body.needed_date, 40),
    details: clean(req.body.details, 4000),
  };

  const errors = [];
  if (!data.name) errors.push('Please tell us your name.');
  if (!isEmail(data.email)) errors.push('Please enter a valid email address.');
  if (!data.item && !data.details) errors.push('Please describe what you’d like to order.');
  // Honeypot: bots fill hidden fields.
  if (clean(req.body.website)) return res.redirect('/order?ok=1');

  if (errors.length) {
    const items = db
      .prepare('SELECT name FROM menu_items WHERE is_available = 1 ORDER BY is_special DESC, name')
      .all();
    return res.status(400).render('order', {
      title: 'Request an Order',
      items,
      values: data,
      errors,
    });
  }

  db.prepare(
    `INSERT INTO orders (name, email, phone, item, quantity, needed_date, details)
     VALUES (@name, @email, @phone, @item, @quantity, @needed_date, @details)`
  ).run(data);
  linkVisitor(req, data.email);

  setFlash(req, 'success', 'Thank you! Your order request has been received — we’ll be in touch soon. 🧁');
  res.redirect('/order');
});

router.post('/contact', (req, res) => {
  const data = {
    name: clean(req.body.name, 120),
    email: clean(req.body.email, 200),
    message: clean(req.body.message, 4000),
  };
  const errors = [];
  if (!data.name) errors.push('Please tell us your name.');
  if (!isEmail(data.email)) errors.push('Please enter a valid email address.');
  if (!data.message) errors.push('Please include a message.');
  if (clean(req.body.website)) return res.redirect('/contact?ok=1'); // honeypot

  if (errors.length) {
    return res.status(400).render('contact', { title: 'Get in Touch', values: data, errors });
  }

  db.prepare('INSERT INTO contacts (name, email, message) VALUES (@name, @email, @message)').run(data);
  linkVisitor(req, data.email);
  setFlash(req, 'success', 'Thank you for reaching out! We’ll reply as soon as we can. 💛');
  res.redirect('/contact');
});

// Newsletter signup ------------------------------------------
router.post('/subscribe', (req, res) => {
  const email = clean(req.body.email, 200).toLowerCase();
  if (clean(req.body.website)) return res.redirect('/?subscribed=1'); // honeypot
  if (!isEmail(email)) {
    setFlash(req, 'error', 'Please enter a valid email address.');
    return res.redirect(req.get('referer') || '/');
  }
  try {
    db.prepare('INSERT INTO subscribers (email) VALUES (?)').run(email);
  } catch (e) { /* already subscribed — ignore unique constraint */ }
  linkVisitor(req, email);
  setFlash(req, 'success', 'You\'re on the list! Thanks for subscribing. 💛');
  res.redirect(req.get('referer') || '/');
});

// SEO: robots.txt --------------------------------------------
router.get('/robots.txt', (req, res) => {
  const base = (res.locals.settings.site_url || '').replace(/\/$/, '');
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${base}/sitemap.xml\n`);
});

// SEO: sitemap.xml -------------------------------------------
router.get('/sitemap.xml', (req, res) => {
  const base = (res.locals.settings.site_url || '').replace(/\/$/, '');
  const paths = ['/', '/menu', '/gallery', '/about', '/order', '/contact'];
  const urls = paths
    .map((p) => `  <url><loc>${base}${p}</loc><changefreq>weekly</changefreq></url>`)
    .join('\n');
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  );
});

// Privacy policy page -----------------------------------------
router.get('/privacy', (req, res) => {
  res.render('privacy', { title: 'Privacy Policy' });
});

// Cookie consent: store choice in a cookie. 'yes' enables analytics.
router.post('/consent', (req, res) => {
  const choice = req.body.choice === 'yes' ? 'yes' : 'no';
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie('lm_consent', choice, {
    httpOnly: false, sameSite: 'lax', secure,
    maxAge: 1000 * 60 * 60 * 24 * 365,
  });
  // If the visitor declines (or withdraws), stop tracking: clear the analytics
  // visitor-id cookie so no further page views are attributed to them.
  if (choice === 'no') {
    res.clearCookie('lm_vid', { httpOnly: true, sameSite: 'lax', secure });
  }
  if (req.headers.accept && req.headers.accept.includes('application/json')) {
    return res.json({ ok: true, choice });
  }
  res.redirect(req.get('referer') || '/');
});

export default router;
