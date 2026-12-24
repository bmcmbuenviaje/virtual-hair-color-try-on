#!/usr/bin/env node
// Scaffold a new client and build its static bundle.
//
//   node scripts/new-client.mjs <client-slug> [options]
//
// Required (prompted for when missing and a terminal is attached; otherwise an
// error) — the PH Data Privacy Act (RA 10173) fields come first:
//   --notice "<text>" | --notice-file <path>   privacy notice shown to guests
//   --policy-url <https://…>                   full privacy policy
//   --controller "<company / PIC name>"        personal information controller
//   --dpo-name "<name>" --dpo-email <email> [--dpo-phone <phone>]
//   --name "<brand name>"                      e.g. "Acme Colour"
// Optional:
//   --company "<legal company name>" (default: --controller)  --short "<short name>"
//   --logo <path to .svg/.png>   (default: a generated text logo)
//   --accent #rrggbb --accent2 #rrggbb
//   --backend <https://pocketbase-url>   (required for --target hosted)
//   --target hosted|kiosk  (default hosted)  --kiosk-user <u> --kiosk-pass <p>
//   --notice-version <v>   (default: today's date)
//   --no-build   only scaffold clients/<slug>/
//   --force      overwrite an existing clients/<slug>/
import { existsSync, mkdirSync, writeFileSync, readFileSync, copyFileSync } from "node:fs";
import { join, extname } from "node:path";
import { createInterface } from "node:readline/promises";
import { randomBytes, createHash } from "node:crypto";
import { CLIENTS } from "./lib/client.mjs";
import { build } from "./build.mjs";

function parse(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--no-build" || a === "--force") o[a.slice(2)] = true;
    else if (a.startsWith("--")) o[a.slice(2)] = argv[++i];
    else o._.push(a);
  }
  return o;
}
const o = parse(process.argv.slice(2));
const slug = o._[0];
if (!slug || !/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug)) {
  console.error("usage: node scripts/new-client.mjs <client-slug> --name … --notice … --policy-url … --controller … --dpo-name … --dpo-email …\n(slug: lowercase letters, digits, dashes)");
  process.exit(1);
}
const dir = join(CLIENTS, slug);
if (existsSync(dir) && !o.force) { console.error(`clients/${slug} already exists (use --force to overwrite)`); process.exit(1); }

const tty = process.stdin.isTTY;
const rl = tty ? createInterface({ input: process.stdin, output: process.stdout }) : null;
async function need(key, label, valid = (v) => !!String(v || "").trim()) {
  let v = o[key];
  while (!valid(v)) {
    if (!rl) { console.error(`missing/invalid --${key} (${label}) — required`); process.exit(1); }
    v = (await rl.question(`${label}: `)).trim();
  }
  return String(v).trim();
}
const isUrl = (v) => /^https?:\/\/\S+$/.test(v || "");
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || "");
const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v || "");

if (o["notice-file"]) o.notice = readFileSync(o["notice-file"], "utf8").trim();
console.log(`New client: ${slug}\n— RA 10173 privacy fields are required —`);
const notice = await need("notice", "Privacy notice text (shown to guests)");
const policyUrl = await need("policy-url", "Privacy policy URL (https://…)", isUrl);
const controller = await need("controller", "Personal information controller (company / PIC name)");
const dpoName = await need("dpo-name", "Data Protection Officer name");
const dpoEmail = await need("dpo-email", "DPO email", isEmail);
const dpoPhone = o["dpo-phone"] || "";
const name = await need("name", "Brand name shown to guests");
const target = o.target || "hosted";
if (!["hosted", "kiosk"].includes(target)) { console.error("--target must be hosted or kiosk"); process.exit(1); }
const backend = target === "hosted" ? await need("backend", "PocketBase URL for admin sign-in (https://…)", (v) => /^https:\/\/\S+$/.test(v || "")) : (o.backend || "");
let kiosk = null;
if (target === "kiosk") {
  const user = await need("kiosk-user", "Kiosk admin username");
  const pass = await need("kiosk-pass", "Kiosk admin password (min 10 chars)", (v) => String(v || "").length >= 10);
  const mk = () => { const salt = randomBytes(8).toString("hex"); return { username: user, salt, passHash: createHash("sha256").update(salt + pass).digest("hex") }; };
  kiosk = { admin: mk(), superAdmin: mk() };
}
if (rl) rl.close();

const accent = isHex(o.accent) ? o.accent : "#5b5fc7";
const accent2 = isHex(o.accent2) ? o.accent2 : "#c0679b";
const company = o.company || controller;
const short = o.short || name.split(/\s+/)[0];
const today = new Date().toISOString().slice(0, 10);

mkdirSync(dir, { recursive: true });
let logoFile = "logo.svg";
if (o.logo) {
  const ext = extname(o.logo).toLowerCase();
  if (![".svg", ".png", ".webp", ".jpg"].includes(ext)) { console.error("--logo must be .svg/.png/.webp/.jpg"); process.exit(1); }
  logoFile = "logo" + ext;
  copyFileSync(o.logo, join(dir, logoFile));
} else {
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  writeFileSync(join(dir, logoFile), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 210" role="img" aria-label="${esc(name)}">
  <!-- Placeholder logo generated by new-client.mjs — replace with the client's artwork. -->
  <rect x="0" y="0" width="360" height="210" rx="18" fill="#ffffff"/>
  <text x="180" y="118" text-anchor="middle" fill="${accent}" font-family="Georgia, serif" font-weight="700" font-size="${Math.max(26, Math.min(64, Math.round(560 / Math.max(1, name.length))))}">${esc(name)}</text>
  <rect x="120" y="140" width="120" height="6" rx="3" fill="${accent2}"/>
</svg>
`);
}

const J = (v) => JSON.stringify(v);
const cfg = `/* ============================================================
   Client: ${name}
   ------------------------------------------------------------
   Scaffolded by scripts/new-client.mjs on ${today}. Everything that
   makes this build "${name}" lives here. Build:
     node scripts/build.mjs ${slug} --target ${target}
   ============================================================ */
TryOnConfig.apply({
  brand: {
    name: ${J(name)},
    shortName: ${J(short)},
    company: ${J(company)},
    companyShort: ${J(company)},
    logo: ${J("assets/brand/" + logoFile)},
    logoAlt: ${J(name)},
    storagePrefix: ${J(slug.replace(/-/g, "") + "_")},
    filePrefix: ${J(slug)},
    sourceTag: ${J(slug)},
    colors: { accent: ${J(accent)}, accent2: ${J(accent2)} },
    copy: {
      // Optional overrides of brand.js DEFAULTS.copy, e.g.
      // colourStep: "Colour with ${name} {shade}.",
    },
  },

  // Admin sign-in: ${target === "hosted" ? "PocketBase (staff accounts in the `staff` auth collection)" : "LOCAL KIOSK MODE (offline device gate)"}.
  auth: { mode: ${J(target === "hosted" ? "pocketbase" : "kiosk")}, collection: "staff" },
${kiosk ? `  kioskCredentials: ${JSON.stringify(kiosk, null, 2).replace(/\n/g, "\n  ")},\n` : ""}  backend: { provider: ${J(backend ? "pocketbase" : "none")}, url: ${J(backend)}, note: "" },

  // PH Data Privacy Act (RA 10173). Bump noticeVersion whenever noticeText changes:
  // every logged consent records the version the guest agreed to.
  privacy: {
    noticeText: ${J(notice)},
    noticeVersion: ${J(o["notice-version"] || today)},
    policyUrl: ${J(policyUrl)},
    controller: ${J(controller)},
    dpo: { name: ${J(dpoName)}, email: ${J(dpoEmail)}, phone: ${J(dpoPhone)} },
    retentionDays: 365,
  },
  leads: { consentText: ${J(`I agree to receive ${name} updates and offers from ${company}.`)} },

  // Shades: omit to use the neutral default catalogue in config.default.js, or list
  // this client's own (order = order shown). buyUrl/buyPrice enable "Shop the look".
  // shades: [ { id: "dark-brown", name: "Dark Brown", hex: "#3D2314", collection: "Classic", tone: "warm" } ],
});
`;
writeFileSync(join(dir, "config.js"), cfg);
console.log(`scaffolded clients/${slug}/ (config.js, ${logoFile})`);

if (!o["no-build"]) {
  const out = build({ client: slug, target, out: null, draft: false, root: false, check: false });
  console.log(`\nNext: deploy ${out} — see docs/CLIENT_SETUP.md`);
}
