// Nome mostrado no topo do painel da empresa. Regra única, usada pelo servidor e coberta por teste.
export interface FontesNomePainel {
  /** Nome fantasia ou nome comercial de Configurações › Dados cadastrais. */
  nomeComercial?: string | null;
  /** "Nome da imobiliária" do Construtor de site (rascunho ou publicado). */
  nomeSite?: string | null;
  tipo?: "pf" | "pj" | null;
  /** Razão social (PJ) ou nome completo (PF). */
  nomeLegal?: string | null;
  /** Nome registrado na contratação. */
  nomeContratado?: string | null;
}

const limpo = (v: string | null | undefined) => (typeof v === "string" ? v.trim() : "");

/**
 * Ordem: nome fantasia/comercial, nome da imobiliária no site, razão social da empresa.
 * O nome de uma pessoa (cadastro PF ou nome da contratação) só aparece quando não há nenhum nome de empresa.
 */
export function nomeDoPainel(f: FontesNomePainel): string {
  return limpo(f.nomeComercial) || limpo(f.nomeSite) || (f.tipo === "pj" ? limpo(f.nomeLegal) : "") || limpo(f.nomeContratado) || limpo(f.nomeLegal) || "Sua empresa";
}
