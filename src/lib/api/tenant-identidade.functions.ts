// Nome e logomarca mostrados no topo do painel, para qualquer usuário ativo da empresa conectada.
import { createServerFn } from "@tanstack/react-start";
import { requireTenant } from "@/integrations/supabase/tenant-middleware";
import { lerIdentidadePainel, type IdentidadePainelDto } from "./tenant-identidade.server";

export const IDENTIDADE_PAINEL_KEY = ["painel-identidade"] as const;

export const obterIdentidadePainel = createServerFn({ method: "GET" })
  .middleware([requireTenant])
  .handler(async ({ context }): Promise<IdentidadePainelDto> => lerIdentidadePainel(context.tenant.tenantId));
