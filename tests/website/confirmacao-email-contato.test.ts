import { expect, test } from "bun:test";
import { confirmarEmailPorCodigo, emailDeContatoLiberado, pedirConfirmacaoDoEmail } from "../../src/lib/api/tenant-contact-email.server";

type Linha = { id: string; tenant_id: string; email: string; token_hash: string; sent_at: string; expires_at: string; confirmed_at: string | null };

/** Banco de mentira com a tabela de confirmações em memória. */
function banco() {
  const linhas: Linha[] = [];
  const consulta = (opcoes?: { head?: boolean }) => {
    const filtros: Array<(l: Linha) => boolean> = [];
    const q: any = {
      eq: (campo: keyof Linha, valor: unknown) => { filtros.push((l) => l[campo] === valor); return q; },
      gte: (campo: keyof Linha, valor: string) => { filtros.push((l) => String(l[campo]) >= valor); return q; },
      maybeSingle: async () => ({ data: linhas.find((l) => filtros.every((f) => f(l))) ?? null, error: null }),
      then: (resolver: (v: unknown) => unknown) => resolver({ count: linhas.filter((l) => filtros.every((f) => f(l))).length, error: null, head: opcoes?.head }),
    };
    return q;
  };
  const db = { from: () => ({
    select: (_campos: string, opcoes?: { head?: boolean }) => consulta(opcoes),
    upsert: async (linha: Omit<Linha, "id">) => {
      const i = linhas.findIndex((l) => l.tenant_id === linha.tenant_id && l.email === linha.email);
      if (i >= 0) linhas[i] = { ...linhas[i]!, ...linha }; else linhas.push({ id: `id${linhas.length + 1}`, ...linha });
      return { error: null };
    },
    update: (valores: Partial<Linha>) => ({ eq: async (_c: string, id: string) => { Object.assign(linhas.find((l) => l.id === id)!, valores); return { error: null }; } }),
    delete: () => { const alvo: Record<string, unknown> = {}; const d: any = { eq: (c: string, v: unknown) => { alvo[c] = v; return d; }, then: (r: (v: unknown) => unknown) => {
      const i = linhas.findIndex((l) => l.tenant_id === alvo["tenant_id"] && l.email === alvo["email"]); if (i >= 0) linhas.splice(i, 1); return r({ error: null });
    } }; return d; },
  }) };
  return { db, linhas };
}

const agora = new Date("2026-12-17T12:00:00.000Z");
const depois = (ms: number) => new Date(agora.getTime() + ms);
function pedido(db: unknown, quando = agora, email = "Contato@Exemplo.com.br") {
  const enviados: string[] = [];
  return pedirConfirmacaoDoEmail(db, { tenantId: "t1", userId: "u1", email, agora: quando, enviar: async ({ codigo }) => { enviados.push(codigo); return { ok: true }; } })
    .then((resultado) => ({ resultado, codigo: enviados[0] }));
}

test("o e-mail só fica liberado depois que o link recebido é aberto", async () => {
  const { db, linhas } = banco();
  expect(await emailDeContatoLiberado(db, "t1", "contato@exemplo.com.br", agora)).toBe(false);
  const { resultado, codigo } = await pedido(db);
  expect(resultado).toEqual({ ok: true, estado: "aguardando" });
  expect(linhas[0]!.token_hash).not.toBe(codigo);
  expect(await emailDeContatoLiberado(db, "t1", "contato@exemplo.com.br", agora)).toBe(false);
  expect(await confirmarEmailPorCodigo(db, codigo!, depois(60_000))).toEqual({ estado: "confirmado", email: "contato@exemplo.com.br" });
  expect(await emailDeContatoLiberado(db, "t1", " Contato@exemplo.com.br ", agora)).toBe(true);
});

test("site sem e-mail de contato publica sem confirmação; outro e-mail ou outra empresa não aproveitam a confirmação", async () => {
  const { db } = banco();
  const { codigo } = await pedido(db);
  await confirmarEmailPorCodigo(db, codigo!, agora);
  expect(await emailDeContatoLiberado(db, "t1", "", agora)).toBe(true);
  expect(await emailDeContatoLiberado(db, "t1", "outro@exemplo.com.br", agora)).toBe(false);
  expect(await emailDeContatoLiberado(db, "t2", "contato@exemplo.com.br", agora)).toBe(false);
});

test("link vale 48 horas e código desconhecido não confirma nada", async () => {
  const { db } = banco();
  const { codigo } = await pedido(db);
  expect(await confirmarEmailPorCodigo(db, "f".repeat(64), agora)).toEqual({ estado: "invalido" });
  expect(await confirmarEmailPorCodigo(db, "qualquer-coisa", agora)).toEqual({ estado: "invalido" });
  expect(await confirmarEmailPorCodigo(db, codigo!, depois(48 * 60 * 60 * 1000 + 1))).toEqual({ estado: "expirado" });
  expect(await emailDeContatoLiberado(db, "t1", "contato@exemplo.com.br", depois(49 * 60 * 60 * 1000))).toBe(false);
});

test("reenvio espera um minuto, troca o link anterior e respeita o limite de 5 por hora", async () => {
  const { db } = banco();
  const primeiro = await pedido(db);
  const cedo = await pedido(db, depois(30_000));
  expect(cedo.resultado.ok).toBe(false);
  const segundo = await pedido(db, depois(61_000));
  expect(segundo.resultado).toEqual({ ok: true, estado: "aguardando" });
  expect(await confirmarEmailPorCodigo(db, primeiro.codigo!, depois(62_000))).toEqual({ estado: "invalido" });
  for (const n of [2, 3, 4, 5]) expect((await pedido(db, depois(61_000), `c${n}@exemplo.com.br`)).resultado.ok).toBe(true);
  const sexto = await pedido(db, depois(61_000), "c6@exemplo.com.br");
  expect(sexto.resultado).toMatchObject({ ok: false, erro: "Muitos envios em pouco tempo. Aguarde uma hora e tente de novo." });
});

test("se a mensagem não sai, nada fica aguardando", async () => {
  const { db, linhas } = banco();
  const r = await pedirConfirmacaoDoEmail(db, { tenantId: "t1", userId: "u1", email: "contato@exemplo.com.br", agora, enviar: async () => ({ ok: false, reason: "enqueue_failed" }) });
  expect(r).toMatchObject({ ok: false, estado: "nao-enviado" });
  expect(linhas).toHaveLength(0);
});
