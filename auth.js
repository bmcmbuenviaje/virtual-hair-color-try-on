/* ============================================================
   Admin / Super Admin sign-in → window.TryOnAuth
   ------------------------------------------------------------
   config.auth.mode:
     "pocketbase" (hosted builds) — username/email + password are checked by
        the client's PocketBase (config.backend.url) against the auth
        collection config.auth.collection (default "staff"), whose records
        carry a `role` of "admin" or "superadmin". No credential or hash is
        shipped; the token sits in this browser's storage and every write
        (fleet config push, lead export) is enforced by PocketBase API rules
        (see POCKETBASE.md).
     "kiosk" — LOCAL KIOSK MODE. An offline device gate checked in the
        browser against salted SHA-256 hashes (config.kioskCredentials, set
        per device). It only stops casual tapping on a store kiosk; anyone
        with the files can bypass it. The sign-in box says so.
   ============================================================ */
(function () {
  const B = window.TryOnBrand;
  const KEY = (n) => (B ? B.key(n) : "tryon" + n);
  const baked = () => window.TRYON_DEFAULT_CONFIG || {};
  function resolved() {
    let over = null;
    try { over = JSON.parse(localStorage.getItem(KEY("Config")) || "null"); } catch (e) {}
    return over && Array.isArray(over.shades) ? over : baked();
  }
  // The sign-in mode always comes from the BAKED build, never a saved override:
  // an override must not be able to downgrade a hosted build to the kiosk gate.
  function mode() { return ((baked().auth || {}).mode) === "kiosk" ? "kiosk" : "pocketbase"; }
  const FLAG = { admin: "AdminOk", super: "SuperOk" };

  /* ---- kiosk gate ---- */
  async function sha256Hex(s) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  async function checkCred(c, user, pass) {
    if (!c || user !== (c.username || "admin")) return false;
    if (c.passHash && c.salt) return (await sha256Hex(c.salt + pass)) === c.passHash;
    const pw = c.password || c.passcode; // back-compat with older plaintext configs
    return pw != null && pass === pw;
  }
  function kioskCreds(role) {
    const k = role === "super" ? "superAdmin" : "admin";
    const d = baked(), o = resolved();
    // Baked kiosk creds, legacy top-level creds, and a saved override's creds (a
    // stale override must never lock out the baked login).
    return [(d.kioskCredentials || {})[k], d[k], (o.kioskCredentials || {})[k], o[k]].filter(Boolean);
  }

  /* ---- PocketBase ---- */
  let pb = null, sdk = null;
  function beUrl() { const b = resolved().backend || baked().backend || {}; return b.provider === "pocketbase" ? (b.url || "") : ""; }
  function loadSDK() {
    if (window.PocketBase) return Promise.resolve();
    if (sdk) return sdk;
    sdk = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "assets/vendor/pocketbase.umd.js"; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
    return sdk;
  }
  // One client per page, with a per-client auth key (several clients can share
  // one origin, e.g. GitHub Pages folders). backend.js reuses it so writes carry
  // the signed-in staff token.
  async function client() {
    const url = beUrl();
    if (!url) return null;
    await loadSDK();
    if (!pb) {
      const tmp = new window.PocketBase(url);
      const Store = tmp.authStore && tmp.authStore.constructor;
      pb = Store ? new window.PocketBase(url, new Store(KEY("PbAuth"))) : tmp;
    }
    return pb;
  }
  function roleOk(role, rec) {
    const r = rec && rec.role;
    return role === "super" ? r === "superadmin" : (r === "admin" || r === "superadmin");
  }

  async function signIn(role, user, pass) {
    if (mode() === "kiosk") {
      for (const c of kioskCreds(role)) if (await checkCred(c, user, pass)) {
        sessionStorage.setItem(KEY(FLAG[role]), "1");
        return { ok: true };
      }
      return { ok: false, error: "Incorrect username or password." };
    }
    let c;
    try { c = await client(); } catch (e) { return { ok: false, error: "Couldn't load the sign-in library." }; }
    if (!c) return { ok: false, error: "No backend is configured for this site, so admin sign-in is off. Set config.backend (PocketBase) — see POCKETBASE.md." };
    try {
      const res = await c.collection((baked().auth || {}).collection || "staff").authWithPassword(user, pass);
      if (!roleOk(role, res.record)) { c.authStore.clear(); return { ok: false, error: role === "super" ? "This account is not a Super Admin." : "This account has no admin role." }; }
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e && e.status === 0 ? "Can't reach the server — check the connection." : "Incorrect username or password." };
    }
  }

  // Synchronous best guess for first paint; call verify() to confirm.
  function isSignedIn(role) {
    if (mode() === "kiosk") return sessionStorage.getItem(KEY(FLAG[role])) === "1";
    try {
      const raw = JSON.parse(localStorage.getItem(KEY("PbAuth")) || "null");
      return !!(raw && raw.token && roleOk(role, raw.record || raw.model));
    } catch (e) { return false; }
  }
  // Confirm a PocketBase session is still valid with the server (refresh).
  async function verify(role) {
    if (mode() === "kiosk") return isSignedIn(role);
    try {
      const c = await client();
      if (!c || !c.authStore.isValid) return false;
      const coll = (baked().auth || {}).collection || "staff";
      const res = await c.collection(coll).authRefresh();
      return roleOk(role, res.record);
    } catch (e) { if (pb) pb.authStore.clear(); return false; }
  }
  function signOut() {
    sessionStorage.removeItem(KEY("AdminOk")); sessionStorage.removeItem(KEY("SuperOk"));
    if (pb) pb.authStore.clear();
    try { localStorage.removeItem(KEY("PbAuth")); } catch (e) {}
  }

  // Label the sign-in box with the mode, so a kiosk gate is never mistaken for
  // real security. `box` is the gate's inner element.
  function decorateGate(box) {
    if (!box) return;
    const old = box.querySelector(".auth-mode"); if (old) old.remove();
    const p = document.createElement("p");
    p.className = "hint auth-mode";
    p.setAttribute("data-auth-mode", mode());
    if (mode() === "kiosk") {
      p.innerHTML = '<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:rgba(255,170,60,.18);color:#ffb45c;font-weight:700;font-size:11px;letter-spacing:.4px">LOCAL KIOSK MODE</span><br>Offline device gate for a store kiosk — not real security. Hosted sites sign in through the server.';
    } else {
      p.innerHTML = beUrl()
        ? "Signed in through this client's server. Staff accounts are managed in PocketBase."
        : '<span style="color:#ff8f8f">No backend configured — admin sign-in is unavailable on this build.</span>';
    }
    p.style.marginTop = "12px";
    box.appendChild(p);
  }

  window.TryOnAuth = { mode, signIn, isSignedIn, verify, signOut, decorateGate, client, sha256Hex };
})();
