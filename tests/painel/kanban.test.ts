import { expect, test } from "bun:test";
import { destinoDoArraste, destaqueCard, velocidadeDoArraste } from "../../src/lib/rm-crm/kanban";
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

test("Sem atendimento só aparece em Novo; demais etapas mostram o andamento salvo", () => {
  for (const etapa_crm of ETAPAS_CRM) {
    const item = { etapa_crm, motivo_descarte: null, sem_atendimento: true, novo_para_mim: true };
    expect(destaqueCard(item, false).rotulo).toBe(etapa_crm === "Novo" ? "Sem atendimento" : etapa_crm);
  }
});

test("Perdido e Descartado exibem o motivo salvo mesmo sem atendimento", () => {
  for (const etapa_crm of ["Perdido", "Descartado"] as const) {
    expect(destaqueCard({ etapa_crm, motivo_descarte: "Contato duplicado", sem_atendimento: true, novo_para_mim: true }, false).rotulo).toBe("Contato duplicado");
  }
});

test("arraste rola nas bordas, não no centro nem fora do quadro", () => {
  expect(velocidadeDoArraste(110, 100, 700)).toBeLessThan(0);
  expect(velocidadeDoArraste(690, 100, 700)).toBeGreaterThan(0);
  expect(velocidadeDoArraste(400, 100, 700)).toBe(0);
  expect(velocidadeDoArraste(90, 100, 700)).toBe(0);
  expect(velocidadeDoArraste(710, 100, 700)).toBe(0);
  expect(velocidadeDoArraste(700, 100, 700)).toBe(480);
});