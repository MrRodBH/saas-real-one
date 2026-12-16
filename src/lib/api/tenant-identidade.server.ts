// Identidade da empresa no painel: nome comercial e logomarca, sempre da empresa já verificada pelo requireTenant.
import { nomeDoPainel } from "@/lib/painel-identidade";
import { SIGNED_URL_TTL_PREVIEW_SECONDS, validateTenantSignRequest } from "@/lib/storage/signed-url";

export interface IdentidadePainelDto { nome: string; logoUrl: string | null }

const texto = (v: unknown) => (typeof v === "string" && v.length > 0 ? v : null);

export async function lerIdentidadePainel(tenantId: string): Promise<IdentidadePainelDto> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const [cadastro, versoes, empresa] = await Promise.all([
    db.from("tenant_cadastro").select("person_type, legal_name, trade_name").eq("tenant_id", tenantId).maybeSingle(),
    db.from("site_settings_versions").select("status, value").eq("tenant_id", tenantId).eq("key", "configuration").in("status", ["draft", "published"]),
    db.from("tenants").select("nome").eq("id", tenantId).maybeSingle(),
  ]);
  const linhas = (versoes.data ?? []) as { status: string; value: unknown }[];
  // O painel é privado: vale o rascunho mais recente do site e, sem rascunho, o que está publicado.
  const valor = (linhas.find((l) => l.status === "draft") ?? linhas.find((l) => l.status === "published"))?.value;
  const site = (valor && typeof valor === "object" && !Array.isArray(valor) ? valor : {}) as Record<string, unknown>;

  const nome = nomeDoPainel({
    nomeComercial: texto(cadastro.data?.trade_name), nomeSite: texto(site["trade_name"]),
    tipo: cadastro.data ? (cadastro.data.person_type === "pf" ? "pf" : "pj") : null,
    nomeLegal: texto(cadastro.data?.legal_name), nomeContratado: texto(empresa.data?.nome),
  });

  let logoUrl: string | null = null;
  const logoId = texto(site["primary_logo"]);
  if (logoId) {
    // Uma imagem ausente ou ilegível nunca derruba o painel: o topo volta a mostrar o nome.
    try {
      const { data: midia } = await db.from("media_library").select("arquivo").eq("tenant_id", tenantId).eq("id", logoId).maybeSingle();
      if (midia?.arquivo) {
        const alvo = validateTenantSignRequest({ bucket: "site", path: midia.arquivo as string, tenantId });
        const assinado = await supabaseAdmin.storage.from(alvo.bucket).createSignedUrl(alvo.path, SIGNED_URL_TTL_PREVIEW_SECONDS);
        logoUrl = assinado.data?.signedUrl ?? null;
      }
    } catch {
      logoUrl = null;
    }
  }
  return { nome, logoUrl };
}
