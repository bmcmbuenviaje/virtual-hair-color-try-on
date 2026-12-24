// Shared helpers for the build / setup scripts: load a client's config the way
// the browser does (config.default.js, then clients/<client>/config.js).
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const CLIENTS = join(ROOT, "clients");

export function listClients() {
  return existsSync(CLIENTS) ? readdirSync(CLIENTS, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];
}

// Evaluate config.default.js + brand.js DEFAULTS + the client's patch in a sandbox.
// Returns { patch, config, brand } — patch = exactly what the client file applied.
export function loadClient(client) {
  const file = join(CLIENTS, client, "config.js");
  if (!existsSync(file)) throw new Error(`clients/${client}/config.js not found (run: node scripts/new-client.mjs ${client})`);
  const window = {};
  const ctx = vm.createContext({ window, document: undefined });
  vm.runInContext(readFileSync(join(ROOT, "config.default.js"), "utf8"), ctx, { filename: "config.default.js" });
  let patch = null;
  ctx.TryOnConfig = { apply: (p) => { patch = JSON.parse(JSON.stringify(p)); return window.TryOnConfig.apply(p); } };
  vm.runInContext(readFileSync(file, "utf8"), ctx, { filename: `clients/${client}/config.js` });
  if (!patch) throw new Error(`clients/${client}/config.js must call TryOnConfig.apply({...})`);
  const config = JSON.parse(JSON.stringify(window.TRYON_DEFAULT_CONFIG));
  return { patch, config, brand: resolveBrand(config) };
}

// brand.js DEFAULTS merged with config.brand (same rules as the browser).
export function resolveBrand(config) {
  const ctx = vm.createContext({ window: { TRYON_DEFAULT_CONFIG: config }, document: undefined });
  // Run brand.js without touching a DOM: stub applyDom's caller.
  const src = readFileSync(join(ROOT, "brand.js"), "utf8").replace(/\n\s*applyDom\(BAKED_BRAND, "en"\);\s*\n/, "\n");
  vm.runInContext(src, ctx, { filename: "brand.js" });
  const B = ctx.window.TryOnBrand;
  return { brand: JSON.parse(JSON.stringify(B.baked)), api: B };
}

// RA 10173 fields every client must provide before a real (non-draft) build.
export function privacyProblems(config) {
  const p = config.privacy || {}, d = p.dpo || {};
  const miss = [];
  if (!String(p.noticeText || "").trim()) miss.push("privacy.noticeText (the privacy notice)");
  if (!String(p.noticeVersion || "").trim()) miss.push("privacy.noticeVersion");
  if (!/^https?:\/\//.test(p.policyUrl || "")) miss.push("privacy.policyUrl (full privacy policy URL)");
  if (!String(p.controller || "").trim()) miss.push("privacy.controller (company / PIC name)");
  if (!String(d.name || "").trim()) miss.push("privacy.dpo.name (Data Protection Officer)");
  if (!/.+@.+\..+/.test(d.email || "")) miss.push("privacy.dpo.email (DPO contact)");
  return miss;
}
