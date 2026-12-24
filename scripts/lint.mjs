#!/usr/bin/env node
// Static checks (CI "lint" job). Exits non-zero on any failure.
//   1. Syntax: every app / script / test JS file parses (node --check).
//   2. White-label: no client name, link or host in the neutral app files.
//   3. No credential hash in config.default.js.
//   4. No third-party runtime dependency (CDN / model URLs) in app files.
//   5. Pinned vendor files match the SHA-256 recorded in LICENSES.md.
//   6. Stock-footage files (Getty / Shutterstock) are never referenced by app files.
//   7. Repo-root client files (what GitHub Pages serves) match clients/icolor-plus.
//   8. Every clients/<client>/config.js loads.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { ROOT, listClients, loadClient } from "./lib/client.mjs";

let bad = 0;
const fail = (m) => { console.log("  ✗ " + m); bad++; };
const pass = (m) => console.log("  ✓ " + m);
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const walk = (d) => readdirSync(join(ROOT, d)).flatMap((n) => {
  const p = d ? d + "/" + n : n;
  if (["node_modules", ".git", "dist", ".claude", "virtual-hair-color-try-on", "handoff-box"].includes(n)) return [];
  return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p];
});

// The neutral app (what every client bundle is built from). Generated per-client
// files (client.config.js, client.theme.css, manifest.webmanifest, assets/brand/)
// and clients/ are deliberately excluded.
const APP = [
  "index.html", "admin.html", "superadmin.html", "analytics.html",
  "app.js", "admin.js", "superadmin.js", "analytics.js", "analytics_dash.js",
  "backend.js", "commerce.js", "printer.js", "brand.js", "auth.js",
  "config.default.js", "config.local.js", "styles.css", "sw.js", "assets/logo.svg",
];

console.log("1. syntax");
{
  const files = walk("").filter((p) => /\.(m?js)$/.test(p) && !p.startsWith("assets/vendor/"));
  let n = 0;
  for (const f of files) {
    try { execFileSync(process.execPath, ["--check", join(ROOT, f)], { stdio: "pipe" }); n++; }
    catch (e) { fail(`${f}: ${String(e.stderr || e.message).split("\n").slice(0, 4).join(" ")}`); }
  }
  pass(`${n} JS files parse`);
}

console.log("2. white-label (no client names in neutral app files)");
{
  const CLIENT_TERMS = /icolor|great\s*lengths|greatlengths|love\s*colou?r|argan beauty|shopee\.ph\/search\?keyword=icolor|bmcmbuenviaje|tail38606b|desktop-s8s5jql/i;
  let hits = 0;
  for (const f of APP) {
    read(f).split("\n").forEach((line, i) => {
      // Allowed: sw.js clears the pre-white-label cache by its old name.
      if (f === "sw.js" && /\^icolor-v/.test(line)) return;
      if (CLIENT_TERMS.test(line)) { hits++; fail(`${f}:${i + 1}: ${line.trim().slice(0, 110)}`); }
    });
  }
  if (!hits) pass(`${APP.length} app files are brand-neutral`);
}

console.log("3. no credentials in the neutral defaults");
{
  const s = read("config.default.js").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  if (/passHash\s*:|password\s*:|kioskCredentials\s*:\s*\{/.test(s)) fail("config.default.js ships a credential");
  else pass("config.default.js has no password / hash");
}

console.log("4. no third-party runtime dependencies");
{
  const REMOTE = /https:\/\/(cdn\.jsdelivr\.net|storage\.googleapis\.com|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com)/;
  let hits = 0;
  for (const f of APP) read(f).split("\n").forEach((l, i) => { if (REMOTE.test(l)) { hits++; fail(`${f}:${i + 1}: ${l.trim().slice(0, 110)}`); } });
  if (!hits) pass("AR engine, model and libraries load from this site only");
}

console.log("5. pinned vendor files match LICENSES.md");
{
  const lic = read("LICENSES.md");
  const rows = [...lic.matchAll(/\|\s*`([^`]+)`\s*\|\s*`([0-9a-f]{64})`\s*\|/g)];
  if (!rows.length) fail("no checksum rows found in LICENSES.md");
  for (const [, file, sum] of rows) {
    if (!existsSync(join(ROOT, file))) { fail(`${file} listed in LICENSES.md but missing`); continue; }
    const got = createHash("sha256").update(readFileSync(join(ROOT, file))).digest("hex");
    if (got !== sum) fail(`${file}: sha256 ${got} ≠ LICENSES.md ${sum}`); else pass(`${file}`);
  }
  const vendored = walk("assets/vendor").concat(walk("assets/models")).filter((p) => !p.endsWith("package.json"));
  for (const v of vendored) if (!rows.some((r) => r[1] === v)) fail(`${v} is vendored but has no licence/checksum row in LICENSES.md`);
}

console.log("6. stock footage never referenced");
{
  let hits = 0;
  for (const f of APP) read(f).split("\n").forEach((l, i) => {
    if (/gettyimages|shutterstock|stock-footage/i.test(l)) { hits++; fail(`${f}:${i + 1}: references stock footage`); }
  });
  if (!hits) pass("no app file references the Getty / Shutterstock clips (build.mjs also refuses them)");
}

console.log("7. repo-root deploy in sync with clients/icolor-plus");
try { execFileSync(process.execPath, [join(ROOT, "scripts", "build.mjs"), "icolor-plus", "--root", "--check"], { stdio: "pipe" }); pass("root client files are current"); }
catch (e) { fail(String(e.stderr || e.stdout || e.message).trim()); }

console.log("8. client configs load");
for (const c of listClients()) {
  try { const { brand } = loadClient(c); pass(`clients/${c} → "${brand.brand.name}"`); }
  catch (e) { fail(`clients/${c}: ${e.message}`); }
}

console.log(bad ? `\n${bad} lint problem(s)` : "\nlint clean");
process.exit(bad ? 1 : 0);
