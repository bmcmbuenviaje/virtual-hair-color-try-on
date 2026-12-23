// Capture deterministic screenshots of every page, for before/after brand checks.
//   node tests/screens.mjs <baseUrl> <outDir>
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const [base = "http://127.0.0.1:8099/", out = "screens"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const SEED = `(() => { let s = 42; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); })();`;
const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });

async function shot(path, name, prep) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, serviceWorkers: "block" });
  await ctx.addInitScript(SEED);
  if (prep) await ctx.addInitScript(prep);
  const page = await ctx.newPage();
  await page.goto(new URL(path, base).href, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  writeFileSync(`${out}/${name}.txt`, (await page.title()) + "\n" + (await page.evaluate(() => document.body.innerText)));
  await ctx.close();
}

await shot("index.html", "start");
await shot("admin.html", "admin-gate");
await shot("superadmin.html", "superadmin-gate");
await shot("analytics.html", "analytics-gate");
// Unlocked consoles (session flag set the way a successful login sets it).
const PFX = process.env.STORAGE_PREFIX || "icolor";
await shot("admin.html", "admin-open", `sessionStorage.setItem("${PFX}AdminOk","1")`);
await shot("superadmin.html", "superadmin-open", `sessionStorage.setItem("${PFX}SuperOk","1")`);
await shot("analytics.html", "analytics-open", `sessionStorage.setItem("${PFX}AdminOk","1")`);
// AR screen via "Upload a selfie" with a synthetic image (deterministic, no camera).
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, serviceWorkers: "block" });
  await ctx.addInitScript(SEED);
  const page = await ctx.newPage();
  await page.setContent("<canvas id=c width=480 height=640></canvas>");
  const png = await page.evaluate(() => { const c = document.getElementById("c"), x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, "#2a1a10"); g.addColorStop(1, "#d8b090");
    x.fillStyle = g; x.fillRect(0, 0, 480, 640); x.fillStyle = "#1a0f08"; x.beginPath(); x.ellipse(240, 220, 170, 190, 0, 0, 7); x.fill();
    x.fillStyle = "#e0b896"; x.beginPath(); x.ellipse(240, 300, 110, 140, 0, 0, 7); x.fill(); return c.toDataURL("image/png").split(",")[1]; });
  await page.goto(new URL("index.html", base).href, { waitUntil: "networkidle" });
  const [fc] = await Promise.all([page.waitForEvent("filechooser"), page.click("#startUploadBtn")]);
  await fc.setFiles({ name: "selfie.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  await page.waitForSelector("#loader", { state: "hidden", timeout: 60000 }).catch(() => {});
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/app.png` });
  writeFileSync(`${out}/app.txt`, (await page.title()) + "\n" + (await page.evaluate(() => document.body.innerText)));
  // The analysis card canvases (share card / report) carry brand text too.
  const cards = await page.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => { try { return c.width > 50 ? c.toDataURL("image/png") : ""; } catch (e) { return ""; } }).filter(Boolean));
  cards.forEach((d, i) => writeFileSync(`${out}/app-canvas-${i}.png`, Buffer.from(d.split(",")[1], "base64")));
  await ctx.close();
}
await browser.close();
console.log("screens →", out);
