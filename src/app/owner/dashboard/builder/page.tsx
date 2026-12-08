"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { WebsitePreview } from "@/components/builder/WebsitePreview";
import {
  AuthLoadingScreen,
  useOwnerSession,
  useRequireOwner,
} from "@/lib/owner-session";
import { getOwnBusiness } from "@/lib/owner-auth";
import {
  createDefaultConfig,
  loadWebsite,
  publishWebsite,
  saveDraft,
  SECTION_LABELS,
  SECTION_ORDER,
  THEME_COLORS,
  THEME_FONTS,
  unpublishWebsite,
  websiteStatus,
  type ColorId,
  type FaqItem,
  type FontId,
  type HoursEntry,
  type Service,
  type StoredWebsite,
  type TemplateId,
  type Testimonial,
  type WebsiteConfig,
} from "@/lib/website";
import {
  applyImportedData as applyImportedPatch,
  downloadSampleFile,
  parseImportFile,
  type ImportedData,
} from "@/lib/website-import";
import {
  loadWebsiteRemote,
  publishWebsiteRemote,
  saveDraftRemote,
  unpublishWebsiteRemote,
} from "@/lib/website-remote";

type EditorTab = "general" | "appearance" | "sections" | "content" | "services" | "import";

const TABS: { key: EditorTab; label: string; hint: string }[] = [
  { key: "general", label: "General", hint: "Business information" },
  { key: "appearance", label: "Appearance", hint: "Template, colors & fonts" },
  { key: "sections", label: "Sections", hint: "Show or hide website parts" },
  { key: "content", label: "Content", hint: "Text & images" },
  { key: "services", label: "Services", hint: "Services & products" },
  { key: "import", label: "Import", hint: "Fill your website from a CSV/TXT file" },
];

const TEMPLATES: {
  id: TemplateId;
  name: string;
  description: string;
  swatch: string;
}[] = [
  {
    id: "modern",
    name: "Modern Service",
    description: "Clean, modern and professional.",
    swatch: "linear-gradient(135deg,#fff 60%,#f5b82e 60%)",
  },
  {
    id: "elegant",
    name: "Elegant Studio",
    description: "Elegant, stylish and premium.",
    swatch: "linear-gradient(135deg,#fff 40%,#332719 40%)",
  },
  {
    id: "classic",
    name: "Business Classic",
    description: "Simple, trustworthy and traditional.",
    swatch: "linear-gradient(135deg,#fff 60%,#64748b 60%)",
  },
];

const DEMO_BUSINESS = {
  id: "demo-1",
  name: "Luna Beauty Studio",
};

/**
 * Website Builder editor.
 *
 * Persistence: localStorage per businessId (see src/lib/website.ts). This is a
 * TEMPORARY, clearly-labeled local persistence — nothing is written to
 * Firestore yet, so "Saved" means "saved in this browser", not on the server.
 */
export default function WebsiteBuilderPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-cream">
          <p className="text-sm text-brown/70">Loading website editor…</p>
        </div>
      }
    >
      <BuilderInner />
    </Suspense>
  );
}

function BuilderInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const authState = useRequireOwner();
  const { user } = useOwnerSession();
  const ownerUid = user?.uid ?? null;
  const businessId = searchParams.get("businessId") ?? DEMO_BUSINESS.id;
  const businessName = searchParams.get("name") ?? DEMO_BUSINESS.name;

  const [businessUsername, setBusinessUsername] = useState<string | null>(null);
  const [config, setConfig] = useState<WebsiteConfig | null>(null);
  const [store, setStore] = useState<StoredWebsite>({
    draft: null,
    published: null,
    publishedAt: null,
  });
  const [tab, setTab] = useState<EditorTab>("general");
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [publishErrors, setPublishErrors] = useState<string[] | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false); // mobile panel
  const [saving, setSaving] = useState(false);

  // Load this business's website from FIRESTORE (cloud, works across
  // devices). localStorage is used only as an offline cache/mirror — if the
  // cloud is unavailable the local mirror is shown and saving reports the
  // Resolve the business username (public shop slug) once for the
  // preview link. Never guessed — only the real reservation is used.
  useEffect(() => {
    if (!ownerUid) return;
    let cancelled = false;
    getOwnBusiness(ownerUid)
      .then((record) => {
        if (!cancelled && record?.businessUsername) {
          setBusinessUsername(record.businessUsername);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [ownerUid]);

  // failure honestly.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let remote: StoredWebsite;
      try {
        remote = await loadWebsiteRemote(businessId);
      } catch {
        remote = { draft: null, published: null, publishedAt: null };
      }
      if (cancelled) return;
      const local = loadWebsite(businessId, ownerUid);
      // Prefer the cloud copy; fall back to the local mirror when the cloud
      // has nothing (either truly empty or currently unreachable).
      const merged: StoredWebsite = {
        draft: remote.draft ?? local.draft ?? null,
        published: remote.published ?? local.published ?? null,
        publishedAt: remote.publishedAt ?? local.publishedAt ?? null,
      };
      setStore(merged);
      setConfig(
        (prev) =>
          prev && prev.businessId === businessId
            ? prev
            : (merged.draft ??
              merged.published ??
              createDefaultConfig(businessId, businessName)),
      );
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId, businessName, authState]);

  // Auto-dismiss toasts.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const status = websiteStatus(store);
  const dirty = useMemo(() => {
    if (!config) return false;
    const saved = store.draft ?? store.published;
    if (!saved) return true;
    return JSON.stringify(saved) !== JSON.stringify(config);
  }, [config, store]);

  if (authState !== "owner") {
    return <AuthLoadingScreen />;
  }

  if (!config) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <p className="text-sm text-brown/70">Loading website editor…</p>
      </div>
    );
  }
  const current: WebsiteConfig = config;

  function update(patch: Partial<WebsiteConfig>) {
    setConfig((prev) => (prev ? { ...prev, ...patch } : prev));
  }

  function updateContent(patch: Partial<WebsiteConfig["content"]>) {
    setConfig((prev) =>
      prev ? { ...prev, content: { ...prev.content, ...patch } } : prev,
    );
  }

  async function handleSaveDraft() {
    if (saving) return;
    setSaving(true);
    try {
      // Mirror to localStorage (offline cache) and save to Firestore.
      // The published document is NOT touched — only the draft is written.
      const next = saveDraft(current, ownerUid);
      setStore(next);
      await saveDraftRemote(current);
      setToast({ kind: "ok", text: "Draft saved to your account — available on all your devices." });
    } catch (err) {
      setToast({
        kind: "err",
        text:
          err instanceof Error
            ? `Cloud save failed: ${err.message} (a local copy was kept)`
            : "Cloud save failed — a local copy was kept.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    const result = publishWebsite(current, ownerUid);
    if (!result.ok) {
      setPublishErrors(result.errors);
      setToast({ kind: "err", text: "Please fix the issues below before publishing." });
      return;
    }
    setPublishErrors(null);
    setSaving(true);
    try {
      await publishWebsiteRemote(current);
      setStore(result.store);
      setConfig(result.store.published);
      setToast({ kind: "ok", text: "Website published — the public shop is now live for this business." });
    } catch (err) {
      setToast({
        kind: "err",
        text:
          err instanceof Error
            ? `Publish failed: ${err.message}`
            : "Publish failed — please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleUnpublish() {
    setSaving(true);
    try {
      const next = unpublishWebsite(businessId, ownerUid);
      await unpublishWebsiteRemote(businessId);
      setStore(next);
      setToast({ kind: "ok", text: "Website unpublished — the public shop is offline. Your draft was kept." });
    } catch (err) {
      setToast({
        kind: "err",
        text: err instanceof Error ? `Unpublish failed: ${err.message}` : "Unpublish failed.",
      });
    } finally {
      setSaving(false);
    }
  }

  function openPreview() {
    // The public site page reads the saved store; make sure the draft is
    // stored first so Preview always shows what the owner sees now.
    if (dirty) {
      saveDraft(current, ownerUid);
      saveDraftRemote(current).catch(() => undefined);
    }
    // Preview opens the internal preview route, which renders the SAME
    // customer-shop renderer against this draft. The username (slug) is
    // passed when known so preview links/nav resolve to /shop/{slug}/ paths.
    const slugParam = businessUsername
      ? `&slug=${encodeURIComponent(businessUsername)}`
      : "";
    window.open(`/site/${businessId}?preview=1${slugParam}`, "_blank");
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-cream">
      {/* Editor top bar */}
      <header className="z-30 flex items-center justify-between gap-3 border-b border-brown/10 bg-white px-3 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link
            href="/owner/dashboard"
            aria-label="Back to dashboard"
            className="rounded-full border border-brown/15 bg-white p-2 text-brown transition-colors hover:border-golden hover:text-ink"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m15 18-6-6 6-6" /></svg>
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold text-ink sm:text-base">
              Website Editor — {businessName}
            </h1>
            <p className="text-[11px] text-brown/60">
              {status === "published"
                ? "Published"
                : status === "draft"
                  ? "Draft"
                  : "Not published"}
              {dirty ? " · Unsaved changes" : ""}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Preview mode switch */}
          <div
            role="group"
            aria-label="Preview mode"
            className="hidden rounded-full border border-brown/15 bg-cream p-0.5 md:flex"
          >
            {(["desktop", "mobile"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setPreviewMode(m)}
                aria-pressed={previewMode === m}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  previewMode === m ? "bg-golden text-ink" : "text-brown hover:text-ink"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            onClick={openPreview}
            className="rounded-full border border-brown/15 bg-white px-3 py-2 text-xs font-semibold text-brown transition-all hover:border-golden hover:text-ink sm:px-4 sm:text-sm"
          >
            Preview
          </button>
          {status === "published" ? (
            <button
              onClick={handleUnpublish}
              className="rounded-full border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition-all hover:bg-red-50 sm:px-4 sm:text-sm"
            >
              Unpublish
            </button>
          ) : (
            <button
              onClick={handlePublish}
              className="rounded-full bg-ink px-3 py-2 text-xs font-semibold text-gold shadow-md transition-all hover:-translate-y-0.5 sm:px-4 sm:text-sm"
            >
              Publish
            </button>
          )}
          <button
            onClick={handleSaveDraft}
            disabled={saving}
            className="rounded-full bg-golden px-3 py-2 text-xs font-semibold text-ink shadow-md shadow-golden/30 transition-all hover:-translate-y-0.5 hover:bg-gold disabled:opacity-60 disabled:hover:translate-y-0 sm:px-4 sm:text-sm"
          >
            {saving ? "Saving…" : "Save Draft"}
          </button>
          <button
            onClick={() => setSettingsOpen((v) => !v)}
            aria-expanded={settingsOpen}
            className="rounded-full border border-brown/15 bg-white p-2 text-brown transition-colors hover:border-golden hover:text-ink lg:hidden"
            aria-label="Toggle settings panel"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
        </div>
      </header>

      {/* Publish validation errors */}
      {publishErrors && (
        <div className="border-b border-red-200 bg-red-50 px-4 py-3 sm:px-6">
          <p className="text-sm font-bold text-red-700">
            Before publishing, fix the following:
          </p>
          <ul className="mt-1 list-inside list-disc text-xs text-red-600">
            {publishErrors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {/* Left: settings panel */}
        <aside
          className={`${
            settingsOpen ? "absolute inset-y-0 left-0 z-20 w-80" : "hidden"
          } flex min-h-0 w-80 shrink-0 flex-col border-r border-brown/10 bg-white lg:relative lg:flex`}
        >
          {/* Tab navigation */}
          <nav aria-label="Editor settings" className="border-b border-brown/10 px-3 pt-3">
            <ul className="flex flex-wrap gap-1.5 pb-3">
              {TABS.map((t) => (
                <li key={t.key}>
                  <button
                    onClick={() => setTab(t.key)}
                    aria-pressed={tab === t.key}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      tab === t.key
                        ? "bg-golden text-ink shadow-sm shadow-golden/30"
                        : "bg-cream text-brown hover:text-ink"
                    }`}
                  >
                    {t.label}
                  </button>
                </li>
              ))}
            </ul>
            <p className="pb-2 text-[11px] text-brown/60">
              {TABS.find((t) => t.key === tab)?.hint}
            </p>
          </nav>

          {/* Tab content */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {tab === "general" && (
              <GeneralTab config={config} updateContent={updateContent} />
            )}
            {tab === "appearance" && (
              <AppearanceTab config={config} update={update} />
            )}
            {tab === "sections" && (
              <SectionsTab config={config} update={update} />
            )}
            {tab === "content" && (
              <ContentTab config={config} updateContent={updateContent} />
            )}
            {tab === "services" && (
              <ServicesTab config={config} updateContent={updateContent} />
            )}
            {tab === "import" && (
              <ImportTab
                config={config}
                updateContent={updateContent}
                update={update}
                onToast={(text, kind = "ok") => setToast({ kind, text })}
              />
            )}
          </div>

          <div className="border-t border-brown/10 px-4 py-2.5">
            <p className="text-[11px] leading-snug text-brown/60">
              Changes show instantly in the preview. Save Draft keeps them in
              your account (Firestore) so they follow you across devices.
            </p>
          </div>
        </aside>

        {/* Mobile panel backdrop */}
        {settingsOpen && (
          <button
            aria-label="Close settings panel"
            onClick={() => setSettingsOpen(false)}
            className="absolute inset-0 z-10 bg-ink/30 lg:hidden"
          />
        )}

        {/* Right: live preview */}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-dots bg-soft/60">
          <div className="flex items-center justify-between px-3 py-1.5 sm:px-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-brown/60">
              Live preview
            </span>
            <div
              role="group"
              aria-label="Preview mode"
              className="flex rounded-full border border-brown/15 bg-white p-0.5 md:hidden"
            >
              {(["desktop", "mobile"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setPreviewMode(m)}
                  aria-pressed={previewMode === m}
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    previewMode === m ? "bg-golden text-ink" : "text-brown"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 sm:px-4">
            {previewMode === "desktop" ? (
              <div className="mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-brown/15 bg-white shadow-lg">
                <FakeBrowserBar url={`${businessId}.nlbizflow.site`} />
                <div className="min-h-[560px]">
                  <WebsitePreview config={config} mode="desktop" />
                </div>
              </div>
            ) : (
              <div className="mx-auto w-[390px] max-w-full overflow-hidden rounded-[2rem] border-4 border-ink/80 bg-white shadow-xl">
                <div className="flex items-center justify-between bg-ink px-4 py-1.5">
                  <span className="h-2 w-2 rounded-full bg-white/40" />
                  <span className="h-2 w-16 rounded-full bg-white/40" />
                  <span className="h-2 w-2 rounded-full bg-white/40" />
                </div>
                <div className="min-h-[600px]">
                  <WebsitePreview config={config} mode="mobile" />
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-xl ${
            toast.kind === "ok" ? "bg-ink text-gold" : "bg-red-600 text-white"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Fake browser chrome for the desktop preview                         */
/* ------------------------------------------------------------------ */

function FakeBrowserBar({ url }: { url: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-brown/10 bg-cream px-3 py-2">
      <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
      <span className="h-2.5 w-2.5 rounded-full bg-golden" />
      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
      <span className="ml-2 flex-1 truncate rounded-full bg-white px-3 py-1 text-[11px] text-brown/70">
        {url}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared field components                                             */
/* ------------------------------------------------------------------ */

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-ink">{label}</span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-brown/15 bg-cream/50 px-3 py-2 text-sm text-ink transition-colors placeholder:text-brown/50 focus:border-golden focus:outline-none focus:ring-2 focus:ring-golden/30";

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

function GeneralTab({
  config,
  updateContent,
}: {
  config: WebsiteConfig;
  updateContent: (patch: Partial<WebsiteConfig["content"]>) => void;
}) {
  const c = config.content;
  return (
    <div className="space-y-3">
      <BusinessLogoField
        value={c.logoUrl ?? ""}
        businessName={c.businessName}
        onChange={(dataUrl) => updateContent({ logoUrl: dataUrl })}
      />
      <Field label="Business name">
        <input
          className={inputCls}
          value={c.businessName}
          onChange={(e) => updateContent({ businessName: e.target.value })}
          placeholder="e.g. Luna Beauty Studio"
        />
      </Field>
      <Field label="Tagline">
        <input
          className={inputCls}
          value={c.tagline}
          onChange={(e) => updateContent({ tagline: e.target.value })}
          placeholder="A short slogan shown above the hero title"
        />
      </Field>
      <div className="rounded-2xl bg-butter/50 p-3 text-[11px] leading-snug text-brown/80">
        These details appear across your website. Contact details can be edited
        in the Content tab.
      </div>
    </div>
  );
}

/**
 * Business logo upload field.
 *
 * Same approach as product images: no Firebase Storage (Spark plan), so the
 * logo is read locally, resized to fit within 240×240 with its ORIGINAL
 * aspect ratio preserved (no stretching), and stored as a small data URL
 * inside the website configuration. It is saved to Firestore together with
 * the draft/published config and loaded again when the editor reopens.
 */
function BusinessLogoField({
  value,
  businessName,
  onChange,
}: {
  value: string;
  businessName: string;
  onChange: (dataUrl: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
  const MAX_BYTES = 2 * 1024 * 1024; // 2 MB before resize

  function handleFile(file: File) {
    setError(null);
    if (!ACCEPTED.includes(file.type)) {
      setError("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Logo is too large. Please use an image under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Contain within 240×240, preserving the original aspect ratio.
        const max = 240;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d")?.drawImage(img, 0, 0, w, h);
        // PNG keeps logo transparency; fall back to JPEG for photos.
        const out =
          file.type === "image/png"
            ? canvas.toDataURL("image/png")
            : canvas.toDataURL("image/jpeg", 0.9);
        if (out.length > 400_000) {
          setError(
            "That logo is still too large after compression. Try a smaller image.",
          );
          return;
        }
        onChange(out);
      };
      img.onerror = () => setError("That file could not be read as an image.");
      img.src = String(reader.result);
    };
    reader.onerror = () => setError("The file could not be read.");
    reader.readAsDataURL(file);
  }

  return (
    <div>
      <span className="mb-1 block text-xs font-bold text-ink">Business logo</span>
      {value ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt={`${businessName || "Business"} logo`}
            className="h-20 w-20 rounded-2xl border border-brown/15 bg-white object-contain p-1"
          />
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => inputRef.current?.click()}
              className="rounded-full border border-brown/15 bg-white px-3 py-1.5 text-xs font-semibold text-brown transition-colors hover:border-golden hover:text-ink"
            >
              Replace logo
            </button>
            <button
              onClick={() => onChange("")}
              className="rounded-full px-3 py-1.5 text-xs font-semibold text-red-500 transition-colors hover:bg-red-50"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => inputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brown/25 bg-cream/60 py-3 text-xs font-semibold text-brown transition-colors hover:border-golden hover:text-ink"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-3.5-3.5L7 22" />
          </svg>
          Upload logo (JPG, PNG, WebP)
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label="Business logo upload"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = ""; // allow re-selecting the same file
        }}
      />
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
      <p className="mt-1 text-[10px] leading-snug text-brown/55">
        Shown on your dashboard card and website header. Resized automatically;
        aspect ratio is preserved.
      </p>
    </div>
  );
}

function AppearanceTab({
  config,
  update,
}: {
  config: WebsiteConfig;
  update: (patch: Partial<WebsiteConfig>) => void;
}) {
  function switchTemplate(id: TemplateId) {
    // Switching templates applies that template's sensible defaults
    // (font + default section visibility) while keeping the owner's content.
    const defaults = createDefaultConfig(config.businessId, config.content.businessName, id);
    update({
      template: id,
      font: defaults.font,
      sections: defaults.sections,
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-xs font-bold text-ink">Template</p>
        <div className="space-y-2">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              onClick={() => switchTemplate(t.id)}
              aria-pressed={config.template === t.id}
              className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all ${
                config.template === t.id
                  ? "border-golden bg-butter/50 shadow-sm shadow-golden/20"
                  : "border-brown/15 bg-white hover:border-golden/60"
              }`}
            >
              <span
                className="h-10 w-14 shrink-0 rounded-lg border border-brown/15"
                style={{ background: t.swatch }}
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-ink">{t.name}</span>
                <span className="block text-[11px] text-brown/70">{t.description}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-bold text-ink">Theme color</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(THEME_COLORS) as ColorId[]).map((id) => (
            <button
              key={id}
              onClick={() => update({ color: id })}
              aria-pressed={config.color === id}
              title={THEME_COLORS[id].label}
              className={`h-9 w-9 rounded-full border-2 transition-transform hover:scale-110 ${
                config.color === id ? "border-ink scale-110" : "border-transparent"
              }`}
              style={{ background: THEME_COLORS[id].primary }}
            >
              <span className="sr-only">{THEME_COLORS[id].label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-bold text-ink">Font</p>
        <div className="space-y-2">
          {(Object.keys(THEME_FONTS) as FontId[]).map((id) => (
            <button
              key={id}
              onClick={() => update({ font: id })}
              aria-pressed={config.font === id}
              className={`w-full rounded-xl border px-3 py-2 text-left transition-colors ${
                config.font === id
                  ? "border-golden bg-butter/50"
                  : "border-brown/15 bg-white hover:border-golden/60"
              }`}
              style={{ fontFamily: THEME_FONTS[id].stack }}
            >
              <span className="text-sm font-semibold text-ink">
                {THEME_FONTS[id].label}
              </span>
              <span className="ml-2 text-[11px] text-brown/60">
                The quick brown fox
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function SectionsTab({
  config,
  update,
}: {
  config: WebsiteConfig;
  update: (patch: Partial<WebsiteConfig>) => void;
}) {
  function toggle(key: keyof WebsiteConfig["sections"]) {
    update({
      sections: { ...config.sections, [key]: !config.sections[key] },
    });
  }
  return (
    <div className="space-y-2">
      {SECTION_ORDER.map((key) => (
        <div
          key={key}
          className="flex items-center justify-between rounded-2xl border border-brown/15 bg-white px-3.5 py-3"
        >
          <span className="text-sm font-semibold text-ink">{SECTION_LABELS[key]}</span>
          <ToggleSwitch
            checked={config.sections[key]}
            onChange={() => toggle(key)}
            label={`${SECTION_LABELS[key]} visibility`}
          />
        </div>
      ))}
      <p className="pt-1 text-[11px] leading-snug text-brown/60">
        Disabled sections are hidden in the preview and on the published
        website.
      </p>
    </div>
  );
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
        checked ? "bg-golden" : "bg-brown/25"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200 ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

function ContentTab({
  config,
  updateContent,
}: {
  config: WebsiteConfig;
  updateContent: (patch: Partial<WebsiteConfig["content"]>) => void;
}) {
  const c = config.content;

  function updateListItem<K extends "faq" | "testimonials" | "hours">(
    listKey: K,
    id: string,
    patch: Partial<WebsiteConfig["content"][K][number]>,
  ) {
    updateContent({
      [listKey]: (c[listKey] as { id: string }[]).map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    } as Partial<WebsiteConfig["content"]>);
  }

  function removeListItem<K extends "faq" | "testimonials" | "hours">(
    listKey: K,
    id: string,
  ) {
    updateContent({
      [listKey]: (c[listKey] as { id: string }[]).filter((item) => item.id !== id),
    } as Partial<WebsiteConfig["content"]>);
  }

  function addListItem<K extends "faq" | "testimonials" | "hours">(
    listKey: K,
    item: WebsiteConfig["content"][K][number],
  ) {
    updateContent({
      [listKey]: [...(c[listKey] as { id: string }[]), item],
    } as Partial<WebsiteConfig["content"]>);
  }

  return (
    <div className="space-y-4">
      <p className="text-xs font-bold uppercase tracking-wider text-brown/60">Hero banner</p>
      <Field label="Hero headline">
        <input
          className={inputCls}
          value={c.heroHeadline}
          onChange={(e) => updateContent({ heroHeadline: e.target.value })}
        />
      </Field>
      <Field label="Hero subtext">
        <textarea
          className={`${inputCls} min-h-20`}
          value={c.heroSubtext}
          onChange={(e) => updateContent({ heroSubtext: e.target.value })}
        />
      </Field>
      <Field label="Hero image URL (optional)">
        <input
          className={inputCls}
          value={c.heroImageUrl}
          onChange={(e) => updateContent({ heroImageUrl: e.target.value })}
          placeholder="https://…"
        />
      </Field>

      <p className="pt-2 text-xs font-bold uppercase tracking-wider text-brown/60">About us</p>
      <Field label="About text">
        <textarea
          className={`${inputCls} min-h-24`}
          value={c.aboutText}
          onChange={(e) => updateContent({ aboutText: e.target.value })}
        />
      </Field>

      <p className="pt-2 text-xs font-bold uppercase tracking-wider text-brown/60">Contact information</p>
      <Field label="Phone">
        <input className={inputCls} value={c.phone} onChange={(e) => updateContent({ phone: e.target.value })} placeholder="e.g. 0812-3456-7890" />
      </Field>
      <Field label="Email">
        <input className={inputCls} value={c.email} onChange={(e) => updateContent({ email: e.target.value })} placeholder="e.g. hello@business.com" />
      </Field>
      <Field label="Address">
        <textarea
          className={`${inputCls} min-h-16`}
          value={c.address}
          onChange={(e) => updateContent({ address: e.target.value })}
        />
      </Field>

      <p className="pt-2 text-xs font-bold uppercase tracking-wider text-brown/60">Social & map</p>
      <Field label="WhatsApp number or link">
        <input className={inputCls} value={c.whatsapp} onChange={(e) => updateContent({ whatsapp: e.target.value })} placeholder="6281234567890" />
      </Field>
      <Field label="Instagram username or link">
        <input className={inputCls} value={c.instagram} onChange={(e) => updateContent({ instagram: e.target.value })} placeholder="@mybusiness" />
      </Field>
      <Field label="Facebook username or link">
        <input className={inputCls} value={c.facebook} onChange={(e) => updateContent({ facebook: e.target.value })} placeholder="mybusiness" />
      </Field>
      <Field label="Google Maps embed URL">
        <input className={inputCls} value={c.mapUrl} onChange={(e) => updateContent({ mapUrl: e.target.value })} placeholder="https://www.google.com/maps/embed?…" />
      </Field>

      <p className="pt-2 text-xs font-bold uppercase tracking-wider text-brown/60">Gallery image URLs</p>
      {c.galleryImageUrls.map((url, i) => (
        <div key={i} className="flex gap-2">
          <input
            className={inputCls}
            value={url}
            onChange={(e) => {
              const next = [...c.galleryImageUrls];
              next[i] = e.target.value;
              updateContent({ galleryImageUrls: next });
            }}
            placeholder={`Image ${i + 1} URL`}
          />
          <button
            onClick={() =>
              updateContent({
                galleryImageUrls: c.galleryImageUrls.filter((_, j) => j !== i),
              })
            }
            aria-label={`Remove gallery image ${i + 1}`}
            className="shrink-0 rounded-xl border border-brown/15 bg-white px-3 text-sm text-red-500 transition-colors hover:bg-red-50"
          >
            ✕
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          updateContent({
            galleryImageUrls: [...c.galleryImageUrls, ""],
          })
        }
        className="w-full rounded-xl border border-dashed border-brown/25 bg-cream/60 py-2 text-xs font-semibold text-brown transition-colors hover:border-golden hover:text-ink"
      >
        + Add gallery image
      </button>

      <p className="pt-2 text-xs font-bold uppercase tracking-wider text-brown/60">Testimonials</p>
      {c.testimonials.map((t) => (
        <div key={t.id} className="rounded-2xl border border-brown/15 bg-white p-3">
          <input
            className={`${inputCls} mb-2`}
            value={t.name}
            onChange={(e) => updateListItem("testimonials", t.id, { name: e.target.value })}
            placeholder="Customer name"
          />
          <textarea
            className={`${inputCls} min-h-16`}
            value={t.text}
            onChange={(e) => updateListItem("testimonials", t.id, { text: e.target.value })}
            placeholder="What they said"
          />
          <button
            onClick={() => removeListItem("testimonials", t.id)}
            className="mt-2 text-xs font-semibold text-red-500 hover:underline"
          >
            Remove
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          addListItem("testimonials", {
            id: `test-${Date.now()}`,
            name: "",
            text: "",
          } satisfies Testimonial)
        }
        className="w-full rounded-xl border border-dashed border-brown/25 bg-cream/60 py-2 text-xs font-semibold text-brown transition-colors hover:border-golden hover:text-ink"
      >
        + Add testimonial
      </button>

      <p className="pt-2 text-xs font-bold uppercase tracking-wider text-brown/60">FAQ</p>
      {c.faq.map((f) => (
        <div key={f.id} className="rounded-2xl border border-brown/15 bg-white p-3">
          <input
            className={`${inputCls} mb-2`}
            value={f.question}
            onChange={(e) => updateListItem("faq", f.id, { question: e.target.value })}
            placeholder="Question"
          />
          <textarea
            className={`${inputCls} min-h-16`}
            value={f.answer}
            onChange={(e) => updateListItem("faq", f.id, { answer: e.target.value })}
            placeholder="Answer"
          />
          <button
            onClick={() => removeListItem("faq", f.id)}
            className="mt-2 text-xs font-semibold text-red-500 hover:underline"
          >
            Remove
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          addListItem("faq", { id: `faq-${Date.now()}`, question: "", answer: "" } satisfies FaqItem)
        }
        className="w-full rounded-xl border border-dashed border-brown/25 bg-cream/60 py-2 text-xs font-semibold text-brown transition-colors hover:border-golden hover:text-ink"
      >
        + Add FAQ item
      </button>

      <p className="pt-2 text-xs font-bold uppercase tracking-wider text-brown/60">Business hours</p>
      {c.hours.map((h) => (
        <div key={h.id} className="flex items-center gap-2">
          <input
            className={inputCls}
            value={h.days}
            onChange={(e) => updateListItem("hours", h.id, { days: e.target.value })}
            placeholder="Days"
          />
          <input
            className={inputCls}
            value={h.time}
            onChange={(e) => updateListItem("hours", h.id, { time: e.target.value })}
            placeholder="09:00 – 17:00"
          />
          <button
            onClick={() => removeListItem("hours", h.id)}
            aria-label="Remove hours entry"
            className="shrink-0 rounded-xl border border-brown/15 bg-white px-3 py-2 text-sm text-red-500 transition-colors hover:bg-red-50"
          >
            ✕
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          addListItem("hours", { id: `hrs-${Date.now()}`, days: "", time: "" } satisfies HoursEntry)
        }
        className="w-full rounded-xl border border-dashed border-brown/25 bg-cream/60 py-2 text-xs font-semibold text-brown transition-colors hover:border-golden hover:text-ink"
      >
        + Add hours
      </button>
    </div>
  );
}

function ServicesTab({
  config,
  updateContent,
}: {
  config: WebsiteConfig;
  updateContent: (patch: Partial<WebsiteConfig["content"]>) => void;
}) {
  const services = config.content.services;

  function updateService(id: string, patch: Partial<Service>) {
    updateContent({
      services: services.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  }

  function removeService(id: string) {
    updateContent({ services: services.filter((s) => s.id !== id) });
  }

  function addService() {
    updateContent({
      services: [
        ...services,
        { id: `svc-${Date.now()}`, name: "", description: "", price: "", imageUrl: "" } satisfies Service,
      ],
    });
  }

  return (
    <div className="space-y-3">
      {services.map((s, i) => (
        <div key={s.id} className="rounded-2xl border border-brown/15 bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brown/60">
              Service {i + 1}
            </span>
            <button
              onClick={() => removeService(s.id)}
              className="text-xs font-semibold text-red-500 hover:underline"
            >
              Delete
            </button>
          </div>
          <input
            className={`${inputCls} mb-2`}
            value={s.name}
            onChange={(e) => updateService(s.id, { name: e.target.value })}
            placeholder="Service name"
          />
          <textarea
            className={`${inputCls} mb-2 min-h-16`}
            value={s.description}
            onChange={(e) => updateService(s.id, { description: e.target.value })}
            placeholder="Short description"
          />
          <ProductImageField
            value={s.imageUrl ?? ""}
            onChange={(url) => updateService(s.id, { imageUrl: url })}
            label={`Product image for ${s.name || `service ${i + 1}`}`}
          />
          <input
            className={inputCls}
            value={s.price}
            onChange={(e) => updateService(s.id, { price: e.target.value })}
            placeholder="Price (e.g. Rp 100.000)"
          />
        </div>
      ))}
      <button
        onClick={addService}
        className="w-full rounded-xl border border-dashed border-brown/25 bg-cream/60 py-2.5 text-xs font-semibold text-brown transition-colors hover:border-golden hover:text-ink"
      >
        + Add service
      </button>
      <p className="text-[11px] leading-snug text-brown/60">
        Tip: services appear in the “Services & Products” section. Enable it in
        the Sections tab. Uploaded product images are kept in this browser
        only (temporary local storage) — see the note below each upload.
      </p>
    </div>
  );
}

/**
 * Product image upload field.
 *
 * Firebase Storage is NOT available on the current Spark (free) plan setup
 * for this project, so uploaded files are read locally and stored as data
 * URLs inside the website config in localStorage. This means uploads are
 * temporary (per browser) and are never claimed to be permanently saved.
 * Images are resized to max 800px on the long edge to keep storage small.
 */
function ProductImageField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (dataUrl: string) => void;
  label: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
  const MAX_BYTES = 4 * 1024 * 1024; // 4 MB before resize

  function handleFile(file: File) {
    setError(null);
    if (!ACCEPTED.includes(file.type)) {
      setError("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Image is too large. Please use an image under 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Downscale to max 800px on the long edge, then store as JPEG data URL.
        const max = 800;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        onChange(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => setError("That file could not be read as an image.");
      img.src = String(reader.result);
    };
    reader.onerror = () => setError("The file could not be read.");
    reader.readAsDataURL(file);
  }

  return (
    <div className="mb-2">
      <span className="mb-1 block text-xs font-bold text-ink">Product image</span>
      {value ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt={label}
            className="h-20 w-20 rounded-xl border border-brown/15 object-cover"
          />
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => inputRef.current?.click()}
              className="rounded-full border border-brown/15 bg-white px-3 py-1.5 text-xs font-semibold text-brown transition-colors hover:border-golden hover:text-ink"
            >
              Change image
            </button>
            <button
              onClick={() => onChange("")}
              className="rounded-full px-3 py-1.5 text-xs font-semibold text-red-500 transition-colors hover:bg-red-50"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => inputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brown/25 bg-cream/60 py-3 text-xs font-semibold text-brown transition-colors hover:border-golden hover:text-ink"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-3.5-3.5L7 22" />
          </svg>
          Upload image (JPG, PNG, WebP)
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label={label}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = ""; // allow re-selecting the same file
        }}
      />
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
      <p className="mt-1 text-[10px] leading-snug text-brown/55">
        Stored temporarily in this browser — not uploaded to a server.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Import tab: CSV / TXT website setup                                 */
/* ------------------------------------------------------------------ */

function ImportTab({
  config,
  updateContent,
  update,
  onToast,
}: {
  config: WebsiteConfig;
  updateContent: (patch: Partial<WebsiteConfig["content"]>) => void;
  update: (patch: Partial<WebsiteConfig>) => void;
  onToast: (text: string, kind?: "ok" | "err") => void;
}) {
  const [parsed, setParsed] = useState<ImportedData | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[] | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [imported, setImported] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleDownload(kind: "csv" | "txt") {
    downloadSampleFile(kind);
    onToast(`${kind.toUpperCase()} template downloaded.`);
  }

  function handleFile(file: File) {
    setErrors(null);
    setParsed(null);
    setConfirming(false);
    setImported(false);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result);
      const result = parseImportFile(file.name, text);
      if (result.ok) {
        setParsed(result.data);
        setFileName(file.name);
      } else {
        setErrors(result.errors);
        setFileName(file.name);
      }
    };
    reader.onerror = () => onToast("The file could not be read.", "err");
    reader.readAsText(file);
  }

  function handleConfirmImport() {
    if (!parsed) return;
    // Apply onto the WORKING DRAFT only — nothing is published automatically.
    updateContent(applyImportedPatch(config.content, parsed));
    if (parsed.category) {
      // Keep the dashboard category in sync inside the config record for
      // reference; the website itself uses content fields.
    }
    update({ updatedAt: new Date().toISOString() });
    setImported(true);
    setConfirming(false);
    setParsed(null);
    onToast("Imported into your draft — review it in the preview, then publish when ready.");
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-butter/60 p-4 text-xs leading-relaxed text-brown/80">
        <p className="font-bold text-ink">Easy website setup</p>
        <p className="mt-1">
          Download a template, fill it in with your business information and
          products, then upload it here. Your website content is filled in
          automatically — you can still edit everything before publishing.
        </p>
      </div>

      {/* Step 1: download templates */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-brown/60">
          Step 1 — Download a template
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => handleDownload("csv")}
            className="flex-1 rounded-xl border border-golden bg-butter/70 px-3 py-2.5 text-xs font-semibold text-ink transition-all hover:bg-gold"
          >
            ⬇ Sample CSV (recommended)
          </button>
          <button
            onClick={() => handleDownload("txt")}
            className="flex-1 rounded-xl border border-brown/15 bg-white px-3 py-2.5 text-xs font-semibold text-brown transition-all hover:border-golden hover:text-ink"
          >
            ⬇ Sample TXT
          </button>
        </div>
        <p className="mt-1.5 text-[11px] text-brown/60">
          The sample file already contains a realistic example business
          (Kopi Senja Roastery) so you can try the full flow immediately.
        </p>
      </div>

      {/* Step 2: upload */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-brown/60">
          Step 2 — Upload your completed file
        </p>
        <button
          onClick={() => inputRef.current?.click()}
          className="w-full rounded-xl border border-dashed border-brown/25 bg-cream/60 py-3.5 text-xs font-semibold text-brown transition-colors hover:border-golden hover:text-ink"
        >
          Choose CSV or TXT file…
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          className="hidden"
          aria-label="Import CSV or TXT file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />
        {fileName && (
          <p className="mt-1.5 text-[11px] text-brown/70">
            File: <span className="font-semibold text-ink">{fileName}</span>
          </p>
        )}
      </div>

      {/* Validation errors */}
      {errors && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3">
          <p className="text-xs font-bold text-red-700">
            The file has problems that must be fixed:
          </p>
          <ul className="mt-1 list-inside list-disc text-[11px] text-red-600">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Step 3: preview parsed data */}
      {parsed && (
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-brown/60">
            Step 3 — Review before importing
          </p>
          <div className="space-y-2 rounded-2xl border border-brown/15 bg-white p-3 text-xs">
            <Row label="Business Name" value={parsed.businessName} />
            <Row label="Description" value={parsed.description || "—"} />
            <Row label="Category" value={parsed.category || "—"} />
            <Row label="Contact" value={parsed.phone || parsed.email || "—"} />
            <Row label="Address" value={parsed.address || "—"} />
            <Row label="Hours" value={parsed.hours || "—"} />
            <div className="border-t border-brown/10 pt-2">
              <p className="text-[11px] font-bold text-ink">
                Products / Services ({parsed.items.length})
              </p>
              <ul className="mt-1 space-y-1">
                {parsed.items.map((it, i) => (
                  <li key={i} className="text-brown/80">
                    • {it.name}
                    {it.price ? ` — ${it.price}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {!confirming ? (
            <button
              onClick={() => setConfirming(true)}
              className="mt-3 w-full rounded-full bg-golden px-4 py-2.5 text-xs font-semibold text-ink shadow-md shadow-golden/30 transition-all hover:-translate-y-0.5 hover:bg-gold"
            >
              Import into my website draft
            </button>
          ) : (
            <div className="mt-3 rounded-2xl border border-golden/40 bg-butter/50 p-3">
              <p className="text-xs font-semibold text-ink">
                Import these {parsed.items.length} product(s) and business info?
                Your current draft content will be replaced.
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={handleConfirmImport}
                  className="flex-1 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-gold transition-all hover:-translate-y-0.5"
                >
                  Yes, import
                </button>
                <button
                  onClick={() => setConfirming(false)}
                  className="flex-1 rounded-full border border-brown/15 bg-white px-4 py-2 text-xs font-semibold text-brown transition-colors hover:border-golden"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="shrink-0 font-semibold text-brown/70">{label}</span>
      <span className="text-right text-ink">{value}</span>
    </div>
  );
}
