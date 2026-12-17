// Confirmação do e-mail de contato da empresa: o link só prova a caixa quando é aberto por quem recebeu a mensagem.
// O banco chega por parâmetro para a regra ser testada sem rede; o código do link nunca é guardado em claro.
import { isContactEmail } from "@/lib/site-templates/contact-links";
import {
  CONFIRMACAO_LIMITE_POR_HORA, CONFIRMACAO_VALIDADE_MS, esperaParaReenviar, estadoDaConfirmacao, normalizarEmailContato,
  type EstadoConfirmacaoEmail, type RegistroConfirmacao,
} from "@/lib/site-templates/contact-email-confirmation";

const TABELA = "tenant_contact_email_verifications";
const CAMPOS = "sent_at, expires_at, confirmed_at";

export async function hashDoCodigo(codigo: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codigo)));
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function novoCodigo(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function lerRegistro(db: any, tenantId: string, email: string): Promise<RegistroConfirmacao | null> {
  const { data, error } = await db.from(TABELA).select(CAMPOS).eq("tenant_id", tenantId).eq("email", email).maybeSingle();
  if (error) throw new Error("Não foi possível consultar a confirmação do e-mail agora. Tente novamente.");
  return (data as RegistroConfirmacao | null) ?? null;
}

export async function estadoDoEmailDeContato(db: any, tenantId: string, email: string, agora: Date): Promise<EstadoConfirmacaoEmail> {
  return estadoDaConfirmacao(await lerRegistro(db, tenantId, normalizarEmailContato(email)), agora);
}

export type ResultadoPedido =
  | { ok: true; estado: EstadoConfirmacaoEmail }
  | { ok: false; estado: EstadoConfirmacaoEmail; erro: string };

/** Envia (ou reenvia) o link. `enviar` recebe o código em claro, que só existe dentro da mensagem. */
export async function pedirConfirmacaoDoEmail(db: any, entrada: {
  tenantId: string; userId: string; email: string; agora: Date;
  enviar: (dados: { email: string; codigo: string }) => Promise<{ ok: boolean; reason?: string }>;
}): Promise<ResultadoPedido> {
  const email = normalizarEmailContato(entrada.email);
  if (!isContactEmail(email)) return { ok: false, estado: "nao-enviado", erro: "Confira o e-mail: ele deve ter o formato nome@provedor.com.br." };
  const atual = await lerRegistro(db, entrada.tenantId, email);
  const estado = estadoDaConfirmacao(atual, entrada.agora);
  if (estado === "confirmado") return { ok: true, estado };
  const espera = esperaParaReenviar(atual, entrada.agora);
  if (espera > 0) return { ok: false, estado, erro: `O link acabou de ser enviado. Aguarde ${espera} segundos para pedir outro.` };

  const umaHoraAtras = new Date(entrada.agora.getTime() - 60 * 60 * 1000).toISOString();
  const recentes = await db.from(TABELA).select("id", { count: "exact", head: true }).eq("tenant_id", entrada.tenantId).gte("sent_at", umaHoraAtras);
  if (recentes.error) throw new Error("Não foi possível enviar o link agora. Tente novamente.");
  if ((recentes.count ?? 0) >= CONFIRMACAO_LIMITE_POR_HORA) return { ok: false, estado, erro: "Muitos envios em pouco tempo. Aguarde uma hora e tente de novo." };

  const codigo = novoCodigo();
  const gravacao = await db.from(TABELA).upsert({
    tenant_id: entrada.tenantId, email, token_hash: await hashDoCodigo(codigo), requested_by: entrada.userId,
    sent_at: entrada.agora.toISOString(), expires_at: new Date(entrada.agora.getTime() + CONFIRMACAO_VALIDADE_MS).toISOString(), confirmed_at: null,
  }, { onConflict: "tenant_id,email" });
  if (gravacao.error) throw new Error("Não foi possível enviar o link agora. Tente novamente.");

  const envio = await entrada.enviar({ email, codigo });
  if (!envio.ok) {
    // Sem mensagem enviada não há o que aguardar: libera uma nova tentativa imediata.
    await db.from(TABELA).delete().eq("tenant_id", entrada.tenantId).eq("email", email);
    return {
      ok: false, estado: "nao-enviado",
      erro: envio.reason === "suppressed"
        ? "Este e-mail recusou mensagens da plataforma anteriormente. Use outro e-mail ou fale com o suporte."
        : "Não foi possível enviar o link agora. Tente novamente em alguns minutos.",
    };
  }
  return { ok: true, estado: "aguardando" };
}

export type ResultadoConfirmacao = { estado: "confirmado"; email: string } | { estado: "expirado" | "invalido" };

/** Chamado pela página aberta a partir do link. Confirmar duas vezes dá o mesmo resultado. */
export async function confirmarEmailPorCodigo(db: any, codigo: string, agora: Date): Promise<ResultadoConfirmacao> {
  if (!/^[0-9a-f]{64}$/.test(codigo)) return { estado: "invalido" };
  const hash = await hashDoCodigo(codigo);
  const { data, error } = await db.from(TABELA).select(`id, email, ${CAMPOS}`).eq("token_hash", hash).maybeSingle();
  if (error) throw new Error("Não foi possível confirmar agora. Tente novamente.");
  if (!data) return { estado: "invalido" };
  const estado = estadoDaConfirmacao(data as RegistroConfirmacao, agora);
  if (estado === "expirado") return { estado: "expirado" };
  if (estado !== "confirmado") {
    const { error: falha } = await db.from(TABELA).update({ confirmed_at: agora.toISOString() }).eq("id", data.id);
    if (falha) throw new Error("Não foi possível confirmar agora. Tente novamente.");
  }
  return { estado: "confirmado", email: data.email as string };
}

/** Usado na publicação do site: e-mail preenchido só vai ao ar depois de confirmado. */
export async function emailDeContatoLiberado(db: any, tenantId: string, email: unknown, agora: Date): Promise<boolean> {
  const valor = typeof email === "string" ? normalizarEmailContato(email) : "";
  if (!valor) return true;
  return (await estadoDoEmailDeContato(db, tenantId, valor, agora)) === "confirmado";
}
