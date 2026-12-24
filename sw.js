/* Service worker (offline kiosk cache). White-label: the cache is namespaced by
   this worker's scope, so several clients served from one origin (e.g. GitHub
   Pages folders) never share or evict each other's caches. */
const VERSION = "v20";
const CACHE = "tryon-" + VERSION + "-" + self.registration.scope;
const SHELL = [
  "./", "index.html", "app.js", "analytics.js", "backend.js", "config.default.js",
  "client.config.js", "config.local.js", "brand.js", "auth.js", "client.theme.css",
  "commerce.js", "printer.js", "styles.css", "manifest.webmanifest",
  "assets/logo.svg", "assets/brand/logo.svg",
  // vendored libs so the backend + QR work fully offline (no CDN dependency)
  "assets/vendor/pocketbase.umd.js", "assets/vendor/qrcode.js",
];
// Big pinned, self-hosted AR engine files: versioned paths → cache-first.
const IMMUTABLE = ["/assets/vendor/mediapipe/", "/assets/models/"];

self.addEventListener("install", (e) => {
  // Precache fresh copies (bypass the HTTP cache) as the offline fallback.
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.allSettled(SHELL.map((u) =>
        fetch(u, { cache: "no-store" }).then((r) => (r && r.ok ? c.put(u, r.clone()) : null)).catch(() => {})
      ))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  // Only clear OUR scope's old caches (other clients on this origin keep theirs).
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) =>
      k !== CACHE && (k.endsWith("-" + self.registration.scope) || /^icolor-v\d+$/.test(k))
    ).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // no third-party runtime deps any more
  // Never cache backend API / admin traffic — always hit the network.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_/") || url.pathname === "/scanping") return;

  if (IMMUTABLE.some((p) => url.pathname.includes(p))) {
    e.respondWith(
      caches.match(req).then((hit) =>
        hit || fetch(req).then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
          return res;
        })
      )
    );
    return;
  }

  // The app's own files → NETWORK-FIRST with cache:no-store so a new deploy is seen
  // immediately (bypasses the host's HTTP max-age). Falls back to cache offline.
  e.respondWith(
    fetch(req, { cache: "no-store" }).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() =>
      caches.match(req).then((hit) => hit || (req.mode === "navigate" ? caches.match("index.html") : undefined))
    )
  );
});
