import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock, MailWarning } from "lucide-react";
import { confirmarEmailContato } from "@/lib/api/tenant-contact-email.functions";

export const Route = createFileRoute("/confirmar-email")({
  validateSearch: (s: Record<string, unknown>): { codigo?: string } => {
    const codigo = s["codigo"];
    return typeof codigo === "string" && codigo ? { codigo } : {};
  },
  head: () => ({
    meta: [
      { title: "Confirmar e-mail de contato" },
      { name: "description", content: "Confirmação do e-mail de contato exibido no site da imobiliária." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ConfirmarEmailPage,
});

type Tela = { tipo: "carregando" } | { tipo: "confirmado"; email: string } | { tipo: "expirado" } | { tipo: "invalido" } | { tipo: "erro" };

function ConfirmarEmailPage() {
  const { codigo } = Route.useSearch();
  const confirmar = useServerFn(confirmarEmailContato);
  const [tela, setTela] = useState<Tela>({ tipo: "carregando" });

  // A confirmação só acontece no navegador de quem abriu o link; a leitura automática de e-mails não confirma nada.
  useEffect(() => {
    if (!codigo) return setTela({ tipo: "invalido" });
    let ativo = true;
    confirmar({ data: { codigo } })
      .then((r) => { if (ativo) setTela(r.estado === "confirmado" ? { tipo: "confirmado", email: r.email } : { tipo: r.estado }); })
      .catch(() => { if (ativo) setTela({ tipo: "erro" }); });
    return () => { ativo = false; };
  }, [codigo, confirmar]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-sm" role="status" aria-live="polite">
        {tela.tipo === "carregando" && <p className="text-sm text-muted-foreground">Confirmando o e-mail…</p>}
        {tela.tipo === "confirmado" && (
          <>
            <CheckCircle2 className="mx-auto size-12 text-emerald-600" aria-hidden />
            <h1 className="mt-4 text-2xl font-semibold text-foreground">E-mail confirmado</h1>
            <p className="mt-3 text-sm text-muted-foreground"><strong className="text-foreground">{tela.email}</strong> já pode aparecer no site. Volte ao painel, em Configurações › Construtor de site, e publique o site.</p>
          </>
        )}
        {tela.tipo === "expirado" && (
          <>
            <Clock className="mx-auto size-12 text-amber-600" aria-hidden />
            <h1 className="mt-4 text-2xl font-semibold text-foreground">Este link expirou</h1>
            <p className="mt-3 text-sm text-muted-foreground">O link vale por 48 horas. No painel, em Configurações › Construtor de site › Rodapé e contatos, peça um novo link.</p>
          </>
        )}
        {(tela.tipo === "invalido" || tela.tipo === "erro") && (
          <>
            <MailWarning className="mx-auto size-12 text-destructive" aria-hidden />
            <h1 className="mt-4 text-2xl font-semibold text-foreground">{tela.tipo === "erro" ? "Não foi possível confirmar agora" : "Link não reconhecido"}</h1>
            <p className="mt-3 text-sm text-muted-foreground">{tela.tipo === "erro" ? "Aguarde um instante e abra o link de novo." : "Use o link mais recente recebido por e-mail. Quando um novo link é pedido, o anterior deixa de valer."}</p>
          </>
        )}
      </div>
    </main>
  );
}
