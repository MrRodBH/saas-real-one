import { expect, test } from "bun:test";
import { tenantPanelPath } from "../../src/lib/auth/tenant-login-navigation";
import { definirEnderecoDaEmpresa, NOME_JA_ESCOLHIDO } from "../../src/lib/api/tenant-platform-address.server";

/** Banco de mentira: guarda o nome da empresa e o endereço pronto, com falhas programáveis. */
function banco(opcoes: { slug: string; falhaSlug?: string; falhaEndereco?: string }) {
  const estado = { slug: opcoes.slug, label: null as string | null };
  const db = {
    from(tabela: string) {
      if (tabela === "tenants") return {
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { slug: estado.slug }, error: null }) }) }),
        update: (valores: { slug: string }) => ({ eq: async () => {
          if (opcoes.falhaSlug && valores.slug !== opcoes.slug) return { error: { code: opcoes.falhaSlug } };
          estado.slug = valores.slug; return { error: null };
        } }),
      };
      return { upsert: async (linha: { label: string }) => {
        if (opcoes.falhaEndereco) return { error: { code: opcoes.falhaEndereco } };
        estado.label = linha.label; return { error: null };
      } };
    },
  };
  return { db, estado };
}
const entrada = { tenantId: "t1", userId: "u1", agora: "2026-12-16T00:00:00.000Z" };

test("o nome escolhido vale para o site e para o endereço do painel", async () => {
  const { db, estado } = banco({ slug: "rodolfo-melo" });
  expect(await definirEnderecoDaEmpresa(db, { ...entrada, nome: "rmprime" })).toEqual({ nome: "rmprime" });
  expect(estado).toEqual({ slug: "rmprime", label: "rmprime" });
});

test("nome tomado por outra empresa não muda nada", async () => {
  const { db, estado } = banco({ slug: "rodolfo-melo", falhaSlug: "23505" });
  await expect(definirEnderecoDaEmpresa(db, { ...entrada, nome: "rmprime" })).rejects.toThrow(NOME_JA_ESCOLHIDO);
  expect(estado).toEqual({ slug: "rodolfo-melo", label: null });
});

test("se o endereço do site não for gravado, o do painel volta ao nome anterior", async () => {
  const { db, estado } = banco({ slug: "rodolfo-melo", falhaEndereco: "23505" });
  await expect(definirEnderecoDaEmpresa(db, { ...entrada, nome: "rmprime" })).rejects.toThrow(NOME_JA_ESCOLHIDO);
  expect(estado).toEqual({ slug: "rodolfo-melo", label: null });
});

test("link antigo do painel abre a mesma tela no nome atual", () => {
  expect(tenantPanelPath("rmprime", "/rodolfo-melo/admin/imoveis/novo", "?aba=fotos")).toBe("/rmprime/admin/imoveis/novo?aba=fotos");
  expect(tenantPanelPath("rmprime", "/rodolfo-melo/admin")).toBe("/rmprime/admin");
  expect(tenantPanelPath("rmprime", "/qualquer/outra-coisa")).toBe("/rmprime/admin");
});
