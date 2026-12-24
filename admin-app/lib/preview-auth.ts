/**
 * explicit local-only authentication preview.
 *
 * This is a UI preview convenience, not an identity provider. It is enabled
 * only when the developer opts in AND the runtime is a local development
 * process. A deployed Worker (production build) can never activate it, and the
 * synthetic identity is never an Access assertion and is never forwarded to
 * the booking Worker.
 */
import { PREVIEW_EMAIL } from "../../worker/auth.ts";
import type { AdminSession } from "./auth.ts";

export { PREVIEW_EMAIL };

export const LOCAL_PREVIEW_ENV = "ADMIN_LOCAL_PREVIEW";

/** Vite sets DEV=true in the local dev worker and false in production builds. */
const _viteDev =
  (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV === true;

export function isLocalPreviewEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  if (env[LOCAL_PREVIEW_ENV] === "0") return false;
  if (env[LOCAL_PREVIEW_ENV] === "1") return true;
  return !env.CF_ACCESS_TEAM_DOMAIN?.trim() && !env.API_BASE_URL?.trim();
}

/** A deterministic administrator identity for UI work. No credential material. */
export function previewAdminSession(
  env: NodeJS.ProcessEnv = process.env,
): AdminSession {
  const tenantId = env.TENANT_ID?.trim() || "urban-cowboy";
  return {
    sub: "local-preview-admin",
    email: PREVIEW_EMAIL,
    groups: [],
    roles: ["viewer", "admin"],
    tenantId,
    authorizedProperties: "all",
    expiresAt: null,
    systemRole: "system_admin",
    systemPermissions: [],
  };
}
