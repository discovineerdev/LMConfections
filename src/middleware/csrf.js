// ─────────────────────────────────────────────────────────────
// Lightweight CSRF protection (synchronizer-token pattern).
// A per-session secret token must accompany every state-changing
// (POST) request as a hidden form field `_csrf`. GET/HEAD are exempt.
// No external dependency required.
// ─────────────────────────────────────────────────────────────
import crypto from 'crypto';

// POST paths the GLOBAL middleware skips. These are verified elsewhere:
//  - /consent: called by the cookie banner via fetch (no sensitive action).
//  - multipart upload routes: their body isn't parsed until multer runs, so
//    the global check (which runs before multer) can't see _csrf. Those routes
//    call verifyCsrf() themselves AFTER multer has parsed the form.
const EXEMPT_PREFIXES = ['/consent'];
const MULTIPART_POST = [
  /^\/admin\/menu\/new$/,
  /^\/admin\/menu\/\d+\/edit$/,
  /^\/admin\/instagram\/new$/,
];

function tokenOk(req) {
  const sent = (req.body && req.body._csrf) || req.get('x-csrf-token') || '';
  return sent && req.session && sent === req.session.csrfToken;
}

export function csrf(req, res, next) {
  if (!req.session) return next();
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(24).toString('hex');
  }
  // Expose to all views so forms can embed it.
  res.locals.csrfToken = req.session.csrfToken;

  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next();
  if (EXEMPT_PREFIXES.includes(req.path)) return next();
  // Multipart routes verify CSRF themselves after multer parses the body.
  if (MULTIPART_POST.some((re) => re.test(req.path))) return next();

  if (tokenOk(req)) return next();
  return res.status(403).send('Invalid or missing form token. Please go back, refresh the page, and try again.');
}

// Per-route verifier, called AFTER multer has populated req.body on uploads.
export function verifyCsrf(req, res, next) {
  if (tokenOk(req)) return next();
  return res.status(403).send('Invalid or missing form token. Please go back, refresh the page, and try again.');
}
