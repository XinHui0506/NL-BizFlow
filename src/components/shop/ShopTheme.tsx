"use client";

import Link from "next/link";
import {
  THEME_COLORS,
  THEME_FONTS,
  type Service,
  type WebsiteConfig,
} from "@/lib/website";
import { durationOf, hasPrice } from "@/lib/shop-public";

/**
 * Shared visual identity for ALL public shop pages. Reads the owner's
 * published WebsiteConfig (colours, font, template) and provides ShopButton
 * / ShopCard so every page — home, services, details, cart, booking,
 * confirmation — renders with the SAME branding. When the owner republishes
 * with a new theme, these pages pick it up because everything derives from
 * the published config.
 */

export type ShopTheme = {
  primary: string;
  dark: string;
  soft: string;
  fontStack: string;
  template: WebsiteConfig["template"];
};

export function shopTheme(config: WebsiteConfig): ShopTheme {
  const t = THEME_COLORS[config.color] ?? THEME_COLORS.amber;
  const f = THEME_FONTS[config.font] ?? THEME_FONTS.sans;
  return {
    primary: t.primary,
    dark: t.dark,
    soft: t.soft,
    fontStack: f.stack,
    template: config.template,
  };
}

/** Inline style block every shop page applies to its root wrapper. */
export const shopThemeStyle = (theme: ShopTheme): React.CSSProperties => ({
  fontFamily: theme.fontStack,
  background: theme.soft,
  color: theme.dark,
  ["--sp" as string]: theme.primary,
  ["--sd" as string]: theme.dark,
});

export function ShopButton({
  href,
  onClick,
  children,
  variant = "primary",
  disabled,
  type = "button",
}: {
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
  variant?: "primary" | "outline" | "ghost";
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const base =
    "inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold shadow-sm transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0";
  const style: React.CSSProperties =
    variant === "primary"
      ? { background: "var(--sp)", color: "var(--sd)" }
      : variant === "outline"
        ? { border: "1.5px solid var(--sp)", color: "var(--sd)", background: "transparent" }
        : { color: "var(--sd)" };
  const cls = `${base} ${variant === "ghost" ? "shadow-none" : ""}`;
  if (href && !disabled) {
    return (
      <Link href={href} className={cls} style={style}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cls} style={style}>
      {children}
    </button>
  );
}

export function ShopCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border bg-white shadow-sm ${className}`}
      style={{ borderColor: "color-mix(in srgb, var(--sp) 40%, transparent)" }}
    >
      {children}
    </div>
  );
}

export function ShopSectionTitle({
  title,
  centered = true,
}: {
  title: string;
  centered?: boolean;
}) {
  return (
    <h2
      className={`mb-5 text-xl font-bold sm:text-2xl ${centered ? "text-center" : ""} italic tracking-wide`}
    >
      {title}
    </h2>
  );
}

/** Price pill — renders NOTHING when the owner did not provide a price. */
export function PricePill({ service }: { service: Service }) {
  if (!hasPrice(service)) return null;
  return (
    <span
      className="rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
      style={{ background: "color-mix(in srgb, var(--sp) 20%, transparent)", color: "var(--sd)" }}
    >
      {service.price.trim()}
    </span>
  );
}

/** Small duration label — hidden when no duration exists. */
export function DurationLabel({ service }: { service: Service }) {
  const d = durationOf(service);
  if (!d) return null;
  return <span className="text-xs opacity-60">⏱ {d}</span>;
}

export function ShopLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream">
      <p className="text-sm text-brown/70">Loading shop…</p>
    </div>
  );
}

export function ShopUnavailable({ reason }: { reason: "unpublished" | "error" }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-cream px-6 text-center">
      <p className="text-lg font-bold text-ink">
        {reason === "error"
          ? "This shop could not be loaded."
          : "This website is not published yet."}
      </p>
      <p className="max-w-sm text-sm text-brown/70">
        {reason === "error"
          ? "Please try again in a moment."
          : "The business owner has not published this site. Please check back later."}
      </p>
      <Link
        href="/"
        className="mt-2 rounded-full bg-golden px-5 py-2.5 text-sm font-semibold text-ink shadow-md shadow-golden/30 transition-all hover:-translate-y-0.5 hover:bg-gold"
      >
        Go to NL BizFlow
      </Link>
    </div>
  );
}
