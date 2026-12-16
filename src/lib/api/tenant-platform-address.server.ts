// Endereço pronto: o mesmo nome identifica o site (nome.<base>) e o painel (/nome/admin). Só servidor.
// O acesso continua vindo do vínculo ativo do usuário; o nome no endereço do painel é apenas navegação.

export const NOME_JA_ESCOLHIDO = "Esse nome acabou de ser escolhido por outra empresa. Escolha outro.";
const FALHA_AO_SALVAR = "Não foi possível salvar. Tente novamente.";

interface Resultado { data?: unknown; error: { code?: string } | null }
/** Subconjunto do cliente de banco usado aqui (facilita o teste sem rede). */
export interface EnderecoDb { from(tabela: string): any }

export interface DefinirEnderecoInput { tenantId: string; userId: string; nome: string; agora: string }

/**
 * Grava o nome nos dois lugares. Se a segunda gravação falhar, a primeira é desfeita,
 * para o site e o painel nunca ficarem com nomes diferentes.
 */
export async function definirEnderecoDaEmpresa(db: EnderecoDb, input: DefinirEnderecoInput): Promise<{ nome: string }> {
  const { tenantId, userId, nome, agora } = input;
  const empresa = await db.from("tenants").select("slug").eq("id", tenantId).maybeSingle() as Resultado;
  const anterior = (empresa.data as { slug?: unknown } | null | undefined)?.slug;
  if (empresa.error || typeof anterior !== "string") throw new Error(FALHA_AO_SALVAR);

  if (anterior !== nome) {
    const troca = await db.from("tenants").update({ slug: nome }).eq("id", tenantId) as Resultado;
    if (troca.error) throw new Error(troca.error.code === "23505" ? NOME_JA_ESCOLHIDO : FALHA_AO_SALVAR);
  }
  const reserva = await db.from("tenant_platform_addresses")
    .upsert({ tenant_id: tenantId, label: nome, created_by: userId, updated_at: agora }, { onConflict: "tenant_id" }) as Resultado;
  if (reserva.error) {
    if (anterior !== nome) await db.from("tenants").update({ slug: anterior }).eq("id", tenantId);
    throw new Error(reserva.error.code === "23505" ? NOME_JA_ESCOLHIDO : FALHA_AO_SALVAR);
  }
  return { nome };
}
