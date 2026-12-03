import { formatEgp } from "./money";

/** What `GET /api/admin/events` sends (backend staff-events.service.ts). */
export interface StaffEvent {
  type: "order_placed" | "proof_uploaded";
  orderId: number;
  reference: string;
  customerName: string;
  totalPiastres: number;
  /** `proof_uploaded`: how many pictures that upload carried. */
  count?: number;
  at: string;
}

/** One line of the bell, and the toast for it. `title` is English: the screen translates it. */
export interface Alert {
  key: string;
  type: StaffEvent["type"];
  orderId: number;
  title: string;
  detail: string;
  href: string;
  at: string;
}

/** The bell keeps this many, newest first. */
export const MAX_ALERTS = 20;

/** Reads one event's data, or null when it is not a staff event (never thrown on). */
export function parseStaffEvent(type: string, data: string): StaffEvent | null {
  if (type !== "order_placed" && type !== "proof_uploaded") return null;
  try {
    const event = JSON.parse(data) as Partial<StaffEvent>;
    if (typeof event.orderId !== "number" || typeof event.reference !== "string") return null;
    return {
      type,
      orderId: event.orderId,
      reference: event.reference,
      customerName: typeof event.customerName === "string" ? event.customerName : "",
      totalPiastres: typeof event.totalPiastres === "number" ? event.totalPiastres : 0,
      count: typeof event.count === "number" ? event.count : undefined,
      at: typeof event.at === "string" ? event.at : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

/** The alert an event makes: "New order #12 · 1,839 EGP", "2 payment photos for order #12". */
export function alertOf(event: StaffEvent): Alert {
  const count = event.count ?? 1;
  const title =
    event.type === "order_placed"
      ? `New order #${event.orderId} · ${formatEgp(event.totalPiastres)} EGP`
      : count === 1
        ? `Payment photo for order #${event.orderId}`
        : `${count} payment photos for order #${event.orderId}`;
  return {
    key: `${event.type}:${event.orderId}:${event.at}`,
    type: event.type,
    orderId: event.orderId,
    title,
    detail: [event.reference, event.customerName].filter(Boolean).join(" · "),
    href: `/orders/${event.orderId}`,
    at: event.at,
  };
}

/** Newest first, no duplicates, at most MAX_ALERTS. */
export function addAlert(list: readonly Alert[], alert: Alert): Alert[] {
  return [alert, ...list.filter((item) => item.key !== alert.key)].slice(0, MAX_ALERTS);
}

const clean = (pathname: string) => pathname.replace(/\/+$/, "") || "/";

/** Whether the screen at `pathname` shows this order's news: the home page, the orders list, the order itself. */
export function showsOrder(pathname: string, orderId: number): boolean {
  const path = clean(pathname);
  return path === "/" || path === "/orders" || path === `/orders/${orderId}`;
}

/** Whether the screen at `pathname` shows orders at all (any of them may have changed while offline). */
export function isOrderScreen(pathname: string): boolean {
  const path = clean(pathname);
  return path === "/" || path === "/orders" || /^\/orders\/\d+$/.test(path);
}
