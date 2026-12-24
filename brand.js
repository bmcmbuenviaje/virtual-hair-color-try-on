/* ============================================================
   Brand layer (white-label) → window.TryOnBrand
   ------------------------------------------------------------
   Every guest-facing name, logo, colour and line of copy comes from
   config.brand (set per client in clients/<client>/config.js, baked
   into client.config.js by scripts/build.mjs). The app code never
   names a client. Load order on every page:
     config.default.js → client.config.js → config.local.js → brand.js
   ============================================================ */
(function () {
  // Neutral defaults: what an unconfigured build shows.
  const DEFAULTS = {
    name: "Hair Colour Try-On",        // brand / product line shown to guests
    shortName: "Try-On",               // short form ("Your Try-On kit")
    company: "",                       // legal company name (also the PIC in privacy)
    companyShort: "",                  // short company tag for card footers
    productType: "Hair Colour",        // e.g. "Shampoo-In Hair Colour"
    wordmark: { main: "Try-On", script: "", tagline: "HAIR COLOUR TRY-ON" }, // canvas cards / watermark
    logo: "assets/brand/logo.svg",     // primary logo (client file copied here by the build)
    logoFallback: "assets/logo.svg",   // generic mark if the client logo is missing
    logoAlt: "Hair Colour Try-On",
    title: "Live Hair Colour Try-On",  // <title> suffix: "<name> — <title>"
    description: "Try on hair colours live using your camera. Capture a photo or a 30-second video, saved to your device.",
    website: "",                       // printer test-page QR target
    footer: "",                        // card footer line (blank = name · companyShort)
    storagePrefix: "tryon",            // localStorage/sessionStorage key prefix (per client)
    filePrefix: "tryon",               // download file names: <filePrefix>-analysis-…jpg
    sourceTag: "tryon",                // `source` on CRM lead webhooks
    colors: {
      accent: "#5b5fc7", accent2: "#c0679b",
      bg: "#0e0f14", bg2: "#15161d", panel: "rgba(21, 22, 30, 0.84)",
      bgGlow: "#1b1d2e", okText: "#c3c7ff", muted: "#a99fb8", text: "#f5f0f7",
      themeColor: "#0e0f14", highlight: "rgba(232,206,120,0.96)",
    },
    // Copy. {brand} {brandShort} {company} {companyShort} {shade} are filled in.
    copy: {
      lead: {
        en: "See {brand} shades on your own hair in real time. Pick a colour, then capture a photo or a 30-second video — everything is saved straight to your device. Nothing is uploaded.",
        tl: "Tingnan ang mga {brand} shade sa sarili mong buhok nang live. Pumili ng kulay, tapos kumuha ng larawan o 30-segundong video — direktang naka-save sa iyong device. Walang ina-upload.",
        ceb: "Tan-awa ang mga {brand} shade sa imong kaugalingong buhok nga live. Pagpili og kolor, dayon pagkuha og litrato o 30-segundos nga video — direkta nga ma-save sa imong device. Walay gi-upload.",
      },
      closest: { en: "Closest {brand}", tl: "Pinakamalapit na {brand}", ceb: "Pinakaduol nga {brand}" },
      trademark: "",                                   // e.g. "X is a trademark of its respective owner."
      promoPopup: "Tap the screen, and try on our colours!",
      attractSub: "Live virtual hair colour · {brand}",
      swatchesLabel: "{brand} shades",
      applyStep: "Section hair into four. Apply the colour root-to-tip, saturating every strand.",
      prelighten: "a lightening crème",                // "pre-lighten with <this> to a pale, even base"
      refreshTip: "Refresh every 4–6 weeks with the matching shade — it tops up tone as you wash.",
      colourStep: "Colour with {shade}.",              // game-plan step heading (HTML-escaped)
      kitShade: "{shade}",                             // the shade's line in the kit list
      kitTitle: "Your kit for this look",
      careTitle: "How to care for it",
      leadsLead: "Leave your email to receive your results card and offers.",
      shareTitle: "My Hair Colour Analysis",
      shareText: "My personalized hair colour analysis ✨",
      cardFooterNote: "Patch-test first · Refresh every 4–6 weeks · Bleach gradually with a bond-builder. Digital estimate — not a diagnosis.",
      reportFooterNote: "Apply per pack & patch-test first · Refresh every 4–6 weeks with the matching shade. Digital estimate from your photo — not a professional diagnosis.",
      levelModel: "a shampoo-in is a one-application deposit colour", // super-admin help text
    },
  };

  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  function merge(a, b) {
    const out = Array.isArray(a) ? a.slice() : Object.assign({}, a);
    if (!isObj(b)) return out;
    Object.keys(b).forEach((k) => { out[k] = isObj(a && a[k]) && isObj(b[k]) ? merge(a[k], b[k]) : b[k]; });
    return out;
  }

  const baked = window.TRYON_DEFAULT_CONFIG || {};
  const BAKED_BRAND = merge(DEFAULTS, baked.brand || {});
  // Storage namespace comes from the BAKED brand only (never from a saved override:
  // the override itself lives under this prefix).
  const PREFIX = BAKED_BRAND.storagePrefix || "tryon";
  const key = (name) => PREFIX + name;

  // Brand for a resolved config: baked brand, then any brand block in a saved
  // override (older overrides have none and simply inherit the baked brand).
  function resolve(cfg) { return merge(BAKED_BRAND, (cfg && cfg.brand) || {}); }

  function fill(s, b, extra) {
    b = b || BAKED_BRAND;
    if (s == null) return "";
    const map = Object.assign({
      brand: b.name, brandShort: b.shortName, company: b.company, companyShort: b.companyShort,
    }, extra || {});
    return String(s).replace(/\{(brand|brandShort|company|companyShort|shade)\}/g, (m, k) => (map[k] != null ? map[k] : m));
  }
  // Per-language copy: copy[k] may be a string or { en, tl, ceb }.
  function copy(k, lang, b, extra) {
    b = b || BAKED_BRAND;
    let v = (b.copy || {})[k];
    if (isObj(v)) v = v[lang] || v.en || "";
    return fill(v, b, extra);
  }
  function footer(b) {
    b = b || BAKED_BRAND;
    return b.footer ? fill(b.footer, b) : [b.name, b.companyShort].filter(Boolean).join(" · ");
  }
  const hexRgb = (h) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(h || "").trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(", ");
  };
  // CSS custom properties for the theme (also written to client.theme.css by the build).
  function cssVars(b) {
    const c = (b || BAKED_BRAND).colors || {};
    const v = {
      "--accent": c.accent, "--accent-2": c.accent2, "--bg": c.bg, "--bg-2": c.bg2, "--panel": c.panel,
      "--bg-glow": c.bgGlow, "--ok-text": c.okText, "--muted": c.muted, "--text": c.text,
      "--accent-rgb": hexRgb(c.accent), "--accent-2-rgb": hexRgb(c.accent2),
    };
    Object.keys(v).forEach((k) => { if (!v[k]) delete v[k]; });
    return v;
  }

  // Fill brand hooks in the page:
  //   data-brand-text="<copy key | template>"  → textContent
  //   data-brand-alt / data-brand-aria          → alt / aria-label
  //   data-brand-logo                           → src (with fallback)
  //   data-brand-title="<page name>"  on <html> → document.title
  function applyDom(b, lang) {
    b = b || BAKED_BRAND;
    const doc = document;
    const tpl = (s) => (b.copy && s in b.copy ? copy(s, lang, b) : fill(s, b));
    doc.querySelectorAll("[data-brand-text]").forEach((el) => {
      const s = tpl(el.getAttribute("data-brand-text"));
      el.textContent = s;
      if (el.hasAttribute("data-brand-hide-empty")) el.hidden = !s;
    });
    doc.querySelectorAll("[data-brand-alt]").forEach((el) => el.setAttribute("alt", tpl(el.getAttribute("data-brand-alt"))));
    doc.querySelectorAll("[data-brand-aria]").forEach((el) => el.setAttribute("aria-label", tpl(el.getAttribute("data-brand-aria"))));
    doc.querySelectorAll("[data-brand-placeholder]").forEach((el) => el.setAttribute("placeholder", tpl(el.getAttribute("data-brand-placeholder"))));
    // <img data-brand-logo="full|short">: alt = logoAlt (full) or the brand name.
    doc.querySelectorAll("img[data-brand-logo]").forEach((img) => {
      const fb = b.logoFallback || DEFAULTS.logoFallback;
      img.onerror = function () { this.onerror = null; this.src = fb; };
      if (img.getAttribute("src") !== b.logo) img.src = b.logo || fb;
      img.alt = img.getAttribute("data-brand-logo") === "short" ? b.name : (b.logoAlt || b.name);
    });
    // <title data-brand-title="Page name"> → "<brand> — Page name" ("" = brand.title).
    const tt = doc.querySelector("title[data-brand-title]");
    if (tt) {
      const page = tt.getAttribute("data-brand-title");
      doc.title = b.name + " — " + (page || b.title);
      const md = doc.querySelector('meta[name="description"]');
      if (md && !page) md.setAttribute("content", fill(b.description, b));
    }
    const tc = doc.querySelector('meta[name="theme-color"]');
    if (tc && b.colors && b.colors.themeColor) tc.setAttribute("content", b.colors.themeColor);
    const vars = cssVars(b), st = doc.documentElement.style;
    Object.keys(vars).forEach((k) => st.setProperty(k, vars[k]));
  }

  window.TryOnBrand = { DEFAULTS, merge, resolve, fill, copy, footer, cssVars, hexRgb, applyDom, key, prefix: PREFIX, baked: BAKED_BRAND };
  // brand.js is loaded at the end of <body>, so the markup above already exists:
  // brand it now, before first paint. (index.html re-applies per language.)
  applyDom(BAKED_BRAND, "en");
})();
