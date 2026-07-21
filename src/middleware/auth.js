// Auth + shared view locals.
import { getSettings, formatAddress } from '../db/settings.js';

export function requireLogin(req, res, next) {
  if (req.session && req.session.adminId) return next();
  return res.redirect('/admin/login');
}

// Makes logged-in state + editable business settings available to every view.
export function locals(req, res, next) {
  res.locals.isLoggedIn = !!(req.session && req.session.adminId);

  const s = getSettings();
  res.locals.settings = s;
  res.locals.fullAddress = formatAddress(s);
  // Back-compat shape used across existing templates.
  res.locals.business = {
    name: s.business_name,
    email: s.email,
    phone: s.phone,
    location: formatAddress(s),
  };

  res.locals.currentPath = req.path;
  res.locals.canonical = (s.site_url || '').replace(/\/$/, '') + req.originalUrl.split('?')[0];
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  next();
}

export function setFlash(req, type, message) {
  req.session.flash = { type, message };
}
