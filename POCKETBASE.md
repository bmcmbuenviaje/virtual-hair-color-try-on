# Live backend (PocketBase) — setup

The app works fully **without** a backend (localStorage + export/import). Turning on
PocketBase adds **real-time consolidation** in Super Admin and **fleet config push**.
PocketBase is free and open-source; you self-host it (single binary).

## 1. Run PocketBase

- Download the binary for your OS from **pocketbase.io/docs** (or use a free host like
  PocketHost / Fly.io / a small VPS / an office mini-PC).
- Start it:

```bash
./pocketbase serve --http 0.0.0.0:8090
```

- Open `http://YOUR-HOST:8090/_/`, create the **admin** account.
- Put it behind HTTPS for production (reverse proxy / the host's TLS). GitHub Pages is
  HTTPS, so the backend URL must be HTTPS too, or browsers block mixed content.

## 2. Create the collections

**`locations`** (one row per store/event, upserted by the app)

| field | type |
|---|---|
| `locId` | Text |
| `name` | Text |
| `type` | Text |
| `data` | JSON (or Text) |
| `updated` | Text (or Date) |

**`leads`** (opt-in leads)

| field | type |
|---|---|
| `locId` | Text |
| `email` | Text |
| `mobile` | Text |
| `consent` | Bool |
| `ts` | Text |
| `consentAt` / `noticeVersion` / `consentId` | Text |

**`configs`** (fleet config push)

| field | type |
|---|---|
| `active` | Bool |
| `config` | JSON (or Text) |
| `updated` | Text |

**`consents`** (RA 10173 consent log; append-only, one row per consent)

| field | type |
|---|---|
| `consentId` (the app's id; the lead row has the same `consentId`) | Text |
| `ts` | Text (ISO time of consent) |
| `purpose` | Text (`leads`) |
| `granted` | Bool |
| `noticeVersion` | Text |
| `text` | Text (exact consent wording agreed to) |
| `policyUrl` / `controller` | Text |
| `locId` | Text |

## 3. Staff sign-in (hosted builds)

Hosted builds (`scripts/build.mjs --target hosted`) ship **no password hash**. Admin
and Super Admin sign in against PocketBase:

- Create an **Auth collection** named `staff` (or set `config.auth.collection`), with
  username/email + password enabled, and add a **Select** field `role` with the values
  `admin` and `superadmin`.
- Create one record per person. `admin` opens the Admin Console and Usage Analytics,
  and `superadmin` also opens Super Admin.
- The token is kept in the browser under `<storagePrefix>PbAuth` and is refreshed on
  page load. Signing in only unlocks the UI. **The API rules below are what actually
  protect data.**

## 4. API rules

Kiosks and the public page write without signing in, and staff read and manage:

| collection | List / View | Create | Update | Delete |
|---|---|---|---|---|
| `locations` | `@request.auth.collectionName = "staff"` | `""` (kiosks) | `""` (kiosks) | staff superadmin only |
| `leads` | `@request.auth.role = "superadmin"` | `""` | *(locked)* | `@request.auth.role = "superadmin"` |
| `consents` | `@request.auth.role = "superadmin"` | `""` | *(locked)* | *(locked)*: proof of consent |
| `configs` | `""` (every kiosk pulls it) | `@request.auth.role = "superadmin"` | `@request.auth.role = "superadmin"` | `@request.auth.role = "superadmin"` |
| `staff` | `id = @request.auth.id` | *(locked)* (create in the dashboard) | `id = @request.auth.id` | *(locked)* |

`configs` is readable by everyone, so the app never pushes credentials to it. Push
config strips `kioskCredentials`. Treat `leads` as PII: least privilege, the retention
window (`privacy.retentionDays`), and consent already captured in-app.

For a quick pilot you *can* open `locations`/`leads` completely, but never on a
hosted client.

## 5. Point the app at it

- Open **`/superadmin.html`** → **Live backend** → Provider = **PocketBase**, paste the
  **URL** (e.g. `https://<client>-pb.duckdns.org`), **Save to this device**, or better, set
  `backend` in `clients/<client>/config.js` and rebuild (a hosted build requires it).
- Each device then mirrors its **location snapshot** (every ~30s) and **leads** to
  PocketBase automatically, and still keeps localStorage (offline-safe).

## 6. Use it

- **Super Admin → “Sync from cloud”** pulls every location live and shows the
  consolidated dashboard across all activations.
- **Super Admin → “Push config to fleet”** writes the current config to `configs`;
  every mirror applies it on next load (remote feature/shade/promo updates — no visit).

## Notes

- All sync is best-effort: if the backend is unreachable, the app silently falls back
  to localStorage and retries later. Nothing breaks offline.
- The PocketBase JS SDK is vendored (`assets/vendor/pocketbase.umd.js`) and cached by
  the offline service worker.
