"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

/* ------------------------------------------------------------------ */
/* Types & demo data                                                   */
/* ------------------------------------------------------------------ */

type WebsiteStatus = "not_created" | "draft" | "published";

type Business = {
  id: string;
  name: string;
  category: string;
  status: WebsiteStatus;
  /** 0–5 steps of the setup tracker completed */
  progress: number;
  lastUpdated: string;
};

// NOTE: Temporary demo data for UI preview only. Nothing here is persisted —
// the real businesses will come from Firestore once the Owner ↔ Business
// data model is wired up.
const DEMO_BUSINESSES: Business[] = [
  {
    id: "demo-1",
    name: "Luna Beauty Studio",
    category: "Beauty & Spa",
    status: "published",
    progress: 5,
    lastUpdated: "2026-12-05",
  },
  {
    id: "demo-2",
    name: "Sinar Kopi House",
    category: "Food & Beverage",
    status: "draft",
    progress: 3,
    lastUpdated: "2026-12-03",
  },
  {
    id: "demo-3",
    name: "Berkat Laundry",
    category: "Services",
    status: "not_created",
    progress: 1,
    lastUpdated: "2026-11-28",
  },
];

const SETUP_STEPS = [
  "Business Profile",
  "Choose Template",
  "Add Services",
  "Customize Website",
  "Publish Website",
] as const;

const CATEGORIES = [
  "Beauty & Spa",
  "Food & Beverage",
  "Retail",
  "Services",
  "Fashion",
  "Health & Wellness",
  "Education",
  "Other",
];

const STATUS_META: Record<
  WebsiteStatus,
  { label: string; badge: string; dot: string }
> = {
  not_created: {
    label: "Not Created",
    badge: "bg-soft text-brown border border-brown/20",
    dot: "bg-brown/40",
  },
  draft: {
    label: "Draft",
    badge: "bg-butter text-ink border border-golden/40",
    dot: "bg-golden",
  },
  published: {
    label: "Published",
    badge: "bg-ink text-gold border border-ink",
    dot: "bg-emerald-500",
  },
};

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function OwnerDashboardPage() {
  const router = useRouter();

  // Local UI state only — demo businesses are not persisted anywhere.
  const [businesses, setBusinesses] = useState<Business[]>(DEMO_BUSINESSES);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | WebsiteStatus>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return businesses.filter(
      (b) =>
        (statusFilter === "all" || b.status === statusFilter) &&
        (!q || b.name.toLowerCase().includes(q)),
    );
  }, [businesses, search, statusFilter]);

  const counts = useMemo(
    () => ({
      total: businesses.length,
      published: businesses.filter((b) => b.status === "published").length,
      draft: businesses.filter((b) => b.status === "draft").length,
      pending: businesses.filter((b) => b.status === "not_created").length,
    }),
    [businesses],
  );

  // Demo-only sign out: clears UI state and returns to login. Real session
  // handling stays in the existing Firebase auth flow.
  function handleLogout() {
    setProfileOpen(false);
    setBusinesses(DEMO_BUSINESSES);
    router.push("/owner/login");
  }

  return (
    <div className="min-h-screen bg-cream bg-dots">
      <DashboardChrome
        sidebarOpen={sidebarOpen}
        onCloseSidebar={() => setSidebarOpen(false)}
        onOpenSidebar={() => setSidebarOpen(true)}
        profileOpen={profileOpen}
        onToggleProfile={() => setProfileOpen((v) => !v)}
        onCloseProfile={() => setProfileOpen(false)}
        onLogout={handleLogout}
        onCreate={() => setCreateOpen(true)}
      />

      <main className="lg:pl-72">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          {/* Welcome */}
          <section className="rounded-3xl border border-brown/10 bg-gradient-to-br from-butter via-cream to-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-brown/70">
                  Owner Dashboard
                </p>
                <h1 className="mt-1 text-2xl font-bold text-ink sm:text-3xl">
                  Welcome back, Owner 👋
                </h1>
                <p className="mt-2 max-w-xl text-sm text-brown/80">
                  Manage all of your businesses in one place. Each business has
                  its own independent website and data.
                </p>
              </div>
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-golden px-5 py-2.5 text-sm font-semibold text-ink shadow-md shadow-golden/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-gold hover:shadow-lg hover:shadow-golden/40"
              >
                <PlusIcon />
                Create Business
              </button>
            </div>
          </section>

          {/* Summary cards */}
          <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <SummaryCard
              label="Total Businesses"
              value={counts.total}
              icon={<ShopIcon />}
            />
            <SummaryCard
              label="Published Websites"
              value={counts.published}
              icon={<GlobeIcon />}
            />
            <SummaryCard
              label="Draft Websites"
              value={counts.draft}
              icon={<DraftIcon />}
            />
            <SummaryCard
              label="Pending Setup"
              value={counts.pending}
              icon={<ClockIcon />}
            />
          </section>

          {/* Search + filters */}
          <section className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-brown/50">
                <SearchIcon />
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search businesses by name…"
                aria-label="Search businesses by name"
                className="w-full rounded-full border border-brown/15 bg-white py-2.5 pl-10 pr-4 text-sm text-ink shadow-sm transition-colors placeholder:text-brown/50 focus:border-golden focus:outline-none focus:ring-2 focus:ring-golden/30"
              />
            </div>
            <div
              role="group"
              aria-label="Filter by website status"
              className="flex flex-wrap gap-2"
            >
              {(["all", "not_created", "draft", "published"] as const).map(
                (key) => {
                  const label =
                    key === "all"
                      ? "All"
                      : STATUS_META[key as WebsiteStatus].label;
                  const active = statusFilter === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setStatusFilter(key)}
                      aria-pressed={active}
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 ${
                        active
                          ? "border-golden bg-golden text-ink shadow-sm shadow-golden/30"
                          : "border-brown/15 bg-white text-brown hover:border-golden hover:bg-butter/50"
                      }`}
                    >
                      {label}
                    </button>
                  );
                },
              )}
            </div>
          </section>

          {/* My Businesses */}
          <section className="mt-5">
            <h2 className="text-lg font-bold text-ink">My Businesses</h2>
            {filtered.length === 0 ? (
              <div className="mt-4 rounded-3xl border border-dashed border-brown/25 bg-white/70 p-10 text-center">
                <p className="text-sm font-semibold text-ink">
                  {businesses.length === 0
                    ? "You haven't created a business yet."
                    : "No businesses match your search or filter."}
                </p>
                <p className="mt-1 text-sm text-brown/70">
                  {businesses.length === 0
                    ? "Create your first business to get started."
                    : "Try a different name or status filter."}
                </p>
                {businesses.length === 0 && (
                  <button
                    onClick={() => setCreateOpen(true)}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-golden px-5 py-2.5 text-sm font-semibold text-ink shadow-md shadow-golden/30 transition-all hover:-translate-y-0.5 hover:bg-gold"
                  >
                    <PlusIcon />
                    Create Business
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {filtered.map((b) => (
                  <BusinessCard
                    key={b.id}
                    business={b}
                    onContinueSetup={() =>
                      // Demo interaction only: advances the local progress bar.
                      setBusinesses((prev) =>
                        prev.map((x) =>
                          x.id === b.id && x.progress < 5
                            ? {
                                ...x,
                                progress: x.progress + 1,
                                status:
                                  x.progress + 1 >= 5
                                    ? "published"
                                    : x.progress + 1 >= 2
                                      ? "draft"
                                      : x.status,
                                lastUpdated: new Date()
                                  .toISOString()
                                  .slice(0, 10),
                              }
                            : x,
                        ),
                      )
                    }
                  />
                ))}
              </div>
            )}
            <p className="mt-4 text-xs text-brown/60">
              Note: the businesses shown above are temporary demo data for UI
              preview — they are not saved to Firebase yet.
            </p>
          </section>
        </div>
      </main>

      {createOpen && (
        <CreateBusinessModal
          onClose={() => setCreateOpen(false)}
          onCreate={(name, category) => {
            // Local UI state only — nothing is persisted to a backend.
            setBusinesses((prev) => [
              {
                id: `demo-${Date.now()}`,
                name,
                category,
                status: "not_created",
                progress: 1,
                lastUpdated: new Date().toISOString().slice(0, 10),
              },
              ...prev,
            ]);
            setCreateOpen(false);
            setSearch("");
            setStatusFilter("all");
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Chrome: sidebar + header                                            */
/* ------------------------------------------------------------------ */

const NAV_ITEMS = [
  { label: "Dashboard", href: "/owner/dashboard", active: true },
  { label: "My Businesses", href: "#", active: false },
  { label: "Website Templates", href: "#", active: false },
  { label: "Settings", href: "#", active: false },
];

function DashboardChrome({
  sidebarOpen,
  onCloseSidebar,
  onOpenSidebar,
  profileOpen,
  onToggleProfile,
  onCloseProfile,
  onLogout,
  onCreate,
}: {
  sidebarOpen: boolean;
  onCloseSidebar: () => void;
  onOpenSidebar: () => void;
  profileOpen: boolean;
  onToggleProfile: () => void;
  onCloseProfile: () => void;
  onLogout: () => void;
  onCreate: () => void;
}) {
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileOpen) return;
    function onDocClick(e: MouseEvent) {
      if (!profileRef.current?.contains(e.target as Node)) onCloseProfile();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCloseProfile();
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [profileOpen, onCloseProfile]);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-6 py-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-golden text-lg font-black text-ink shadow-md shadow-golden/30">
          N
        </span>
        <span className="text-lg font-bold text-ink">
          NL <span className="text-golden">BizFlow</span>
        </span>
      </div>
      <nav className="flex-1 px-4" aria-label="Dashboard navigation">
        <ul className="space-y-1.5">
          {NAV_ITEMS.map((item) => (
            <li key={item.label}>
              <Link
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                  item.active
                    ? "bg-golden text-ink shadow-md shadow-golden/30"
                    : "text-brown hover:bg-butter/60 hover:text-ink"
                }`}
              >
                <NavIcon label={item.label} />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="px-4 pb-6">
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-brown transition-all duration-200 hover:bg-red-50 hover:text-red-600"
        >
          <LogoutIcon />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-brown/10 bg-white/80 backdrop-blur lg:block">
        {sidebar}
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            aria-label="Close menu"
            onClick={onCloseSidebar}
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-2xl">
            {sidebar}
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 border-b border-brown/10 bg-cream/85 backdrop-blur lg:pl-0">
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenSidebar}
              aria-label="Open menu"
              className="rounded-xl border border-brown/15 bg-white p-2 text-brown shadow-sm transition-colors hover:border-golden hover:text-ink lg:hidden"
            >
              <MenuIcon />
            </button>
            <h2 className="text-base font-bold text-ink sm:text-lg">
              Dashboard
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onCreate}
              className="hidden items-center gap-2 rounded-full bg-golden px-4 py-2 text-sm font-semibold text-ink shadow-md shadow-golden/30 transition-all hover:-translate-y-0.5 hover:bg-gold sm:inline-flex"
            >
              <PlusIcon />
              Create Business
            </button>
            <div className="relative" ref={profileRef}>
              <button
                onClick={onToggleProfile}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label="Open profile menu"
                className="flex items-center gap-2 rounded-full border border-brown/15 bg-white py-1.5 pl-1.5 pr-3 shadow-sm transition-colors hover:border-golden"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-golden text-sm font-bold text-ink">
                  OW
                </span>
                <ChevronIcon
                  className={`h-4 w-4 text-brown transition-transform duration-200 ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {profileOpen && (
                <div
                  role="menu"
                  aria-label="Profile menu"
                  className="absolute right-0 top-full mt-2 w-56 overflow-hidden rounded-2xl border border-brown/10 bg-white shadow-xl shadow-ink/10"
                >
                  <div className="border-b border-brown/10 px-4 py-3">
                    <p className="text-sm font-bold text-ink">Business Owner</p>
                    <p className="mt-0.5 truncate text-xs text-brown/70">
                      Signed in via Firebase Authentication
                    </p>
                  </div>
                  <Link
                    href="#"
                    role="menuitem"
                    onClick={onCloseProfile}
                    className="block px-4 py-2.5 text-sm font-medium text-brown transition-colors hover:bg-butter/60 hover:text-ink"
                  >
                    Account Settings
                  </Link>
                  <button
                    role="menuitem"
                    onClick={onLogout}
                    className="block w-full px-4 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Summary card                                                        */
/* ------------------------------------------------------------------ */

function SummaryCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-brown/10 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-golden/50 hover:shadow-md hover:shadow-golden/20">
      <div className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-butter text-ink">
          {icon}
        </span>
        <span className="text-3xl font-black text-ink">{value}</span>
      </div>
      <p className="mt-3 text-sm font-medium text-brown/80">{label}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Business card                                                       */
/* ------------------------------------------------------------------ */

function BusinessCard({
  business,
  onContinueSetup,
}: {
  business: Business;
  onContinueSetup: () => void;
}) {
  const meta = STATUS_META[business.status];
  const done = business.progress;

  return (
    <article className="flex flex-col rounded-3xl border border-brown/10 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-golden/50 hover:shadow-md hover:shadow-golden/20">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-butter text-sm font-black text-ink">
            {initials(business.name)}
          </span>
          <div>
            <h3 className="font-bold text-ink">{business.name}</h3>
            <p className="text-xs font-medium text-brown/70">
              {business.category}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
          {meta.label}
        </span>
      </div>

      {/* Setup progress */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs font-medium text-brown/80">
          <span>Website setup</span>
          <span>
            {done}/{SETUP_STEPS.length} steps
          </span>
        </div>
        <div
          className="mt-1.5 h-2 overflow-hidden rounded-full bg-soft"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={SETUP_STEPS.length}
          aria-valuenow={done}
          aria-label={`${business.name} website setup progress`}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-golden to-gold transition-all duration-500"
            style={{ width: `${(done / SETUP_STEPS.length) * 100}%` }}
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SETUP_STEPS.map((step, i) => (
            <span
              key={step}
              title={step}
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                i < done
                  ? "bg-golden/20 text-ink"
                  : "bg-soft text-brown/50"
              }`}
            >
              {i < done ? "✓ " : ""}
              {step}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-1 items-end justify-between gap-3 border-t border-brown/10 pt-4">
        <p className="text-xs text-brown/60">
          Last updated {formatDate(business.lastUpdated)}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          {business.status !== "not_created" && (
            <button
              onClick={() =>
                alert(
                  "Demo preview: the public website builder is not built yet.",
                )
              }
              className="rounded-full border border-brown/15 bg-white px-3.5 py-2 text-xs font-semibold text-brown transition-all hover:border-golden hover:bg-butter/50 hover:text-ink"
            >
              Preview Website
            </button>
          )}
          {business.status !== "published" && (
            <button
              onClick={onContinueSetup}
              className="rounded-full border border-golden bg-butter/70 px-3.5 py-2 text-xs font-semibold text-ink transition-all hover:bg-gold"
            >
              Continue Setup
            </button>
          )}
          <button
            onClick={() =>
              alert(
                "Demo: the per-business management page is not built yet.",
              )
            }
            className="rounded-full bg-golden px-3.5 py-2 text-xs font-semibold text-ink shadow-sm shadow-golden/30 transition-all hover:-translate-y-0.5 hover:bg-gold"
          >
            Manage Business
          </button>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Create Business modal                                               */
/* ------------------------------------------------------------------ */

function CreateBusinessModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (name: string, category: string) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [errors, setErrors] = useState<{ name?: string; category?: string }>(
    {},
  );
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Business name is required.";
    if (!category) next.category = "Please choose a business category.";
    setErrors(next);
    if (Object.keys(next).length === 0) {
      onCreate(name.trim(), category);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-ink/45 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-business-title"
        className="relative w-full max-w-md rounded-3xl border border-brown/10 bg-white p-6 shadow-2xl shadow-ink/20 sm:p-8"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-1.5 text-brown/60 transition-colors hover:bg-butter/60 hover:text-ink"
        >
          <CloseIcon />
        </button>
        <h3
          id="create-business-title"
          className="text-xl font-bold text-ink"
        >
          Create New Business
        </h3>
        <p className="mt-1 text-sm text-brown/75">
          Each business gets its own independent website and data.
        </p>
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="biz-name"
              className="block text-sm font-semibold text-ink"
            >
              Business Name <span className="text-red-500">*</span>
            </label>
            <input
              id="biz-name"
              ref={nameRef}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Luna Beauty Studio"
              aria-invalid={!!errors.name}
              className={`mt-1.5 w-full rounded-2xl border bg-cream/50 px-4 py-2.5 text-sm text-ink transition-colors placeholder:text-brown/50 focus:outline-none focus:ring-2 focus:ring-golden/30 ${
                errors.name
                  ? "border-red-400 focus:border-red-400"
                  : "border-brown/15 focus:border-golden"
              }`}
            />
            {errors.name && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.name}
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="biz-category"
              className="block text-sm font-semibold text-ink"
            >
              Business Category <span className="text-red-500">*</span>
            </label>
            <select
              id="biz-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-invalid={!!errors.category}
              className={`mt-1.5 w-full rounded-2xl border bg-cream/50 px-4 py-2.5 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-golden/30 ${
                errors.category
                  ? "border-red-400 focus:border-red-400"
                  : "border-brown/15 focus:border-golden"
              }`}
            >
              <option value="">Select a category…</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.category}
              </p>
            )}
          </div>
          <p className="rounded-2xl bg-butter/60 px-4 py-2.5 text-xs text-brown/80">
            Preview only: this adds the business to the dashboard UI for this
            session. It is not saved to Firebase yet.
          </p>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-brown/15 bg-white px-5 py-2.5 text-sm font-semibold text-brown transition-all hover:border-golden hover:bg-butter/50 hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-golden px-5 py-2.5 text-sm font-semibold text-ink shadow-md shadow-golden/30 transition-all hover:-translate-y-0.5 hover:bg-gold"
            >
              Create Business
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

function NavIcon({ label }: { label: string }) {
  const cls = "h-[18px] w-[18px] shrink-0";
  switch (label) {
    case "Dashboard":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "My Businesses":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 9l1.5-5h15L21 9" />
          <path d="M3 9h18v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9z" />
          <path d="M9 13h6" />
        </svg>
      );
    case "Website Templates":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18" />
          <path d="M9 9v11" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </svg>
      );
  }
}

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const PlusIcon = () => (
  <svg className="h-4 w-4" {...iconProps}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const SearchIcon = () => (
  <svg className="h-4 w-4" {...iconProps}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);
const MenuIcon = () => (
  <svg className="h-5 w-5" {...iconProps}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);
const ChevronIcon = ({ className = "" }: { className?: string }) => (
  <svg className={className} {...iconProps}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);
const CloseIcon = () => (
  <svg className="h-4 w-4" {...iconProps}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);
const LogoutIcon = () => (
  <svg className="h-[18px] w-[18px] shrink-0" {...iconProps}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5M21 12H9" />
  </svg>
);
const ShopIcon = () => (
  <svg className="h-5 w-5" {...iconProps}>
    <path d="M3 9l1.5-5h15L21 9" />
    <path d="M3 9h18v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9z" />
    <path d="M9 13h6" />
  </svg>
);
const GlobeIcon = () => (
  <svg className="h-5 w-5" {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18" />
  </svg>
);
const DraftIcon = () => (
  <svg className="h-5 w-5" {...iconProps}>
    <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
    <path d="M14 3v6h6" />
  </svg>
);
const ClockIcon = () => (
  <svg className="h-5 w-5" {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 3" />
  </svg>
);
