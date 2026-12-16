// Envio de uma imagem do site (logomarca, ícone, capa) para a biblioteca da empresa. Usado pelo construtor e por Dados cadastrais.
import { supabase } from "@/integrations/supabase/client";

export const MAX_SITE_IMAGE_BYTES = 8 * 1024 * 1024;

type Alvo = { bucket: string; path: string; targetId: string };
type CriarAlvo = (o: { data: { domain: "media"; originalFileName: string; mimeType: string; size: number } }) => Promise<Alvo>;
type Registrar = (o: { data: { uploadTargetId: string; nome: string; originalFileName: string; tipo: "image"; mime_type: string; tamanho: number } }) => Promise<{ id: string }>;

/** Mensagem para a pessoa quando o arquivo não serve; null quando pode ser enviado. */
export function problemaDaImagem(file: { type: string; size: number }): string | null {
  if (!file.type.startsWith("image/")) return "Envie um arquivo de imagem (PNG, JPG, WEBP ou SVG).";
  if (file.size > MAX_SITE_IMAGE_BYTES) return "A imagem deve ter no máximo 8 MB.";
  return null;
}

/** Devolve o identificador da imagem na biblioteca da empresa. */
export async function enviarImagemDoSite(file: File, criarAlvo: CriarAlvo, registrar: Registrar): Promise<string> {
  const alvo = await criarAlvo({ data: { domain: "media", originalFileName: file.name, mimeType: file.type, size: file.size } });
  const enviado = await supabase.storage.from(alvo.bucket).upload(alvo.path, file, { upsert: false, contentType: file.type });
  if (enviado.error) throw new Error("upload_failed");
  const nome = file.name.slice(0, 300);
  const linha = await registrar({ data: { uploadTargetId: alvo.targetId, nome, originalFileName: nome, tipo: "image", mime_type: file.type, tamanho: file.size } });
  return linha.id;
}
