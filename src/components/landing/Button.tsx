import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "onDark";
type Size = "md" | "lg";

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-golden";

const variantStyles: Record<Variant, string> = {
  primary:
    "bg-golden text-ink hover:bg-gold hover:-translate-y-0.5 shadow-md shadow-golden/30 hover:shadow-lg hover:shadow-golden/40",
  secondary:
    "bg-white text-ink border border-brown/15 hover:border-golden hover:bg-butter/50 hover:-translate-y-0.5 shadow-sm",
  ghost: "text-brown hover:text-ink hover:bg-butter/60",
  onDark:
    "bg-white text-ink hover:bg-gold hover:-translate-y-0.5 shadow-lg shadow-black/20",
};

const sizeStyles: Record<Size, string> = {
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
};

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
  ariaLabel?: string;
};

export function ButtonLink({
  href,
  children,
  variant = "primary",
  size = "md",
  className = "",
  ariaLabel,
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </Link>
  );
}
