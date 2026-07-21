// ─────────────────────────────────────────────────────────────
// Privacy-conscious, self-hosted visitor analytics.
//  - assigns an anonymous visitor_id cookie (only after consent)
//  - logs page views (path, referrer→source, device/browser/os, city/region)
//  - geolocation is OFFLINE (geoip-lite bundled DB) — no external calls
//  - visits get linked to an email when a form is submitted (see linkVisitor)
// ─────────────────────────────────────────────────────────────
import crypto from 'crypto';
import db from '../db/index.js';

let geoip = null;
let UAParser = null;
try { geoip = (await import('geoip-lite')).default; } catch { /* optional */ }
try { UAParser = (await import('ua-parser-js')).UAParser || (await import('ua-parser-js')).default; } catch { /* optional */ }

const COOKIE = 'lm_vid';
const CONSENT = 'lm_consent';

// Don't track these paths (assets, admin, analytics pixel, bots).
function shouldSkip(req) {
  const p = req.path;
  if (req.method !== 'GET') return true;
  if (p.startsWith('/admin')) return true;
  if (p.startsWith('/css') || p.startsWith('/js') || p.startsWith('/img') || p.startsWith('/uploads')) return true;
  if (p === '/healthz' || p === '/favicon.ico' || p === '/robots.txt' || p === '/sitemap.xml') return true;
  const ua = (req.get('user-agent') || '').toLowerCase();
  if (/bot|crawl|spider|slurp|bingpreview|facebookexternalhit|monitor|curl|wget|headless/.test(ua)) return true;
  return false;
}

// Turn a referrer URL into a friendly traffic source.
function sourceFromReferrer(ref, host) {
  if (!ref) return 'Direct';
  try {
    const u = new URL(ref);
    if (host && u.host === host) return 'Internal';
    const h = u.host.replace(/^www\./, '');
    if (/google\./.test(h)) return 'Google';
    if (/bing\./.test(h)) return 'Bing';
    if (/duckduckgo\./.test(h)) return 'DuckDuckGo';
    if (/instagram\./.test(h)) return 'Instagram';
    if (/facebook\.|fb\.com|fb\.me/.test(h)) return 'Facebook';
    if (/t\.co|twitter\.|x\.com/.test(h)) return 'Twitter/X';
    if (/pinterest\./.test(h)) return 'Pinterest';
    if (/tiktok\./.test(h)) return 'TikTok';
    if (/youtube\.|youtu\.be/.test(h)) return 'YouTube';
    if (/mail\.|gmail|outlook/.test(h)) return 'Email';
    return h;
  } catch { return 'Other'; }
}

function clientIp(req) {
  const xff = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xff || req.socket?.remoteAddress || '';
}

function isPrivateIp(ip) {
  if (!ip) return true;
  ip = ip.replace('::ffff:', '');
  return (
    ip === '127.0.0.1' || ip === '::1' || ip.startsWith('10.') ||
    ip.startsWith('192.168.') || /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
    ip.startsWith('169.254.') || ip.startsWith('fc') || ip.startsWith('fd')
  );
}

function geo(ip) {
  if (!geoip || isPrivateIp(ip)) return { city: '', region: '', country: '' };
  try {
    const g = geoip.lookup(ip.replace('::ffff:', ''));
    if (!g) return { city: '', region: '', country: '' };
    return { city: g.city || '', region: g.region || '', country: g.country || '' };
  } catch { return { city: '', region: '', country: '' }; }
}

function parseUA(uaString) {
  if (UAParser) {
    try {
      const r = new UAParser(uaString).getResult();
      const device = r.device.type ? r.device.type.charAt(0).toUpperCase() + r.device.type.slice(1) : 'Desktop';
      return { device, browser: r.browser.name || 'Unknown', os: r.os.name || '' };
    } catch { /* fall through */ }
  }
  // minimal fallback
  const ua = uaString || '';
  const device = /Mobi|Android|iPhone/.test(ua) ? 'Mobile' : /iPad|Tablet/.test(ua) ? 'Tablet' : 'Desktop';
  let browser = 'Unknown';
  if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/Chrome\//.test(ua)) browser = 'Chrome';
  else if (/Safari\//.test(ua)) browser = 'Safari';
  else if (/Firefox\//.test(ua)) browser = 'Firefox';
  return { device, browser, os: '' };
}

export function tracker(req, res, next) {
  try {
    if (shouldSkip(req)) return next();
    const consented = req.cookies && req.cookies[CONSENT] === 'yes';
    if (!consented) return next(); // honor consent — no cookie, no logging

    let vid = req.cookies && req.cookies[COOKIE];
    if (!vid) {
      vid = crypto.randomBytes(12).toString('hex');
      res.cookie(COOKIE, vid, {
        httpOnly: true, sameSite: 'lax',
        secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
        maxAge: 1000 * 60 * 60 * 24 * 365,
      });
    }

    const ref = req.get('referer') || '';
    const source = sourceFromReferrer(ref, req.get('host'));
    const { device, browser, os } = parseUA(req.get('user-agent'));
    const { city, region, country } = geo(clientIp(req));

    db.prepare(
      `INSERT INTO page_views (visitor_id, path, referrer, source, device, browser, os, city, region, country)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(vid, req.path, ref.slice(0, 300), source, device, browser, os, city, region, country);

    db.prepare(
      `INSERT INTO visitors (visitor_id, visit_count) VALUES (?, 1)
       ON CONFLICT(visitor_id) DO UPDATE SET last_seen = datetime('now'), visit_count = visit_count + 1`
    ).run(vid);
  } catch (e) {
    // never let analytics break a page render
  }
  next();
}

// Called from form handlers to attribute a visitor's history to an email.
export function linkVisitor(req, email) {
  try {
    const vid = req.cookies && req.cookies[COOKIE];
    if (!vid || !email) return;
    db.prepare(
      `INSERT INTO visitors (visitor_id, email, visit_count) VALUES (?, ?, 0)
       ON CONFLICT(visitor_id) DO UPDATE SET email = excluded.email`
    ).run(vid, email.toLowerCase());
  } catch { /* ignore */ }
}
