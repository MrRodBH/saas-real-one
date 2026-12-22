import { expect, test } from "bun:test";
import { propertyMediaUrl, propertyMediaError } from "../../src/lib/property-media";
import { websiteFramePolicy } from "../../src/lib/website-preview-policy";

test("vídeo aceita YouTube compartilhado, Shorts e Vimeo", () => {
  expect(propertyMediaUrl("https://youtu.be/abc_123", "video")).toBe("https://www.youtube.com/embed/abc_123");
  expect(propertyMediaUrl("https://www.youtube.com/shorts/abc_123", "video")).toBe("https://www.youtube.com/embed/abc_123");
  expect(propertyMediaUrl("https://vimeo.com/123456789", "video")).toBe("https://player.vimeo.com/video/123456789");
});
test("Vimeo mantém o código de vídeo não listado e remove reprodução automática", () => {
  expect(propertyMediaUrl("https://vimeo.com/123456789/ab123", "video")).toBe("https://player.vimeo.com/video/123456789?h=ab123");
  expect(propertyMediaUrl("https://player.vimeo.com/video/123456789?h=ab123&autoplay=1", "video")).toBe("https://player.vimeo.com/video/123456789?h=ab123");
});
test("tour aceita Matterport e Kuula, separados de vídeo", () => {
  expect(propertyMediaUrl("https://my.matterport.com/show/?m=abc123", "tour")).toBe("https://my.matterport.com/show/?m=abc123");
  expect(propertyMediaUrl("https://kuula.co/share/collection/abc123", "tour")).toBe("https://kuula.co/share/collection/abc123");
  expect(propertyMediaUrl("https://youtu.be/abc123", "tour")).toBeNull();
  expect(propertyMediaUrl("https://my.matterport.com/show/?m=abc123", "video")).toBeNull();
});
test("campos vazios removem mídia e não bloqueiam cadastro", () => {
  for (const kind of ["video", "tour"] as const) {
    expect(propertyMediaError("", kind)).toBeNull();
    expect(propertyMediaUrl(null, kind)).toBeNull();
  }
});
test("recusa links inseguros, incompletos e múltiplos em vez de ignorar os demais", () => {
  for (const url of ["http://youtu.be/abc", "https://youtube.com.evil.test/embed/abc", "https://www.youtube.com/embed/", "https://user:pass@youtu.be/abc", "https://youtu.be:444/abc", "https://youtu.be/abc\nhttps://youtu.be/def"]) {
    expect(propertyMediaUrl(url, "video")).toBeNull();
    expect(propertyMediaError(url, "video")).not.toBeNull();
  }
  expect(propertyMediaUrl("https://my.matterport.com/show/", "tour")).toBeNull();
  expect(propertyMediaUrl("https://kuula.co/share/", "tour")).toBeNull();
});

test("só o quadro isolado libera o provedor validado; telas existentes continuam protegidas", () => {
  const params = new URLSearchParams({ tipo: "video", url: "https://youtu.be/abc123" });
  expect(websiteFramePolicy(`https://example.com/midia-imovel?${params}`)).toEqual({ source: "frame-src https://www.youtube.com", ancestors: "frame-ancestors 'self'" });
  for (const [tipo, url, origin] of [
    ["video", "https://vimeo.com/123456789", "https://player.vimeo.com"],
    ["tour", "https://my.matterport.com/show/?m=abc123", "https://my.matterport.com"],
    ["tour", "https://kuula.co/share/abc123", "https://kuula.co"],
  ]) {
    const search = new URLSearchParams({ tipo: tipo!, url: url! });
    expect(websiteFramePolicy(`https://example.com/midia-imovel?${search}`).source).toBe(`frame-src ${origin}`);
  }
  expect(websiteFramePolicy("https://example.com/midia-imovel?tipo=video&url=https://evil.test").source).toBe("frame-src 'self'");
  for (const path of ["/", "/imovel/teste", "/plataforma", "/demonstracao", "/auth", "/empresa/admin"]) {
    expect(websiteFramePolicy(`https://example.com${path}`).source).toBe("frame-src 'self'");
  }
});