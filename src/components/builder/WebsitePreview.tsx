"use client";

import { useEffect, useState } from "react";
import {
  SECTION_ORDER,
  THEME_COLORS,
  THEME_FONTS,
  type SectionKey,
  type TemplateId,
  type WebsiteConfig,
} from "@/lib/website";

/**
 * Live website preview / public site renderer.
 * Renders the actual design from a WebsiteConfig — used by the builder's
 * right panel and by the public site page, so the preview IS the real thing.
 */

type PreviewMode = "desktop" | "mobile";

export function WebsitePreview({
  config,
  mode = "desktop",
  demoImageOrigin,
}: {
  config: WebsiteConfig;
  mode?: PreviewMode;
  demoImageOrigin?: string;
}) {
  const theme = THEME_COLORS[config.color];
  const font = THEME_FONTS[config.font];
  const isMobile = mode === "mobile";
  const c = config.content;

  return (
    <div
      style={{
        fontFamily: font.stack,
        background: theme.soft,
        color: theme.dark,
        ["--wp" as string]: theme.primary,
        ["--wd" as string]: theme.dark,
      }}
      className="min-h-full w-full"
    >
      <SiteNavbar config={config} isMobile={isMobile} demoImageOrigin={demoImageOrigin} />
      {SECTION_ORDER.map((key) => {
        if (!config.sections[key]) return null;
        return <Section key={key} sectionKey={key} config={config} isMobile={isMobile} demoImageOrigin={demoImageOrigin} />;
      })}
      {SECTION_ORDER.every((k) => !config.sections[k]) && (
        <div className="flex min-h-full items-center justify-center p-10 text-center text-sm opacity-60">
          No sections are enabled. Turn on at least one section in the Sections tab.
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Site navbar: logo top-left + business name, links right, mobile menu */
/* ------------------------------------------------------------------ */

const NAV_LINK_TARGETS: { key: SectionKey; label: string; anchor: string }[] = [
  { key: "services", label: "Services", anchor: "#services-section" },
  { key: "about", label: "About", anchor: "#about-section" },
  { key: "gallery", label: "Gallery", anchor: "#gallery-section" },
  { key: "faq", label: "FAQ", anchor: "#faq-section" },
  { key: "contact", label: "Contact", anchor: "#contact-section" },
];

function SiteNavbar({
  config,
  isMobile,
  demoImageOrigin,
}: {
  config: WebsiteConfig;
  isMobile: boolean;
  demoImageOrigin?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewportNarrow, setViewportNarrow] = useState(false);
  const c = config.content;
  const theme = THEME_COLORS[config.color];

  const links = NAV_LINK_TARGETS.filter((l) => config.sections[l.key]);

  // The mobile menu is driven by the REAL viewport width (not just the
  // editor's preview mode), so the published site also shows a working menu
  // on actual phones.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setViewportNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const showMenuButton = viewportNarrow && links.length > 0;

  // Per-template chrome: same layout, different surface styling so the
  // navbar stays visually consistent with the chosen template.
  const chrome: Record<TemplateId, string> = {
    modern: "bg-white/90 border-b border-brown/10",
    elegant: "bg-white/80 border-b border-brown/10 backdrop-blur",
    classic: "bg-white border-b-2",
  };
  const classicBorder = config.template === "classic" ? theme.dark : undefined;
  const linkCls: Record<TemplateId, string> = {
    modern: "text-sm font-medium hover:bg-butter/70 rounded-full",
    elegant: "text-sm italic font-medium hover:underline underline-offset-4",
    classic: "text-sm font-semibold uppercase tracking-wide hover:opacity-70",
  };

  const brand = (
    <a
      href="#top"
      className="flex min-w-0 items-center gap-2.5"
      aria-label={`${c.businessName} — back to top`}
    >
      {c.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolveImage(c.logoUrl, demoImageOrigin)}
          alt={`${c.businessName} logo`}
          className="h-10 w-10 shrink-0 rounded-xl border border-brown/10 bg-white object-contain p-0.5"
        />
      ) : (
        // Simple default icon when no logo exists: colored initial tile.
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base font-black"
          style={{ background: theme.primary, color: theme.dark }}
          aria-hidden
        >
          {(c.businessName || "B").trim().charAt(0).toUpperCase()}
        </span>
      )}
      <span
        className={`truncate text-base font-bold sm:text-lg ${
          config.template === "elegant" ? "italic" : ""
        }`}
      >
        {c.businessName || "My Business"}
      </span>
    </a>
  );

  return (
    <header
      id="top"
      className={`sticky top-0 z-40 ${chrome[config.template]}`}
      style={classicBorder ? { borderBottomColor: classicBorder } : undefined}
    >
      <nav
        aria-label="Site navigation"
        className={`mx-auto flex items-center justify-between gap-3 px-4 ${isMobile ? "h-14 max-w-3xl" : "h-16 max-w-5xl"}`}
      >
        {brand}
        {/* Desktop links (hidden on narrow viewports, where the menu button takes over) */}
        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.key}>
              <a
                href={l.anchor}
                className={`px-3 py-2 transition-colors ${linkCls[config.template]}`}
                style={{ color: theme.dark }}
              >
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <a
              href="#contact-section"
              className="ml-1 rounded-full px-4 py-2 text-sm font-semibold shadow-sm transition-transform hover:-translate-y-0.5"
              style={{ background: theme.primary, color: theme.dark }}
            >
              Contact Us
            </a>
          </li>
        </ul>
        {/* Mobile menu button */}
        {showMenuButton && (
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="site-mobile-menu"
            aria-label="Toggle site menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors md:hidden"
            style={{ color: theme.dark, background: `${theme.primary}22` }}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              {menuOpen ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        )}
      </nav>
      {/* Mobile dropdown */}
      {showMenuButton && menuOpen && (
        <ul
          id="site-mobile-menu"
          className="border-t px-4 pb-3 pt-2"
          style={{ borderColor: `${theme.primary}44`, background: theme.soft }}
        >
          {links.map((l) => (
            <li key={l.key}>
              <a
                href={l.anchor}
                onClick={() => setMenuOpen(false)}
                className={`block rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${linkCls[config.template]}`}
                style={{ color: theme.dark }}
              >
                {l.label}
              </a>
            </li>
          ))}
          <li className="pt-1">
            <a
              href="#contact-section"
              onClick={() => setMenuOpen(false)}
              className="block rounded-full px-4 py-2.5 text-center text-sm font-semibold"
              style={{ background: theme.primary, color: theme.dark }}
            >
              Contact Us
            </a>
          </li>
        </ul>
      )}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Individual sections                                                 */
/* ------------------------------------------------------------------ */

function Section({
  sectionKey,
  config,
  isMobile,
  demoImageOrigin,
}: {
  sectionKey: SectionKey;
  config: WebsiteConfig;
  isMobile: boolean;
  demoImageOrigin?: string;
}) {
  const c = config.content;
  const theme = THEME_COLORS[config.color];

  switch (sectionKey) {
    case "hero":
      return (
        <header
          className={`relative overflow-hidden ${isMobile ? "px-5 py-12" : "px-12 py-20"}`}
          style={{
            background: `linear-gradient(135deg, ${theme.dark} 0%, ${theme.primary}22 100%)`,
            color: "#fff",
          }}
        >
          {c.heroImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolveImage(c.heroImageUrl, demoImageOrigin)}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover opacity-25 ${config.template === "elegant" ? "" : ""}`}
            />
          )}
          <div className={`relative mx-auto max-w-3xl text-center ${isMobile ? "" : ""}`}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-80">
              {c.tagline}
            </p>
            <h1
              className={`mt-3 font-bold leading-tight ${isMobile ? "text-3xl" : "text-5xl"} ${
                config.template === "elegant" ? "italic" : ""
              }`}
            >
              {c.heroHeadline}
            </h1>
            <p className={`mx-auto mt-4 max-w-xl opacity-90 ${isMobile ? "text-sm" : "text-base"}`}>
              {c.heroSubtext}
            </p>
            <a
              href="#contact-section"
              className="mt-6 inline-block rounded-full px-6 py-2.5 text-sm font-semibold shadow-md transition-transform hover:-translate-y-0.5"
              style={{ background: theme.primary, color: theme.dark }}
            >
              Contact Us
            </a>
          </div>
        </header>
      );

    case "about":
      return (
        <section id="about-section" className={pad(isMobile)}>
          <SectionTitle title="About Us" template={config.template} />
          <p className={`mx-auto max-w-2xl leading-relaxed opacity-80 ${isMobile ? "text-sm" : ""}`}>
            {c.aboutText}
          </p>
        </section>
      );

    case "services":
      return (
        <section id="services-section" className={pad(isMobile)}>
          <SectionTitle title="Services & Products" template={config.template} />
          <div
            className={`mx-auto grid max-w-3xl gap-4 ${
              isMobile ? "grid-cols-1" : "sm:grid-cols-2"
            }`}
          >
            {c.services.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl border p-5 shadow-sm transition-transform hover:-translate-y-0.5"
                style={{
                  background: "#fff",
                  borderColor: `${theme.primary}55`,
                  borderStyle: config.template === "classic" ? "solid" : "solid",
                  borderTopWidth: config.template === "modern" ? 3 : 1,
                  borderTopColor:
                    config.template === "modern" ? theme.primary : `${theme.primary}55`,
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold">{s.name}</h3>
                  {s.price && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      style={{ background: `${theme.primary}25`, color: theme.dark }}
                    >
                      {s.price}
                    </span>
                  )}
                </div>
                {s.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveImage(s.imageUrl, demoImageOrigin)}
                    alt={s.name}
                    className="mt-3 aspect-[4/3] w-full rounded-xl object-cover"
                  />
                )}
                <p className="mt-1.5 text-sm opacity-75">{s.description}</p>
              </div>
            ))}
            {c.services.length === 0 && (
              <p className="text-sm opacity-60">No services added yet.</p>
            )}
          </div>
        </section>
      );

    case "gallery":
      return (
        <section id="gallery-section" className={pad(isMobile)}>
          <SectionTitle title="Gallery" template={config.template} />
          <div
            className={`mx-auto grid max-w-3xl gap-3 ${isMobile ? "grid-cols-2" : "grid-cols-3"}`}
          >
            {c.galleryImageUrls.map((url, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border" style={{ borderColor: `${theme.primary}44` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveImage(url, demoImageOrigin)}
                  alt={`Gallery photo ${i + 1}`}
                  className="aspect-[4/3] w-full object-cover transition-transform hover:scale-105"
                />
              </div>
            ))}
          </div>
        </section>
      );

    case "testimonials":
      return (
        <section className={pad(isMobile)}>
          <SectionTitle title="Testimonials" template={config.template} />
          <div
            className={`mx-auto grid max-w-3xl gap-4 ${
              isMobile ? "grid-cols-1" : "sm:grid-cols-2"
            }`}
          >
            {c.testimonials.map((t) => (
              <figure
                key={t.id}
                className="rounded-2xl p-5 shadow-sm"
                style={{ background: "#fff", borderTop: `3px solid ${theme.primary}` }}
              >
                <blockquote className="text-sm italic leading-relaxed opacity-85">
                  “{t.text}”
                </blockquote>
                <figcaption className="mt-3 text-xs font-bold" style={{ color: theme.dark }}>
                  — {t.name}
                </figcaption>
              </figure>
            ))}
            {c.testimonials.length === 0 && (
              <p className="text-sm opacity-60">No testimonials yet.</p>
            )}
          </div>
        </section>
      );

    case "faq":
      return (
        <section id="faq-section" className={pad(isMobile)}>
          <SectionTitle title="Frequently Asked Questions" template={config.template} />
          <div className="mx-auto max-w-2xl space-y-3">
            {c.faq.map((f) => (
              <details key={f.id} className="rounded-2xl border bg-white p-4" style={{ borderColor: `${theme.primary}44` }}>
                <summary className="cursor-pointer text-sm font-bold">{f.question}</summary>
                <p className="mt-2 text-sm opacity-75">{f.answer}</p>
              </details>
            ))}
            {c.faq.length === 0 && <p className="text-sm opacity-60">No FAQ items yet.</p>}
          </div>
        </section>
      );

    case "contact":
      return (
        <section
          id="contact-section"
          className={pad(isMobile)}
          style={{ background: `${theme.primary}18` }}
        >
          <SectionTitle title="Contact Us" template={config.template} />
          <div
            className={`mx-auto flex max-w-2xl flex-col gap-2 text-sm ${
              isMobile ? "" : "items-center text-center"
            }`}
          >
            {c.phone && <p>📞 {c.phone}</p>}
            {c.email && <p>✉️ {c.email}</p>}
            {c.address && <p>📍 {c.address}</p>}
            {c.whatsapp && (
              <a
                href={normalizeLink(c.whatsapp, "https://wa.me/")}
                target="_blank"
                rel="noreferrer"
                className="mt-1 font-semibold underline"
                style={{ color: theme.dark }}
              >
                Chat on WhatsApp
              </a>
            )}
            {!c.phone && !c.email && !c.address && !c.whatsapp && (
              <p className="opacity-60">No contact details added yet.</p>
            )}
          </div>
        </section>
      );

    case "hours":
      return (
        <section className={pad(isMobile)}>
          <SectionTitle title="Business Hours" template={config.template} />
          <div className="mx-auto max-w-md overflow-hidden rounded-2xl border bg-white" style={{ borderColor: `${theme.primary}44` }}>
            {c.hours.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between border-b px-4 py-2.5 text-sm last:border-b-0"
                style={{ borderColor: `${theme.primary}22` }}
              >
                <span className="font-semibold">{h.days}</span>
                <span className="opacity-75">{h.time}</span>
              </div>
            ))}
            {c.hours.length === 0 && <p className="p-4 text-sm opacity-60">No hours added.</p>}
          </div>
        </section>
      );

    case "social":
      return (
        <section className={pad(isMobile)}>
          <SectionTitle title="Follow Us" template={config.template} />
          <div className="flex justify-center gap-3">
            {c.instagram && (
              <SocialLink href={normalizeLink(c.instagram, "https://instagram.com/")} label="Instagram" theme={theme} />
            )}
            {c.facebook && (
              <SocialLink href={normalizeLink(c.facebook, "https://facebook.com/")} label="Facebook" theme={theme} />
            )}
            {c.whatsapp && (
              <SocialLink href={normalizeLink(c.whatsapp, "https://wa.me/")} label="WhatsApp" theme={theme} />
            )}
            {!c.instagram && !c.facebook && !c.whatsapp && (
              <p className="text-sm opacity-60">No social links added yet.</p>
            )}
          </div>
        </section>
      );

    case "map":
      return (
        <section className={pad(isMobile)}>
          <SectionTitle title="Find Us" template={config.template} />
          <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border" style={{ borderColor: `${theme.primary}44` }}>
            {c.mapUrl ? (
              <iframe
                src={c.mapUrl}
                title="Business location map"
                className="h-64 w-full"
                loading="lazy"
              />
            ) : (
              <div className="flex h-48 items-center justify-center text-sm opacity-60">
                Add a Google Maps embed URL in the Content tab.
              </div>
            )}
          </div>
        </section>
      );
  }
}

function SocialLink({
  href,
  label,
  theme,
}: {
  href: string;
  label: string;
  theme: { primary: string; dark: string };
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="rounded-full px-5 py-2 text-sm font-semibold shadow-sm transition-transform hover:-translate-y-0.5"
      style={{ background: theme.primary, color: theme.dark }}
    >
      {label}
    </a>
  );
}

function SectionTitle({
  title,
  template,
}: {
  title: string;
  template: WebsiteConfig["template"];
}) {
  const centered = template !== "classic";
  return (
    <h2
      className={`mb-5 text-xl font-bold sm:text-2xl ${centered ? "text-center" : ""} ${
        template === "elegant" ? "italic tracking-wide" : ""
      }`}
    >
      {title}
    </h2>
  );
}

const pad = (isMobile: boolean) =>
  `px-5 py-10 ${isMobile ? "" : "sm:px-12"} `;

/** Demo picsum images resolve relative to the preview origin for offline use. */
function resolveImage(url: string, demoImageOrigin?: string): string {
  if (!demoImageOrigin) return url;
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "picsum.photos") {
      return `${demoImageOrigin}${parsed.pathname}`;
    }
  } catch {
    /* keep original */
  }
  return url;
}

function normalizeLink(value: string, prefix: string): string {
  const v = value.trim();
  if (!v) return "#";
  if (/^https?:\/\//i.test(v)) return v;
  return prefix + v.replace(/^@/, "");
}
