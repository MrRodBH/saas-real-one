// Confirmação do e-mail de contato do site: estados e regras puras, compartilhadas pela tela e pelo servidor.
export type EstadoConfirmacaoEmail = "nao-enviado" | "aguardando" | "expirado" | "confirmado";

/** O link enviado vale por 48 horas. */
export const CONFIRMACAO_VALIDADE_MS = 48 * 60 * 60 * 1000;
/** Intervalo mínimo entre dois envios para o mesmo e-mail. */
export const CONFIRMACAO_REENVIO_MS = 60 * 1000;
/** Envios permitidos por empresa a cada hora. */
export const CONFIRMACAO_LIMITE_POR_HORA = 5;

export const EMAIL_NAO_CONFIRMADO = "O e-mail de contato ainda não foi confirmado. Abra Configurações › Construtor de site › Rodapé e contatos, envie o link de confirmação e clique nele na caixa de entrada.";

export const normalizarEmailContato = (email: string) => email.trim().toLowerCase();

export interface RegistroConfirmacao { sent_at: string; expires_at: string; confirmed_at: string | null }

export function estadoDaConfirmacao(registro: RegistroConfirmacao | null | undefined, agora: Date): EstadoConfirmacaoEmail {
  if (!registro) return "nao-enviado";
  if (registro.confirmed_at) return "confirmado";
  return new Date(registro.expires_at).getTime() > agora.getTime() ? "aguardando" : "expirado";
}

/** Segundos que faltam para poder pedir outro envio; 0 quando já pode. */
export function esperaParaReenviar(registro: RegistroConfirmacao | null | undefined, agora: Date): number {
  if (!registro || registro.confirmed_at) return 0;
  const falta = new Date(registro.sent_at).getTime() + CONFIRMACAO_REENVIO_MS - agora.getTime();
  return falta > 0 ? Math.ceil(falta / 1000) : 0;
}
