/* ============================================================
   Optional live backend adapter (PocketBase)
   ------------------------------------------------------------
   No-op unless config.backend = { provider:"pocketbase", url:"https://..." }.
   Keeps localStorage as the source of truth (offline-safe) and, when a URL
   is set, mirrors the location snapshot + leads to PocketBase and lets Super
   Admin pull consolidated data + push config to the fleet.
   Server is self-hosted (see POCKETBASE.md).
   ============================================================ */
(function () {
  const SDK = "assets/vendor/pocketbase.umd.js";
  let pb = null, loading = null;

  function cfg() {
    if (window.Analytics && window.Analytics.resolvedConfig) return window.Analytics.resolvedConfig();
    let over = null;
    try { over = JSON.parse(localStorage.getItem(TryOnBrand.key("Config")) || "null"); } catch (e) {}
    return over && Array.isArray(over.shades) ? over : (window.TRYON_DEFAULT_CONFIG || {});
  }
  function beCfg() { return cfg().backend || { provider: "none", url: "" }; }
  function enabled() { const b = beCfg(); return b.provider === "pocketbase" && !!b.url; }

  function loadSDK() {
    if (window.PocketBase) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = SDK; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
    return loading;
  }
  async function init() {
    if (!enabled()) return false;
    try {
      // Share the signed-in staff session (auth.js) when this page has one, so
      // admin writes carry the staff token that PocketBase API rules check.
      pb = (window.TryOnAuth && (await window.TryOnAuth.client())) || null;
      if (!pb) { await loadSDK(); pb = new window.PocketBase(beCfg().url); }
      return true;
    }
    catch (e) { console.warn("[try-on] backend init failed", e); return false; }
  }

  async function upsertLocation() {
    if (!pb || !window.Analytics) return;
    try {
      const db = window.Analytics.load();
      const loc = window.Analytics.currentLocation();
      const L = db.locations[loc.id];
      if (!L) return;
      const rec = { locId: loc.id, name: (L.meta && L.meta.name) || loc.name, type: loc.type, data: JSON.stringify(L), updated: new Date().toISOString() };
      const found = await pb.collection("locations").getFirstListItem('locId="' + loc.id + '"').catch(() => null);
      if (found) await pb.collection("locations").update(found.id, rec);
      else await pb.collection("locations").create(rec);
    } catch (e) { /* offline / permissions — localStorage still holds it */ }
  }
  // Durable lead outbox: a lead that can't reach the server right now (offline,
  // server down) is queued in localStorage and retried on the next sync / when the
  // device comes back online, so no opted-in lead is lost.
  const OUTBOX = TryOnBrand.key("LeadOutbox");
  function outboxLoad() { try { return JSON.parse(localStorage.getItem(OUTBOX) || "[]"); } catch (e) { return []; } }
  function outboxSave(a) { try { localStorage.setItem(OUTBOX, JSON.stringify(a.slice(-1000))); } catch (e) {} }
  function outboxAdd(rec) { const a = outboxLoad(); a.push(rec); outboxSave(a); }
  function leadRecord(lead) {
    return {
      locId: window.Analytics.currentLocation().id,
      email: lead.email || "", mobile: lead.mobile || "",
      consent: !!lead.consent, ts: lead.ts || new Date().toISOString(),
      consentAt: lead.consentAt || lead.ts || "", noticeVersion: lead.noticeVersion || "", consentId: lead.consentId || "",
    };
  }
  async function pushLead(lead) {
    if (!window.Analytics) return false;
    const rec = leadRecord(lead);
    if (!pb) { if (!(await init())) { outboxAdd(rec); return false; } }
    try { await pb.collection("leads").create(rec); return true; }
    catch (e) { outboxAdd(rec); return false; }
  }
  async function flushLeadOutbox() {
    if (!enabled()) return;
    if (!pb) { if (!(await init())) return; }
    await flushConsentOutbox();
    const queue = outboxLoad();
    if (!queue.length) return;
    const remain = [];
    for (const rec of queue) {
      try { await pb.collection("leads").create(rec); } catch (e) { remain.push(rec); }
    }
    outboxSave(remain);
  }

  // ---- consent log (RA 10173) → PocketBase `consents` (append-only) ----
  const CONSENT_OUTBOX = TryOnBrand.key("ConsentOutbox");
  function cLoad() { try { return JSON.parse(localStorage.getItem(CONSENT_OUTBOX) || "[]"); } catch (e) { return []; } }
  function cSave(a) { try { localStorage.setItem(CONSENT_OUTBOX, JSON.stringify(a.slice(-2000))); } catch (e) {} }
  async function pushConsent(entry) {
    if (!enabled()) return false;
    // PocketBase assigns its own record ids; ours travels as `consentId`.
    const rec = Object.assign({}, entry, { consentId: entry.id }); delete rec.id;
    if (!pb) { if (!(await init())) { cSave(cLoad().concat([rec])); return false; } }
    try { await pb.collection("consents").create(rec); return true; }
    catch (e) { cSave(cLoad().concat([rec])); return false; }
  }
  async function flushConsentOutbox() {
    const q = cLoad(); if (!q.length || !pb) return;
    const remain = [];
    for (const rec of q) { try { await pb.collection("consents").create(rec); } catch (e) { remain.push(rec); } }
    cSave(remain);
  }

  // ---- CRM / marketing webhook (independent of PocketBase) ----
  // POST each consented lead to a client-owned catch hook (Zapier / Make / CRM) so
  // leads feed the client's mailing list. Fire-and-forget (no-cors → opaque), with a
  // durable outbox retried when the device comes back online.
  const HOOK_OUTBOX = TryOnBrand.key("LeadHookOutbox");
  function hookUrl() { return (cfg().leads || {}).webhook || ""; }
  function hookLoad() { try { return JSON.parse(localStorage.getItem(HOOK_OUTBOX) || "[]"); } catch (e) { return []; } }
  function hookSave(a) { try { localStorage.setItem(HOOK_OUTBOX, JSON.stringify(a.slice(-1000))); } catch (e) {} }
  function hookRecord(lead) {
    const loc = window.Analytics ? window.Analytics.currentLocation() : { id: "", name: "" };
    return { source: TryOnBrand.baked.sourceTag, locId: loc.id, location: loc.name, email: lead.email || "", mobile: lead.mobile || "", consent: !!lead.consent, ts: lead.ts || new Date().toISOString(), consentAt: lead.consentAt || "", noticeVersion: lead.noticeVersion || "" };
  }
  async function postHook(url, rec) {
    // text/plain keeps it a "simple" request (no CORS preflight); Zapier/Make parse the JSON body.
    await fetch(url, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(rec) });
  }
  async function pushLeadWebhook(lead) {
    const url = hookUrl(); if (!url) return false;
    const rec = hookRecord(lead);
    if (navigator.onLine === false) { const q = hookLoad(); q.push(rec); hookSave(q); return false; }
    try { await postHook(url, rec); return true; }
    catch (e) { const q = hookLoad(); q.push(rec); hookSave(q); return false; }
  }
  async function flushLeadHookOutbox() {
    const url = hookUrl(); if (!url) return;
    const queue = hookLoad(); if (!queue.length) return;
    const remain = [];
    for (const rec of queue) { try { await postHook(url, rec); } catch (e) { remain.push(rec); } }
    hookSave(remain);
  }
  async function fetchAllLocations() {
    if (!pb) { if (!(await init())) return null; }
    try {
      const list = await pb.collection("locations").getFullList({ sort: "-updated" });
      const db = { locations: {} };
      list.forEach((r) => {
        try {
          const L = JSON.parse(r.data);
          L.lastSync = r.updated || null; // server-side time of the kiosk's last sync (heartbeat)
          db.locations[r.locId] = L;
        } catch (e) {}
      });
      return db;
    } catch (e) { return null; }
  }
  // ---- Voucher pool ----
  // Claim ONE unused code from the central pool (atomic server-side, so no two
  // kiosks ever get the same code). Returns the code string, or null if empty/offline.
  async function claimVoucher(campaign) {
    if (!enabled()) return null;
    if (!pb) { if (!(await init())) return null; }
    try {
      const loc = window.Analytics ? window.Analytics.currentLocation().id : "";
      const res = await pb.send("/claim-voucher", { method: "POST", body: { loc: loc, campaign: campaign || "" } });
      return res && res.ok && res.code ? res.code : null;
    } catch (e) { return null; }
  }
  // Import a batch of client-supplied codes into the pool (duplicates skipped).
  async function importVouchers(codes, campaign) {
    if (!pb) { if (!(await init())) return null; }
    try {
      return await pb.send("/import-vouchers", { method: "POST", body: { codes: codes, campaign: campaign || "" } });
    } catch (e) { return null; }
  }
  // Pool stats for the Super Admin: total / used / remaining.
  async function voucherStats() {
    if (!pb) { if (!(await init())) return null; }
    try {
      const total = (await pb.collection("vouchers").getList(1, 1)).totalItems;
      const used = (await pb.collection("vouchers").getList(1, 1, { filter: "used = true" })).totalItems;
      return { total: total, used: used, remaining: Math.max(0, total - used) };
    } catch (e) { return null; }
  }

  // Confirmed QR scans (written by the public /scanping Funnel endpoint). Returns
  // { locId: count } so Super Admin can fold real scan counts into the analytics.
  async function fetchScans() {
    if (!pb) { if (!(await init())) return null; }
    try {
      const list = await pb.collection("scans").getFullList({ sort: "-created" });
      const byLoc = {};
      list.forEach((r) => { if (r.locId) byLoc[r.locId] = (byLoc[r.locId] || 0) + 1; });
      return byLoc;
    } catch (e) { return null; }
  }
  // Fleet management: pull the active pushed config (Super Admin controls all mirrors).
  async function fetchConfig() {
    if (!pb) { if (!(await init())) return null; }
    try {
      const rec = await pb.collection("configs").getFirstListItem("active=true", { sort: "-updated" }).catch(() => null);
      if (rec && rec.config) return JSON.parse(rec.config);
    } catch (e) {}
    return null;
  }
  async function pushConfig(config) {
    if (!pb) { if (!(await init())) return false; }
    try {
      const rec = await pb.collection("configs").getFirstListItem("active=true").catch(() => null);
      // Never publish credentials: `configs` is readable by every kiosk.
      const safe = JSON.parse(JSON.stringify(config || {}));
      delete safe.kioskCredentials; delete safe.admin; delete safe.superAdmin;
      const payload = { active: true, config: JSON.stringify(safe), updated: new Date().toISOString() };
      if (rec) await pb.collection("configs").update(rec.id, payload);
      else await pb.collection("configs").create(payload);
      return true;
    } catch (e) { return false; }
  }

  window.Backend = { enabled, init, upsertLocation, pushLead, flushLeadOutbox, pushLeadWebhook, flushLeadHookOutbox, fetchAllLocations, fetchScans, claimVoucher, importVouchers, voucherStats, fetchConfig, pushConfig, pushConsent, beCfg };
})();
