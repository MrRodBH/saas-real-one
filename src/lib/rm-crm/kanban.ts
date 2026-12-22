import type { EtapaCrm } from "./types";

/** Etapas com motivo são confirmadas na ficha, nunca gravadas só pelo arraste. */
export function destinoDoArraste(atual: EtapaCrm, destino: EtapaCrm) {
  if (atual === destino) return "nenhum";
  return destino === "Descartado" || destino === "Perdido" ? "ficha" : "salvar";
}