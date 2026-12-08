"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useShop } from "@/components/shop/ShopChrome";
import { ShopButton, ShopCard } from "@/components/shop/ShopTheme";
import { cartTotalQuantity } from "@/lib/shop-public";
import {
  loginCustomer,
  logoutCustomer,
  registerCustomer,
} from "@/lib/customer-auth";
import {
  safeNextRedirect,
  useCustomerSession,
} from "@/lib/customer-session";

/**
 * Customer account page: Email + Password sign in / sign up, profile view +
 * sign out for signed-in customers. After a successful login or registration
 * the customer is redirected to the `next` URL — validated by
 * safeNextRedirect() so the destination can only be a page within THIS shop's
 * /shop/{slug}/ routes, never an external site. Without `next` the customer
 * returns to the shop homepage.
 *
 * The shopping cart is untouched by login: it lives in localStorage keyed by
 * the shop slug and survives login, logout and account switches.
 */
export default function AccountShell({ slug }: { slug: string }) {
  const session = useCustomerSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Where to go after success: only in-shop /shop/{slug}/ paths are allowed.
  const nextUrl = safeNextRedirect(searchParams.get("next"), slug);
  // Set while an auth round-trip is in flight so the guest form shows a
  // processing state; cleared in the redirect effect below once navigation
  // takes over (or on failure, revealing the form with the error).
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  if (session.state === "loading") {
    return (
      <section className="px-5 py-16 text-center">
        <p className="text-sm opacity-70">Checking your session…</p>
      </section>
    );
  }

  if (session.state === "signedIn") {
    return (
      <ProfileView
        slug={slug}
        name={session.profile.name}
        email={session.profile.email}
        phone={session.profile.phone}
      />
    );
  }

  return (
    <AuthForms
      slug={slug}
      busy={authBusy}
      error={authError}
      nextUrl={nextUrl}
      onBusy={setAuthBusy}
      onError={setAuthError}
      router={router}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Signed-in view                                                       */
/* ------------------------------------------------------------------ */

function ProfileView({
  slug,
  name,
  email,
  phone,
}: {
  slug: string;
  name: string;
  email: string;
  phone: string;
}) {
  const { cart } = useShop();
  const [signingOut, setSigningOut] = useState(false);

  const signOutNow = async () => {
    setSigningOut(true);
    try {
      // The cart stays in localStorage on purpose: the customer's selected
      // items are still there when they sign back in.
      await logoutCustomer();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <section className="px-5 py-12 sm:px-12">
      <div className="mx-auto max-w-md">
        <ShopCard className="p-6">
          <div className="text-center">
            <div className="text-4xl">👤</div>
            <h1 className="mt-2 text-2xl font-bold">{name}</h1>
            <p className="mt-1 text-sm opacity-70">Customer account</p>
          </div>
          <div className="mt-5 space-y-1.5 text-sm">
            <Row label="Email" value={email} />
            <Row label="Phone" value={phone || "Not provided"} />
            <Row
              label="Cart"
              value={
                cartTotalQuantity(cart) > 0
                  ? `${cartTotalQuantity(cart)} item${cartTotalQuantity(cart) === 1 ? "" : "s"} selected`
                  : "Empty"
              }
            />
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ShopButton href={`/shop/${slug}/history`}>My Appointments</ShopButton>
            <ShopButton href={`/shop/${slug}/services`} variant="outline">
              Browse Products
            </ShopButton>
            <ShopButton href={`/shop/${slug}/cart`} variant="outline">
              View Cart
            </ShopButton>
            <ShopButton variant="ghost" onClick={signOutNow} disabled={signingOut}>
              {signingOut ? "Signing out…" : "Log Out"}
            </ShopButton>
          </div>
        </ShopCard>
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="font-semibold opacity-70">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Guest view: Sign In / Sign Up (email + password)                     */
/* ------------------------------------------------------------------ */

function AuthForms({
  slug,
  busy,
  error,
  nextUrl,
  onBusy,
  onError,
  router,
}: {
  slug: string;
  /** True while an auth round-trip is actually processing. */
  busy: boolean;
  /** Authentication/validation error shown above the submit button. */
  error: string | null;
  /** Validated post-login destination (already safeNextRedirect-checked). */
  nextUrl: string | null;
  onBusy: (busy: boolean) => void;
  onError: (error: string | null) => void;
  router: ReturnType<typeof useRouter>;
}) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!email.trim()) errors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      errors.email = "Please enter a valid email address.";
    if (!password) errors.password = "Password is required.";
    else if (mode === "signup" && password.length < 8)
      errors.password = "Please use a password of at least 8 characters.";
    if (mode === "signup") {
      if (!name.trim()) errors.name = "Name is required.";
      if (!phone.trim()) errors.phone = "Phone is required.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    onError(null);
    if (!validate()) return;
    onBusy(true);
    try {
      if (mode === "signup") {
        await registerCustomer({ name, email, phone, password });
      } else {
        await loginCustomer(email, password);
      }
      // Validated `next` destination, else back to this shop's homepage.
      router.replace(nextUrl ?? `/shop/${slug}`);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Something went wrong. Please try again."
      );
    } finally {
      onBusy(false);
    }
  };

  const switchMode = (next: "signin" | "signup") => {
    setMode(next);
    setFieldErrors({});
    onError(null);
  };

  const inputCls =
    "w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2";
  const fieldWrap = (hasError: boolean) => ({
    borderColor: hasError
      ? "rgb(220 38 38)"
      : "color-mix(in srgb, var(--sp) 40%, transparent)",
  });

  return (
    <section className="px-5 py-12 sm:px-12">
      <div className="mx-auto max-w-md">
        <ShopCard className="p-6">
          <div className="text-center">
            <div className="text-4xl">🛍️</div>
            <h1 className="mt-2 text-2xl font-bold">
              {mode === "signin" ? "Customer Sign In" : "Create Customer Account"}
            </h1>
            <p className="mt-1 text-sm opacity-70">
              Browsing and cart do not need an account — sign in to book
              appointments and keep your bookings in one place.
            </p>
          </div>

          {/* Sign In / Sign Up switch */}
          <div
            className="mx-auto mt-4 flex w-fit rounded-full p-1 text-sm font-semibold"
            style={{ background: "color-mix(in srgb, var(--sp) 15%, transparent)" }}
          >
            {(["signin", "signup"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                disabled={busy}
                className="rounded-full px-4 py-1.5 transition-colors"
                style={
                  mode === m
                    ? { background: "var(--sp)", color: "var(--sd)" }
                    : { color: "var(--sd)" }
                }
              >
                {m === "signin" ? "Sign In" : "Sign Up"}
              </button>
            ))}
          </div>

          <form className="mt-5 space-y-3" onSubmit={submit} noValidate>
            {mode === "signup" && (
              <>
                <Field label="Name" fieldError={fieldErrors.name}>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputCls}
                    style={fieldWrap(!!fieldErrors.name)}
                    autoComplete="name"
                  />
                </Field>
                <Field label="Phone" fieldError={fieldErrors.phone}>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={inputCls}
                    style={fieldWrap(!!fieldErrors.phone)}
                    autoComplete="tel"
                  />
                </Field>
              </>
            )}
            <Field label="Email" fieldError={fieldErrors.email}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
                style={fieldWrap(!!fieldErrors.email)}
                autoComplete="email"
              />
            </Field>
            <Field label="Password" fieldError={fieldErrors.password}>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputCls}
                style={fieldWrap(!!fieldErrors.password)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
              />
            </Field>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="pt-1">
              <ShopButton type="submit" disabled={busy}>
                {busy
                  ? mode === "signin"
                    ? "Signing in…"
                    : "Creating account…"
                  : mode === "signin"
                    ? "Sign In"
                    : "Sign Up"}
              </ShopButton>
            </div>
          </form>

          {nextUrl && (
            <p className="mt-4 text-center text-xs opacity-60">
              You will continue to your booking after signing in.
            </p>
          )}
        </ShopCard>
      </div>
    </section>
  );
}

function Field({
  label,
  fieldError,
  children,
}: {
  label: string;
  fieldError?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <div className="mt-1 font-normal">{children}</div>
      {fieldError && (
        <p className="mt-1 text-xs font-normal text-red-600">{fieldError}</p>
      )}
    </label>
  );
}
