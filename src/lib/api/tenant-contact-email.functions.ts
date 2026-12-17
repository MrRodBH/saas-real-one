// Confirmação do e-mail de contato do site. A empresa vem sempre do acesso conectado (requireTenant);
// a página do link é pública e só aceita o código recebido na caixa de entrada.
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireTenant } from "@/integrations/supabase/tenant-middleware";
import { authorizeTenantConfigurationOperation } from "@/lib/api/tenant-configuration-authority.server";
import { confirmarEmailPorCodigo, estadoDoEmailDeContato, pedirConfirmacaoDoEmail } from "@/lib/api/tenant-contact-email.server";
import type { EstadoConfirmacaoEmail } from "@/lib/site-templates/contact-email-confirmation";

const emailSchema = z.object({ email: z.string().trim().min(3).max(254) }).strict();
const trusted = (context: any) => ({ userId: context.userId as string, tenant: context.tenant });

export const obterConfirmacaoEmailContato = createServerFn({ method: "GET" })
  .middleware([requireTenant])
  .inputValidator((entrada: { email: string }) => emailSchema.parse(entrada))
  .handler(async ({ data, context }): Promise<{ estado: EstadoConfirmacaoEmail }> => {
    const { tenantId } = await authorizeTenantConfigurationOperation(trusted(context), "visualizar");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return { estado: await estadoDoEmailDeContato(supabaseAdmin, tenantId, data.email, new Date()) };
  });

export const enviarConfirmacaoEmailContato = createServerFn({ method: "POST" })
  .middleware([requireTenant])
  .inputValidator((entrada: { email: string }) => emailSchema.parse(entrada))
  .handler(async ({ data, context }): Promise<{ ok: boolean; estado: EstadoConfirmacaoEmail; erro?: string }> => {
    const { tenantId } = await authorizeTenantConfigurationOperation(trusted(context), "editar");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { lerIdentidadePainel } = await import("@/lib/api/tenant-identidade.server");
    const { enqueueTransactional } = await import("@/lib/email/notify.server");
    const origem = new URL(getRequest().url).origin;
    const empresa = (await lerIdentidadePainel(tenantId)).nome;
    return pedirConfirmacaoDoEmail(supabaseAdmin, {
      tenantId, userId: context.userId, email: data.email, agora: new Date(),
      enviar: ({ email, codigo }) => enqueueTransactional({
        templateName: "confirmar-email-contato", to: email, fromName: "Real One",
        templateData: { empresa, email, link: `${origem}/confirmar-email?codigo=${codigo}` },
      }),
    });
  });

export const confirmarEmailContato = createServerFn({ method: "POST" })
  .inputValidator((entrada: { codigo: string }) => z.object({ codigo: z.string().max(128) }).strict().parse(entrada))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return confirmarEmailPorCodigo(supabaseAdmin, data.codigo, new Date());
  });
