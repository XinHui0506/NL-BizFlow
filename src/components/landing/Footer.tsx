import Link from "next/link";
import { IconSparkle } from "./icons";

const exploreLinks = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Why NL BizFlow", href: "#why-nl-bizflow" },
];

const accountLinks = [
  { label: "Sign In", href: "/owner/login" },
  { label: "Get Started", href: "/owner/register" },
];

export function Footer() {
  return (
    <footer className="border-t border-brown/10 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2 text-lg font-bold text-ink">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-golden text-ink">
                <IconSparkle className="h-5 w-5" />
              </span>
              NL BizFlow
            </div>
            <p className="mt-4 max-w-sm text-sm leading-6 text-brown/70">
              Your Business, Online and Organised. A simple platform for
              appointment-based service businesses to run their website and
              daily operations in one place.
            </p>
          </div>

          <nav aria-label="Explore">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-brown/50">
              Explore
            </h3>
            <ul className="mt-4 space-y-3">
              {exploreLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-brown/70 transition-colors hover:text-golden"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Account">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-brown/50">
              Account
            </h3>
            <ul className="mt-4 space-y-3">
              {accountLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-brown/70 transition-colors hover:text-golden"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-10 border-t border-brown/10 pt-6 text-center text-sm text-brown/50">
          <p>Copyright © 2026 NL BizFlow</p>
        </div>
      </div>
    </footer>
  );
}
