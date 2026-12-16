// Logomarca da empresa em Dados cadastrais. Grava no mesmo rascunho do site usado pelo Construtor de site
// (campo "Logomarca" da etapa Identidade visual), pelas mesmas funções e permissões; nada é publicado aqui.
import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { registrarMidia } from "@/lib/api/media.functions";
import { getTenantConfigurationDraft, saveTenantConfigurationDraft } from "@/lib/api/tenant-configuration.functions";
import { IDENTIDADE_PAINEL_KEY, obterIdentidadePainel } from "@/lib/api/tenant-identidade.functions";
import { createUploadTarget } from "@/lib/api/uploads.functions";
import { enviarImagemDoSite, problemaDaImagem } from "@/lib/site-media-upload";

export function LogomarcaEmpresaCard({ podeEditar }: { podeEditar: boolean }) {
  const identidadeFn = useServerFn(obterIdentidadePainel);
  const estadoFn = useServerFn(getTenantConfigurationDraft);
  const salvarFn = useServerFn(saveTenantConfigurationDraft);
  const alvoFn = useServerFn(createUploadTarget);
  const registrarFn = useServerFn(registrarMidia);
  const queryClient = useQueryClient();
  const arquivo = useRef<HTMLInputElement>(null);
  const { data: identidade } = useQuery({ queryKey: IDENTIDADE_PAINEL_KEY, queryFn: () => identidadeFn(), staleTime: 10 * 60_000, retry: false });

  const gravar = useMutation({
    mutationFn: async (file: File | null) => {
      const logoId = file ? await enviarImagemDoSite(file, alvoFn, registrarFn) : null;
      // Lê o rascunho na hora de gravar para não desfazer o que foi salvo no Construtor de site.
      const estado = await estadoFn();
      await salvarFn({ data: { snapshot: { ...estado.snapshot, primary_logo: logoId }, expectedRevision: estado.expectedRevision, notes: "Dados cadastrais — logomarca" } });
      return file !== null;
    },
    onSuccess: async (enviada) => {
      await Promise.all([IDENTIDADE_PAINEL_KEY, ["website-setup-state"], ["website-setup-media"]].map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      toast.success(enviada ? "Logomarca salva. Ela já aparece no topo do painel." : "Logomarca removida.");
    },
    onError: () => toast.error("Não foi possível salvar a logomarca. Tente novamente."),
  });

  function escolher(file: File | undefined) {
    if (!file) return;
    const problema = problemaDaImagem(file);
    if (problema) return void toast.error(problema);
    gravar.mutate(file);
  }

  const logo = identidade?.logoUrl ?? null;
  return (
    <Card className="mx-auto max-w-3xl"><CardContent className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 p-5">
      <span className="flex h-20 w-28 shrink-0 items-center justify-center rounded-md border bg-muted/40 p-2">
        {logo ? <img src={logo} alt="Logomarca atual da empresa" className="max-h-full max-w-full object-contain" /> : <ImageIcon className="h-6 w-6 text-muted-foreground" aria-hidden />}
      </span>
      <div className="min-w-0 space-y-2">
        <div>
          <h3 className="font-semibold">Logomarca</h3>
          <p className="text-sm text-muted-foreground">Aparece no topo do painel assim que é enviada e entra no site na próxima publicação pelo Construtor de site. PNG com fundo transparente funciona melhor. Até 8 MB.</p>
        </div>
        {podeEditar ? (
          <div className="flex flex-wrap gap-2">
            <input ref={arquivo} type="file" accept="image/*" className="sr-only" aria-label="Arquivo da logomarca" onChange={(e) => { escolher(e.target.files?.[0]); e.target.value = ""; }} />
            <Button type="button" variant="outline" size="sm" disabled={gravar.isPending} onClick={() => arquivo.current?.click()}>
              {gravar.isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}{logo ? "Trocar logomarca" : "Enviar logomarca"}
            </Button>
            {logo ? <Button type="button" variant="ghost" size="sm" disabled={gravar.isPending} onClick={() => gravar.mutate(null)}>Remover</Button> : null}
          </div>
        ) : <p className="text-sm text-muted-foreground">Somente o administrador da empresa pode alterar a logomarca.</p>}
        {!logo ? <p className="text-xs text-muted-foreground">Sem logomarca, o topo do painel mostra o nome fantasia (ou nome comercial) informado abaixo.</p> : null}
      </div>
    </CardContent></Card>
  );
}
