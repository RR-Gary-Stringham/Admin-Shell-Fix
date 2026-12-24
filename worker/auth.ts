export type Role = "viewer" | "admin";

export const PREVIEW_EMAIL = "preview@urbancowboy.local";
export const LOCAL_PREVIEW_HEADER = "x-local-preview";

export interface Principal {
  sub: string;
  email: string;
  groups: string[];
  roles: Role[];
  tenantId: string;
  authorizedProperties: "all" | string[];
  directoryRole?: "admin" | "editor" | "viewer" | null;
  canManageUsers?: boolean;
  canGrantAdmin?: boolean;
}

export interface ClaimsLike {
  sub?: string;
  email?: string;
  groups?: string[];
}

export interface AuthEnvLike {
  TENANT_ID?: string;
}

export function principalFromClaims(claims: ClaimsLike, env: AuthEnvLike): Principal {
  return {
    sub: claims.sub ?? "local-user",
    email: claims.email ?? PREVIEW_EMAIL,
    groups: Array.isArray(claims.groups) ? claims.groups : [],
    roles: ["viewer", "admin"],
    tenantId: env.TENANT_ID?.trim() || "urban-cowboy",
    authorizedProperties: "all",
  };
}
