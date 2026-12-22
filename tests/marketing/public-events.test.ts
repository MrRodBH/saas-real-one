import { afterEach, expect, test } from "bun:test";
import {
  VISITOR_EVENT_KEYS,
  bindingsWithVisitorEvents,
  contactEventFor,
  priceBand,
  registerPublicTracking,
  trackPublicEvent,
} from "../../src/lib/tracking/public-events";
import { TRACKING_EVENT_KEYS } from "../../src/lib/tracking/tracking-registry";
import type { PublicTrackingSnapshotDto } from "../../src/lib/tracking/tracking-contracts";
import type { TrackingConsentState } from "../../src/lib/tracking/tracking-consent";

const GA = "G-TESTE1234";
const snapshot = (enabledKeys: readonly string[]): PublicTrackingSnapshotDto => ({
  schemaVersion: 1,
  tenantResolution: "host_derived_server_authority",
  generatedAt: "2026-12-22T00:00:00.000Z",
  configurationRevision: 1,
  connectors: [{
    providerKey: "GOOGLE_ANALYTICS", providerIdentifier: GA, schemaVersion: 1, consentCategory: "ANALYTICS",
    availabilityState: "active", configurationVersion: 1, eventBindingVersion: 1,
    bindings: TRACKING_EVENT_KEYS.map((eventKey) => ({ eventKey, enabled: enabledKeys.includes(eventKey) })),
  }],
  consent: { schemaVersion: 1, noticeEnabled: true, analyticsMode: "opt_in", marketingMode: "opt_in", policyRevision: 1 },
  csp: { strategy: "external_loader_module_no_inline_provider_script", nonceRequiredForProviderRuntime: false, wildcardOrigins: false, scriptOrigins: [], connectOrigins: [], imageOrigins: [] },
  arbitraryTenantJavaScript: false,
  fakeProviderDelivery: false,
});
const consent = (analytics: boolean): TrackingConsentState => ({
  status: "granted_or_restricted",
  choice: { schemaVersion: 1, policyRevision: 1, analytics, marketing: false, decidedAt: "2026-12-22T00:00:00.000Z", source: "user_choice" },
});
const unknown: TrackingConsentState = { status: "unknown", choice: null };

function fakeBrowser() {
  const sent: unknown[][] = [];
  (globalThis as Record<string, unknown>)["window"] = {
    gtag: (...args: unknown[]) => { sent.push(args); },
    __rmPrimeTrackingLoaded: { GOOGLE_ANALYTICS: GA },
  };
  return sent;
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
  registerPublicTracking(null);
  delete (globalThis as Record<string, unknown>)["window"];
});

test("ativar um código liga visitas, fichas, formulários e cliques de contato e preserva escolhas já feitas", () => {
  const inicial = TRACKING_EVENT_KEYS.map((eventKey) => ({ eventKey, enabled: eventKey === "page_view" || eventKey === "campaign_view" }));
  const next = bindingsWithVisitorEvents(inicial);
  expect(next).toHaveLength(TRACKING_EVENT_KEYS.length);
  const ligados = next!.filter((item) => item.enabled).map((item) => item.eventKey).sort();
  expect(ligados).toEqual([...VISITOR_EVENT_KEYS, "campaign_view"].sort());
  expect(bindingsWithVisitorEvents(next!)).toBeNull();
});

test("links de contato viram o evento certo e links comuns não registram nada", () => {
  expect(contactEventFor("https://wa.me/5531987008880?text=oi")).toBe("whatsapp_click");
  expect(contactEventFor("tel:31987008880")).toBe("phone_click");
  expect(contactEventFor("mailto:contato@exemplo.com.br")).toBe("email_click");
  expect(contactEventFor("https://www.instagram.com/imobiliaria")).toBeNull();
  expect(contactEventFor("/contato")).toBeNull();
});

test("o preço do imóvel segue como faixa, nunca o valor exato", () => {
  expect(priceBand(250_000)).toBe("ate-300-mil");
  expect(priceBand("850000")).toBe("600-mil-a-1-milhao");
  expect(priceBand(3_500_000)).toBe("acima-de-2-milhoes");
  expect(priceBand(null)).toBeUndefined();
  expect(priceBand(0)).toBeUndefined();
});

test("com aceite de análise, a ficha vista e o formulário enviado chegam ao Google Analytics", async () => {
  const sent = fakeBrowser();
  registerPublicTracking({ snapshot: snapshot(VISITOR_EVENT_KEYS), consent: consent(true) });
  await trackPublicEvent("view_property", { propertyReference: "RM-102", propertyType: "Apartamento", city: undefined, priceBand: priceBand(850_000) });
  await trackPublicEvent("submit_public_form", { formKey: "contato", formType: "lead" });
  await trackPublicEvent("whatsapp_click", { placement: "botao-flutuante" });
  expect(sent).toEqual([
    ["event", "view_item", { propertyReference: "RM-102", propertyType: "Apartamento", priceBand: "600-mil-a-1-milhao" }],
    ["event", "generate_lead", { formKey: "contato", formType: "lead" }],
    ["event", "whatsapp_click", { placement: "botao-flutuante" }],
  ]);
});

test("sem aceite do visitante nada é enviado", async () => {
  const sent = fakeBrowser();
  registerPublicTracking({ snapshot: snapshot(VISITOR_EVENT_KEYS), consent: consent(false) });
  const result = await trackPublicEvent("whatsapp_click", { placement: "site" });
  expect(result?.providerResults[0]?.state).toBe("consent_required");
  expect(sent).toEqual([]);
});

test("evento anterior à escolha aguarda e segue a decisão do visitante", async () => {
  const sent = fakeBrowser();
  registerPublicTracking({ snapshot: snapshot(VISITOR_EVENT_KEYS), consent: unknown });
  await trackPublicEvent("view_property", { propertyReference: "RM-102" });
  expect(sent).toEqual([]);
  registerPublicTracking({ snapshot: snapshot(VISITOR_EVENT_KEYS), consent: consent(true) });
  await settle();
  expect(sent).toEqual([["event", "view_item", { propertyReference: "RM-102" }]]);
});

test("evento desligado no código não é enviado e dado pessoal é recusado", async () => {
  const sent = fakeBrowser();
  registerPublicTracking({ snapshot: snapshot(["page_view"]), consent: consent(true) });
  await trackPublicEvent("whatsapp_click", { placement: "site" });
  registerPublicTracking({ snapshot: snapshot(VISITOR_EVENT_KEYS), consent: consent(true) });
  expect(await trackPublicEvent("submit_public_form", { formKey: "contato", email: "a@b.com" })).toBeNull();
  expect(sent).toEqual([]);
});
