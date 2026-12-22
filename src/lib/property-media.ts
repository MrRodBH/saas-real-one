import { toEmbedUrl } from "./embed-url";

export type PropertyMediaKind = "video" | "tour";

/** Separa os dois campos e nunca aceita um endereço arbitrário como quadro. */
export function propertyMediaUrl(input: string | null | undefined, kind: PropertyMediaKind): string | null {
  if (!input?.trim() || /\s/.test(input.trim())) return null;
  let original: URL;
  try { original = new URL(input.trim()); } catch { return null; }
  if (original.port) return null;
  const converted = toEmbedUrl(input);
  if (!converted) return null;
  const url = new URL(converted);
  if (url.port) return null;
  if (kind === "video") {
    if (url.hostname === "www.youtube.com" || url.hostname === "www.youtube-nocookie.com") {
      if (!/^\/embed\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return null;
    } else if (url.hostname === "player.vimeo.com") {
      if (!/^\/video\/\d+\/?$/.test(url.pathname)) return null;
      const hash = original.searchParams.get("h") ?? original.pathname.match(/^\/\d+\/([A-Za-z0-9]+)\/?$/)?.[1];
      if (hash && /^[A-Za-z0-9]+$/.test(hash)) url.searchParams.set("h", hash);
    } else return null;
  } else {
    if (url.hostname === "my.matterport.com") {
      if (!/^[A-Za-z0-9_-]+$/.test(url.searchParams.get("m") ?? "")) return null;
    } else if (url.hostname === "kuula.co") {
      if (!/^\/share\/(?:collection\/)?[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return null;
    } else return null;
  }
  // O visitante escolhe quando iniciar; remover autoplay de links colados.
  for (const key of ["autoplay", "auto", "play"]) url.searchParams.delete(key);
  return url.href;
}

export function propertyMediaError(input: string | null | undefined, kind: PropertyMediaKind): string | null {
  if (!input?.trim() || propertyMediaUrl(input, kind)) return null;
  return kind === "video"
    ? "Informe um único link HTTPS de vídeo do YouTube ou Vimeo."
    : "Informe um link HTTPS de tour do Matterport ou Kuula.";
}