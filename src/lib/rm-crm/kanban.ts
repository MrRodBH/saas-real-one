import type { EtapaCrm, LeadCrm } from "./types";

/** Etapas com motivo são confirmadas na ficha, nunca gravadas só pelo arraste. */
export function destinoDoArraste(atual: EtapaCrm, destino: EtapaCrm) {
  if (atual === destino) return "nenhum";
  return destino === "Descartado" || destino === "Perdido" ? "ficha" : "salvar";
}

/** O andamento salvo tem prioridade; ausência de atendimento só sinaliza Novo. */
export function destaqueCard(item: Pick<LeadCrm, "etapa_crm" | "motivo_descarte" | "sem_atendimento" | "novo_para_mim">, ehAdminOuGestor: boolean): { texto: string; rotulo: string } {
  if (item.etapa_crm === "Descartado" || item.etapa_crm === "Perdido") {
    return { texto: "text-destructive", rotulo: item.motivo_descarte || item.etapa_crm };
  }
  if (item.etapa_crm !== "Novo") return { texto: "", rotulo: item.etapa_crm };
  if (item.sem_atendimento) return { texto: "text-destructive", rotulo: "Sem atendimento" };
  if (!ehAdminOuGestor && item.novo_para_mim) return { texto: "text-primary", rotulo: "Novo para você" };
  return { texto: "", rotulo: "Novo" };
}

/** Velocidade em px/s, limitada e proporcional à proximidade da borda visível. */
export function velocidadeDoArraste(x: number, esquerda: number, direita: number) {
  const faixa = Math.min(80, (direita - esquerda) / 3);
  if (faixa <= 0 || x < esquerda || x > direita) return 0;
  if (x < esquerda + faixa) return -480 * (1 - (x - esquerda) / faixa);
  if (x > direita - faixa) return 480 * (1 - (direita - x) / faixa);
  return 0;
}