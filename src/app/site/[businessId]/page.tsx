import PublicSiteLoader from "./PublicSiteLoader";

export const instant = false;

/**
 * Internal Builder Preview route for a business: /site/{businessId}.
 *
 * With ?preview=1 it renders the owner's DRAFT through the same Customer
 * Shop renderer as the public site (/shop/{slug}), with a visible PREVIEW
 * banner. Without it, the loader redirects visitors to the official public
 * shop /shop/{slug} — this route is no longer a second customer website.
 */
export default async function PublicSitePage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  return <PublicSiteLoader businessId={businessId} />;
}
