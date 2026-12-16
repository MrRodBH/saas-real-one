import { expect, test } from "bun:test";
import { nomeDoPainel } from "../../src/lib/painel-identidade";
import { websiteFramePolicy } from "../../src/lib/website-preview-policy";
import { problemaDaImagem } from "../../src/lib/site-media-upload";

test("o topo do painel mostra o nome da empresa, não o nome da pessoa que contratou", () => {
  expect(nomeDoPainel({ nomeComercial: "RM Prime Imóveis", tipo: "pf", nomeLegal: "Rodolfo Melo", nomeContratado: "Rodolfo Melo" })).toBe("RM Prime Imóveis");
});

test("sem nome fantasia, vale o nome da imobiliária do construtor e depois a razão social da empresa", () => {
  expect(nomeDoPainel({ nomeComercial: " ", nomeSite: "Imobiliária Horizonte", tipo: "pj", nomeLegal: "Horizonte Ltda", nomeContratado: "Ana Souza" })).toBe("Imobiliária Horizonte");
  expect(nomeDoPainel({ tipo: "pj", nomeLegal: "Horizonte Ltda", nomeContratado: "Ana Souza" })).toBe("Horizonte Ltda");
});

test("o nome da contratação só aparece quando não há nenhum nome de empresa", () => {
  expect(nomeDoPainel({ tipo: "pf", nomeLegal: "Ana Souza Lima", nomeContratado: "Ana Souza" })).toBe("Ana Souza");
  expect(nomeDoPainel({})).toBe("Sua empresa");
});

test("toda página permite quadros somente do próprio site, para a prévia do construtor abrir vindo de qualquer entrada", () => {
  for (const caminho of ["/", "/plataforma", "/demonstracao", "/auth", "/rodolfo-melo/admin/site"]) {
    expect(websiteFramePolicy(`https://realone.com.br${caminho}`).source).toBe("frame-src 'self'");
  }
});

test("somente a prévia pode ser exibida dentro de um quadro, e só pelo próprio site", () => {
  expect(websiteFramePolicy("https://realone.com.br/previa-site").ancestors).toBe("frame-ancestors 'self'");
  expect(websiteFramePolicy("https://realone.com.br/?__preview=1").ancestors).toBe("frame-ancestors 'self'");
  for (const caminho of ["/", "/demonstracao", "/auth", "/rodolfo-melo/admin/site"]) {
    expect(websiteFramePolicy(`https://realone.com.br${caminho}`).ancestors).toBe("frame-ancestors 'none'");
  }
});

test("a logomarca aceita apenas imagem de até 8 MB", () => {
  expect(problemaDaImagem({ type: "image/png", size: 8 * 1024 * 1024 })).toBeNull();
  expect(problemaDaImagem({ type: "image/png", size: 8 * 1024 * 1024 + 1 })).toBe("A imagem deve ter no máximo 8 MB.");
  expect(problemaDaImagem({ type: "application/pdf", size: 10 })).toBe("Envie um arquivo de imagem (PNG, JPG, WEBP ou SVG).");
});
