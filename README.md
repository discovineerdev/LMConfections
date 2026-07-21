# 🧁 LM Confections — Website

A complete, self-contained website for the LM Confections micro bakery. Owner-managed
menu and holiday specials (specials auto-feature on the homepage), order-request and
contact forms, a gallery, and an "Our Story" page — all wrapped in a soft, elegant
design that matches the logo.

Built to run **anywhere**: locally, in Docker, or on a cheap/free cloud host. The
database is a single file (SQLite via a pure-WASM driver), so there is **no native
build step and no separate database server to manage**.

---

## ✨ What's included

- **Public site:** Home, Menu, Gallery, Our Story, Order Request, Contact
- **Holiday / seasonal specials** that the owner toggles on — they automatically appear
  on the homepage and at the top of the menu
- **Owner login + admin dashboard** to:
  - Add / edit / delete menu items (with photo upload _or_ built-in illustrations)
  - Mark any item as a "special" to feature it
  - Read & manage submitted **order requests** and **contact messages**
  - Change the login password
- **Order & contact forms** that save submissions (and are spam-protected). They do
  **not** take payment — they're inquiry forms, exactly as requested.
- **Fully responsive** — designed mobile-first, looks great on phones, tablets, and
  desktop. Mobile gets a slide-down hamburger menu.
- **18 hand-drawn SVG food illustrations** in the brand palette as placeholder imagery,
  plus a hero scene and a logo recreation.

---

## 🚀 Quick start (local, no Docker)

You need [Node.js 20+](https://nodejs.org).

```bash
# 1. Install dependencies
npm install

# 2. Create your config from the template
cp .env.example .env
#    → then open .env and set SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD

# 3. Seed the database with the example menu + admin account
npm run seed

# 4. Start it
npm start
```

Then open **http://localhost:3000** — and the admin at **http://localhost:3000/admin**.

> **First-run login:** the email/password you put in `.env` (`ADMIN_EMAIL` /
> `ADMIN_PASSWORD`). Change the password from **Admin → Account** after logging in.

To reset everything to the example content, stop the app, delete the `data/` folder,
and run `npm run seed` again.

---

## 🐳 Run with Docker (recommended for hosting)

```bash
# 1. Create and edit your .env (same as above)
cp .env.example .env

# 2. Build & run
docker compose up -d --build

# 3. Seed the example content the first time
docker compose exec web npm run seed
```

The site is now at **http://localhost:3000**. Your database and uploaded photos live in
the `./data` and `./public/uploads` folders on the host (mounted as volumes), so they
**survive rebuilds and restarts**.

Stop it with `docker compose down`. Update it later with `docker compose up -d --build`.

---

## 🌐 Putting it on the internet — your options

You asked whether to host on your own computer or somewhere cheap/free. Here's the
honest trade-off. **For a real business website, a cheap cloud host is the safer,
lower-hassle choice** — but self-hosting via Cloudflare Tunnel is a genuinely secure
option if you want it.

### Option A — Self-host on your computer with Cloudflare Tunnel ✅ (secure way to self-host)

You mentioned routing through Cloudflare with **discovineer.com** — yes, that works,
and it's the **right way** to self-host. A Cloudflare Tunnel makes an *outbound* connection
from your machine to Cloudflare; visitors reach the site through Cloudflare's network.

**Why it's safe:** you never open a port on your router, and your home IP address stays
hidden, so there's nothing for attackers to scan or hit directly. Cloudflare also gives
you free HTTPS, DDoS protection, and a firewall in front of the site. It's **free**.

**The catch:** your computer has to stay on (and awake) for the site to be reachable. If
it sleeps, reboots, or loses internet, the site goes down until it's back.

**Setup (once):**

1. Put your domain on Cloudflare — sign in at [dash.cloudflare.com](https://dash.cloudflare.com),
   add `discovineer.com`, and point your domain's nameservers at Cloudflare.
   (A subdomain like `lmconfections.discovineer.com` or `bakery.discovineer.com`
   keeps the bakery separate from your engineering brand — recommended.)
2. In the Cloudflare **Zero Trust** dashboard → **Networks → Tunnels**, create a tunnel
   and copy its **token**.
3. Paste the token into `.env` as `CLOUDFLARE_TUNNEL_TOKEN=...`
4. In the tunnel's **Public Hostname** settings, point your chosen hostname to
   `http://web:3000`.
5. Uncomment the `cloudflared` service at the bottom of `docker-compose.yml`, then run
   `docker compose up -d`. Done — the site is live on your domain.

For extra safety you can also bind the app to localhost only (change the `ports` line in
`docker-compose.yml` to `"127.0.0.1:3000:3000"`) so the only way in is through the tunnel.

### Option B — Cheap / free cloud host ⭐ (easiest, always-on)

Best if you'd rather not keep your computer running. Because the whole app is just a
Docker container + a file database, it drops onto these with almost no config:

| Host | Cost | Notes |
|------|------|-------|
| **Render** | Free tier, or ~$7/mo always-on | Easiest. Free tier "sleeps" after 15 min idle (first visit after that is slow); the paid tier stays warm. No credit card for the free tier. |
| **Railway** | ~$5/mo of usage | Supports `docker-compose.yml` directly. Very smooth. |
| **A small VPS** (Hetzner, DigitalOcean, etc.) | ~$4–6/mo | Most control; you run `docker compose up -d` on it. Pair with Cloudflare for free HTTPS + protection. |

> Free tiers that "sleep" are fine while you're getting started, but for a storefront
> customers visit, the small always-on tier (or a VPS) avoids the slow first-load.

You can still front **any** of these with Cloudflare and your `discovineer.com`
domain for free HTTPS and DDoS protection.

### My recommendation

- **Want it always-on and zero-maintenance?** → **Render** (or a tiny VPS) + Cloudflare.
- **Happy to leave your computer on and want $0 hosting?** → **self-host + Cloudflare
  Tunnel** as in Option A. It's secure precisely because nothing is exposed directly.

Either way the site is identical — it's built portable, so you can start self-hosted and
move to the cloud later (or vice-versa) with no code changes.

---

## 🔒 Security notes (already built in)

- Passwords are **hashed** (bcrypt) — never stored in plain text.
- Login sessions use signed, http-only cookies; mark them Secure automatically in
  production (`NODE_ENV=production`).
- Security headers via **Helmet**, and a **Content-Security-Policy**.
- **Rate limiting** on the login and form endpoints to slow brute-force / spam.
- **Honeypot** fields on public forms to catch bots.
- File uploads are limited to images, max 5 MB.
- Runs as a **non-root** user inside the Docker container.

**Before going live, please:**
1. Set a long random `SESSION_SECRET` in `.env`
   (generate one: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).
2. Change the admin password from the default.
3. Set `NODE_ENV=production`.

---

## 🎨 Customizing

- **Replace the logo:** drop the real logo PNG into `public/img/` and update the
  `<img src>` in `views/partials/header.ejs` (and footer / login). A placeholder SVG
  recreation is included at `public/img/logo.svg`.
- **Business name / email / phone / location:** edit the `BUSINESS_*` values in `.env`.
- **Menu content:** all managed from the admin dashboard — no code needed.
- **Built-in food illustrations:** in the admin "image" field you can type a key like
  `cake-vanilla`, `bread-sourdough`, `treat-macaron`, `special-heart`, etc., or upload a
  real photo. Regenerate/add illustrations with `node scripts/make-graphics.mjs`.
- **Colors & fonts:** the palette lives at the top of `public/css/style.css` as CSS
  variables (`--blush`, `--rose`, `--taupe`, …).

---

## 🗂️ Project structure

```
LM Confections/
├── src/
│   ├── server.js              # app entry point
│   ├── db/index.js            # SQLite (WASM) + schema
│   ├── db/seed.js             # example menu, specials, admin account
│   ├── routes/public.js       # site pages + form submissions
│   ├── routes/admin.js        # login, dashboard, menu CRUD, submissions
│   └── middleware/            # auth + session store
├── views/                     # EJS templates (public + admin)
├── public/                    # css, js, images, uploaded photos
│   └── img/items/             # 18 SVG food illustrations
├── scripts/make-graphics.mjs  # regenerates the illustrations
├── data/                      # SQLite database (created on first run)
├── Dockerfile
├── docker-compose.yml         # web + optional Cloudflare Tunnel
└── .env.example               # copy to .env and edit
```

---

Made with butter, flour, and a little bit of love. 💛
