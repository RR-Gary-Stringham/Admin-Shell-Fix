/**
 * Server-only request binding for admin identity.
 *
 * Cloudflare Access injects the signed assertion; verification reuses the
 * booking-engine Worker's verifier instead of introducing a second provider.
 * Never import this module from a client component.
 */
import { cache } from "react";

async function requestHeaders(): Promise<Headers> {
  const { headers } = await import("next/headers");
  return headers();
}

import { verifyAccessJwt } from "../../worker/access.ts";
import { proxyAdminRequest } from "./api-proxy.ts";
import {
  type AdminSession,
  PORTFOLIO_SCOPE,
  assertionFromHeaders,
  authEnvFromProcess,
  sessionFromClaims,
  sessionFromVerifiedScope,
} from "./auth.ts";
import type { PropertyScope } from "./auth.ts";
import {
  getD1PreviewUserProfile,
  getD1LocationOptions,
  getD1Tenants,
  type TenantSummary,
} from "./d1-preview.ts";
import { isLocalPreviewEnabled, previewAdminSession } from "./preview-auth.ts";

export * from "./auth.ts";
export type { TenantSummary };

/** Short-lived cache and in-flight deduplication to absorb concurrent dashboard API proxy bursts without doubling Worker round trips. */
const SCOPE_CACHE_TTL_MS = 15_000;
interface CachedScope {
  session: AdminSession;
  expiresAt: number;
}
const verifiedScopeCache = new Map<string, CachedScope>();
const inFlightScopeRequests = new Map<string, Promise<AdminSession>>();

export function clearSessionCache(): void {
  verifiedScopeCache.clear();
  inFlightScopeRequests.clear();
}

async function fetchVerifiedScope(
  session: AdminSession,
  assertion: string,
): Promise<AdminSession> {
  const now = Date.now();
  const cached = verifiedScopeCache.get(assertion);
  if (cached && cached.expiresAt > now) {
    return cached.session;
  }
  const inFlight = inFlightScopeRequests.get(assertion);
  if (inFlight) {
    return inFlight;
  }
  const fetchPromise = (async () => {
    try {
      const response = await proxyAdminRequest(
        new Request("https://admin.invalid/api/admin/property-scope"),
        assertion,
      );
      const hydrated = sessionFromVerifiedScope(
        session,
        response.ok ? await response.json() : null,
      );
      verifiedScopeCache.set(assertion, {
        session: hydrated,
        expiresAt: Date.now() + SCOPE_CACHE_TTL_MS,
      });
      if (verifiedScopeCache.size > 200) {
        const current = Date.now();
        for (const [key, entry] of verifiedScopeCache.entries()) {
          if (entry.expiresAt <= current) verifiedScopeCache.delete(key);
        }
      }
      return hydrated;
    } catch {
      return sessionFromVerifiedScope(session, null);
    } finally {
      inFlightScopeRequests.delete(assertion);
    }
  })();
  inFlightScopeRequests.set(assertion, fetchPromise);
  return fetchPromise;
}

async function resolveAdminSession(
  headerList?: Headers,
): Promise<AdminSession | null> {
  if (isLocalPreviewEnabled()) {
    return previewAdminSession();
  }
  const env = authEnvFromProcess();
  const resolvedHeaders = headerList ?? (await requestHeaders());
  const assertion = assertionFromHeaders(resolvedHeaders);
  const claims = await verifyAccessJwt(assertion, env);
  if (!claims || !assertion) return null;
  const session = sessionFromClaims(claims, env);
  return fetchVerifiedScope(session, assertion);
}

/**
 * Null means unverified identity; a verified but unscoped session holds no capabilities.
 * React cache memoizes the hydrated session across the layout and page within a render.
 */
export const getAdminSession = cache(resolveAdminSession);

/** Production choices come from the Worker, not from display slugs. */
export async function getAdminPropertyOptions(
  session: AdminSession,
): Promise<readonly PropertyScope[]> {
  // Explicit local UI preview only: property records are loaded from D1 when configured,
  // with built-in preview locations as fallback for standalone preview environments.
  if (isLocalPreviewEnabled()) {
    const d1Options = await getD1LocationOptions(session.tenantId);
    if (d1Options?.length) return d1Options;
    return [
      PORTFOLIO_SCOPE,
      {
        id: "catskills",
        name: "Urban Cowboy Lodge Catskills",
        shortName: "Catskills",
        location: "Big Indian, NY",
      },
      {
        id: "nashville",
        name: "Urban Cowboy Nashville",
        shortName: "Nashville",
        location: "Nashville, TN",
      },
      {
        id: "dive-motel",
        name: "The Dive Motel",
        shortName: "Dive Motel",
        location: "Nashville, TN",
      },
    ];
  }
  return session.propertyOptions ?? [];
}

/** Load tenants for the top-nav switcher (only displayed for system roles when >1 tenant exists). */
export async function getAdminTenants(
  session: AdminSession,
): Promise<readonly TenantSummary[]> {
  if (
    session.systemRole !== "system_admin" &&
    session.systemRole !== "system_support"
  ) {
    return [];
  }
  if (isLocalPreviewEnabled()) {
    return (await getD1Tenants()) ?? [];
  }
  return [];
}

/** Load display name / avatar URL for the shell avatar circle. */
export async function getAdminUserProfile(session: AdminSession): Promise<{
  displayName: string | null;
  email: string;
  avatarUrl: string | null;
}> {
  if (isLocalPreviewEnabled()) {
    const profile = await getD1PreviewUserProfile();
    if (profile) {
      return {
        displayName: profile.displayName,
        email: profile.email ?? session.email,
        avatarUrl: profile.avatarUrl,
      };
    }
  }
  return {
    displayName: null,
    email: session.email,
    avatarUrl: null,
  };
}
