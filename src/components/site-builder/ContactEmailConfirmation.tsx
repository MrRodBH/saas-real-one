import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { enviarConfirmacaoEmailContato, obterConfirmacaoEmailContato } from "@/lib/api/tenant-contact-email.functions";
import { normalizarEmailContato, type EstadoConfirmacaoEmail } from "@/lib/site-templates/contact-email-confirmation";
import { isContactEmail } from "@/lib/site-templates/contact-links";

const chave = (email: string) => ["contact-email-confirmation", email] as const;

/** Situação do e-mail digitado; consulta só depois que a pessoa para de digitar e acompanha sozinha enquanto aguarda o clique no link. */
export function useContactEmailConfirmation(digitado: string) {
  const email = normalizarEmailContato(digitado);
  const [pronto, setPronto] = useState(email);
  useEffect(() => {
    const timer = setTimeout(() => setPronto(email), 500);
    return () => clearTimeout(timer);
  }, [email]);
  const consultar = useServerFn(obterConfirmacaoEmailContato);
  const valido = isContactEmail(pronto) && pronto === email;
  const query = useQuery({
    queryKey: chave(pronto),
    queryFn: () => consultar({ data: { email: pronto } }),
    enabled: valido,
    retry: false,
    refetchInterval: (q) => (q.state.data?.estado === "aguardando" ? 5000 : false),
  });
  const estado: EstadoConfirmacaoEmail | null = valido ? query.data?.estado ?? null : null;
  return { email, valido, estado, falhou: valido && query.isError, conferir: () => query.refetch() };
}

export function ContactEmailConfirmation({ confirmacao }: { confirmacao: ReturnType<typeof useContactEmailConfirmation> }) {
  const { email, valido, estado, falhou, conferir } = confirmacao;
  const enviar = useServerFn(enviarConfirmacaoEmailContato);
  const qc = useQueryClient();
  const envio = useMutation({
    mutationFn: () => enviar({ data: { email } }),
    onSuccess: (r) => {
      qc.setQueryData(chave(email), { estado: r.estado });
      if (r.ok) toast.success(r.estado === "confirmado" ? "Este e-mail já está confirmado." : `Link enviado para ${email}.`);
      else toast.error(r.erro ?? "Não foi possível enviar o link agora.");
    },
    onError: () => toast.error("Não foi possível enviar o link agora. Tente novamente."),
  });
  if (!valido) return null;

  if (estado === "confirmado") {
    return <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700" role="status"><CheckCircle2 className="size-4" aria-hidden />E-mail confirmado.</p>;
  }
  const texto = falhou ? "Não foi possível consultar a confirmação deste e-mail."
    : estado === null ? "Consultando a confirmação…"
    : estado === "aguardando" ? "Enviamos um link para este e-mail. Abra a caixa de entrada (e a pasta de spam) e clique em “Confirmar este e-mail”. Esta tela atualiza sozinha."
    : estado === "expirado" ? "O link enviado expirou. Peça um novo para confirmar este e-mail."
    : "Para aparecer no site, este e-mail precisa ser confirmado: enviamos um link e você clica nele na caixa de entrada.";
  return (
    <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950" role="status">
      <p>{texto}</p>
      {falhou
        ? <Button type="button" size="sm" variant="outline" onClick={() => void conferir()}>Tentar de novo</Button>
        : estado !== null && (
          <Button type="button" size="sm" variant="outline" disabled={envio.isPending} onClick={() => envio.mutate()}>
            {envio.isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <MailCheck className="mr-2 size-4" />}
            {estado === "aguardando" ? "Enviar o link de novo" : estado === "expirado" ? "Enviar novo link" : "Enviar link de confirmação"}
          </Button>
        )}
    </div>
  );
}
