"use client";

import Link from "next/link";
import { useState } from "react";
import { IconClose, IconMenu, IconSparkle } from "./icons";
import { ButtonLink } from "./Button";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Why NL BizFlow", href: "#why-nl-bizflow" },
];

export function Navbar({ logoHref = "#top" }: { logoHref?: string }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-brown/10 bg-cream/90 backdrop-blur">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6"
      >
        <Link
          href={logoHref}
          className="group flex items-center gap-2 text-lg font-bold text-ink"
          aria-label="NL BizFlow — back to top"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-golden text-ink shadow-sm transition-transform duration-200 group-hover:rotate-6 group-hover:scale-105">
            <IconSparkle className="h-5 w-5" />
          </span>
          <span>
            NL<span className="text-brown/70"> </span>BizFlow
          </span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="relative rounded-full px-4 py-2 text-sm font-medium text-brown/80 transition-colors hover:bg-butter hover:text-ink"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 md:flex">
          <ButtonLink href="/owner/login" variant="ghost">
            Sign In
          </ButtonLink>
          <ButtonLink href="/owner/register">Get Started</ButtonLink>
        </div>

        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-ink transition-colors hover:bg-butter md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <IconClose className="h-6 w-6" />
          ) : (
            <IconMenu className="h-6 w-6" />
          )}
        </button>
      </nav>

      {menuOpen ? (
        <div
          id="mobile-menu"
          className="border-t border-brown/10 bg-cream px-4 pb-4 pt-2 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block rounded-xl px-4 py-3 text-sm font-medium text-brown/80 transition-colors hover:bg-butter hover:text-ink"
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-col gap-2">
            <ButtonLink
              href="/owner/login"
              variant="secondary"
              className="w-full"
              ariaLabel="Sign in to NL BizFlow"
            >
              Sign In
            </ButtonLink>
            <ButtonLink
              href="/owner/register"
              className="w-full"
              ariaLabel="Get started with NL BizFlow"
            >
              Get Started
            </ButtonLink>
          </div>
        </div>
      ) : null}
    </header>
  );
}
