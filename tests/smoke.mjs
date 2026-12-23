// Headless smoke test (Playwright / Chromium).
//   node tests/smoke.mjs
// 1. Repo root = the GitHub Pages deploy (sample client icolor-plus, kiosk mode):
//    page loads with no errors and NO third-party requests, the AR engine loads
//    from the self-hosted files, shades render, admin pages require sign-in.
// 2. A throwaway HOSTED client built with new-client.mjs: no password hash ships,
//    admin sign-in goes through (a mocked) PocketBase, roles are enforced, and the
//    old session-flag bypass no longer works.
// 3. A throwaway KIOSK client: the local kiosk gate is labelled and works.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { rmSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const node = (...a) => execFileSync(process.execPath, a, { cwd: ROOT, stdio: "pipe" }).toString();
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? "  ✓ " : "  ✗ ") + msg); if (!cond) failures++; };

// Synthetic "selfie": dark hair-ish blob over a face-ish oval (no real person).
async function selfiePng(page) {
  await page.setContent("<canvas id=c width=480 height=640></canvas>");
  const b64 = await page.evaluate(() => {
    const c = document.getElementById("c"), x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, "#2a1a10"); g.addColorStop(1, "#d8b090");
    x.fillStyle = g; x.fillRect(0, 0, 480, 640); x.fillStyle = "#1a0f08"; x.beginPath(); x.ellipse(240, 220, 170, 190, 0, 0, 7); x.fill();
    x.fillStyle = "#e0b896"; x.beginPath(); x.ellipse(240, 300, 110, 140, 0, 0, 7); x.fill();
    return c.toDataURL("image/png").split(",")[1];
  });
  return Buffer.from(b64, "base64");
}

function fakeJwt() {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return b({ alg: "HS256", typ: "JWT" }) + "." + b({ id: "u1", type: "auth", exp: Math.floor(Date.now() / 1000) + 3600 }) + ".sig";
}
// Mock the client's PocketBase: user "boss" = superadmin, "staff" = admin.
async function mockPocketBase(ctx, base) {
  const users = { boss: "superadmin", staff: "admin" };
  await ctx.route(base + "/api/**", async (route) => {
    const url = route.request().url();
    if (url.includes("/auth-with-password")) {
      const body = JSON.parse(route.request().postData() || "{}");
      const role = body.password === "correct horse" ? users[body.identity] : null;
      if (!role) return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ code: 400, message: "Failed to authenticate.", data: {} }) });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ token: fakeJwt(), record: { id: "u1", collectionName: "staff", username: body.identity, role } }) });
    }
    if (url.includes("/auth-refresh")) {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ token: fakeJwt(), record: { id: "u1", collectionName: "staff", role: "superadmin" } }) });
    }
    return route.fulfill({ status: 404, contentType: "application/json", body: "{}" });
  });
}

const browser = await chromium.launch();
async function ctxFor(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, serviceWorkers: "block", ...opts });
  const page = await ctx.newPage();
  const errors = [], external = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|^INFO: |XNNPACK|^W\d{4}/.test(m.text())) errors.push(m.text()); });
  page.on("request", (r) => { const u = new URL(r.url()); if (!["127.0.0.1", "localhost"].includes(u.hostname) && !u.protocol.startsWith("data") && !u.protocol.startsWith("blob")) external.push(r.url()); });
  return { ctx, page, errors, external };
}

async function signIn(page, path, user, pass) {
  await page.goto(path, { waitUntil: "load" });
  const isSuper = path.includes("superadmin") || path.includes("analytics");
  await page.fill(isSuper ? "#gu" : "#gateUser", user);
  await page.fill(isSuper ? "#gp" : "#gatePass", pass);
  await page.click(isSuper ? "#gb" : "#gateBtn");
  await page.waitForTimeout(400);
  return {
    open: await page.isVisible("#app"),
    err: (await page.textContent(isSuper ? "#ge" : "#gateErr")) || "",
  };
}

try {
  /* ---------- 1. repo root (GitHub Pages deploy, sample client) ---------- */
  console.log("root deploy (clients/icolor-plus, kiosk mode)");
  {
    const { server, url } = await serve(ROOT);
    const { ctx, page, errors, external } = await ctxFor();
    await page.goto(url + "index.html", { waitUntil: "load" });
    ok((await page.title()) === "iColor Plus — Live Hair Color Try-On", "title comes from the client brand");
    ok(await page.isVisible("#startBtn"), "start screen renders");
    const png = await selfiePng(await ctx.newPage());
    await page.goto(url + "index.html", { waitUntil: "load" });
    const [fc] = await Promise.all([page.waitForEvent("filechooser"), page.click("#startUploadBtn")]);
    await fc.setFiles({ name: "selfie.png", mimeType: "image/png", buffer: png });
    await page.waitForSelector("#loader", { state: "hidden", timeout: 60000 });
    const n = await page.locator("#swatches .swatch").count();
    ok(n >= 10, `shades render (${n} swatches)`);
    const shown = await page.waitForSelector("#analysisModal:not(.hidden)", { timeout: 20000 }).then(() => true, () => false);
    ok(shown && (await page.textContent("#analysisBody")).includes("How to get your colour"), "upload → analysis runs on the self-hosted AR engine");
    ok(external.length === 0, "no third-party requests" + (external.length ? ": " + external.slice(0, 3).join(", ") : ""));
    ok(errors.length === 0, "no page errors" + (errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""));

    for (const p of ["admin.html", "superadmin.html", "analytics.html"]) {
      await page.goto(url + p, { waitUntil: "load" });
      ok(await page.isVisible("#gate") && !(await page.isVisible("#app")), `${p} requires sign-in`);
      ok((await page.textContent(".auth-mode") || "").includes("LOCAL KIOSK MODE"), `${p} is labelled LOCAL KIOSK MODE`);
    }
    const bad = await signIn(page, url + "admin.html", "conrad", "wrong-password");
    ok(!bad.open && /Incorrect/.test(bad.err), "admin rejects a wrong password");
    await ctx.close(); server.close();
  }

  /* ---------- 2. throwaway hosted client ---------- */
  console.log("hosted client (new-client.mjs → PocketBase sign-in)");
  const PB = "https://ci-smoke-pb.example.com";
  node("scripts/new-client.mjs", "ci-smoke", "--name", "Smoke Test Colour", "--notice", "We only use your email to send your results.",
    "--policy-url", "https://example.com/privacy", "--controller", "Smoke Co.", "--dpo-name", "Dee Pee", "--dpo-email", "dpo@example.com",
    "--backend", PB, "--accent", "#227766");
  {
    const dist = join(ROOT, "dist", "ci-smoke");
    const cc = readFileSync(join(dist, "client.config.js"), "utf8");
    ok(!/passHash|kioskCredentials/.test(cc), "hosted bundle ships no password hash");
    const { server, url } = await serve(dist);
    const { ctx, page, errors } = await ctxFor();
    await mockPocketBase(ctx, PB);
    await page.goto(url + "index.html", { waitUntil: "load" });
    ok((await page.title()) === "Smoke Test Colour — Live Hair Colour Try-On", "brand applied to a new client");
    ok((await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim())) === "#227766", "client colours applied");
    await page.click("#privacyLink");
    ok((await page.textContent("#privacyBody")).includes("Dee Pee"), "privacy notice shows the DPO contact");

    // Lead form → consent logged with timestamp + notice version (RA 10173).
    await page.evaluate(() => {
      const c = JSON.parse(JSON.stringify(window.TRYON_DEFAULT_CONFIG));
      c.features.leads = true; localStorage.setItem(window.TryOnBrand.key("Config"), JSON.stringify(c));
    });
    await page.goto(url + "index.html", { waitUntil: "load" });
    const png2 = await selfiePng(await ctx.newPage());
    const [fc2] = await Promise.all([page.waitForEvent("filechooser"), page.click("#startUploadBtn")]);
    await fc2.setFiles({ name: "selfie.png", mimeType: "image/png", buffer: png2 });
    await page.waitForSelector("#leadSubmit", { timeout: 60000 });
    await page.fill("#leadEmail", "guest@example.com");
    await page.check("#leadConsent");
    await page.click("#leadSubmit");
    const log = await page.evaluate(() => ({ c: window.Analytics.consentLog(), csv: window.Analytics.leadsCSV() }));
    const c0 = log.c[0] || {};
    ok(log.c.length === 1 && c0.granted && /^\d{4}-\d\d-\d\dT/.test(c0.ts) && c0.noticeVersion === new Date().toISOString().slice(0, 10) && /Smoke Test Colour/.test(c0.text),
      "consent logged with timestamp, notice version and consent text");
    ok(log.csv.includes(c0.id) && log.csv.includes("guest@example.com"), "lead row links to its consent record");

    await page.goto(url + "admin.html", { waitUntil: "load" });
    ok((await page.getAttribute(".auth-mode", "data-auth-mode")) === "pocketbase", "admin gate uses PocketBase");
    await page.evaluate(() => sessionStorage.setItem(window.TryOnBrand.key("AdminOk"), "1"));
    await page.reload({ waitUntil: "load" });
    ok(!(await page.isVisible("#app")), "old session-flag bypass no longer opens the admin");
    let r = await signIn(page, url + "admin.html", "staff", "nope");
    ok(!r.open && /Incorrect/.test(r.err), "wrong PocketBase password rejected");
    r = await signIn(page, url + "admin.html", "staff", "correct horse");
    ok(r.open, "PocketBase admin can sign in to the Admin Console");
    r = await signIn(page, url + "superadmin.html", "staff", "correct horse");
    ok(!r.open && /not a Super Admin/.test(r.err), "an admin-role account cannot open Super Admin");
    r = await signIn(page, url + "superadmin.html", "boss", "correct horse");
    ok(r.open, "a superadmin-role account can open Super Admin");
    ok(errors.length === 0, "no page errors" + (errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""));
    await ctx.close(); server.close();
  }

  /* ---------- 3. throwaway kiosk client ---------- */
  console.log("kiosk client (local kiosk gate)");
  node("scripts/new-client.mjs", "ci-kiosk", "--name", "Kiosk Colour", "--notice", "Kiosk notice.", "--policy-url", "https://example.com/p",
    "--controller", "Kiosk Co.", "--dpo-name", "D", "--dpo-email", "d@example.com", "--target", "kiosk", "--kiosk-user", "staff", "--kiosk-pass", "kiosk-pass-123");
  {
    const { server, url } = await serve(join(ROOT, "dist", "ci-kiosk"));
    const { ctx, page } = await ctxFor();
    let r = await signIn(page, url + "admin.html", "staff", "kiosk-pass-123");
    ok(r.open, "kiosk gate accepts the configured kiosk password");
    await ctx.close(); server.close();
  }
} catch (e) {
  console.error(e); failures++;
} finally {
  await browser.close();
  for (const c of ["ci-smoke", "ci-kiosk"]) {
    rmSync(join(ROOT, "clients", c), { recursive: true, force: true });
    rmSync(join(ROOT, "dist", c), { recursive: true, force: true });
  }
}
console.log(failures ? `\n${failures} check(s) FAILED` : "\nall smoke checks passed");
process.exit(failures ? 1 : 0);
