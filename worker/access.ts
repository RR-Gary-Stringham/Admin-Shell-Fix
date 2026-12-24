export interface AccessClaims {
  sub?: string;
  email?: string;
  groups?: string[];
  exp?: number;
  iat?: number;
  iss?: string;
  aud?: string | string[];
}

export interface AccessVerifyEnv {
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
}

/**
 * Stub Cloudflare Access JWT verifier.
 * Outside Cloudflare Access, verification returns null so auth fails closed
 * unless explicit local preview mode is enabled.
 */
export async function verifyAccessJwt(
  _assertion: string | null | undefined,
  _env: AccessVerifyEnv,
): Promise<AccessClaims | null> {
  return null;
}
