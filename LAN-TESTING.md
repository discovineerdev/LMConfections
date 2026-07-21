# 📱 Test on your tablet over the home network (before going live)

Before exposing the site to the internet, it's smart to open it on your tablet (or phone)
on your own Wi-Fi and click through everything. This runs the site on your computer and
makes it reachable by other devices on the **same network** — nothing is exposed to the
internet, and the Cloudflare tunnel stays off.

---

## Step 1 — Start the site in LAN mode

From the project folder:

```bash
docker compose -f docker-compose.lan.yml up -d --build
docker compose -f docker-compose.lan.yml exec web npm run seed   # first time only
```

> Using **`-f docker-compose.lan.yml`** is what makes it LAN-accessible. It listens on
> your whole network and allows the owner login to work over plain http (no HTTPS yet).

**No Docker?** You can also run it directly:

```bash
npm install
npm run seed
# Windows (PowerShell):
$env:COOKIE_SECURE="false"; npm start
# macOS / Linux:
COOKIE_SECURE=false npm start
```

## Step 2 — Find your computer's IP address

```bash
npm run whoami
```

It prints something like:

```
    http://192.168.1.42:3000      (interface: en0)
```

(If `npm run whoami` isn't handy: on **Windows** run `ipconfig` and look for "IPv4
Address"; on **macOS** it's System Settings → Wi-Fi → Details → IP address.)

## Step 3 — Open it on the tablet

Make sure the tablet is on the **same Wi-Fi** as the computer, then type that address
into the tablet's browser:

```
http://192.168.1.42:3000
```

The owner dashboard is at the same address + `/admin`.

That's it — browse the menu, submit a test order, log into the admin, add a special and
watch it appear on the homepage, all from the tablet.

---

## What to check on the tablet

- Home, Menu, Gallery, Our Story, Contact all look right and scroll smoothly
- The mobile menu (hamburger ☰) opens and closes
- Submit a test order request and a contact message
- Log into `/admin`, add or edit an item, mark something as a **special**, and confirm it
  shows on the homepage
- Images/illustrations load

## When you're done testing

Stop LAN mode:

```bash
docker compose -f docker-compose.lan.yml down
```

Then, when you're ready to go live on the internet, follow **CLOUDFLARE-SETUP.md** and
start it the secure way (localhost-only + tunnel):

```bash
docker compose up -d --build
```

---

### Notes

- **Can see the site but can't log in on the tablet?** Make sure you started it with the
  `-f docker-compose.lan.yml` file (or set `COOKIE_SECURE=false`). That's what allows the
  login cookie to work over plain http on the LAN.
- **Tablet can't reach the address at all?** Both devices must be on the same network, and
  your computer's firewall may prompt to allow Node/Docker the first time — allow it on
  private networks. Corporate/guest Wi-Fi often blocks device-to-device traffic; a normal
  home network is fine.
- LAN mode is for testing only. The live site uses HTTPS through Cloudflare, where Secure
  cookies are turned back on automatically.
