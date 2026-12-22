import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { propertyMediaUrl, type PropertyMediaKind } from "@/lib/property-media";

/** Só cria o quadro após uma escolha explícita; mudar de imóvel reinicia a escolha. */
export function PropertyMedia({ url, kind }: { url: string | null; kind: PropertyMediaKind }) {
  const normalized = propertyMediaUrl(url, kind);
  if (!normalized) return null;
  return <MediaPlayer key={`${kind}:${normalized}`} url={normalized} kind={kind} />;
}

function MediaPlayer({ url, kind }: { url: string; kind: PropertyMediaKind }) {
  const [started, setStarted] = useState(false);
  const title = kind === "video" ? "Vídeo do imóvel" : "Tour virtual 360°";
  const action = kind === "video" ? "Assistir ao vídeo" : "Iniciar tour virtual";
  const source = `/midia-imovel?${new URLSearchParams({ tipo: kind, url })}`;
  return <section aria-label={title}>
    <div className="aspect-video overflow-hidden rounded-md border border-border bg-muted">
      {started ? <iframe title={title} src={source} allow="fullscreen; picture-in-picture; xr-spatial-tracking; gyroscope; accelerometer" allowFullScreen referrerPolicy="same-origin" className="h-full w-full" />
        : <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
          <p className="text-sm text-muted-foreground">{kind === "video" ? "Conheça o imóvel em vídeo." : "Explore os ambientes no tour virtual."}</p>
          <Button onClick={() => setStarted(true)}><Play className="mr-2 size-4" />{action}</Button>
          <p className="text-xs text-muted-foreground">O conteúdo do provedor só é carregado quando você inicia.</p>
        </div>}
    </div>
    <a href={url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm text-primary underline underline-offset-4"><ExternalLink className="size-4" />Abrir {kind === "video" ? "vídeo" : "tour"} em outra janela</a>
  </section>;
}