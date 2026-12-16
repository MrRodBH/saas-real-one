import { workspaceTenantMark } from '@/components/brand/TenantBrand';
import { createFileRoute, Outlet, redirect, Link, useRouter } from "@tanstack/react-router";
import { meuTenantWorkspace } from "@/lib/api/tenant.functions";
import { IDENTIDADE_PAINEL_KEY, obterIdentidadePainel } from "@/lib/api/tenant-identidade.functions";
import { supabase } from "@/integrations/supabase/client";
import { loginNavigation, tenantPanelPath } from '@/lib/auth/tenant-login-navigation';

export const Route = createFileRoute("/_authenticated/$tenantSlug/admin")({
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ ...loginNavigation(location.pathname, location.searchStr), replace: true });
  },
  loader: async ({ params, context, location }) => {
    const tenant = await meuTenantWorkspace();
    // The address name is navigation only: access comes from the verified membership above.
    // A stale name (changed with the ready address) opens the same screen under the current one.
    if (params.tenantSlug !== tenant.slug) {
      throw redirect({ href: tenantPanelPath(tenant.slug, location.pathname, location.searchStr), replace: true });
    }
    // Nome da aba: o mesmo nome da empresa mostrado no topo do painel. Uma falha aqui nunca impede a entrada.
    const identidade = await context.queryClient
      .ensureQueryData({ queryKey: IDENTIDADE_PAINEL_KEY, queryFn: () => obterIdentidadePainel(), staleTime: 10 * 60_000 })
      .catch(() => null);
    return { tenant, nomeEmpresa: identidade?.nome ?? null };
  },
  head: ({loaderData}) => {
    const icon = workspaceTenantMark(loaderData?.tenant);
    return {
      meta: [{ title: loaderData?.nomeEmpresa || loaderData?.tenant?.name || 'Painel da empresa' }],
      links: icon ? [{rel:'icon',type:'image/png',href:icon}] : [],
    };
  },
  component: () => <Outlet />,
  errorComponent: AdminNavigationError,
});

function AdminNavigationError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const { tenantSlug } = Route.useParams();
  return <section className="rounded-xl border bg-card p-6 space-y-4" role="alert">
    <h1 className="font-display text-2xl">Não foi possível abrir a empresa</h1>
    <p>Não foi possível confirmar o acesso. Tente novamente ou volte ao acesso da empresa.</p>
    <div className="flex flex-wrap gap-3">
      <button type="button" className="rounded-lg border px-4 py-2" onClick={() => { void router.invalidate(); reset(); }}>Tentar novamente</button>
      <Link to="/$tenantSlug/auth" params={{ tenantSlug }} search={{ next: `/${tenantSlug}/admin` }} className="rounded-lg border px-4 py-2">Voltar ao acesso da empresa</Link>
    </div>
  </section>;
}
