// ─────────────────────────────────────────────────────────────
// Site settings: a tiny key/value store for editable business
// info (name, address, hours, social links, SEO description...).
// Defaults are used until the owner overrides them in the admin.
// ─────────────────────────────────────────────────────────────
import db from './index.js';

export const DEFAULTS = {
  business_name: 'LM Confections',
  tagline: 'Sweet treats, baked with love',
  email: 'hello@lmconfections.com',
  phone: '',
  street: '',
  city: '',
  region: '',
  postal_code: '',
  country: 'US',
  hours: 'By order — please reach out to arrange pickup',
  site_url: 'https://lmconfections.discoverengineer.com',
  meta_description:
    'LM Confections is a micro bakery handcrafting small-batch cakes, artisan breads, and sweet treats. Order requests and seasonal holiday specials, baked fresh with love.',
  instagram_url: '',
  instagram_handle: '',
  facebook_url: '',
  google_business_url: '',
  price_range: '$$',
};

// Cached in memory — settings change rarely, so we avoid a DB read on every
// request. saveSettings() clears the cache.
let _cache = null;
export function getSettings() {
  if (_cache) return _cache;
  const rows = db.prepare('SELECT key, value FROM site_settings').all();
  const map = { ...DEFAULTS };
  for (const r of rows) {
    if (r.value !== null && r.value !== '') map[r.key] = r.value;
    else if (r.key in map) map[r.key] = r.value; // allow explicit blanking
  }
  for (const k of Object.keys(DEFAULTS)) if (!(k in map)) map[k] = DEFAULTS[k];
  _cache = map;
  return map;
}
export function clearSettingsCache() { _cache = null; }

export function saveSettings(obj) {
  const stmt = db.prepare(
    `INSERT INTO site_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  );
  for (const [k, v] of Object.entries(obj)) {
    if (k in DEFAULTS) stmt.run(k, String(v ?? '').trim().slice(0, 2000));
  }
  _cache = null;
}

// Full single-line address for schema/display, skipping empty parts.
export function formatAddress(s) {
  const parts = [s.street, s.city, [s.region, s.postal_code].filter(Boolean).join(' ')]
    .map((p) => (p || '').trim())
    .filter(Boolean);
  return parts.join(', ');
}
