/* ============================================================
   Client: iColor Plus (Great Lengths Philippines) — SAMPLE CLIENT
   ------------------------------------------------------------
   Everything that makes this build "iColor" lives here; the app code
   and config.default.js stay neutral. Patched over the neutral
   defaults by TryOnConfig.apply(). Build:
     node scripts/build.mjs icolor-plus --target kiosk|hosted
   Regenerate the repo-root copy that GitHub Pages serves with:
     node scripts/build.mjs icolor-plus --root
   ============================================================ */
TryOnConfig.apply({
  // Kiosks keep their own config.local.js, which may still say
  // window.ICOLOR_DEFAULT_CONFIG: the build emits that old name as an alias.
  compat: { globalName: "ICOLOR_DEFAULT_CONFIG" },

  tier: "All-in",
  build: "2026.09.05",

  brand: {
    name: "iColor Plus",
    shortName: "iColor",
    company: "Great Lengths Philippines",
    companyShort: "Great Lengths PH",
    productType: "Shampoo-In Hair Colour",
    wordmark: { main: "iColor", script: "plus", tagline: "SHAMPOO-IN HAIR COLOR" },
    // Kiosks may drop a raster logo at assets/logo.png; the build ships logo.svg.
    logo: "assets/logo.png",
    logoFallback: "assets/brand/logo.svg",
    logoAlt: "iColor Plus — Shampoo-In Hair Color",
    title: "Live Hair Color Try-On",
    description: "Try on iColor Plus hair colors live using your camera. Capture a photo or a 30-second video, saved to your device.",
    website: "https://greatlengths.ph",
    footer: "iColor Plus · Great Lengths PH",
    storagePrefix: "icolor",   // keeps every existing kiosk's saved settings + analytics
    filePrefix: "icolorplus",
    sourceTag: "icolor-plus",
    manifest: {
      name: "iColor Plus — Hair Colour Try-On",
      short_name: "iColor Plus",
      description: "Live AR hair-colour try-on for iColor Plus by Great Lengths.",
    },
    colors: {
      accent: "#5f7d2e", accent2: "#b8942f",
      bg: "#0d0f0a", bg2: "#151810", panel: "rgba(21, 24, 16, 0.84)",
      bgGlow: "#1a2610", okText: "#c7e08a", muted: "#a99fb8", text: "#f5f0f7",
      themeColor: "#0e0b14", highlight: "rgba(232,206,120,0.96)",
    },
    copy: {
      trademark: "iColor Plus is a trademark of its respective owner.",
      promoPopup: "Tap the screen, and try-on our iColor products!",
      swatchesLabel: "iColor Plus shades",
      applyStep: "Section hair into four. Apply the iColor Plus shampoo-in colour root-to-tip, saturating every strand.",
      prelighten: "LoveColor Lightening Crème (or Vanilla Blonde prep)",
      refreshTip: "Refresh every 4–6 weeks with the matching iColor Plus shampoo-in shade — it tops up tone as you wash.",
      colourStep: "Colour with iColor Plus {shade} Shampoo-In.",
      kitShade: "iColor Plus {shade}",
      kitTitle: "Your iColor kit for this look",
      careTitle: "How to care for it — with iColor Plus",
      leadsLead: "Leave your email to receive your iColor Plus card and offers.",
      shareTitle: "My iColor Plus Hair Analysis",
      shareText: "My personalized iColor Plus hair colour analysis ✨",
      cardFooterNote: "Patch-test first · Refresh every 4–6 weeks with iColor Plus · Bleach gradually with a bond-builder. Digital estimate — not a diagnosis.",
      reportFooterNote: "Apply per pack & patch-test first · Refresh every 4–6 weeks with the matching iColor Plus shampoo-in shade. Digital estimate from your photo — not a professional diagnosis.",
      levelModel: "iColor is a one-application deposit colour",
    },
  },

  // This build is served from GitHub Pages AND synced onto store kiosks, which
  // still use the local device gate. Hosted builds of this client must switch to
  // PocketBase sign-in (build.mjs --target hosted strips kioskCredentials).
  auth: { mode: "kiosk", collection: "staff" },
  kioskCredentials: {
    admin: { username: "conrad", salt: "icp-admin-2f9a", passHash: "e6f297aa41b94e91d47e5c220a38c7676fdb65e3b0bb5c4a4e84a5c2e5ca0a56" },
    superAdmin: { username: "conrad", salt: "icp-super-8c3d", passHash: "f5f5da86a0f623da734a67192c64372f61eedaa8b21b364374702741087bdcde" },
  },

  promo: {
    enabled: true,
    shadeId: "burgundy",
    title: "Shade of the Week",
    message: "Burgundy — 20% off in-store this week.",
    ab: { enabled: true, title: "New Arrival", message: "Wild Cherry — bold & glossy.", shadeId: "wild-cherry", image: "" },
    popupText: "Tap the screen, and try-on our iColor products!",
    campaigns: [{ title: "Pastel Season", message: "Ash Pink — soft & trendy.", shadeId: "ash-pink", image: "" }],
    rotateSec: 5,
  },

  print: { footer: "Great Lengths PH" },
  printLayout: {
    accentFrom: "#5f7d2e",
    accentTo: "#b8942f",
    footer: "iColor Plus · Shampoo-In Hair Colour · Great Lengths Philippines. Digital estimate from your photo, not a professional diagnosis. Always patch-test.",
  },
  leads: { consentText: "I agree to receive iColor Plus updates and offers from Great Lengths." },

  // RA 10173: TODO(Conrad) — fill from Great Lengths' own privacy policy before
  // any hosted build (build.mjs refuses without these; the --root/--draft build
  // that GitHub Pages serves is allowed while the lead form stays OFF).
  privacy: {
    noticeText: "",
    noticeVersion: "",
    policyUrl: "",
    controller: "Great Lengths Philippines",
    dpo: { name: "", email: "", phone: "" },
  },

  qr: {
    baseUrl: "https://bmcmbuenviaje.github.io/virtual-hair-color-try-on/",
    scanPingUrl: "https://desktop-s8s5jql.tail38606b.ts.net:8443/scanping",
  },

  kit: {
    items: [
      { key: "lighten", name: "LoveColor Hair Lightening Crème", url: "", variant: "" },
      { key: "purple", name: "LoveColor Purple Shampoo & Conditioner", url: "", variant: "" },
      { key: "argan", name: "Argan Beauty Hair Mask & Serum", short: "Argan Beauty", url: "", variant: "" },
    ],
  },

  startShade: "dark-brown",
  shades: [
    { id: "natural-black", name: "Natural Black", hex: "#1A1A1A", collection: "Flagship", tone: "neutral", statement: false, hidden: false, buyUrl: "https://shopee.ph/search?keyword=iColor%20Plus%20Natural%20Black", buyPrice: "299", buyAvail: true },
    { id: "dark-brown", name: "Dark Brown", hex: "#3D2314", collection: "Flagship", tone: "warm", statement: false, hidden: false },
    { id: "medium-brown", name: "Medium Brown", hex: "#5C3A21", collection: "Flagship", tone: "warm", statement: false, hidden: false },
    { id: "light-brown", name: "Light Brown", hex: "#8B5A2B", collection: "Flagship", tone: "warm", statement: false, hidden: false },
    { id: "chestnut-brown", name: "Chestnut Brown", hex: "#7B3F00", collection: "Flagship", tone: "warm", statement: true, hidden: false },
    { id: "burgundy", name: "Burgundy", hex: "#800020", collection: "Flagship", tone: "cool", statement: true, hidden: false, buyUrl: "https://shopee.ph/search?keyword=iColor%20Plus%20Burgundy", buyPrice: "349", buyAvail: true },
    { id: "wild-cherry", name: "Wild Cherry", hex: "#9B111E", collection: "Flagship", tone: "warm", statement: true, hidden: false, buyUrl: "https://shopee.ph/search?keyword=iColor%20Plus%20Wild%20Cherry", buyPrice: "349", buyAvail: true },
    { id: "triple-color-changer", name: "Triple Color Changer", hex: "#A67B5B", collection: "Flagship", tone: "warm", statement: false, hidden: false },
    { id: "ash-gray", name: "Ash Gray", hex: "#B2BEB5", collection: "Ash & Crème", tone: "cool", statement: false, hidden: false },
    { id: "ash-pink", name: "Ash Pink", hex: "#F2A2B1", collection: "Ash & Crème", tone: "cool", statement: true, hidden: false, buyUrl: "https://shopee.ph/search?keyword=iColor%20Plus%20Ash%20Pink", buyPrice: "379", buyAvail: true },
    { id: "ash-purple", name: "Ash Purple", hex: "#7851A9", collection: "Ash & Crème", tone: "cool", statement: true, hidden: false },
    { id: "ash-blue", name: "Ash Blue", hex: "#4A6B82", collection: "Ash & Crème", tone: "cool", statement: true, hidden: false },
    { id: "mahogany", name: "Mahogany", hex: "#4A2511", collection: "Ash & Crème", tone: "warm", statement: true, hidden: false },
    { id: "mens-natural-black", name: "Men's Natural Black", hex: "#111111", collection: "For Men", tone: "neutral", statement: false, hidden: false },
    { id: "mens-dark-brown", name: "Men's Dark Brown", hex: "#2B1810", collection: "For Men", tone: "warm", statement: false, hidden: false },
    { id: "timeless-natural-black", name: "Timeless Natural Black", hex: "#1F1F1F", collection: "Timeless", tone: "neutral", statement: false, hidden: false },
    { id: "timeless-natural-brown", name: "Timeless Natural Brown", hex: "#4A3319", collection: "Timeless", tone: "neutral", statement: false, hidden: false },
    { id: "timeless-nude-beige", name: "Timeless Nude Beige", hex: "#D1B89D", collection: "Timeless", tone: "warm", statement: false, hidden: false },
    { id: "timeless-nude-ash", name: "Timeless Nude Ash", hex: "#A09386", collection: "Timeless", tone: "cool", statement: false, hidden: false },
    { id: "brown-black", name: "Brown Black", hex: "#281E15", collection: "Collab", tone: "neutral", statement: false, hidden: false },
    { id: "vanilla-blonde", name: "Vanilla Blonde", hex: "#F3E5AB", collection: "Blonde Prep", tone: "warm", statement: false, hidden: false },
  ],

});
