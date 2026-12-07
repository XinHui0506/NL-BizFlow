/**
 * Website Builder data model + local persistence.
 *
 * TEMPORARY PERSISTENCE: configurations are stored in the browser's
 * localStorage under one key per business (`nlbizflow.website.{businessId}`),
 * with separate draft and published slots. Nothing is written to Firestore —
 * the current security rules only allow businesses/{uid} and deny every other
 * path, so a real per-business website collection (and its rules) is a later
 * task. The per-business key guarantees one business's website can never
 * affect another's.
 */

export type TemplateId = "modern" | "elegant" | "classic";

export type SectionKey =
  | "hero"
  | "about"
  | "services"
  | "gallery"
  | "testimonials"
  | "faq"
  | "contact"
  | "hours"
  | "social"
  | "map";

export const SECTION_LABELS: Record<SectionKey, string> = {
  hero: "Hero Banner",
  about: "About Us",
  services: "Services & Products",
  gallery: "Gallery",
  testimonials: "Testimonials",
  faq: "FAQ",
  contact: "Contact Information",
  hours: "Business Hours",
  social: "Social Media",
  map: "Location Map",
};

export const SECTION_ORDER: SectionKey[] = [
  "hero",
  "about",
  "services",
  "gallery",
  "testimonials",
  "faq",
  "contact",
  "hours",
  "social",
  "map",
];

export type ColorId = "amber" | "emerald" | "blue" | "rose" | "slate";

export const THEME_COLORS: Record<
  ColorId,
  { label: string; primary: string; dark: string; soft: string }
> = {
  amber: { label: "Golden Amber", primary: "#f5b82e", dark: "#62451f", soft: "#fff9e8" },
  emerald: { label: "Fresh Emerald", primary: "#10b981", dark: "#064e3b", soft: "#ecfdf5" },
  blue: { label: "Trust Blue", primary: "#3b82f6", dark: "#1e3a8a", soft: "#eff6ff" },
  rose: { label: "Warm Rose", primary: "#f43f5e", dark: "#881337", soft: "#fff1f2" },
  slate: { label: "Neutral Slate", primary: "#64748b", dark: "#0f172a", soft: "#f8fafc" },
};

export type FontId = "sans" | "serif" | "rounded";

export const THEME_FONTS: Record<FontId, { label: string; stack: string }> = {
  sans: {
    label: "Modern Sans",
    stack:
      'var(--font-geist-sans), ui-sans-serif, system-ui, -apple-system, "Segoe UI", Arial, sans-serif',
  },
  serif: {
    label: "Classic Serif",
    stack:
      'Georgia, Cambria, "Times New Roman", ui-serif, serif',
  },
  rounded: {
    label: "Friendly Rounded",
    stack:
      '"Trebuchet MS", "Segoe UI", ui-rounded, var(--font-geist-sans), sans-serif',
  },
};

export type Service = {
  id: string;
  name: string;
  description: string;
  price: string;
  /**
   * Product image. Either a URL or a data: URL produced by the editor's
   * local upload. Data URLs live only in this browser's localStorage (see
   * the persistence note at the top of this file) — they are NOT permanently
   * saved anywhere.
   */
  imageUrl?: string;
};

export type FaqItem = { id: string; question: string; answer: string };
export type Testimonial = { id: string; name: string; text: string };
export type HoursEntry = { id: string; days: string; time: string };

export type WebsiteContent = {
  businessName: string;
  tagline: string;
  /**
   * Business logo. A data: URL produced by the editor's local upload,
   * resized to max 240px on the long edge (~20-60KB as JPEG/PNG) to stay
   * well within Firestore's 1MB document limit. Lives only where the
   * config is stored (Firestore draft/published documents).
   */
  logoUrl?: string;
  heroHeadline: string;
  heroSubtext: string;
  aboutText: string;
  phone: string;
  email: string;
  address: string;
  whatsapp: string;
  instagram: string;
  facebook: string;
  mapUrl: string;
  heroImageUrl: string;
  galleryImageUrls: string[];
  services: Service[];
  faq: FaqItem[];
  testimonials: Testimonial[];
  hours: HoursEntry[];
};

export type WebsiteConfig = {
  businessId: string;
  template: TemplateId;
  color: ColorId;
  font: FontId;
  sections: Record<SectionKey, boolean>;
  content: WebsiteContent;
  updatedAt: string;
};

export type StoredWebsite = {
  draft: WebsiteConfig | null;
  published: WebsiteConfig | null;
  publishedAt: string | null;
};

export type WebsiteStatus = "none" | "draft" | "published";

/* ------------------------------------------------------------------ */
/* Defaults                                                            */
/* ------------------------------------------------------------------ */

function defaultSections(template: TemplateId): Record<SectionKey, boolean> {
  // Sensible per-template defaults: the simple Modern Service template hides
  // the heavier sections by default; the premium Elegant Studio shows more.
  const base: Record<SectionKey, boolean> = {
    hero: true,
    about: true,
    services: true,
    gallery: false,
    testimonials: false,
    faq: false,
    contact: true,
    hours: false,
    social: false,
    map: false,
  };
  if (template === "elegant") {
    base.gallery = true;
    base.testimonials = true;
    base.social = true;
  }
  if (template === "classic") {
    base.hours = true;
    base.map = true;
    base.testimonials = true;
  }
  return base;
}

function defaultContent(businessName: string): WebsiteContent {
  return {
    businessName: businessName || "My Business",
    tagline: "Quality service you can trust",
    logoUrl: "",
    heroHeadline: `Welcome to ${businessName || "Our Business"}`,
    heroSubtext:
      "We proudly serve our customers with friendly, professional service. Reach out today — we would love to help.",
    aboutText:
      "Our story began with a simple goal: to provide the best possible service for our community. Today we continue to put our customers first in everything we do.",
    phone: "",
    email: "",
    address: "",
    whatsapp: "",
    instagram: "",
    facebook: "",
    mapUrl: "",
    heroImageUrl: "https://picsum.photos/seed/nlbizflow-hero/1200/700",
    galleryImageUrls: [
      "https://picsum.photos/seed/nlbizflow-g1/600/450",
      "https://picsum.photos/seed/nlbizflow-g2/600/450",
      "https://picsum.photos/seed/nlbizflow-g3/600/450",
    ],
    services: [
      { id: "svc-1", name: "Basic Package", description: "Our essential service, done right.", price: "Rp 100.000", imageUrl: "" },
      { id: "svc-2", name: "Premium Package", description: "Everything in Basic, plus extra care and priority scheduling.", price: "Rp 250.000", imageUrl: "" },
    ],
    faq: [
      { id: "faq-1", question: "How do I make a booking?", answer: "Call or message us — we will confirm your appointment right away." },
    ],
    testimonials: [
      { id: "test-1", name: "Happy Customer", text: "Great service, friendly staff, and fair prices. Highly recommended!" },
    ],
    hours: [
      { id: "hrs-1", days: "Monday – Friday", time: "09:00 – 18:00" },
      { id: "hrs-2", days: "Saturday", time: "09:00 – 15:00" },
      { id: "hrs-3", days: "Sunday", time: "Closed" },
    ],
  };
}

export function createDefaultConfig(
  businessId: string,
  businessName: string,
  template: TemplateId = "modern",
): WebsiteConfig {
  return {
    businessId,
    template,
    color: "amber",
    font: template === "elegant" ? "serif" : "sans",
    sections: defaultSections(template),
    content: defaultContent(businessName),
    updatedAt: new Date().toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* Persistence (localStorage, per businessId)                          */
/* ------------------------------------------------------------------ */

const storageKey = (ownerUid: string, businessId: string) =>
  `nlbizflow.website.${ownerUid}.${businessId}`;

/**
 * Migrates an old shared key (`nlbizflow.website.{businessId}`) into the
 * owner-scoped key the first time the new code runs for this owner, so data
 * saved before the isolation fix is not silently lost.
 */
function migrateLegacyKey(ownerUid: string, businessId: string): void {
  if (typeof window === "undefined") return;
  const legacy = window.localStorage.getItem(
    `nlbizflow.website.${businessId}`,
  );
  const scoped = window.localStorage.getItem(
    storageKey(ownerUid, businessId),
  );
  if (legacy && !scoped) {
    window.localStorage.setItem(storageKey(ownerUid, businessId), legacy);
  }
}

function safeParse(raw: string | null): StoredWebsite | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredWebsite;
    if (typeof parsed !== "object" || parsed === null) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Loads the local (offline mirror) website data for one owner's business.
 * Keys are namespaced by owner UID — two accounts on the same browser can
 * never see each other's cached data. Falls back to an empty store when no
 * owner is given (e.g. public visitors without a session).
 */
export function loadWebsite(
  businessId: string,
  ownerUid?: string | null,
): StoredWebsite {
  if (typeof window === "undefined" || !ownerUid) {
    return { draft: null, published: null, publishedAt: null };
  }
  migrateLegacyKey(ownerUid, businessId);
  return safeParse(
    window.localStorage.getItem(storageKey(ownerUid, businessId)),
  ) ?? { draft: null, published: null, publishedAt: null };
}

function saveWebsite(ownerUid: string, businessId: string, store: StoredWebsite): void {
  window.localStorage.setItem(
    storageKey(ownerUid, businessId),
    JSON.stringify(store),
  );
}

/** Saves the working config as the draft. Never touches the published site. */
export function saveDraft(
  config: WebsiteConfig,
  ownerUid?: string | null,
): StoredWebsite {
  if (!ownerUid) return { draft: config, published: null, publishedAt: null };
  const store = loadWebsite(config.businessId, ownerUid);
  const next: StoredWebsite = {
    ...store,
    draft: { ...config, updatedAt: new Date().toISOString() },
  };
  saveWebsite(ownerUid, config.businessId, next);
  return next;
}

/**
 * Publishes: validates essentials, then copies the working config into the
 * published slot. The previous published site is replaced only after
 * validation passes, and the draft is kept in sync so future edits continue
 * from the published state.
 */
export function publishWebsite(
  config: WebsiteConfig,
  ownerUid?: string | null,
): { ok: true; store: StoredWebsite } | { ok: false; errors: string[] } {
  const errors = validateForPublish(config);
  if (errors.length > 0) return { ok: false, errors };

  const stamped: WebsiteConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  if (!ownerUid) {
    return { ok: true, store: { draft: stamped, published: stamped, publishedAt: new Date().toISOString() } };
  }
  const store = loadWebsite(config.businessId, ownerUid);
  const next: StoredWebsite = {
    draft: stamped,
    published: stamped,
    publishedAt: new Date().toISOString(),
  };
  saveWebsite(ownerUid, config.businessId, next);
  return { ok: true, store: next };
}

/** Removes the published site; the draft (if any) is kept. */
export function unpublishWebsite(
  businessId: string,
  ownerUid?: string | null,
): StoredWebsite {
  if (!ownerUid) return { draft: null, published: null, publishedAt: null };
  const store = loadWebsite(businessId, ownerUid);
  const next: StoredWebsite = { ...store, published: null, publishedAt: null };
  saveWebsite(ownerUid, businessId, next);
  return next;
}

/** Removes the local mirror entry for one owner's business. */
export function clearLocalWebsite(businessId: string, ownerUid: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(storageKey(ownerUid, businessId));
  window.localStorage.removeItem(`nlbizflow.website.${businessId}`);
}

export function websiteStatus(store: StoredWebsite): WebsiteStatus {
  if (store.published) return "published";
  if (store.draft) return "draft";
  return "none";
}

/* ------------------------------------------------------------------ */
/* Setup progress (calculated, never stored)                           */
/* ------------------------------------------------------------------ */

export type SetupStepState = {
  key: string;
  label: string;
  done: boolean;
};

/**
 * Calculates the 5-step website setup progress from the ACTUAL saved data of
 * a business. Progress is never hardcoded or persisted — it is derived fresh
 * from the store each time it is displayed.
 */
export function calculateSetupSteps(
  store: StoredWebsite,
  businessName: string,
): SetupStepState[] {
  // Work from the draft if one exists, otherwise the published site,
  // otherwise nothing has been configured yet.
  const config = store.draft ?? store.published ?? null;
  const c = config?.content;

  const profileDone = !!c && !!businessName?.trim() && !!c.heroHeadline?.trim();
  const templateDone = !!config; // a config exists => a template is selected
  const servicesDone =
    !!c && c.services.some((s) => s.name.trim().length > 0);
  const customizeDone =
    !!c &&
    !!c.heroSubtext?.trim() &&
    !!c.aboutText?.trim() &&
    !!c.address?.trim() &&
    (!!c.phone?.trim() || !!c.email?.trim());
  const publishedDone = !!store.published;

  return [
    { key: "profile", label: "Business Profile", done: profileDone },
    { key: "template", label: "Choose Template", done: templateDone },
    { key: "services", label: "Add Services", done: servicesDone },
    { key: "customize", label: "Customize Website", done: customizeDone },
    { key: "publish", label: "Publish Website", done: publishedDone },
  ];
}

/** The public path of a business's shop website. */
export function publicSitePath(businessId: string): string {
  return `/site/${businessId}`;
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

/** Essential info a website needs before it can go live. */
export function validateForPublish(config: WebsiteConfig): string[] {
  const errors: string[] = [];
  const c = config.content;
  if (!c.businessName.trim()) errors.push("Business name is required.");
  if (!c.heroHeadline.trim()) errors.push("Hero headline is required.");
  if (!c.phone.trim() && !c.email.trim()) {
    errors.push("Add at least one contact method (phone or email).");
  }
  if (!c.address.trim()) errors.push("Business address is required.");
  if (config.sections.services && c.services.length === 0) {
    errors.push(
      "The Services section is enabled — add at least one service or disable the section.",
    );
  }
  return errors;
}
