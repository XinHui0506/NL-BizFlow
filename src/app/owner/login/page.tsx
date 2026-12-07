"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Navbar } from "@/components/landing/Navbar";
import { loginWithUsername } from "@/lib/owner-auth";
import { waitForOwner } from "@/lib/owner-session";

type FormValues = {
  username: string;
  password: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;

const initialValues: FormValues = {
  username: "",
  password: "",
};

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.username.trim()) {
    errors.username = "Business username is required.";
  }
  if (!values.password) {
    errors.password = "Password is required.";
  }

  return errors;
}

export default function OwnerLoginPage() {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const handleChange = (name: keyof FormValues, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (submitted) {
      setErrors(validate({ ...values, [name]: value }));
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setSubmitted(true);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await loginWithUsername({
        businessUsername: values.username,
        password: values.password,
      });
      // Wait until the auth state is observable to the destination page's
      // listeners (bounded by a timeout), so the first redirect never lands
      // on a "Checking your session…" stall.
      await waitForOwner();
      setSuccess(true);
      // Signed in: go straight to the Owner Dashboard.
      router.replace("/owner/dashboard");
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const passwordFieldId = "login-password";

  return (
    <>
      <Navbar logoHref="/" />
      <main className="relative min-h-full overflow-hidden bg-dots">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-butter/80 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-gold/40 blur-2xl"
        />

        <div className="relative mx-auto flex max-w-md flex-col px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-ink">
              Sign in to your business
            </h1>
            <p className="mt-2 text-sm leading-6 text-brown/70">
              Welcome back — manage your services, appointments and customers.
            </p>
          </div>

          <div className="rounded-3xl border border-brown/10 bg-white p-6 shadow-xl shadow-golden/20 sm:p-8">
            {success ? (
              <div role="status" className="text-center">
                <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-butter text-brown">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                    aria-hidden="true"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <h2 className="text-lg font-bold text-ink">
                  Signed in successfully
                </h2>
                <p className="mt-3 text-sm leading-6 text-brown/70">
                  Signed in successfully — taking you to your Owner Dashboard…
                </p>
                <Link
                  href="/owner/dashboard"
                  className="mt-6 inline-flex items-center justify-center rounded-full bg-golden px-6 py-3 text-sm font-semibold text-ink shadow-md shadow-golden/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-golden"
                >
                  Go to Dashboard
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-username"
                      className="mb-1.5 block text-sm font-medium text-brown"
                    >
                      Business Username
                    </label>
                    <input
                      id="login-username"
                      name="username"
                      type="text"
                      value={values.username}
                      autoComplete="username"
                      onChange={(e) => handleChange("username", e.target.value)}
                      aria-invalid={errors.username ? true : undefined}
                      aria-describedby={
                        errors.username ? "login-username-error" : undefined
                      }
                      placeholder="e.g. lilysalon"
                      className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink placeholder:text-brown/40 transition-colors focus:outline-2 focus:outline-offset-0 focus:outline-golden ${
                        errors.username
                          ? "border-red-400"
                          : "border-brown/15 focus:border-golden"
                      }`}
                    />
                    {errors.username ? (
                      <p
                        id="login-username-error"
                        className="mt-1.5 text-xs text-red-600"
                      >
                        {errors.username}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor={passwordFieldId}
                      className="mb-1.5 block text-sm font-medium text-brown"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id={passwordFieldId}
                        name="password"
                        type={passwordVisible ? "text" : "password"}
                        value={values.password}
                        autoComplete="current-password"
                        onChange={(e) =>
                          handleChange("password", e.target.value)
                        }
                        aria-invalid={errors.password ? true : undefined}
                        aria-describedby={
                          errors.password
                            ? "login-password-error"
                            : undefined
                        }
                        className={`w-full rounded-xl border bg-white px-4 py-3 pr-16 text-sm text-ink transition-colors focus:outline-2 focus:outline-offset-0 focus:outline-golden ${
                          errors.password
                            ? "border-red-400"
                            : "border-brown/15 focus:border-golden"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setPasswordVisible((v) => !v)}
                        className="absolute inset-y-0 right-3 my-auto h-7 rounded-md px-2 text-xs font-semibold text-brown/70 transition-colors hover:bg-butter hover:text-ink"
                        aria-label={
                          passwordVisible ? "Hide Password" : "Show Password"
                        }
                        aria-pressed={passwordVisible}
                      >
                        {passwordVisible ? "Hide" : "Show"}
                      </button>
                    </div>
                    {errors.password ? (
                      <p
                        id="login-password-error"
                        className="mt-1.5 text-xs text-red-600"
                      >
                        {errors.password}
                      </p>
                    ) : null}
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-brown/80">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-brown/30 accent-golden"
                    />
                    Remember me on this device
                  </label>
                </div>

              {formError ? (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {formError}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 w-full rounded-full bg-golden px-6 py-3.5 text-base font-semibold text-ink shadow-md shadow-golden/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-gold hover:shadow-lg hover:shadow-golden/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-golden disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {submitting ? "Signing you in…" : "Sign In"}
              </button>
              </form>
            )}
          </div>

          <p className="mt-6 text-center text-sm text-brown/70">
            Don&apos;t have an account?{" "}
            <Link
              href="/owner/register"
              className="font-semibold text-golden transition-colors hover:text-brown"
            >
              Register
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
