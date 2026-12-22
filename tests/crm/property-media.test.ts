import { expect, test } from "bun:test";
import { propertyMediaUrl, propertyMediaError } from "../../src/lib/property-media";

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