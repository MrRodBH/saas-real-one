import { propertyMediaUrl } from "./property-media";

type PreviewDomain = { tenantId: string; normalizedHostname: string; hostnameKind: string; status: string; enabled: boolean };

export function websitePreviewTarget(tenantId: string, domains: PreviewDomain[]): string | null {
  if (!tenantId || domains.some(d => d.tenantId !== tenantId)) throw Error('website_preview_tenant_mismatch');
  const active = domains.filter(d => d.hostnameKind === 'canonical' && d.status === 'active' && d.enabled);
  if (active.length === 0) return null;
  if (active.length !== 1) throw Error('website_preview_canonical_ambiguous');
  const host = active[0].normalizedHostname;
  const url = new URL(`https://${host}/`);
  if (url.hostname !== host || url.port || url.username || url.password || !/^[a-z0-9.-]+$/.test(host)) throw Error('website_preview_host_invalid');
  url.searchParams.set('__preview', '1');
  return url.href;
}

export function websiteFramePolicy(requestUrl: string) {
  const url = new URL(requestUrl);
  // Only this public, data-free wrapper can frame an approved provider. Parent documents,
  // including SPA entry pages, keep frame-src self and never acquire external frame access.
  if (url.pathname === "/midia-imovel") {
    const kind = url.searchParams.get("tipo");
    const media = kind === "video" || kind === "tour" ? propertyMediaUrl(url.searchParams.get("url"), kind) : null;
    if (media) return { source: `frame-src ${new URL(media).origin}`, ancestors: "frame-ancestors 'self'" };
  }
  // The saved-site preview and the builder's live preview frame may be embedded by this same site only.
  const previewDocument = (url.pathname === '/' && url.searchParams.get('__preview') === '1') || url.pathname === '/previa-site';
  return {
    // Every document may frame this same site only: the panel is reached without a page reload from public
    // pages, and the browser keeps enforcing the policy of the document that was loaded first.
    source: "frame-src 'self'",
    ancestors: previewDocument ? "frame-ancestors 'self'" : "frame-ancestors 'none'",
  };
}
