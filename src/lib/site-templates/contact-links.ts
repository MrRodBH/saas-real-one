// Contatos do site: conferência do que foi digitado e links que abrem o aplicativo do visitante. Puro, sem acesso a dados.
import { isValidPhoneBR, maskPhoneBR } from "../phone-br";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isContactEmail = (value: string) => value.length <= 254 && EMAIL_RE.test(value);

/** Abre o aplicativo de e-mail padrão do visitante (Gmail, Outlook, Mail…); null quando o endereço não serve. */
export function emailHref(email: string): string | null {
  const value = email.trim();
  return isContactEmail(value) ? `mailto:${value}` : null;
}

/** Abre o discador do aparelho do visitante; números brasileiros recebem o código do país. */
export function phoneHref(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  return `tel:+${digits.length <= 11 ? `55${digits}` : digits}`;
}

/** Aviso mostrado abaixo do campo no construtor; null quando o campo está vazio ou correto. */
export function contactFieldProblem(kind: "phone" | "email", value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (kind === "email") return isContactEmail(v) ? null : "Confira o e-mail: ele deve ter o formato nome@provedor.com.br.";
  return isValidPhoneBR(v) ? null : "Confira o número: informe o DDD e todos os dígitos. Ex.: (31) 98888-0000.";
}

/** Formata enquanto a pessoa digita: (31) 98888-0000 ou (31) 3333-0000. Um número colado com +55 perde o código do país. */
export function maskContactPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  return maskPhoneBR(digits.length > 11 && digits.startsWith("55") ? digits.slice(2) : digits);
}
