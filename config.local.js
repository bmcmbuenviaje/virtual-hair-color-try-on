/* ============================================================
   PER-DEVICE overrides (optional)
   ------------------------------------------------------------
   Loaded AFTER config.default.js and client.config.js. This file is for
   settings that differ per install (which backend a kiosk syncs to, which
   store it is, a kiosk's own sign-in) and that must SURVIVE app updates.
   The public deploy ships this file empty; a kiosk keeps its own copy
   (the pb_public sync deliberately does NOT overwrite it).
   Not for secrets — it's still shipped to the browser.
   ============================================================ */
(function () {
  var c = window.TRYON_DEFAULT_CONFIG;
  if (!c) return;
  // --- Example kiosk overrides (uncomment + edit on the device) ---
  // c.backend  = { provider: "pocketbase", url: "https://<client>-pb.duckdns.org" };
  // c.location = { id: "store-01", name: "Store 01 — Main branch", type: "store" };
  // Local kiosk sign-in (offline device gate, NOT real security):
  // c.auth = { mode: "kiosk" };
  // c.kioskCredentials = { admin: { username: "staff", salt: "…", passHash: "…" } };
  //   → hash: node scripts/hash-password.mjs <username> <password>
})();
