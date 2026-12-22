// Visitor events of the public website (page views and contact conversions).
// Browser-safe: pages call trackPublicEvent; the consent banner registers what may be sent.
import { dispatchCataloguedTrackingEvent } from "@/lib/tracking/public-tracking-runtime";
import type { TrackingConsentState } from "@/lib/tracking/tracking-consent";
import type { PublicTrackingSnapshotDto, TrackingDispatchResult } from "@/lib/tracking/tracking-contracts";
import { TRACKING_EVENT_KEYS, type TrackingEventKey } from "@/lib/tracking/tracking-registry";

/** Events the public pages send once a code is active in Marketing. */
export const VISITOR_EVENT_KEYS = [
  "page_view",
  "view_property",
  "submit_public_form",
  "whatsapp_click",
  "phone_click",
  "email_click",
] as const satisfies readonly TrackingEventKey[];

type Binding = { eventKey: TrackingEventKey; enabled: boolean };
const isVisitorEvent = (key: TrackingEventKey) => (VISITOR_EVENT_KEYS as readonly TrackingEventKey[]).includes(key);

/** Complete binding set with the visitor events switched on; other choices are kept. Null when nothing changes. */
export function bindingsWithVisitorEvents(current: readonly Binding[]): Binding[] | null {
  const saved = new Map(current.map((item) => [item.eventKey, item.enabled]));
  const next = TRACKING_EVENT_KEYS.map((eventKey) => ({
    eventKey,
    enabled: isVisitorEvent(eventKey) || saved.get(eventKey) === true,
  }));
  return next.every((item) => saved.get(item.eventKey) === item.enabled) ? null : next;
}

type PublicTrackingContext = { snapshot: PublicTrackingSnapshotDto; consent: TrackingConsentState };
type Payload = Record<string, string | number | boolean | string[] | null | undefined>;

const MAX_WAITING = 20;
let context: PublicTrackingContext | null = null;
let waiting: Array<{ eventKey: TrackingEventKey; payload: Payload }> = [];

function send(target: PublicTrackingContext, eventKey: TrackingEventKey, payload: Payload) {
  const clean = Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""));
  return dispatchCataloguedTrackingEvent({ ...target, eventKey, payload: clean }).catch(() => null);
}

/** Called by the consent banner. Events raised before the visitor chose wait here and follow the choice. */
export function registerPublicTracking(next: PublicTrackingContext | null): void {
  context = next;
  if (!next || next.consent.status === "unknown") return;
  const held = waiting;
  waiting = [];
  for (const item of held) void send(next, item.eventKey, item.payload);
}

export function trackPublicEvent(eventKey: TrackingEventKey, payload: Payload = {}): Promise<TrackingDispatchResult | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!context || context.consent.status === "unknown") {
    if (waiting.length < MAX_WAITING) waiting.push({ eventKey, payload });
    return Promise.resolve(null);
  }
  return send(context, eventKey, payload);
}

/** Which contact event a clicked link is; null for ordinary links. */
export function contactEventFor(href: string | null | undefined): "whatsapp_click" | "phone_click" | "email_click" | null {
  const value = (href ?? "").trim().toLowerCase();
  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//.test(value)) return "whatsapp_click";
  if (value.startsWith("tel:")) return "phone_click";
  if (value.startsWith("mailto:")) return "email_click";
  return null;
}

export function trackContactLink(href: string | null | undefined, placement: string): void {
  const eventKey = contactEventFor(href);
  if (eventKey) void trackPublicEvent(eventKey, { placement });
}

/** Price range instead of the exact price. */
export function priceBand(value: unknown): string | undefined {
  const price = Number(value);
  if (!Number.isFinite(price) || price <= 0) return undefined;
  if (price < 300_000) return "ate-300-mil";
  if (price < 600_000) return "300-a-600-mil";
  if (price < 1_000_000) return "600-mil-a-1-milhao";
  if (price < 2_000_000) return "1-a-2-milhoes";
  return "acima-de-2-milhoes";
}
