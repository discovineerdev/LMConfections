// ─────────────────────────────────────────────────────────────
// Seed the database with the initial admin + example content.
// Safe to run multiple times: it only inserts when tables are empty.
// ─────────────────────────────────────────────────────────────
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import db from './index.js';

function ensureAdmin() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM admins').get().c;
  if (count > 0) {
    console.log('• Admin already exists — skipping.');
    return;
  }
  const email = (process.env.ADMIN_EMAIL || 'owner@lmconfections.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'ChangeThisPassword123!';
  const hash = bcrypt.hashSync(password, 12);
  db.prepare('INSERT INTO admins (email, password_hash) VALUES (?, ?)').run(email, hash);
  console.log(`• Created admin account: ${email}`);
}

function ensureCategories() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
  if (count > 0) {
    console.log('• Categories already exist — skipping.');
    return;
  }
  const cats = [
    ['Signature Cakes', 'cakes', 1],
    ['Artisan Breads', 'breads', 2],
    ['Sweet Treats', 'treats', 3],
    ['Cookies & Bars', 'cookies', 4],
    ['Seasonal Specials', 'specials', 5],
  ];
  const stmt = db.prepare('INSERT INTO categories (name, slug, sort_order) VALUES (?, ?, ?)');
  cats.forEach((c) => stmt.run(...c));
  console.log(`• Inserted ${cats.length} categories.`);
}

function catId(slug) {
  return db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug)?.id ?? null;
}

function ensureMenu() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM menu_items').get().c;
  if (count > 0) {
    console.log('• Menu items already exist — skipping.');
    return;
  }

  // image refers to an SVG illustration key in /public/img/items/<key>.svg
  const items = [
    // Cakes
    ['Vanilla Bean Celebration Cake', 'Three layers of vanilla bean sponge, silky Swiss buttercream, and a whisper of Madagascar vanilla. Made to order for any occasion.', '$48', 'cakes', 'cake-vanilla', 0, '', 1, 1],
    ['Dark Chocolate Ganache Cake', 'Decadent chocolate sponge layered with whipped dark chocolate ganache and finished with a glossy mirror glaze.', '$52', 'cakes', 'cake-chocolate', 0, '', 1, 2],
    ['Lemon Elderflower Cake', 'Bright lemon curd and delicate elderflower buttercream between layers of tender citrus sponge.', '$50', 'cakes', 'cake-lemon', 0, '', 1, 3],
    ['Strawberries & Cream Cake', 'Fresh-macerated strawberries, vanilla chantilly, and pillowy sponge — a summer favorite.', '$50', 'cakes', 'cake-strawberry', 0, '', 1, 4],

    // Breads
    ['Country Sourdough Loaf', 'Naturally leavened over 36 hours with a crackling crust and an open, custardy crumb.', '$9', 'breads', 'bread-sourdough', 0, '', 1, 1],
    ['Honey Oat Sandwich Loaf', 'Soft, golden, and lightly sweet — perfect for morning toast or the kids’ lunches.', '$8', 'breads', 'bread-honeyoat', 0, '', 1, 2],
    ['Rosemary Olive Focaccia', 'Dimpled and drenched in olive oil, scattered with fresh rosemary and flaky sea salt.', '$10', 'breads', 'bread-focaccia', 0, '', 1, 3],
    ['Cinnamon Swirl Brioche', 'Buttery brioche wound with cinnamon sugar and finished with a vanilla glaze.', '$11', 'breads', 'bread-brioche', 0, '', 1, 4],

    // Treats
    ['French Macarons (box of 6)', 'Crisp, chewy shells in a rotating selection of seasonal flavors. Almond-based and gluten-free.', '$15', 'treats', 'treat-macaron', 0, '', 1, 1],
    ['Salted Caramel Cupcakes', 'Brown butter cupcakes filled with molten caramel and topped with salted caramel buttercream.', '$30 / dozen', 'treats', 'treat-cupcake', 0, '', 1, 2],
    ['Classic Glazed Doughnuts', 'Light, hand-cut brioche doughnuts dipped in vanilla bean glaze. Best the morning they’re made.', '$18 / half dozen', 'treats', 'treat-doughnut', 0, '', 1, 3],
    ['Berry Cream Tartlets', 'Buttery shortcrust, vanilla pastry cream, and a crown of glazed seasonal berries.', '$24 / four', 'treats', 'treat-tart', 0, '', 1, 4],

    // Cookies & bars
    ['Brown Butter Chocolate Chip Cookies', 'Crisp edges, gooey centers, flaky salt — the cookie that started it all.', '$16 / dozen', 'cookies', 'cookie-choc', 0, '', 1, 1],
    ['Lavender Shortbread', 'Delicate, buttery shortbread infused with culinary lavender and a touch of honey.', '$14 / dozen', 'cookies', 'cookie-shortbread', 0, '', 1, 2],
    ['Fudgy Espresso Brownies', 'Deeply fudgy brownies with a hint of espresso and a crackly top.', '$20 / nine', 'cookies', 'cookie-brownie', 0, '', 1, 3],
  ];

  const stmt = db.prepare(`
    INSERT INTO menu_items
      (name, description, price, category_id, image, is_special, special_label, is_available, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  items.forEach((it) => {
    const [name, description, price, slug, image, isSpecial, label, avail, sort] = it;
    stmt.run(name, description, price, catId(slug), image, isSpecial, label, avail, sort);
  });
  console.log(`• Inserted ${items.length} menu items.`);

  // ── Holiday / seasonal specials (these auto-feature on the homepage) ──
  const specials = [
    ['Summer Peach Galette', 'Rustic, free-form galette bursting with honey-glazed summer peaches and a flaky all-butter crust. Available through August.', '$26', 'specials', 'special-galette', 1, 'Summer', 1, 1],
    ['Red Velvet Heart Cake', 'A six-inch heart-shaped red velvet cake with cream cheese frosting and hand-piped roses. Pre-order for special occasions.', '$45', 'specials', 'special-heart', 1, 'Limited', 1, 2],
    ['Pumpkin Spice Cinnamon Rolls', 'Pillowy rolls swirled with pumpkin spice and topped with maple cream cheese glaze. Our fall favorite.', '$22 / half dozen', 'specials', 'special-pumpkin', 1, 'Seasonal', 1, 3],
  ];
  specials.forEach((it) => {
    const [name, description, price, slug, image, isSpecial, label, avail, sort] = it;
    stmt.run(name, description, price, catId(slug), image, isSpecial, label, avail, sort);
  });
  console.log(`• Inserted ${specials.length} seasonal specials.`);
}

function ensureSampleSubmissions() {
  const oCount = db.prepare('SELECT COUNT(*) AS c FROM orders').get().c;
  if (oCount === 0) {
    db.prepare(`INSERT INTO orders (name, email, phone, item, quantity, needed_date, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
      'Jordan Smith', 'jordan@example.com', '555-0142',
      'Vanilla Bean Celebration Cake', '1 (8-inch)', '2026-06-28',
      "Birthday cake for my daughter — she loves strawberries! Pickup Saturday morning if possible.");
    console.log('• Inserted 1 sample order request.');
  }
  const cCount = db.prepare('SELECT COUNT(*) AS c FROM contacts').get().c;
  if (cCount === 0) {
    db.prepare(`INSERT INTO contacts (name, email, message) VALUES (?, ?, ?)`).run(
      'Pat Rivera', 'pat@example.com',
      'Do you offer gluten-free options for a small wedding dessert table? Roughly 40 guests in September.');
    console.log('• Inserted 1 sample contact message.');
  }
}

function ensureTestimonials() {
  const c = db.prepare('SELECT COUNT(*) AS c FROM testimonials').get().c;
  if (c > 0) { console.log('• Testimonials already exist — skipping.'); return; }
  const rows = [
    ['Jordan M.', 'Local regular', "The vanilla celebration cake stole the show at my daughter's birthday. Moist, beautiful, and gone in minutes!", 5, 1],
    ['Pat R.', 'Wedding client', 'They made gluten-free desserts for our wedding that nobody could believe were gluten-free. Absolute magic.', 5, 2],
    ['Sam D.', '', 'I order the sourdough every week now. That crust! You can taste the care in every loaf.', 5, 3],
  ];
  const stmt = db.prepare('INSERT INTO testimonials (name, location, quote, rating, sort_order) VALUES (?, ?, ?, ?, ?)');
  rows.forEach((r) => stmt.run(...r));
  console.log(`• Inserted ${rows.length} testimonials.`);
}

function ensureInsta() {
  const c = db.prepare('SELECT COUNT(*) AS c FROM insta_posts').get().c;
  if (c > 0) { console.log('• Photo feed already exists — skipping.'); return; }
  const imgs = ['cake-strawberry','treat-doughnut','bread-focaccia','treat-macaron','special-heart','cookie-choc','cake-lemon','bread-brioche'];
  const caps = ['Strawberries & cream, fresh today','Glazed brioche doughnuts','Rosemary olive focaccia','A rainbow of macarons','Red velvet heart cake','Brown butter chocolate chip','Lemon elderflower layers','Cinnamon swirl brioche'];
  const stmt = db.prepare('INSERT INTO insta_posts (image, caption, sort_order) VALUES (?, ?, ?)');
  imgs.forEach((im, i) => stmt.run(im, caps[i], i));
  console.log(`• Inserted ${imgs.length} photo feed posts.`);
}

function ensureFaqs() {
  const c = db.prepare('SELECT COUNT(*) AS c FROM faqs').get().c;
  if (c > 0) { console.log('• FAQs already exist — skipping.'); return; }
  const rows = [
    ['How do I place an order?', 'Use the Request an Order form with what you\'d like and your pickup date. We\'ll email you to confirm the details and pricing.', 1],
    ['How much notice do you need?', 'Most orders need at least 48 hours. Custom and tiered cakes need more — reach out early so we can plan.', 2],
    ['Do you offer gluten-free or vegan options?', 'Yes! Many items can be made gluten-free or vegan. Look for the dietary tags on the menu, or just ask in your order notes.', 3],
    ['Do you deliver, or is it pickup only?', 'We primarily offer local pickup. Tell us what you need in your order request and we\'ll let you know what\'s possible.', 4],
    ['How do I pay?', 'After we confirm your order by email, we\'ll share payment options. The website itself doesn\'t take payment yet.', 5],
  ];
  const stmt = db.prepare('INSERT INTO faqs (question, answer, sort_order) VALUES (?, ?, ?)');
  rows.forEach((r) => stmt.run(...r));
  console.log(`• Inserted ${rows.length} FAQs.`);
}

function ensureDietaryTags() {
  // Tag a few example items so the dietary icons are visible out of the box.
  const tag = (name, tags) => db.prepare('UPDATE menu_items SET dietary = ? WHERE name = ? AND dietary = \'\'').run(tags, name);
  tag('French Macarons (box of 6)', 'gf');
  tag('Lavender Shortbread', 'v');
  tag('Country Sourdough Loaf', 'v');
  tag('Lemon Elderflower Cake', 'nf');
}

console.log('Seeding LM Confections database...');
ensureAdmin();
ensureCategories();
ensureMenu();
ensureSampleSubmissions();
ensureTestimonials();
ensureInsta();
ensureFaqs();
ensureDietaryTags();
console.log('Done.');
