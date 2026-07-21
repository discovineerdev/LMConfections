# 🌐 Cloudflare Tunnel setup — lmconfections.discovineer.com

This connects your bakery site to the internet on **https://lmconfections.discovineer.com**
without opening a single port on your router or exposing your home IP. Cloudflare gives you
free HTTPS, DDoS protection, and a firewall in front of the site. It's free.

You'll do two things: (1) create a tunnel in the Cloudflare dashboard and copy its token,
(2) paste the token into `.env` and start Docker. About 10 minutes.

> Your domain is already on Cloudflare, so you can skip straight to step 1.

---

## Step 1 — Create the tunnel and copy the token

1. Go to **[one.dash.cloudflare.com](https://one.dash.cloudflare.com)** (this is the Zero Trust
   dashboard). If it's your first time, pick the **Free** plan — no card needed.
2. In the left sidebar: **Networks → Tunnels**.
   *(On some accounts it's under Access → Tunnels — either way, look for "Tunnels".)*
3. Click **Create a tunnel**.
4. Choose **Cloudflared** as the connector type, then **Next**.
5. Name it something like `lm-confections` and click **Save tunnel**.
6. The next screen shows install commands for various platforms. **You don't need to run any
   of them** — we run cloudflared in Docker. Just find the **token** in the command shown
   (it's the long string right after `--token`, starting with `ey...`). **Copy that token.**
7. Click **Next** to reach the **Public Hostnames** step (don't close the page yet).

## Step 2 — Point the hostname at the app

On that **Public Hostname** page (or later via the tunnel's **Public Hostname** tab):

1. Click **Add a public hostname**.
2. Fill in:
   - **Subdomain:** `lmconfections`
   - **Domain:** `discovineer.com`  (select from the dropdown)
   - **Path:** leave blank
   - **Type:** `HTTP`
   - **URL:** `web:3000`
     > Use exactly `web:3000` — `web` is the app's service name inside Docker, and the two
     > containers talk to each other over Docker's internal network.
3. Click **Save hostname**.

Cloudflare automatically creates the DNS record for `lmconfections.discovineer.com`
pointing at the tunnel. You don't have to touch DNS manually.

## Step 3 — Add the token and start everything

1. Open the `.env` file in the project folder and paste your token:
   ```
   CLOUDFLARE_TUNNEL_TOKEN=eyJhIjoiYourLongTokenHere...
   ```
2. While you're in `.env`, also set a real admin password (`ADMIN_PASSWORD`). The
   `SESSION_SECRET` has already been filled in with a secure random value.
3. From the project folder, run:
   ```bash
   docker compose up -d --build
   docker compose exec web npm run seed     # first time only — loads the example menu
   ```
4. Visit **https://lmconfections.discovineer.com** 🎉
   Admin is at **https://lmconfections.discovineer.com/admin**.

---

## Everyday commands

```bash
docker compose logs -f                 # watch logs (both app + tunnel)
docker compose logs -f cloudflared     # just the tunnel
docker compose restart                 # restart after a change
docker compose down                    # stop the site
docker compose up -d --build           # start / update
```

## Checking the tunnel is healthy

- In the Cloudflare dashboard (**Networks → Tunnels**) the tunnel should show a green
  **HEALTHY** status once `docker compose up` is running.
- `docker compose logs cloudflared` should show `Registered tunnel connection` lines.

---

## Troubleshooting

**Site shows "502 Bad Gateway" from Cloudflare**
The tunnel is up but can't reach the app. Make sure the public hostname URL is exactly
`web:3000` (not `localhost:3000` — inside Docker, `localhost` means the cloudflared
container itself). Then `docker compose restart`.

**Tunnel status is "DOWN" / token errors**
Re-copy the token from the dashboard into `.env` (it's easy to grab a stray character),
then `docker compose up -d`. The token must be on one line with no quotes.

**Can log in locally but not over the https domain**
This is already handled — the app sets Secure cookies and trusts Cloudflare's proxy when
`NODE_ENV=production` (which docker-compose forces). If you changed that, set it back.

**I want to take the site offline temporarily**
`docker compose stop cloudflared` removes it from the internet but keeps your data and the
local app running. `docker compose start cloudflared` brings it back.

---

## A note on uptime

With this setup your computer is the server, so the site is online only while the machine
is **on, awake, and connected**. If you put the laptop to sleep, the site goes down until
it wakes. If you later want it always-on without keeping a computer running, the same
Docker setup deploys to Render or a small VPS — see the hosting section in `README.md`.

## Security reminders

- The `.env` file holds your tunnel token and admin password — it's already in
  `.gitignore`, so it won't be committed. Keep it private.
- Want to require a Cloudflare login (Google/GitHub/email code) before anyone can even
  reach the **/admin** page? Add a **Cloudflare Access** policy for
  `lmconfections.discovineer.com/admin` in the Zero Trust dashboard — it's free and
  adds a second lock in front of the owner login.
