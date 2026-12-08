"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  deleteOwnBusiness,
  getOwnBusiness,
  type BusinessRecord,
} from "@/lib/owner-auth";
import {
  AuthLoadingScreen,
  getCurrentOwner,
  logoutOwner,
  useOwnerSession,
  useRequireOwner,
} from "@/lib/owner-session";
import {
  deleteWebsiteDataRemote,
  loadWebsiteRemote,
} from "@/lib/website-remote";
import {
  calculateSetupSteps,
  clearLocalWebsite,
  loadWebsite,
  type SetupStepState,
  type StoredWebsite,
} from "@/lib/website";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type WebsiteStatus = "not_created" | "draft" | "published";

type Business = {
  id: string;
  name: string;
  category: string;
  lastUpdated: string;
};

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
  const authState = useRequireOwner();
  const { user, loading: sessionLoading } = useOwnerSession();
  const ownerUid = user?.uid ?? null;

  /**
   * Businesses belonging to THIS owner, loaded from Firestore
   * (businesses/{uid}) — never shared demo data. The current data model is
   * one business per owner account (businesses/{uid}); this list structure
   * is ready for a multi-business collection later.
   */
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [businessesLoaded, setBusinessesLoaded] = useState(false);
  /** The owner's own Firestore record — username/email for the profile area. */
  const [ownerRecord, setOwnerRecord] = useState<BusinessRecord | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | WebsiteStatus>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  /** Real per-business website data, keyed by businessId. */
  const [stores, setStores] = useState<Record<string, StoredWebsite | null>>({});
  const [storesLoaded, setStoresLoaded] = useState(false);
  /** Business pending deletion (confirmation dialog target). */
  const [deleteTarget, setDeleteTarget] = useState<Business | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Load THIS owner's business record(s) from Firestore. Re-runs whenever
  // the signed-in account changes (login/logout/switch).
  useEffect(() => {
    if (sessionLoading) return;
    if (!ownerUid) {
      // Signed out: clear everything so no previous owner's data lingers.
      setBusinesses([]);
      setStores({});
      setBusinessesLoaded(true);
      setStoresLoaded(true);
      return;
    }
    let cancelled = false;
    (async () => {
      const record = await getOwnBusiness(ownerUid).catch(() => null);
      if (cancelled) return;
      // Keep the raw record for identity display (username / email fallback).
      setOwnerRecord(record);
      const list: Business[] = record
        ? [
            {
              id: record.uid, // businessId === owner uid in this model
              name: record.businessName,
              category: "", // category lives in the website config content
              lastUpdated: record.createdAt,
            },
          ]
        : [];
      setBusinesses(list);
      setBusinessesLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [ownerUid, sessionLoading]);

  const loadStores = useCallback(async () => {
    if (!ownerUid) {
      setStores({});
      setStoresLoaded(true);
      return;
    }
    // Load from Firestore; if the cloud copy is unavailable (e.g. rules not
    // deployed yet), fall back to this owner's local mirror so the dashboard
    // still reflects their saved data.
    const entries = await Promise.all(
      businesses.map(
        async (b) =>
          [
            b.id,
            await loadWebsiteRemote(b.id).catch(() => loadWebsite(b.id, ownerUid)),
          ] as const,
      ),
    );
    setStores(Object.fromEntries(entries));
    setStoresLoaded(true);
  }, [businesses, ownerUid]);

  // Load real website data for this owner's businesses. Also re-runs when
  // the window regains focus so publishing in another tab is reflected here.
  useEffect(() => {
    if (authState !== "owner" || businesses.length === 0) {
      if (businesses.length === 0 && businessesLoaded) setStoresLoaded(true);
      return;
    }
    loadStores();
    const onFocus = () => loadStores();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [authState, loadStores, businesses, businessesLoaded]);

  const statusOf = useCallback(
    (id: string): WebsiteStatus => {
      const store = stores[id];
      if (!store) return "not_created";
      if (store.published) return "published";
      if (store.draft) return "draft";
      return "not_created";
    },
    [stores],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return businesses.filter(
      (b) =>
        (statusFilter === "all" || statusOf(b.id) === statusFilter) &&
        (!q || b.name.toLowerCase().includes(q)),
    );
  }, [businesses, search, statusFilter, statusOf]);

  const counts = useMemo(() => {
    const statuses = businesses.map((b) => statusOf(b.id));
    return {
      total: businesses.length,
      published: statuses.filter((s) => s === "published").length,
      draft: statuses.filter((s) => s === "draft").length,
      pending: statuses.filter((s) => s === "not_created").length,
    };
  }, [businesses, statusOf]);

  // Real sign-out through Firebase Authentication, then back to the login page.
  async function handleLogout() {
    setProfileOpen(false);
    setLoggingOut(true);
    try {
      await logoutOwner();
    } finally {
      router.replace("/owner/login");
    }
  }

  /**
   * Permanently deletes a business: its website draft and published data
   * (keyed by businessId) and, if the business record exists in Firestore
   * for this signed-in owner, the businesses/{uid} record itself. The
   * security rules authorize every deletion against the owner's own uid,
   * so businesses belonging to other accounts cannot be touched.
   */
  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const uid = getCurrentOwner()?.uid;
      // Remove the business record only when it belongs to this owner
      // (businessId === uid in the current one-business-per-owner model).
      if (uid && deleteTarget.id === uid) {
        await deleteOwnBusiness(uid);
      }
      await deleteWebsiteDataRemote(deleteTarget.id);
      // Remove from this owner's local mirror + state so it disappears everywhere.
      if (ownerUid) clearLocalWebsite(deleteTarget.id, ownerUid);
      setStores((prev) => {
        const next = { ...prev };
        delete next[deleteTarget.id];
        return next;
      });
      setBusinesses((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? `Deletion failed: ${err.message}`
          : "Deletion failed — please try again.",
      );
    } finally {
      setDeleting(false);
    }
  }

  if (authState !== "owner" || loggingOut) {
    return <AuthLoadingScreen />;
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
        ownerName={
          ownerRecord?.businessUsername ||
          ownerRecord?.email.split("@")[0] ||
          "Owner"
        }
        businesses={businesses}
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
                  Welcome back{businesses[0] ? `, ${businesses[0].name}` : ", Owner"} 👋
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
                    store={stores[b.id] ?? null}
                    storesLoaded={storesLoaded}
                    origin={window.location.origin}
                    username={ownerRecord?.businessUsername ?? null}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {deleteTarget && (
        <DeleteBusinessDialog
          business={deleteTarget}
          deleting={deleting}
          error={deleteError}
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            if (!deleting) {
              setDeleteTarget(null);
              setDeleteError(null);
            }
          }}
        />
      )}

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

function DashboardChrome({
  sidebarOpen,
  onCloseSidebar,
  onOpenSidebar,
  profileOpen,
  onToggleProfile,
  onCloseProfile,
  onLogout,
  onCreate,
  ownerName,
  businesses,
}: {
  sidebarOpen: boolean;
  onCloseSidebar: () => void;
  onOpenSidebar: () => void;
  profileOpen: boolean;
  onToggleProfile: () => void;
  onCloseProfile: () => void;
  onLogout: () => void;
  onCreate: () => void;
  /** Username from the owner's Firestore record (email prefix fallback). */
  ownerName: string;
  /** This owner's businesses from Firestore — links to each editor. */
  businesses: Business[];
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
      <nav className="flex-1 overflow-y-auto px-4" aria-label="Dashboard navigation">
        <ul className="space-y-1.5">
          <li>
            <Link
              href="/owner/dashboard"
              aria-current="page"
              className="flex items-center gap-3 rounded-2xl bg-golden px-4 py-3 text-sm font-semibold text-ink shadow-md shadow-golden/30 transition-all duration-200"
            >
              <NavIcon label="Dashboard" />
              Dashboard
            </Link>
          </li>
        </ul>
        {/* My Businesses: real Firestore data for the signed-in owner only */}
        <p className="mt-5 px-4 text-[11px] font-bold uppercase tracking-wider text-brown/50">
          My Businesses
        </p>
        {businesses.length > 0 ? (
          <ul className="mt-1.5 space-y-1">
            {businesses.map((b) => (
              <li key={b.id}>
                <Link
                  href={`/owner/dashboard/builder?businessId=${b.id}&name=${encodeURIComponent(b.name)}`}
                  className="flex min-w-0 items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium text-brown transition-all duration-200 hover:bg-butter/60 hover:text-ink"
                  title={`Edit ${b.name}`}
                >
                  <ShopIcon />
                  <span className="truncate">{b.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1.5 rounded-2xl px-4 py-3 text-xs text-brown/60">
            No businesses yet.
          </p>
        )}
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
                  {ownerName.slice(0, 2).toUpperCase()}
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
                    <p className="truncate text-sm font-bold text-ink">
                      {ownerName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-brown/70">
                      Signed in via Firebase Authentication
                    </p>
                  </div>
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
  store,
  storesLoaded,
  origin,
  username,
  onDelete,
}: {
  business: Business;
  store: StoredWebsite | null;
  storesLoaded: boolean;
  origin: string;
  /** The owner's business username — the official public shop slug. */
  username: string | null;
  onDelete: (business: Business) => void;
}) {
  const [copied, setCopied] = useState(false);

  // Status + setup progress are CALCULATED from the real saved data —
  // never hardcoded on the business record.
  const status: WebsiteStatus = !store
    ? "not_created"
    : store.published
      ? "published"
      : store.draft
        ? "draft"
        : "not_created";
  const meta = STATUS_META[status];

  const steps: SetupStepState[] = storesLoaded
    ? calculateSetupSteps(store ?? { draft: null, published: null, publishedAt: null }, business.name)
    : [];
  const done = steps.filter((s) => s.done).length;

  // ONE BUSINESS = ONE PUBLIC LINK: the official customer website is
  // /shop/{businessUsername}. Never link to /site/{businessId} as a public
  // shop — that route is the internal Builder Preview only. Without a
  // username there is no public link to show (never a guessed fallback).
  const publicUrl = username ? `${origin}/shop/${username}` : null;

  async function copyLink() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be unavailable (permissions/insecure context); select
      // nothing and simply report via the copied state not changing.
    }
  }

  return (
    <article className="flex flex-col rounded-3xl border border-brown/10 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-golden/50 hover:shadow-md hover:shadow-golden/20">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {store?.published?.content.logoUrl || store?.draft?.content.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={(store?.published ?? store?.draft)?.content.logoUrl}
              alt={`${business.name} logo`}
              className="h-11 w-11 shrink-0 rounded-2xl border border-brown/15 bg-white object-contain p-0.5"
            />
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-butter text-sm font-black text-ink">
              {initials(business.name)}
            </span>
          )}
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

      {/* Public link — only for published businesses with a username.
          Never a fake URL, never /site/{businessId}. */}
      {status === "published" && publicUrl ? (
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2">
          <GlobeIcon />
          <a
            href={`/site/${business.id}`}
            target="_blank"
            className="min-w-0 flex-1 truncate text-xs font-semibold text-emerald-800 underline decoration-emerald-300 hover:text-emerald-600"
            title={publicUrl}
          >
            {publicUrl}
          </a>
          <button
            onClick={copyLink}
            aria-label="Copy public website link"
            className="shrink-0 rounded-full border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
          >
            {copied ? "Copied!" : "Copy Link"}
          </button>
        </div>
      ) : (
        <p className="mt-3 rounded-2xl border border-brown/10 bg-soft px-3 py-2 text-xs font-medium text-brown/60">
          {status === "draft"
            ? "Not Published — a draft exists, publish it to get a public link."
            : "Not Published"}
        </p>
      )}

      {/* Setup progress — calculated from actual saved data */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs font-medium text-brown/80">
          <span>Website setup</span>
          <span>{steps.length > 0 ? `${done}/${steps.length} steps` : "Loading…"}</span>
        </div>
        <div
          className="mt-1.5 h-2 overflow-hidden rounded-full bg-soft"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={steps.length || 5}
          aria-valuenow={done}
          aria-label={`${business.name} website setup progress`}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-golden to-gold transition-all duration-500"
            style={{
              width: `${steps.length ? (done / steps.length) * 100 : 0}%`,
            }}
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {steps.map((step) => (
            <span
              key={step.key}
              title={step.label}
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                step.done
                  ? "bg-golden/20 text-ink"
                  : "bg-soft text-brown/50"
              }`}
            >
              {step.done ? "✓ " : ""}
              {step.label}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-1 items-end justify-between gap-3 border-t border-brown/10 pt-4">
        <p className="text-xs text-brown/60">
          Last updated {formatDate(business.lastUpdated)}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          {/* View Shop: published businesses get the official customer
              website /shop/{username}. Unpublished businesses get the
              internal Builder Preview of their draft instead. */}
          <Link
            href={
              status === "published" && username
                ? `/shop/${username}`
                : `/site/${business.id}?preview=1${username ? `&slug=${encodeURIComponent(username)}` : ""}`
            }
            target="_blank"
            className="rounded-full border border-brown/15 bg-white px-3.5 py-2 text-xs font-semibold text-brown transition-all hover:border-golden hover:bg-butter/50 hover:text-ink"
          >
            View Shop
          </Link>
          {/* Edit Website: opens the Website Builder for this business only. */}
          <Link
            href={`/owner/dashboard/builder?businessId=${business.id}&name=${encodeURIComponent(business.name)}`}
            className="rounded-full bg-golden px-3.5 py-2 text-xs font-semibold text-ink shadow-sm shadow-golden/30 transition-all hover:-translate-y-0.5 hover:bg-gold"
          >
            Edit Website
          </Link>
          <button
            onClick={() => onDelete(business)}
            aria-label={`Delete ${business.name}`}
            className="rounded-full border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-500 transition-all hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Delete business confirmation dialog                                 */
/* ------------------------------------------------------------------ */

function DeleteBusinessDialog({
  business,
  deleting,
  error,
  onConfirm,
  onCancel,
}: {
  business: Business;
  deleting: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        aria-label="Close dialog"
        onClick={onCancel}
        disabled={deleting}
        className="absolute inset-0 bg-ink/45 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-business-title"
        className="relative w-full max-w-md rounded-3xl border border-brown/10 bg-white p-6 shadow-2xl shadow-ink/20 sm:p-8"
      >
        <h3 id="delete-business-title" className="text-xl font-bold text-ink">
          Delete “{business.name}”?
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-brown/80">
          This action is <span className="font-bold text-red-600">permanent</span>.
          Deleting this business will permanently remove:
        </p>
        <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-brown/80">
          <li>The business and its dashboard card</li>
          <li>Its saved website draft</li>
          <li>Its published website — the public link will stop working</li>
        </ul>
        <p className="mt-3 text-sm text-brown/70">
          This cannot be undone. No one will be able to visit this business’s
          website afterwards.
        </p>
        {error && (
          <p className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="rounded-full border border-brown/15 bg-white px-5 py-2.5 text-sm font-semibold text-brown transition-all hover:border-golden hover:bg-butter/50 hover:text-ink disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-red-700 disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {deleting ? "Deleting…" : "Delete permanently"}
          </button>
        </div>
      </div>
    </div>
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
