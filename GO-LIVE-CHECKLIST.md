# 🚀 LM Confections — Go-Live Checklist

Your site: **https://lmconfections.discovineer.com**
Admin: **https://lmconfections.discovineer.com/admin**

Status as of setup: app container + Cloudflare tunnel are running and the tunnel is
**connected**. The only remaining step to be reachable from the internet is adding the
public hostname (Step 1 below).

---

## STEP 1 — Finish the public hostname (required to go live)

In the Cloudflare Zero Trust dashboard:

1. **Networks → Tunnels → `lm-confections` → Public Hostname tab → Add a public hostname**
2. Fill in:
   - Subdomain: `lmconfections`
   - Domain: `discovineer.com`
   - Path: (leave blank)
   - Service Type: `HTTP`
   - Service URL: `web:3000`
3. **Save hostname.** Cloudflare auto-creates the DNS record.
4. Wait ~30–60 seconds, then open **https://lmconfections.discovineer.com** — it should load with HTTPS.

If it shows "502 Bad Gateway": the URL must be exactly `web:3000` (not localhost).
Then restart: `docker compose restart`.

---

## STEP 2 — Security hardening (do right after it's live)

### 2a. Rotate the tunnel token  ⚠️ (because the token was shared in chat)
The token currently in `.env` was pasted into a chat transcript. It only controls *this*
tunnel (not your Cloudflare account), but rotate it to be safe:

1. Cloudflare → Networks → Tunnels → `lm-confections` → **Configure** → **Refresh token**
   (or simply delete this tunnel and create a fresh one with the same hostname).
2. Copy the NEW token.
3. Load it WITHOUT pasting in chat — in PowerShell from the project folder:
   ```
   powershell -ExecutionPolicy Bypass -File scripts\set-tunnel-token.ps1
   ```
   Paste at the hidden prompt, press Enter.
4. Restart the tunnel:  `docker compose up -d`

### 2b. Change the admin password
1. Log in at `/admin` with the default (`owner@lmconfections.com` / the password in `.env`).
2. Go to **Account** in the sidebar → set a strong, unique password.
3. (Optional) update `ADMIN_EMAIL` / remove `ADMIN_PASSWORD` from `.env` afterward — the
   account already exists in the database, so the env values are only used on first seed.

### 2c. (Optional) Put /admin behind Cloudflare Access
A free second login gate (Google / email code) in front of the owner dashboard:
1. Cloudflare Zero Trust → **Access → Applications → Add an application → Self-hosted**
2. Application domain: `lmconfections.discovineer.com`, path: `/admin`
3. Add a policy: Allow → emails → your email address. Save.
Now anyone hitting /admin must pass Cloudflare's login before they even reach your site.

---

## STEP 3 — Make the content real (from the admin dashboard)

- **Site Settings:** business name, real contact email, phone, hours, Instagram/Facebook
  links, and the search/meta description.
- **Logo:** drop the real logo PNG into `public/img/` and update the `<img src>` in
  `views/partials/header.ejs` (and footer/login). Currently using an SVG recreation.
- **Menu:** replace example items with real products + photos; set dietary tags; mark
  items "Sold out" as needed.
- **FAQs:** edit the 5 starter FAQs to match your real policies (notice time, payment,
  pickup vs delivery).
- **Reviews & Photo Feed:** add real customer quotes and bake photos.

---

## STEP 4 — Ongoing operation

- **Start the site:**  `docker compose up -d`
- **Stop the site:**   `docker compose down`  (site goes offline — it's self-hosted)
- **Update after code changes:**  `docker compose up -d --build`
- **View logs:**  `docker compose logs -f`
- **Reset to example data:** stop, delete the `data/` folder, `docker compose up -d`, then
  `docker compose exec web npm run seed`
- **Back up your data:** copy the `data/` folder somewhere safe — it holds the database
  (menu, orders, messages, subscribers). Also back up `public/uploads/` (your photos).

### Uptime note
Because the site self-hosts on your computer through the tunnel, it's only online while
your machine is **on, awake, and connected to the internet**. If you want it always-on
without keeping a computer running, the same Docker setup deploys to Render or a small
VPS — see README.md.

### If the IP/site ever seems down
- Check both containers are up: `docker ps` (look for `lm-confections` and `lm-cloudflared`).
- Check the tunnel is healthy in Cloudflare → Networks → Tunnels (should say HEALTHY).
- `docker compose restart` fixes most transient issues.

---

## Quick reference

| What | Where |
|------|-------|
| Live site | https://lmconfections.discovineer.com |
| Admin | https://lmconfections.discovineer.com/admin |
| Project folder | C:\Users\Hound\Documents\Software Projects\LM Confections\LM Confections |
| Tunnel setup details | CLOUDFLARE-SETUP.md |
| Local testing | LAN-TESTING.md |
| Hosting/security background | README.md |

---

## ⚠️ "Your connection is not private" on SOME networks (not a site bug)

If a visitor (or you) sees `ERR_CERT_AUTHORITY_INVALID` / "connection is not private" on
one network but it works fine on another (e.g. switching to home Wi-Fi or cellular fixes
it), the cause is **that network intercepting HTTPS traffic** — common on corporate,
school, hospital, government, or guest Wi-Fi that runs a security appliance or antivirus
with "HTTPS/SSL scanning." That network substitutes its own (untrusted) certificate on
EVERY secure site, not just yours.

**This is NOT fixable from the website side, and that's by design** — a site can't opt out
of a network's TLS inspection without breaking HTTPS security itself. The site's real
certificate is valid and trusted (verified: Google Trust Services cert via Cloudflare,
full chain validates).

What to tell a customer who reports it:
- "Try a different network or your phone's cellular data" — it'll load with a clean padlock.
- If it's their work/school device, their IT department controls that.

Do NOT enable HSTS in Cloudflare right now to "fix" this — it would make the warning
un-bypassable on those networks (removes the "Proceed" option), which is worse early on.
Your TLS setup is already correct and modern (TLS 1.3, valid cert).
