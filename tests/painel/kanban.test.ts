import { expect, test } from "bun:test";
import { destinoDoArraste } from "../../src/lib/rm-crm/kanban";
import { ETAPAS_CRM, ETAPA_PARA_STATUS } from "../../src/lib/rm-crm/types";

test("o funil mantém as sete etapas aprovadas e seus estados persistidos", () => {
  expect(ETAPAS_CRM).toEqual(["Novo", "Conversando", "Visita", "Proposta", "Negócio Fechado", "Perdido", "Descartado"]);
  expect(ETAPAS_CRM.map((etapa) => ETAPA_PARA_STATUS[etapa])).toEqual(["novo", "conversando", "visita", "proposta", "ganho", "perdido", "descartado"]);
});

test("arrastar para descarte abre a ficha antes de enviar a mudança sem motivo", () => {
  expect(destinoDoArraste("Novo", "Descartado")).toBe("ficha");
});

test("arrastar para perdido permite informar o motivo na ficha", () => {
  expect(destinoDoArraste("Proposta", "Perdido")).toBe("ficha");
});

test("demais mudanças seguem para a gravação autorizada e mesma etapa não grava", () => {
  expect(destinoDoArraste("Novo", "Conversando")).toBe("salvar");
  expect(destinoDoArraste("Proposta", "Negócio Fechado")).toBe("salvar");
  for (const etapa of ETAPAS_CRM) expect(destinoDoArraste(etapa, etapa)).toBe("nenhum");
});