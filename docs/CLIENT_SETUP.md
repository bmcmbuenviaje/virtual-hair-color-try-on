# Client setup

One private, branded instance per client. The app is neutral. Everything that makes
a build "theirs" lives in `clients/<client>/`. `clients/icolor-plus/` is the sample
client, and it is what the repo root (GitHub Pages) serves.

```
clients/<client>/
  config.js    brand (name, logo, colours, copy, footer), shades + buy links,
               kit names, privacy (RA 10173), auth mode, backend
  logo.svg     or logo.png (copied to assets/brand/ in the bundle)
```

## 1. Scaffold + build

Collect these first. They are **required** by the PH Data Privacy Act (RA 10173),
and both the setup script and the build refuse to run without them:

| field | flag |
|---|---|
| Privacy notice shown to guests | `--notice "…"` or `--notice-file notice.txt` |
| Full privacy policy URL | `--policy-url https://…` |
| Personal information controller (company / PIC) | `--controller "…"` |
| Data Protection Officer name + email (+ phone) | `--dpo-name` `--dpo-email` `--dpo-phone` |

```powershell
node scripts/new-client.mjs acme --name "Acme Colour" --controller "Acme Trading Inc." --notice-file .\acme-notice.txt --policy-url https://acme.example/privacy --dpo-name "Juan Dela Cruz" --dpo-email dpo@acme.example --backend https://acme-pb.duckdns.org --logo .\acme-logo.svg --accent "#225e8c" --accent2 "#d99a2b"
```

Leave out a flag in a terminal and the script asks for it. This writes
`clients/acme/` and builds `dist/acme/`. After that, edit `clients/acme/config.js`
(shades, `buyUrl`/`buyPrice` Shopee or Shopify links, `kit.items` names, `copy`
overrides; see `brand.js` → `DEFAULTS` for every brand field) and rebuild:

```powershell
node scripts/build.mjs acme
```

Targets:

- `--target hosted` (default) is for an internet-facing site. Admin and Super Admin
  sign in through the client's **PocketBase** (`backend.url`, see
  [POCKETBASE.md](../POCKETBASE.md)). The build forces `auth.mode = "pocketbase"`
  and **strips any kiosk password hash**, so none ships.
- `--target kiosk` is for an in-store device. It uses **LOCAL KIOSK MODE**: an
  offline gate checked in the browser (salted SHA-256, `kioskCredentials`). Its
  sign-in screen says it is not real security. Never put a kiosk build on the
  internet.

Every consent on the lead form is logged with a timestamp, the `noticeVersion`, the
exact text agreed to and the location (`<prefix>Consents` on the device; PocketBase
`consents` when a backend is set). Super Admin's leads CSV carries the consent time
and notice version. **Bump `privacy.noticeVersion` whenever the notice changes.**

Before shipping, run `npm run lint` and `npm test`.

## 2a. Deploy: Caddy static site on sysops-sandbox (DuckDNS subdomain)

1. Create the DuckDNS subdomain (e.g. `acme-tryon`) pointing at the sandbox's
   public IP.
2. Copy the bundle to the server, into a folder the `hgc-caddy` container can read.
   Caddy's config is `/srv/hgc/caddy/Caddyfile`, bind-mounted into the container as
   `/etc/caddy/Caddyfile`. Mount or copy the site under the container's `/srv`.
   ```powershell
   scp -r dist/acme sysops-sandbox:/srv/hgc/sites/acme-tryon
   ```
   (Use whatever site directory `hgc-caddy` already mounts. Check with
   `docker inspect hgc-caddy` on the server.)
3. Add a site block and reload:
   ```caddy
   acme-tryon.duckdns.org {
     root * /srv/sites/acme-tryon
     encode zstd gzip
     file_server
     # Pinned, versioned AR engine + model: cache hard.
     @immutable path /assets/vendor/mediapipe/* /assets/models/*
     header @immutable Cache-Control "public, max-age=31536000, immutable"
     # App shell: always revalidate so a rebuild shows up at once.
     @shell path *.html *.js *.css /manifest.webmanifest
     header @shell Cache-Control "no-cache"
     header {
       Referrer-Policy strict-origin-when-cross-origin
       X-Content-Type-Options nosniff
       Permissions-Policy "camera=(self), microphone=(self)"
     }
   }
   ```
   ```powershell
   ssh sysops-sandbox "docker exec hgc-caddy caddy reload --config /etc/caddy/Caddyfile"
   ```
   Caddy serves `.wasm` as `application/wasm` and gets the TLS certificate itself.
   The camera needs HTTPS.
4. For hosted admin, the client's PocketBase must be reachable over HTTPS (its own
   DuckDNS name behind the same Caddy, e.g. `acme-pb.duckdns.org { reverse_proxy
   <pb-container>:8090 }`). Set it up per [POCKETBASE.md](../POCKETBASE.md) and
   create the staff accounts there.

## 2b. Deploy: GitHub Pages folder

A bundle is a plain folder (`.nojekyll` included), so it can live in a folder of
any Pages site:

```powershell
node scripts/build.mjs acme --out ..\pages-site\acme
```

Commit and push that folder, and it is served at `https://<user>.github.io/<repo>/acme/`.
Several clients can share one Pages origin safely. Each bundle keeps its own
storage keys (`brand.storagePrefix`), its own PocketBase session and its own
service-worker cache (scoped to its folder). Set `qr.baseUrl` to the public URL so
"scan to phone" QR codes point at it.

## The repo-root deploy (sample client)

GitHub Pages serves `main` of this repo as the iColor Plus deploy. The root's
client files (`client.config.js`, `client.theme.css`, `manifest.webmanifest`,
`assets/brand/logo.svg`) are **generated**:

```powershell
node scripts/build.mjs icolor-plus --root
```

`npm run lint` fails if they drift from `clients/icolor-plus/`. The root keeps LOCAL
KIOSK MODE, because store kiosks sync from it. Its privacy fields are still blank
(`TODO` in the client file), so only the `--draft` root build is allowed until they
are filled in.

## Local preview

```powershell
python -m http.server 8099
```

Then open <http://localhost:8099/>, or serve any `dist/<client>/` folder the same way.
