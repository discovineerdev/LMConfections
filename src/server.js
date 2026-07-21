// ─────────────────────────────────────────────────────────────
// LM Confections — application entry point
// ─────────────────────────────────────────────────────────────
import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';

import db from './db/index.js';
import SqliteSessionStore from './middleware/session-store.js';
import cookieParser from 'cookie-parser';
import { locals } from './middleware/auth.js';
import { tracker } from './middleware/analytics.js';
import { csrf } from './middleware/csrf.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Secure cookies require HTTPS. Behind Cloudflare (the live site) we want them
// ON. For plain-HTTP LAN testing (e.g. opening http://192.168.x.x:3000 from a
// tablet) they must be OFF or the owner can't log in. Default follows
// NODE_ENV, but COOKIE_SECURE=false / true overrides it explicitly.
let cookieSecure = isProd;
if (process.env.COOKIE_SECURE === 'false') cookieSecure = false;
if (process.env.COOKIE_SECURE === 'true') cookieSecure = true;

// Behind Cloudflare / a reverse proxy, trust the first proxy so secure
// cookies and req.ip work correctly.
if (isProd) app.set('trust proxy', 1);

// ── Views ────────────────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));

// ── Security headers (CSP tuned to allow our inline styles/fonts) ──
const cspDirectives = {
  defaultSrc: ["'self'"],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
  imgSrc: ["'self'", 'data:'],
  scriptSrc: ["'self'", "'unsafe-inline'"],
  connectSrc: ["'self'"],
};
// "upgrade-insecure-requests" forces the browser to fetch CSS/fonts over HTTPS.
// That's right for the live HTTPS site, but it BREAKS plain-http LAN testing
// (the stylesheet fails to load and the page looks unstyled). Disable it when
// we're serving over http (LAN mode, COOKIE_SECURE=false).
if (cookieSecure) {
  cspDirectives.upgradeInsecureRequests = [];
} else {
  cspDirectives.upgradeInsecureRequests = null;
}
app.use(
  helmet({
    contentSecurityPolicy: { directives: cspDirectives },
    crossOriginEmbedderPolicy: false,
  })
);

// ── Body parsing & static files ──────────────────────────────
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: isProd ? '7d' : 0 }));

// ── Sessions (stored in SQLite so logins survive restarts) ───
app.use(
  session({
    store: new SqliteSessionStore(),
    secret: process.env.SESSION_SECRET || 'dev-insecure-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: cookieSecure,
      maxAge: 1000 * 60 * 60 * 8,
    },
  })
);

// ── Rate limit form submissions & login to deter abuse ───────
const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many submissions from this address. Please try again later.',
});
app.use(['/order', '/contact', '/subscribe', '/admin/login'], formLimiter);

// ── Shared view locals ───────────────────────────────────────
app.use(locals);
app.use(tracker);
app.use(csrf);

// Light caching for public HTML GETs so repeat views and CDNs are fast.
// Admin and POSTs are never cached.
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/admin')) {
    res.set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=120');
  } else {
    res.set('Cache-Control', 'no-store');
  }
  next();
});

// ── Routes ───────────────────────────────────────────────────
app.use('/', publicRoutes);
app.use('/admin', adminRoutes);

// ── Health check (useful for cloud platforms) ────────────────
app.get('/healthz', (req, res) => res.json({ ok: true }));

// ── 404 ──────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).render('404', { title: 'Page Not Found' });
});

// ── Error handler ────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('404', { title: 'Something went wrong' });
});

app.listen(PORT, () => {
  console.log(`\n  LM Confections is running`);
  console.log(`      -> http://localhost:${PORT}`);
  console.log(`      -> Admin: http://localhost:${PORT}/admin\n`);
});
