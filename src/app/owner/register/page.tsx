"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Navbar } from "@/components/landing/Navbar";
import { registerOwner, validateUsernameFormat } from "@/lib/owner-auth";

type FormValues = {
  businessName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;

const initialValues: FormValues = {
  businessName: "",
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.businessName.trim()) {
    errors.businessName = "Business name is required.";
  }
  if (!values.username.trim()) {
    errors.username = "Business username is required.";
  } else {
    const usernameError = validateUsernameFormat(values.username);
    if (usernameError) {
      errors.username = usernameError;
    }
  }
  if (!values.email.trim()) {
    errors.email = "Email address is required.";
  } else if (!emailPattern.test(values.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }
  if (!values.password) {
    errors.password = "Password is required.";
  } else if (values.password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }
  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

function PasswordField({
  label,
  value,
  error,
  name,
  autoComplete,
  onChange,
}: {
  label: string;
  value: string;
  error?: string;
  name: keyof FormValues;
  autoComplete: string;
  onChange: (name: keyof FormValues, value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const fieldId = `register-${name}`;

  return (
    <div>
      <label
        htmlFor={fieldId}
        className="mb-1.5 block text-sm font-medium text-brown"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={fieldId}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          onChange={(e) => onChange(name, e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          className={`w-full rounded-xl border bg-white px-4 py-3 pr-16 text-sm text-ink placeholder:text-brown/40 transition-colors focus:outline-2 focus:outline-offset-0 focus:outline-golden ${
            error ? "border-red-400" : "border-brown/15 focus:border-golden"
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-3 my-auto h-7 rounded-md px-2 text-xs font-semibold text-brown/70 transition-colors hover:bg-butter hover:text-ink"
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          aria-pressed={visible}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {error ? (
        <p id={`${fieldId}-error`} className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default function OwnerRegisterPage() {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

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
      await registerOwner({
        businessName: values.businessName,
        businessUsername: values.username,
        email: values.email,
        password: values.password,
      });
      setSuccess(true);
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
              Register your business
            </h1>
            <p className="mt-2 text-sm leading-6 text-brown/70">
              Create your owner account and start bringing your business online.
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
                Account created successfully
              </h2>
              <p className="mt-3 text-sm leading-6 text-brown/70">
                Your owner account and business record were saved. Your business
                status is{" "}
                <span className="font-semibold text-ink">pending setup</span> —
                you can now sign in with your business username.
              </p>
              <Link
                href="/owner/login"
                className="mt-6 inline-flex items-center justify-center rounded-full bg-golden px-6 py-3 text-sm font-semibold text-ink shadow-md shadow-golden/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-golden"
              >
                Go to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="register-businessName"
                    className="mb-1.5 block text-sm font-medium text-brown"
                  >
                    Business Name
                  </label>
                  <input
                    id="register-businessName"
                    name="businessName"
                    type="text"
                    value={values.businessName}
                    autoComplete="organization"
                    onChange={(e) => handleChange("businessName", e.target.value)}
                    aria-invalid={errors.businessName ? true : undefined}
                    aria-describedby={
                      errors.businessName
                        ? "register-businessName-error"
                        : undefined
                    }
                    placeholder="e.g. Lily's Salon"
                    className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink placeholder:text-brown/40 transition-colors focus:outline-2 focus:outline-offset-0 focus:outline-golden ${
                      errors.businessName
                        ? "border-red-400"
                        : "border-brown/15 focus:border-golden"
                    }`}
                  />
                  {errors.businessName ? (
                    <p
                      id="register-businessName-error"
                      className="mt-1.5 text-xs text-red-600"
                    >
                      {errors.businessName}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="register-username"
                    className="mb-1.5 block text-sm font-medium text-brown"
                  >
                    Business Username
                  </label>
                  <input
                    id="register-username"
                    name="username"
                    type="text"
                    value={values.username}
                    autoComplete="username"
                    onChange={(e) => handleChange("username", e.target.value)}
                    aria-invalid={errors.username ? true : undefined}
                    aria-describedby={
                      errors.username ? "register-username-error" : undefined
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
                      id="register-username-error"
                      className="mt-1.5 text-xs text-red-600"
                    >
                      {errors.username}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="register-email"
                    className="mb-1.5 block text-sm font-medium text-brown"
                  >
                    Email Address
                  </label>
                  <input
                    id="register-email"
                    name="email"
                    type="email"
                    value={values.email}
                    autoComplete="email"
                    onChange={(e) => handleChange("email", e.target.value)}
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={
                      errors.email ? "register-email-error" : undefined
                    }
                    placeholder="you@example.com"
                    className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink placeholder:text-brown/40 transition-colors focus:outline-2 focus:outline-offset-0 focus:outline-golden ${
                      errors.email
                        ? "border-red-400"
                        : "border-brown/15 focus:border-golden"
                    }`}
                  />
                  {errors.email ? (
                    <p
                      id="register-email-error"
                      className="mt-1.5 text-xs text-red-600"
                    >
                      {errors.email}
                    </p>
                  ) : null}
                </div>

                <PasswordField
                  label="Password"
                  name="password"
                  value={values.password}
                  error={errors.password}
                  autoComplete="new-password"
                  onChange={handleChange}
                />

                <PasswordField
                  label="Confirm Password"
                  name="confirmPassword"
                  value={values.confirmPassword}
                  error={errors.confirmPassword}
                  autoComplete="new-password"
                  onChange={handleChange}
                />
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
                {submitting ? "Creating your account…" : "Create Account"}
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-brown/70">
          Already have an account?{" "}
          <Link
            href="/owner/login"
            className="font-semibold text-golden transition-colors hover:text-brown"
          >
            Sign In
          </Link>
        </p>
        </div>
      </main>
    </>
  );
}
