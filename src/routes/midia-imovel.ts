import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { propertyMediaUrl } from "@/lib/property-media";

// Public presentation only: no data reads, credentials, fetching, or writes.
// An isolated same-origin document frames the provider, leaving the parent CSP unchanged.
export const Route = createFileRoute("/midia-imovel")({
  server: { handlers: { GET: ({ request }) => {
    const params = new URL(request.url).searchParams;
    const parsed = z.object({ tipo: z.enum(["video", "tour"]), url: z.string().max(2000) }).safeParse({ tipo: params.get("tipo"), url: params.get("url") });
    const src = parsed.success ? propertyMediaUrl(parsed.data.url, parsed.data.tipo) : null;
    if (!src) return new Response("Link de mídia inválido.", { status: 400, headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex" } });
    const escaped = src.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const title = parsed.success && parsed.data.tipo === "tour" ? "Tour virtual 360°" : "Vídeo do imóvel";
    return new Response(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>html,body{margin:0;width:100%;height:100%;background:#000}iframe{display:block;border:0;width:100%;height:100%}</style></head><body><iframe src="${escaped}" title="${title}" allow="fullscreen; picture-in-picture; xr-spatial-tracking; gyroscope; accelerometer" allowfullscreen referrerpolicy="no-referrer"></iframe></body></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
  } } },
});