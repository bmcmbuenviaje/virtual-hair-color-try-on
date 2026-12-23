/* ============================================================
   Deployment configuration — NEUTRAL DEFAULTS (white-label)
   ------------------------------------------------------------
   Every client build starts from these defaults. A client's own
   settings (brand, shades, links, privacy, admin auth) live in
   clients/<client>/config.js, which the build copies to
   client.config.js; it patches this object via TryOnConfig.apply().
   The Admin Console edits a copy and can save it to the device
   (localStorage) or export a replacement client.config.js.
   Nothing in this file may name a client — `npm run lint` checks.
   ============================================================ */
window.TRYON_DEFAULT_CONFIG = {
  // Package label (shown in the admin console only).
  tier: "All-in",

  // Build/version tag — reported per kiosk to the fleet view so you can spot
  // devices running an old build. Bump when you ship an update.
  build: "2026.09.05",

  // Brand (white-label). See brand.js → DEFAULTS for every field; a client sets
  // its own in clients/<client>/config.js. Empty here = neutral defaults.
  brand: {},

  // Admin / Super Admin sign-in (see auth.js).
  //   mode "pocketbase" — HOSTED builds: staff sign in against the client's
  //       PocketBase (config.backend.url), auth collection `collection`, whose
  //       records carry role "admin" | "superadmin". No credential is shipped.
  //   mode "kiosk"      — LOCAL KIOSK MODE: an offline device gate checked in the
  //       browser against salted SHA-256 hashes in kioskCredentials (set per
  //       device in config.local.js, or by a kiosk build). Clearly labelled on the
  //       sign-in screen; never use it for an internet-facing site.
  auth: { mode: "pocketbase", collection: "staff" },
  // Kiosk-mode credentials only: { admin: {username, salt, passHash}, superAdmin: {...} }.
  // Hosted builds strip this (scripts/build.mjs --target hosted).
  kioskCredentials: null,

  // This deployment's location tag — every try-on is recorded against it.
  // type: "store" | "event" | "web". Set per store/event via the Analytics page.
  location: { id: "unassigned", name: "Unassigned deployment", type: "web" },

  // What the CLIENT-level admin console may show/do (Super Admin controls this).
  // Note: package tier & feature switches are Super-Admin-only and never shown here.
  clientAdmin: {
    showShades: true,     // colour manager
    showExport: true,     // export/import a build
    showAnalytics: true,  // link to the usage analytics dashboard
    readOnly: false,      // view-only (client can see but not save changes)
  },

  // Cap the number of visible colours (null = no cap). Basic tier = 5.
  maxShades: null,

  // The try-on slider models the hair's LIGHTNESS/level — how a shade reads on a
  // dark base (0 = your natural dark hair) vs after lightening applications
  // (1→5 ≈ Level 6→10, via lightening applications). This is where the
  // slider STARTS for each guest (they can still slide it). 0 = show on their real
  // dark base (most accurate); raise it to preview lighter/ash/nude looks.
  defaultLevel: 0,

  // Overall AR colour opacity (0–1). How strongly the shade is deposited over the
  // real hair. Lower = subtler / more natural (a light, believable tint that keeps
  // the hair's own texture); ~0.25–0.35 reads rich but still natural. Editable live
  // in Admin (Colours → "Colour intensity") and Super Admin (Try-on defaults).
  colorStrength: 0.30,

  // Feature switches. CONTROLLED BY SUPER ADMIN ONLY (superadmin.html).
  features: {
    photo: true,       // take photo
    video: true,       // record 30s video
    upload: true,      // upload a selfie
    split: true,       // before/after split
    grid: true,        // compare-all grid
    brighten: true,    // brighten (pre-lightened) toggle
    analysis: true,    // hair & skin analysis + recommendations
    statement: true,   // statement/bold colour section (within analysis)
    gameplan: true,    // "how to get your colour" consultant plan + product kit (analysis & card)
    vibe: true,        // vibe filter (natural/bold/low-maintenance)
    ratePicks: true,   // rate-your-own-picks evaluator
    cards: true,       // save/share social cards
    print: true,       // print A5 analysis (connected printer)
    watermark: false,  // stamp the brand wordmark on captures
    qr: true,          // QR-to-phone handoff
    promo: true,       // shade-of-the-week promo banner
    coupon: false,     // voucher/coupon block on the A5 report
    leads: false,      // opt-in lead capture (consent only)
    heatmap: true,     // time-of-day / dwell tracking
    getlook: true,     // "get this look" — match a shade from an inspo photo
    multilang: true,   // Tagalog / English toggle
    offline: true,     // offline PWA cache
    attract: false,    // kiosk attract / idle camera-mirror teaser
    commerce: true,    // "shop the look" ecommerce product card (PAID add-on)
    camguide: true,    // camera fit guidance (positioning oval + low-light hint)
    handoff: false,    // "send to my phone" — offline transfer of captures to a guest's phone via an on-site box
    twotone: false,    // OPT-IN dip-dye preview: gentle darker roots → lighter ends (off = the natural, even colour)
    bigtap: false,     // large-tap kiosk theme — bigger buttons/text for standing-height touchscreens
    voice: false,      // spoken prompts (welcome + result) via the device's speech synthesis
  },

  // Shade-of-the-week promo banner (Super Admin sets; shows on the start screen).
  promo: {
    enabled: false,
    shadeId: "",          // featured shade id (optional)
    title: "Shade of the Week",
    message: "",
    image: "",            // uploaded poster as a data: URL (optional, overrides card)
    // A/B test: when ab.enabled, each session is randomly shown variant A (the
    // fields above) or B (below); conversions are tallied per variant in Super Admin.
    ab: { enabled: false, title: "", message: "", shadeId: "", image: "" },
    // Show the promo as a tappable full-screen POPUP (with the CTA below) on the
    // start screen, instead of only the inline banner.
    popup: false,
    popupText: "", // blank = brand.copy.promoPopup
    // Extra campaigns to rotate through (beyond variant A above and B in `ab`).
    campaigns: [],
    // Auto-rotate the banner + popup through all variants/campaigns every N seconds
    // (0 = off). While rotating, conversions are attributed to the shown variant.
    rotateSec: 0,
  },

  // Coupon on the A5 report.
  //   source "generated" — print a unique per-session code LOC3-CAMPAIGN-XXX
  //     (3-letter location code + campaign shortcode + 3 random); `code` is the
  //     fallback when unique:false.
  //   source "pool" — claim a code from the uploaded voucher pool on the server
  //     (client-supplied codes, each used once across all kiosks). Falls back to a
  //     generated code if the pool is empty or the server is unreachable.
  //   `campaign` also filters which pool codes are claimed.
  coupon: { enabled: false, code: "", label: "In-store offer", terms: "", campaign: "", unique: true, source: "generated" },

  // Printer / output routing (gated by features.print). A browser cannot detect a
  // printer's colour capability, so STAFF declare the connected printer type here;
  // it changes what the analysis printout contains and how it is sent.
  //   mode "color"   — full A5 report WITH the guest photo (inkjet / colour laser).
  //   mode "bw"      — the SAME A5 report but the photo is dropped (mono laser —
  //                    grey photos look muddy and waste toner).
  //   mode "thermal" — a compact ESC/POS receipt (no photo) sent straight to a
  //                    USB / Bluetooth receipt printer; ideal for small event kiosks.
  // Colour & B&W print through the DEVICE's own print dialog (window.print), which
  // reaches AirPrint (iOS), Mopria (Android) and Windows printers over USB/Wi-Fi.
  // Thermal talks to the printer directly via Web Bluetooth or WebUSB — supported in
  // Chrome/Edge on Windows & Android (not iOS Safari). Staff pair it once via the
  // "Test print" button in Admin; the grant is remembered for this kiosk.
  print: {
    mode: "color",           // "color" | "bw" | "thermal"
    transport: "bluetooth",  // thermal only: "bluetooth" | "usb"
    widthMm: 58,             // thermal only: 58 | 80 (paper width)
    qr: true,                // thermal: print a QR (the "send to my phone" box link if on, else the shade link)
    copies: 1,               // thermal: number of copies
    header: "",              // thermal top line (blank = this deployment's location name)
    footer: "",              // thermal bottom line (blank = brand.companyShort)
    paperRoll: 0,            // sheets/receipts per roll or ream (0 = off). When today's
                             // print count nears/hits this, staff get a "replace paper"
                             // nudge; Super Admin also sees prints-today per kiosk.
  },

  // A5 print report design (edited in the client admin when 'print' is enabled).
  printLayout: {
    title: "Personalized Hair Colour Analysis",
    accentFrom: "",       // blank = brand.colors.accent
    accentTo: "",         // blank = brand.colors.accent2
    footer: "",           // blank = brand.copy.reportFooterNote
    showBrighten: true,   // show the "make it brighter" panel
    showMatches: true,    // show the shade-strip (matches + bold picks)
  },

  // Opt-in lead capture (consent only — stored locally, exported as CSV by Super Admin).
  //   webhook — optional. A CRM / Zapier / Make "catch hook" URL the CLIENT owns.
  //   Each CONSENTED lead is POSTed there (offline-queued + retried) so leads flow
  //   straight into the client's mailing list / CRM. Blank = local + CSV only. The
  //   client is responsible for the destination and that their consent text covers it.
  leads: {
    enabled: false,
    requireEmail: true,
    consentText: "I agree to receive updates and offers.",
    webhook: "",
  },

  // Data privacy (PH Data Privacy Act, RA 10173). scripts/new-client.mjs makes the
  // notice, policy URL, controller (company / PIC) and DPO contact REQUIRED, and
  // scripts/build.mjs refuses to build without them. Shown on the lead form and in
  // the start-screen "Privacy" link; every consent is logged with a timestamp and
  // noticeVersion (Analytics.logConsent → <prefix>Consents, + PocketBase `consents`).
  privacy: {
    noticeText: "",      // the privacy notice shown to guests
    noticeVersion: "",   // bump (e.g. a date) whenever noticeText changes
    policyUrl: "",       // link to the client's full privacy policy
    controller: "",      // personal information controller (company / PIC name)
    dpo: { name: "", email: "", phone: "" }, // Data Protection Officer contact
    retentionDays: 365,  // auto-delete stored leads older than this (0 = keep forever)
  },

  // Live backend (optional). provider: "none" | "pocketbase" | "supabase".
  // When url is set, analytics + leads sync live; otherwise localStorage is used.
  backend: { provider: "none", url: "", note: "" },

  // "Scan to phone" QR. The QR encodes a location-tagged deep link so a scan on
  // a customer's phone attributes back to THIS kiosk's store, and can be counted.
  //   baseUrl     — the PUBLIC url the QR points to (phones can't reach a tailnet
  //                 address, so set this to your GitHub Pages URL). Blank = current origin.
  //   scanPingUrl — optional PUBLIC endpoint (Tailscale Funnel) that logs a real
  //                 scan to the central server. Blank = scans counted on-phone only.
  //   includeShade— also encode the featured promo shade so the phone opens on it.
  qr: {
    baseUrl: "",
    scanPingUrl: "",
    includeShade: true,
  },

  // Kiosk attract / idle "mirror" teaser: after idleMs of no interaction on the start
  // screen, auto-start the live camera with a shade applied + a tap-to-start overlay
  // (only if camera permission is already granted, so it never surprise-prompts).
  // Turned on/off by features.attract (Super Admin); these are just the tuning params:
  // idle delay, teaser shade (blank = first shade), and the call-to-action text.
  //   usePromo: on idle, pop up the promo campaign (no camera) instead of the
  //     live camera-mirror — great for a storefront attract loop.
  attract: { idleMs: 45000, shadeId: "", cta: "Tap to try your color", usePromo: false },

  // "Shop the look" ecommerce card (PAID; gated by features.commerce). When on and a
  // shade has a buyUrl, a product card appears at the bottom of the camera frame with
  // the product image, name (= shade name), price, an Add-to-Cart button and a QR to
  // buy on the customer's phone. Per-SKU links/images/prices live on each shade
  // (buyUrl / buyImg / buyPrice), edited in Admin and Super Admin.
  //   Shopee/Lazada: enter image + price manually (their pages can't be auto-read).
  //   Shopify: "Auto-fill" pulls image + price from the product URL.
  //   checkout: "product" (open the product page) | "cart" (Shopify add-to-cart)
  //     | "discount" (Shopify add-to-cart with the session coupon/voucher applied).
  commerce: { currency: "₱", buttonLabel: "Add to Cart", showQr: true, checkout: "product" },

  // "Send to my phone" — OFFLINE media handoff (gated by features.handoff). Lets a
  // guest pull their try-on photos/videos onto their own phone with NO internet, via
  // a small on-site box. See handoff-box/SETUP.md for the two deployment tiers:
  //   Tier 2 (tablets / Android-TV kiosks): a GL.iNet router runs the box; the guest
  //     joins its Wi-Fi and scans a QR. Set url to the box's trusted HTTPS name.
  //   Tier 0 (Windows mini-PC kiosk): the PC self-hosts the box on loopback; guests
  //     join the PC's Mobile Hotspot. Set url to http://localhost:8787 .
  //   url       — box base URL. Tier 2: "https://<name>.duckdns.org". Tier 0:
  //               "http://localhost:8787". Blank = feature off even if toggled on.
  //   wifiSsid / wifiPass — the box's Wi-Fi; shown to the guest and encoded as a
  //               scan-to-join QR so they don't type a password. Blank = no join QR.
  //   label     — the guest-facing button text.
  //   voucher   — when true (and the coupon feature is on), put this guest's UNIQUE
  //               per-session voucher on the gallery (claimed once per session from
  //               the pool, or a generated code); false = the static coupon.code.
  handoff: { url: "", wifiSsid: "", wifiPass: "", label: "Send to my phone", voucher: false },

  // "Add the whole kit to cart" (gated by features.commerce). The consultant game
  // plan recommends a kit (lightening crème, purple shampoo, the shade, a hair
  // mask); this lets a guest add ALL of it at once via a QR to their phone.
  // The item NAMES are also what the game plan copy says (`short` in summaries).
  //   bundleUrl — a single URL that already contains the whole kit (any platform —
  //               a Shopee/Lazada "bundle" listing or a pre-built cart). If set, used as-is.
  //   items     — the staple SKUs (besides the shade, which uses its own buyUrl/buyVariant).
  //               For Shopify, set `variant` (numeric id) so a multi-item cart permalink
  //               (/cart/v1:1,v2:1,…) can be built; otherwise just `url` (single-item fallback).
  kit: {
    bundleUrl: "",
    items: [
      { key: "lighten", name: "Hair Lightening Crème", url: "", variant: "" },
      { key: "purple", name: "Purple Shampoo & Conditioner", url: "", variant: "" },
      { key: "argan", name: "Hair Mask & Serum", short: "a hair mask", url: "", variant: "" },
    ],
  },

  // Language. codes: "en" | "tl" | "ceb" (Cebuano/Bisaya). The in-app button cycles
  // through `enabled`. (Cebuano strings are machine-assisted — review before rollout.)
  lang: { default: "en", enabled: ["en", "tl", "ceb"] },

  // The full colour catalog. `hidden: true` keeps a shade out of the app
  // without deleting it. Order here is the order shown in the app.
  // Shade that is selected when the camera starts (blank = first shade).
  startShade: "dark-brown",

  shades: [
    { id: "natural-black", name: "Natural Black", hex: "#1A1A1A", collection: "Classic", tone: "neutral", statement: false, hidden: false },
    { id: "dark-brown", name: "Dark Brown", hex: "#3D2314", collection: "Classic", tone: "warm", statement: false, hidden: false },
    { id: "medium-brown", name: "Medium Brown", hex: "#5C3A21", collection: "Classic", tone: "warm", statement: false, hidden: false },
    { id: "light-brown", name: "Light Brown", hex: "#8B5A2B", collection: "Classic", tone: "warm", statement: false, hidden: false },
    { id: "chestnut", name: "Chestnut", hex: "#7B3F00", collection: "Classic", tone: "warm", statement: true, hidden: false },
    { id: "burgundy", name: "Burgundy", hex: "#800020", collection: "Bold", tone: "cool", statement: true, hidden: false },
    { id: "cherry-red", name: "Cherry Red", hex: "#9B111E", collection: "Bold", tone: "warm", statement: true, hidden: false },
    { id: "ash-gray", name: "Ash Gray", hex: "#B2BEB5", collection: "Ash", tone: "cool", statement: false, hidden: false },
    { id: "ash-pink", name: "Ash Pink", hex: "#F2A2B1", collection: "Ash", tone: "cool", statement: true, hidden: false },
    { id: "ash-purple", name: "Ash Purple", hex: "#7851A9", collection: "Ash", tone: "cool", statement: true, hidden: false },
    { id: "honey-blonde", name: "Honey Blonde", hex: "#E3C08D", collection: "Blonde", tone: "warm", statement: false, hidden: false },
  ],
};

// Apply a client / device patch: objects merge deeply, arrays (shades, kit.items,
// campaigns…) are replaced whole. Used by client.config.js and config.local.js.
window.TryOnConfig = {
  apply: function (patch) {
    var isObj = function (v) { return v && typeof v === "object" && !Array.isArray(v); };
    (function merge(a, b) {
      Object.keys(b || {}).forEach(function (k) {
        if (isObj(a[k]) && isObj(b[k])) merge(a[k], b[k]); else a[k] = b[k];
      });
    })(window.TRYON_DEFAULT_CONFIG, patch);
    return window.TRYON_DEFAULT_CONFIG;
  },
};
