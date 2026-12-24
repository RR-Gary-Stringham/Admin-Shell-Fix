import {
  ADMIN_NAV,
  type AdminRouteId,
  isAdminRoute,
  type AdminPage,
  type AdminSlug,
  getAdminPageBySlug,
} from "@lib/navigation";
import type { AdminCapability } from "@lib/auth.ts";

/** App Router paths mirror the delivered dashboard route ids or page slugs at the root. */
export function routePath(
  id: AdminRouteId | AdminSlug | string,
): string {
  return `/${id}`;
}

export function routeIdFromSegment(segment: string): AdminRouteId | null {
  return isAdminRoute(segment) ? segment : null;
}

export function adminPageFromSegment(
  segment: string,
): AdminPage | null {
  return getAdminPageBySlug(segment) ?? null;
}

/**
 * Read routes stay viewer-accessible. Sections whose panels perform content
 * mutations require the admin role in the app as well as at the Worker API.
 */
export const ROUTE_CAPABILITY: Readonly<
  Record<AdminRouteId, AdminCapability>
> &
  Readonly<Record<string, AdminCapability>> = {
  rooms: "edit",
  hotspots: "edit",
  amenities: "edit",
  icons: "edit",
  media: "read",
  rates: "read",
  policies: "read",
  events: "read",
  "add-ons": "read",
  upgrades: "read",
  recovery: "recovery",
  analytics: "read",
  settings: "settings",
  // Additional admin route capabilities
  locations: "edit",
  buildings: "edit",
  highlights: "edit",
  outlets: "read",
  "menu-builder": "read",
  "local-insights": "read",
  targeting: "read",
  wordsmith: "edit",
  "social-feed": "read",
  messaging: "read",
  "design-layout": "read",
  "rate-cards": "read",
  themes: "edit",
  "guest-behavior": "read",
  "users-access": "settings",
  "data-sync": "settings",
  "audit-log": "settings",
};

export const ADMIN_ROUTE_IDS: readonly AdminRouteId[] = ADMIN_NAV.map(
  (item) => item.id,
);

export function getRouteCapability(route: string): AdminCapability {
  return ROUTE_CAPABILITY[route] ?? "read";
}
