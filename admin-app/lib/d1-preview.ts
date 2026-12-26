/**
 * Server-only Cloudflare D1 HTTP API client for AI Studio local preview mode.
 *
 * - Reads CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN from server-side
 *   process.env only (never exposed to browser bundles or logs).
 * - Uses strictly parameterized SQL queries scoped to explicit application
 *   routes (no arbitrary SQL endpoint, no DDL).
 * - Never affects production auth: callers invoke this only inside
 *   isLocalPreviewEnabled().
 */

import { PORTFOLIO_SCOPE, type PropertyScope } from "./auth.ts";
import {
  type D1Driver,
  type D1WriteResult,
  handleD1WriteRequest,
} from "./d1-write-handlers.ts";

const DEFAULT_D1_DATABASE_ID = "0d09ca5a-74fe-4e83-a058-b8aa5fb21562";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORBIDDEN_READ_SQL_RE =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|TRUNCATE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX)\b/i;
const FORBIDDEN_DDL_RE =
  /\b(DROP|ALTER|CREATE|TRUNCATE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX)\b/i;
const CACHE_TTL_MS = 60_000;
const QUERY_TIMEOUT_MS = 8_000;
const TENANT_ID = process.env.TENANT_ID?.trim() ?? "";

type Row = Record<string, unknown>;

interface D1QueryResult {
  results?: Row[];
  success?: boolean;
}

interface D1Envelope {
  success?: boolean;
  result?: D1QueryResult[];
}

const queryCache = new Map<string, { fetchedAt: number; rows: Row[] }>();

function getD1Config() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() ?? "";
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim() ?? "";
  const rawDbId =
    process.env.CLOUDFLARE_D1_DATABASE_ID?.trim() || DEFAULT_D1_DATABASE_ID;
  if (!accountId || !apiToken) return null;
  if (
    !/^[0-9a-f]{32}$/i.test(accountId) &&
    !/^[a-z0-9_-]{8,64}$/i.test(accountId)
  )
    return null;
  if (!UUID_RE.test(rawDbId)) return null;
  return { accountId, apiToken, databaseId: rawDbId };
}

export function isD1ReadPreviewConfigured(): boolean {
  return getD1Config() !== null;
}

/** Tenant-scoped location records used by the Location selector and local API. */
export interface PreviewLocation {
  id: string;
  name: string;
  short_name: string;
  slug: string;
  code: string;
  city: string | null;
  state: string | null;
  tenant_id: string;
  active: number;
}

export async function getD1PreviewLocations(
  tenantId: string,
): Promise<PreviewLocation[] | null> {
  if (!tenantId || !isD1ReadPreviewConfigured()) return null;
  const rows = await d1Select(
    "SELECT id, name, short_name, slug, city, state, tenant_id FROM locations WHERE tenant_id = ? ORDER BY name ASC",
    [tenantId],
  );
  if (!rows) return null;
  return rows.map((row) => ({
    id: str(row.id),
    name: str(row.name),
    short_name: optStr(row.short_name) ?? str(row.name),
    slug: str(row.slug),
    code: str(row.slug),
    city: optStr(row.city) ?? null,
    state: optStr(row.state) ?? null,
    tenant_id: str(row.tenant_id),
    active: 1,
  }));
}

/** Local preview Location choices; never invent properties if D1 is unavailable. */
export async function getD1LocationOptions(
  tenantId: string,
): Promise<readonly PropertyScope[] | null> {
  const rows = await getD1PreviewLocations(tenantId);
  if (!rows) return null;
  const mapped: PropertyScope[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    location: [row.city, row.state].filter(Boolean).join(", ") || row.slug,
  }));
  return mapped.length ? [PORTFOLIO_SCOPE, ...mapped] : [];
}

export interface TenantSummary {
  id: string;
  name: string;
  slug: string;
}

/**
 * Load real D1 tenants for the top-nav tenant switcher (shown only when >1
 * tenant exists and caller is system_admin or system_support).
 */
export async function getD1Tenants(): Promise<readonly TenantSummary[] | null> {
  if (!isD1ReadPreviewConfigured()) return null;
  const rows = await d1Select(
    "SELECT id, name, slug FROM tenants ORDER BY name ASC",
  );
  if (!rows) return null;
  return rows.map((row) => ({
    id: str(row.id),
    name: str(row.name),
    slug: str(row.slug),
  }));
}

export interface PreviewUserProfile {
  displayName: string | null;
  email: string | null;
  avatarUrl: string | null;
}

/**
 * Load display name / avatar for the local preview avatar circle from live D1
 * system_users so initials reflect the actual system admin account.
 */
export async function getD1PreviewUserProfile(): Promise<PreviewUserProfile | null> {
  if (!isD1ReadPreviewConfigured()) return null;
  const rows = await d1Select(
    "SELECT display_name, email FROM system_users WHERE role_id = 'system_admin' AND status = 'active' ORDER BY created_at ASC LIMIT 1",
  );
  if (!rows?.length) return null;
  return {
    displayName: optStr(rows[0].display_name),
    email: optStr(rows[0].email),
    avatarUrl: null,
  };
}

async function d1Select(
  sql: string,
  params: (string | number | null)[] = [],
  cacheKey?: string,
): Promise<Row[] | null> {
  const trimmed = sql.trim();
  if (
    !/^SELECT\b/i.test(trimmed) ||
    trimmed.includes(";") ||
    FORBIDDEN_READ_SQL_RE.test(trimmed)
  ) {
    return null;
  }
  const cfg = getD1Config();
  if (!cfg) return null;

  const key = cacheKey ?? `${trimmed}::${JSON.stringify(params)}`;
  const cached = queryCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.rows;
  }

  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cfg.accountId)}/d1/database/${encodeURIComponent(cfg.databaseId)}/query`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sql: trimmed, params }),
        signal: AbortSignal.timeout(QUERY_TIMEOUT_MS),
        cache: "no-store",
      },
    );
    if (!res.ok) return null;
    const envelope = (await res.json().catch(() => null)) as D1Envelope | null;
    if (!envelope?.success || !Array.isArray(envelope.result)) return null;
    const rows = Array.isArray(envelope.result[0]?.results)
      ? envelope.result[0].results
      : [];
    queryCache.set(key, { fetchedAt: Date.now(), rows });
    if (queryCache.size > 200) {
      const oldest = queryCache.keys().next().value;
      if (oldest) queryCache.delete(oldest);
    }
    return rows;
  } catch {
    return null;
  }
}

async function d1Execute(
  sql: string,
  params: (string | number | null)[] = [],
): Promise<D1WriteResult> {
  const trimmed = sql.trim();
  if (
    !/^(INSERT|UPDATE|DELETE)\b/i.test(trimmed) ||
    trimmed.includes(";") ||
    FORBIDDEN_DDL_RE.test(trimmed)
  ) {
    return { ok: false, status: 400, error: "disallowed_sql_statement" };
  }
  const cfg = getD1Config();
  if (!cfg) return { ok: false, status: 503, error: "d1_not_configured" };

  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cfg.accountId)}/d1/database/${encodeURIComponent(cfg.databaseId)}/query`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sql: trimmed, params }),
        signal: AbortSignal.timeout(QUERY_TIMEOUT_MS),
        cache: "no-store",
      },
    );
    const envelope = (await res.json().catch(() => null)) as
      | (D1Envelope & {
          errors?: Array<{ code?: number; message?: string }>;
          result?: Array<{
            success?: boolean;
            meta?: { changes?: number; last_row_id?: number | string };
          }>;
        })
      | null;
    if (!res.ok || !envelope?.success) {
      const msg =
        envelope?.errors?.[0]?.message || `D1 request failed (${res.status})`;
      return { ok: false, status: res.status || 500, error: msg };
    }
    queryCache.clear();
    const meta = envelope.result?.[0]?.meta;
    return {
      ok: true,
      status: 200,
      changes: meta?.changes,
      lastRowId: meta?.last_row_id ?? null,
    };
  } catch {
    return { ok: false, status: 502, error: "d1_network_error" };
  }
}

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store, private",
      "x-content-source": "d1-preview",
    },
  });
}

const d1Driver: D1Driver = {
  tenantId: TENANT_ID,
  select: (sql, params) => d1Select(sql, params),
  execute: (sql, params) => d1Execute(sql, params),
  clearCache: () => queryCache.clear(),
  json,
};

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function optStr(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function num(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function boolFlag(value: unknown): boolean {
  return value === 1 || value === true || value === "1";
}

function safeParseJson(value: unknown): unknown {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

/**
 * Answer preview API requests (reads and parameterized writes) directly against
 * Cloudflare D1 (`urban-cowboy-content`). Returns null if D1 is not configured
 * or the route is not mapped so callers fall back to `local-mock-api.ts`.
 */
export async function handleD1PreviewRequest(
  request: Request,
): Promise<Response | null> {
  if (!isD1ReadPreviewConfigured()) return null;

  const writeHandled = await handleD1WriteRequest(request, d1Driver);
  if (writeHandled) return writeHandled;

  if (request.method !== "GET" && request.method !== "HEAD") return null;

  const url = new URL(request.url);
  const { pathname } = url;
  const locParam = url.searchParams.get("location")?.trim() || null;

  const iconMatch = pathname.match(/^\/api\/icons\/([a-zA-Z0-9_-]+)\.svg$/);
  if (iconMatch && UUID_RE.test(iconMatch[1])) {
    const rows = TENANT_ID
      ? await d1Select(
          "SELECT svg_content FROM icons WHERE tenant_id = ? AND id = ?",
          [TENANT_ID, iconMatch[1]],
        )
      : await d1Select("SELECT svg_content FROM icons WHERE id = ? LIMIT 1", [
          iconMatch[1],
        ]);
    if (!rows) return new Response(null, { status: 503 });
    const svg = optStr(rows[0]?.svg_content);
    if (!svg) return new Response(null, { status: 404 });
    return new Response(request.method === "HEAD" ? null : svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  }

  if (pathname === "/api/admin/property-scope") {
    const locations = await d1Select(
      "SELECT id, name, slug FROM locations ORDER BY name ASC",
    );
    if (!locations?.length) return null;
    return json({
      tenantId: TENANT_ID,
      portfolio: true,
      roles: ["viewer", "admin"],
      directoryRole: "admin",
      canManageUsers: true,
      canGrantAdmin: true,
      items: locations.map((l) => ({
        id: str(l.id),
        name: str(l.name),
        slug: str(l.slug),
      })),
    });
  }

  if (pathname === "/api/d1/locations") {
    const locations = await d1Select(
      "SELECT id, tenant_id, name, full_name, short_name, slug, city, state, time_zone, mews_hotel_id, created_at FROM locations ORDER BY name ASC",
    );
    if (!locations) return null;
    return json({
      items: locations.map((l) => ({
        ...l,
        code: str(l.slug || l.id)
          .toUpperCase()
          .replace(/-/g, "_"),
        active: 1,
      })),
    });
  }

  if (pathname === "/api/admin/references") {
    const buildingSql = locParam
      ? "SELECT id, tenant_id, location_id, name, slug, sort_order, status FROM buildings WHERE location_id = ? OR location_id IN (SELECT id FROM locations WHERE slug = ?) ORDER BY sort_order ASC, name ASC"
      : "SELECT id, tenant_id, location_id, name, slug, sort_order, status FROM buildings ORDER BY sort_order ASC, name ASC";
    const roomSql = locParam
      ? "SELECT id, tenant_id, location_id, name, slug, building_id, active FROM room_types WHERE location_id = ? OR location_id IN (SELECT id FROM locations WHERE slug = ?) ORDER BY sort_order ASC, name ASC"
      : "SELECT id, tenant_id, location_id, name, slug, building_id, active FROM room_types ORDER BY sort_order ASC, name ASC";
    const [locations, buildings, roomTypes, categories, types] =
      await Promise.all([
        d1Select(
          "SELECT id, tenant_id, name, full_name, short_name, slug, city, state, time_zone FROM locations ORDER BY name ASC",
        ),
        d1Select(buildingSql, locParam ? [locParam, locParam] : []),
        d1Select(roomSql, locParam ? [locParam, locParam] : []),
        d1Select(
          "SELECT id, tenant_id, name, active FROM amenity_feature_categories ORDER BY sort_order ASC, name ASC",
        ),
        d1Select(
          "SELECT id, tenant_id, name, active FROM amenity_feature_types ORDER BY sort_order ASC, name ASC",
        ),
      ]);
    if (!locations) return null;
    const normalizedLocations: Row[] = locations.map((l) => ({
      ...l,
      tenant_id: optStr(l.tenant_id) ?? TENANT_ID,
      code: str(l.slug || l.id)
        .toUpperCase()
        .replace(/-/g, "_"),
      active: 1,
    }));
    const scopedLocations = locParam
      ? normalizedLocations.filter(
          (l) => str(l.id) === locParam || str(l.slug) === locParam,
        )
      : normalizedLocations;
    return json({
      tenantId: TENANT_ID,
      domains: {
        locations: scopedLocations.length
          ? scopedLocations
          : normalizedLocations,
        buildings: (buildings ?? []).map((b) => ({
          ...b,
          tenant_id: optStr(b.tenant_id) ?? TENANT_ID,
          active: str(b.status) === "archived" ? 0 : 1,
        })),
        room_types: (roomTypes ?? []).map((r) => ({
          ...r,
          tenant_id: optStr(r.tenant_id) ?? TENANT_ID,
        })),
        amenity_feature_categories: (categories ?? []).map((c) => ({
          ...c,
          tenant_id: optStr(c.tenant_id) ?? TENANT_ID,
        })),
        amenity_feature_types: (types ?? []).map((t) => ({
          ...t,
          tenant_id: optStr(t.tenant_id) ?? TENANT_ID,
        })),
      },
    });
  }

  if (pathname === "/api/d1/rooms" || pathname === "/api/admin/rooms") {
    const sql = locParam
      ? "SELECT * FROM room_types WHERE location_id = ? OR location_id IN (SELECT id FROM locations WHERE slug = ?) ORDER BY sort_order ASC, name ASC"
      : "SELECT * FROM room_types ORDER BY sort_order ASC, name ASC";
    const rows = await d1Select(sql, locParam ? [locParam, locParam] : []);
    if (!rows) return null;
    const locations = await d1Select("SELECT id, name, slug FROM locations");
    const buildings = await d1Select("SELECT id, name FROM buildings");
    const locMap = new Map(
      (locations ?? []).map((l) => [str(l.id), str(l.name)]),
    );
    const bldMap = new Map(
      (buildings ?? []).map((b) => [str(b.id), str(b.name)]),
    );
    return json({
      items: rows.map((r) => ({
        ...r,
        location_name: locMap.get(str(r.location_id)) ?? null,
        building_name: bldMap.get(str(r.building_id)) ?? null,
        status: boolFlag(r.active) ? "active" : "draft",
      })),
    });
  }

  if (pathname === "/api/admin/room-lookups") {
    const [
      locations,
      buildings,
      roomClasses,
      bedTypes,
      roomTypeGroups,
      reviewSources,
      matchInterests,
      amenities,
      policies,
      physicalRooms,
    ] = await Promise.all([
      d1Select("SELECT id, name, slug FROM locations ORDER BY name ASC"),
      d1Select(
        "SELECT id, location_id, name, slug, sort_order FROM buildings ORDER BY sort_order ASC, name ASC",
      ),
      d1Select("SELECT id, name FROM room_classes ORDER BY name ASC"),
      d1Select("SELECT id, name FROM bed_types ORDER BY name ASC"),
      d1Select("SELECT id, name FROM room_type_groups ORDER BY name ASC"),
      d1Select("SELECT id, name FROM review_sources ORDER BY name ASC"),
      d1Select("SELECT id, name FROM match_interests ORDER BY name ASC"),
      d1Select(
        "SELECT id, name, category_id, image_name FROM amenities_features ORDER BY sort_order ASC, name ASC",
      ),
      d1Select(
        "SELECT id, name, type_id, short_description FROM policies ORDER BY sort_order ASC, name ASC",
      ),
      d1Select(
        "SELECT id, location_id, name, room_type_id FROM rooms ORDER BY name ASC",
      ),
    ]);
    if (!locations) return null;
    return json({
      properties: locations.map((l) => ({
        id: str(l.id),
        name: str(l.name),
        code: str(l.slug || l.id)
          .toUpperCase()
          .replace(/-/g, "_"),
        slug: str(l.slug),
      })),
      buildings: (buildings ?? []).map((b) => ({
        id: str(b.id),
        Location_id: str(b.location_id),
        location_id: str(b.location_id),
        name: str(b.name),
        code: str(b.slug || b.id)
          .toUpperCase()
          .replace(/-/g, "_"),
        slug: str(b.slug),
        sort_order: num(b.sort_order),
      })),
      roomClasses: roomClasses ?? [],
      bedTypes: bedTypes ?? [],
      roomTypeGroups: roomTypeGroups ?? [],
      reviewSources: reviewSources ?? [],
      matchInterests: matchInterests ?? [],
      amenities: (amenities ?? []).map((a) => ({
        id: str(a.id),
        name: str(a.name),
        category: optStr(a.category_id),
        icon_name: optStr(a.image_name),
      })),
      policies: (policies ?? []).map((p) => ({
        id: str(p.id),
        name: str(p.name),
        policy_type: optStr(p.type_id),
        type_id: optStr(p.type_id),
        short_description: optStr(p.short_description),
      })),
      physicalRooms: physicalRooms ?? [],
    });
  }

  const roomSubMatch = pathname.match(
    /^\/api\/admin\/rooms\/([^/]+)\/(photos|hotspots|amenities)$/,
  );
  if (roomSubMatch) {
    const id = decodeURIComponent(roomSubMatch[1]);
    const sub = roomSubMatch[2];
    const rooms = await d1Select(
      "SELECT id, name FROM room_types WHERE id = ? LIMIT 1",
      [id],
    );
    if (!rooms?.length) return null;
    const room = rooms[0];

    if (sub === "photos") {
      const placements = await d1Select(
        "SELECT mp.id, mp.media_asset_id, mp.placement_type, mp.display_order, mp.alt_text_override, mp.caption_override, ma.squarespace_url, ma.original_filename, ma.alt_text FROM media_placements mp LEFT JOIN media_assets ma ON ma.id = mp.media_asset_id WHERE mp.target_table = 'room_types' AND mp.target_id = ? ORDER BY mp.display_order ASC",
        [id],
      );
      return json({
        items: (placements ?? []).map((p, idx) => {
          const pId = str(p.id);
          const mId = str(p.media_asset_id);
          return {
            id: pId,
            placementId: pId,
            mediaAssetId: mId,
            sourceUrl: optStr(p.squarespace_url),
            url: optStr(p.squarespace_url),
            filename: optStr(p.original_filename) ?? mId,
            altText:
              optStr(p.alt_text_override) ??
              optStr(p.alt_text) ??
              optStr(p.original_filename) ??
              str(room.name),
            caption: optStr(p.caption_override),
            excluded: false,
            currentVersionId: mId || null,
            displayOrder: num(p.display_order, idx),
          };
        }),
      });
    }

    if (sub === "amenities") {
      const assigned = await d1Select(
        "SELECT af.id, af.name, af.short_name, af.category_id, rta.display_order, rta.excluded FROM room_type_amenities rta JOIN amenities_features af ON af.id = rta.amenity_id WHERE rta.room_type_id = ? ORDER BY rta.display_order ASC, af.name ASC",
        [id],
      );
      return json({
        roomId: id,
        roomName: str(room.name),
        items: (assigned ?? []).map((a, idx) => ({
          amenityId: str(a.id),
          name: str(a.name),
          shortName: optStr(a.short_name),
          displayOrder: num(a.display_order, idx),
          sortOrder: num(a.display_order, idx),
          excluded: boolFlag(a.excluded),
          highlight: false,
          featured: false,
        })),
        itemId: null,
        status: null,
        hasUnpublishedDraft: false,
        workingRevisionId: null,
        revisions: [],
        draft: null,
      });
    }

    // sub === "hotspots"
    const [placements, roomAmenities, fallbackAmenities] = await Promise.all([
      d1Select(
        "SELECT id, media_asset_id FROM media_placements WHERE target_table = 'room_types' AND target_id = ? ORDER BY display_order ASC",
        [id],
      ),
      d1Select(
        "SELECT af.id, af.name FROM room_type_amenities rta JOIN amenities_features af ON af.id = rta.amenity_id WHERE rta.room_type_id = ? AND COALESCE(rta.excluded, 0) = 0 ORDER BY rta.display_order ASC, af.name ASC",
        [id],
      ),
      d1Select(
        "SELECT id, name FROM amenities_features WHERE lower(category_id) = 'rooms' ORDER BY sort_order ASC, name ASC",
      ),
    ]);
    const placementIds = (placements ?? [])
      .map((p) => str(p.id))
      .filter(Boolean);
    const hotspotRows =
      placementIds.length > 0
        ? await d1Select(
            `SELECT * FROM photo_hotspot_mappings WHERE placement_id IN (${placementIds.map(() => "?").join(", ")}) ORDER BY display_order ASC, created_at ASC`,
            placementIds,
          )
        : [];
    const eligibleAmenities =
      roomAmenities && roomAmenities.length > 0
        ? roomAmenities
        : (fallbackAmenities ?? []);
    return json({
      roomId: id,
      items: (hotspotRows ?? []).map((h, idx) => {
        const rawX = Number(h.source_x ?? 0.5);
        const rawY = Number(h.source_y ?? 0.5);
        const sourceX = Number.isFinite(rawX)
          ? rawX > 1
            ? rawX / 100
            : rawX
          : 0.5;
        const sourceY = Number.isFinite(rawY)
          ? rawY > 1
            ? rawY / 100
            : rawY
          : 0.5;
        const rawReview = optStr(h.review_state);
        const reviewState =
          rawReview === "pending" || rawReview === "approved"
            ? rawReview
            : "none";
        return {
          id: str(h.id),
          mediaAssetId: str(h.media_asset_id),
          placementId: optStr(h.placement_id),
          amenityId: str(h.amenity_id),
          sourceX,
          sourceY,
          sourceVersionId: str(h.source_version_id || h.media_asset_id),
          displayOrder: num(h.display_order, idx),
          status: optStr(h.status) === "published" ? "published" : "draft",
          reviewState,
          reviewReason: optStr(h.review_reason),
          latestRevisionId: optStr(h.latest_revision_id),
        };
      }),
      amenities: eligibleAmenities.map((a) => ({
        id: str(a.id),
        name: str(a.name),
      })),
    });
  }

  const roomDetailMatch = pathname.match(/^\/api\/admin\/rooms\/([^/]+)$/);
  if (roomDetailMatch) {
    const id = decodeURIComponent(roomDetailMatch[1]);
    const rooms = await d1Select(
      "SELECT * FROM room_types WHERE id = ? LIMIT 1",
      [id],
    );
    if (!rooms?.length) return null;
    const room = rooms[0];
    const [
      amenities,
      policies,
      reviews,
      LocationRooms,
      placements,
      sourceMeta,
    ] = await Promise.all([
      d1Select(
        "SELECT af.id, af.name, af.category_id, rta.display_order, rta.excluded FROM room_type_amenities rta JOIN amenities_features af ON af.id = rta.amenity_id WHERE rta.room_type_id = ? ORDER BY rta.display_order ASC",
        [id],
      ),
      d1Select(
        "SELECT p.id, p.name, p.type_id FROM room_type_policies rtp JOIN policies p ON p.id = rtp.policy_id WHERE rtp.room_type_id = ?",
        [id],
      ),
      d1Select(
        "SELECT * FROM room_type_reviews WHERE room_type_id = ? LIMIT 25",
        [id],
      ),
      d1Select("SELECT * FROM rooms WHERE room_type_id = ? ORDER BY name ASC", [
        id,
      ]),
      d1Select(
        "SELECT mp.id, mp.media_asset_id, mp.placement_type, mp.display_order, mp.alt_text_override, mp.caption_override, ma.squarespace_url, ma.original_filename, ma.alt_text FROM media_placements mp LEFT JOIN media_assets ma ON ma.id = mp.media_asset_id WHERE mp.target_table = 'room_types' AND mp.target_id = ? ORDER BY mp.display_order ASC",
        [id],
      ),
      d1Select(
        "SELECT * FROM room_type_source_metadata WHERE room_type_id = ? LIMIT 1",
        [id],
      ),
    ]);
    const placementIds = (placements ?? [])
      .map((p) => str(p.id))
      .filter(Boolean);
    const hotspotsByPlacement = new Map<
      string,
      Array<Record<string, unknown>>
    >();
    const hotspotsByAsset = new Map<string, Array<Record<string, unknown>>>();
    if (placementIds.length > 0) {
      const placeholders = placementIds.map(() => "?").join(", ");
      const hotspotRows = await d1Select(
        `SELECT phm.id, phm.media_asset_id, phm.placement_id, phm.amenity_id, phm.source_x, phm.source_y, phm.display_order, phm.status, af.name AS amenity_name
         FROM photo_hotspot_mappings phm
         LEFT JOIN amenities_features af ON af.id = phm.amenity_id
         WHERE phm.placement_id IN (${placeholders})
         ORDER BY phm.display_order ASC, phm.created_at ASC`,
        placementIds,
      );
      for (const h of hotspotRows ?? []) {
        const rawX = Number(h.source_x ?? 0.5);
        const rawY = Number(h.source_y ?? 0.5);
        const x = Number.isFinite(rawX)
          ? Number((rawX <= 1 ? rawX * 100 : rawX).toFixed(1))
          : 50;
        const y = Number.isFinite(rawY)
          ? Number((rawY <= 1 ? rawY * 100 : rawY).toFixed(1))
          : 50;
        const mapped = {
          id: str(h.id),
          amenityId: optStr(h.amenity_id),
          amenityName:
            optStr(h.amenity_name) ?? optStr(h.amenity_id) ?? "Amenity",
          x,
          y,
          displayOrder: num(h.display_order, 0),
          status: optStr(h.status) ?? "draft",
        };
        const pId = optStr(h.placement_id);
        const mId = optStr(h.media_asset_id);
        if (pId) {
          const list = hotspotsByPlacement.get(pId) ?? [];
          list.push(mapped);
          hotspotsByPlacement.set(pId, list);
        } else if (mId) {
          const list = hotspotsByAsset.get(mId) ?? [];
          list.push(mapped);
          hotspotsByAsset.set(mId, list);
        }
      }
    }
    return json({
      room,
      photos: (placements ?? []).map((p, idx) => {
        const pId = str(p.id);
        const mId = str(p.media_asset_id);
        return {
          id: pId,
          placementId: pId,
          mediaAssetId: mId,
          url: optStr(p.squarespace_url),
          sourceUrl: optStr(p.squarespace_url),
          filename: optStr(p.original_filename) ?? mId,
          caption: optStr(p.caption_override) ?? optStr(p.original_filename),
          altText:
            optStr(p.alt_text_override) ?? optStr(p.alt_text) ?? str(room.name),
          displayOrder: num(p.display_order, idx),
          isPrimary: idx === 0,
          hotspots:
            hotspotsByPlacement.get(pId) ?? hotspotsByAsset.get(mId) ?? [],
        };
      }),
      amenities: (amenities ?? []).map((a) => ({
        id: str(a.id),
        amenityId: str(a.id),
        name: str(a.name),
        category: optStr(a.category_id),
        enabled: boolFlag(a.excluded) ? 0 : 1,
      })),
      policies: (policies ?? []).map((p) => ({
        id: str(p.id),
        policyId: str(p.id),
        name: str(p.name),
        type_id: optStr(p.type_id),
      })),
      reviews: reviews ?? [],
      LocationRooms: LocationRooms ?? [],
      sourceMetadata: sourceMeta?.[0] ?? null,
    });
  }

  const propEditorMatch = pathname.match(
    /^\/api\/admin\/property-editor\/(locations|buildings)\/([^/]+)$/,
  );
  if (propEditorMatch) {
    const [, entity, rawId] = propEditorMatch;
    const id = decodeURIComponent(rawId);
    const table = entity === "locations" ? "locations" : "buildings";
    const rows = await d1Select(
      `SELECT * FROM ${table} WHERE id = ? OR slug = ? LIMIT 1`,
      [id, id],
    );
    if (!rows?.length) return null;
    const row = rows[0];
    const placements = await d1Select(
      "SELECT mp.media_asset_id, mp.placement_type, mp.display_order, ma.squarespace_url, ma.original_filename FROM media_placements mp LEFT JOIN media_assets ma ON ma.id = mp.media_asset_id WHERE mp.target_table = ? AND mp.target_id = ? ORDER BY mp.display_order ASC",
      [table, id],
    );
    const record =
      entity === "locations"
        ? {
            id: str(row.id),
            name: str(row.name),
            fullName: optStr(row.full_name) ?? str(row.name),
            shortName: optStr(row.short_name) ?? str(row.name),
            slug: str(row.slug),
            city: optStr(row.city) ?? "",
            state: optStr(row.state) ?? "",
            addressLine1: optStr(row.address_line_1) ?? "",
            addressLine2: optStr(row.address_line_2) ?? "",
            postalCode: optStr(row.postal_code) ?? "",
            primaryPhone: optStr(row.primary_phone) ?? "",
            reservationsEmail: optStr(row.reservations_email) ?? "",
            website: optStr(row.website) ?? "",
            instagramHandle: optStr(row.instagram_handle) ?? "",
            shortDescription: optStr(row.short_description) ?? "",
            longDescription: optStr(row.long_description),
          }
        : {
            id: str(row.id),
            location_id: str(row.location_id),
            locationId: str(row.location_id),
            name: str(row.name),
            slug: str(row.slug),
            subheadline: optStr(row.subheadline),
            shortDescription: optStr(row.short_description),
            longDescription: optStr(row.long_description),
            featureBenefits: optStr(row.feature_benefits),
            sortOrder: num(row.sort_order),
            sort_order: num(row.sort_order),
          };
    return json({
      record,
      mediaPlacements: (placements ?? []).map((p, idx) => ({
        mediaAssetId: str(p.media_asset_id),
        placementType: optStr(p.placement_type) ?? "gallery",
        displayOrder: num(p.display_order, idx),
        sourceUrl: optStr(p.squarespace_url),
        filename: optStr(p.original_filename),
        assetStatus: "active",
      })),
    });
  }

  if (
    pathname === "/api/admin/amenities" ||
    pathname === "/api/admin/amenities-features"
  ) {
    const [rows, categories, types, locations] = await Promise.all([
      d1Select(
        "SELECT * FROM amenities_features ORDER BY sort_order ASC, name ASC",
      ),
      d1Select("SELECT id, name FROM amenity_feature_categories"),
      d1Select("SELECT id, name FROM amenity_feature_types"),
      d1Select(
        "SELECT amenity_feature_id, location_id, enabled FROM amenity_feature_locations",
      ),
    ]);
    if (!rows) return null;
    const catMap = new Map(
      (categories ?? []).map((c) => [str(c.id), str(c.name)]),
    );
    const typeMap = new Map((types ?? []).map((t) => [str(t.id), str(t.name)]));
    const locMap = new Map<string, string[]>();
    for (const link of locations ?? []) {
      if (!boolFlag(link.enabled)) continue;
      const aid = str(link.amenity_feature_id);
      const list = locMap.get(aid) ?? [];
      list.push(str(link.location_id));
      locMap.set(aid, list);
    }
    const selectedLocation = locParam && locParam !== "all" ? locParam : null;
    const scopedRows = selectedLocation
      ? rows.filter(
          (r) =>
            boolFlag(r.is_global) ||
            (locMap.get(str(r.id)) ?? []).includes(selectedLocation),
        )
      : rows;
    return json({
      items: scopedRows.map((r) => ({
        ...r,
        categoryId: optStr(r.category_id),
        typeId: optStr(r.type_id),
        iconId: optStr(r.icon_id),
        fullName: optStr(r.full_name),
        shortName: optStr(r.short_name),
        shortDescription: optStr(r.short_description),
        longDescription: optStr(r.long_description),
        benefitHeadline: optStr(r.benefit_headline),
        benefitBody: optStr(r.benefit_body),
        marketingHeadline: optStr(r.marketing_headline),
        marketingSubheadline: optStr(r.marketing_subheadline),
        imageName: optStr(r.image_name),
        imagePath: optStr(r.image_path),
        isGlobal: boolFlag(r.is_global),
        autoIncludeInRooms: boolFlag(r.auto_include_in_rooms),
        active: boolFlag(r.active),
        sortOrder: num(r.sort_order),
        category: catMap.get(str(r.category_id)) ?? optStr(r.category_id),
        categoryName: catMap.get(str(r.category_id)) ?? optStr(r.category_id),
        type_name: typeMap.get(str(r.type_id)) ?? optStr(r.type_id),
        typeName: typeMap.get(str(r.type_id)) ?? optStr(r.type_id),
        icon_name: optStr(r.image_name),
        location_ids: locMap.get(str(r.id)) ?? [],
        locationIds: locMap.get(str(r.id)) ?? [],
        itemId: null,
        status: null,
        hasUnpublishedDraft: false,
        workingRevisionId: null,
        revisions: [],
        draft: null,
      })),
    });
  }

  if (pathname === "/api/admin/icons") {
    const categoryFilter = (url.searchParams.get("category") ?? "")
      .trim()
      .toLowerCase();
    const statusFilter = (url.searchParams.get("status") ?? "")
      .trim()
      .toLowerCase();
    const whereClauses: string[] = [];
    const params: Array<string | number | null> = [];
    if (categoryFilter && categoryFilter !== "all") {
      whereClauses.push("lower(category) = ?");
      params.push(categoryFilter);
    }
    if (statusFilter && statusFilter !== "all") {
      whereClauses.push("lower(COALESCE(status, 'active')) = ?");
      params.push(statusFilter);
    }
    const whereSql = whereClauses.length
      ? `WHERE ${whereClauses.join(" AND ")}`
      : "";
    const [rows, categoryRows, iconLocationRows, amenityIconRows] =
      await Promise.all([
        d1Select(
          `SELECT id, name, slug, category, status, is_global, view_box, svg_hash, linked_ids, created_at, updated_at FROM icons ${whereSql} ORDER BY name ASC`,
          params,
        ),
        d1Select(
          "SELECT DISTINCT category FROM icons WHERE category IS NOT NULL AND trim(category) != '' ORDER BY category ASC",
        ),
        d1Select("SELECT icon_id, location_id FROM icon_locations"),
        d1Select(
          "SELECT id, icon_id FROM amenities_features WHERE icon_id IS NOT NULL AND trim(icon_id) != ''",
        ),
      ]);
    if (!rows) return null;

    const locationsByIcon = new Map<string, string[]>();
    for (const row of iconLocationRows ?? []) {
      const iconId = optStr(row.icon_id);
      const locId = optStr(row.location_id);
      if (!iconId || !locId) continue;
      const list = locationsByIcon.get(iconId) ?? [];
      if (!list.includes(locId)) list.push(locId);
      locationsByIcon.set(iconId, list);
    }

    const amenityIdsByIcon = new Map<string, string[]>();
    for (const row of amenityIconRows ?? []) {
      const iconId = optStr(row.icon_id);
      const amenityId = optStr(row.id);
      if (!iconId || !amenityId) continue;
      const list = amenityIdsByIcon.get(iconId) ?? [];
      if (!list.includes(amenityId)) list.push(amenityId);
      amenityIdsByIcon.set(iconId, list);
    }

    const formatCategoryName = (code: string) =>
      code
        .split(/[_-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");

    const rawCategories = (categoryRows ?? rows)
      .map((r) => optStr(r.category))
      .filter((c): c is string => Boolean(c));
    const uniqueCategories = [...new Set(rawCategories)];
    const categories = uniqueCategories.map((code) => ({
      id: code,
      code,
      name: formatCategoryName(code),
    }));

    return json({
      items: rows.map((r) => {
        const iconId = str(r.id);
        const parsedLinked = safeParseJson(r.linked_ids);
        const linkedIds: Record<string, string[]> =
          parsedLinked &&
          typeof parsedLinked === "object" &&
          !Array.isArray(parsedLinked)
            ? { ...(parsedLinked as Record<string, string[]>) }
            : {};
        const amenityIds = amenityIdsByIcon.get(iconId);
        if (amenityIds?.length) {
          const existing = Array.isArray(linkedIds.amenities_features)
            ? linkedIds.amenities_features
            : [];
          linkedIds.amenities_features = [
            ...new Set([...existing, ...amenityIds]),
          ];
        }
        return {
          ...r,
          status: optStr(r.status) ?? "active",
          is_global: boolFlag(r.is_global) ? 1 : 0,
          svg_hash: optStr(r.svg_hash) ?? str(r.updated_at || iconId),
          locationIds: locationsByIcon.get(iconId) ?? [],
          linked_ids: linkedIds,
          image_url: `/api/icons/${iconId}.svg`,
        };
      }),
      categories,
      total: rows.length,
    });
  }

  if (pathname === "/api/admin/media") {
    const limitParam = Math.min(
      Math.max(Number(url.searchParams.get("limit") ?? 100) || 100, 1),
      250,
    );
    const cursorRaw = Number(url.searchParams.get("cursor") ?? 0);
    const offset =
      Number.isFinite(cursorRaw) && cursorRaw > 0 ? Math.floor(cursorRaw) : 0;
    const statusFilter = (url.searchParams.get("status") ?? "all")
      .trim()
      .toLowerCase();
    if (statusFilter === "retired") {
      return json({ items: [], nextCursor: null, hasMore: false });
    }

    const whereClauses: string[] = [];
    const params: Array<string | number | null> = [];
    const locationFilter =
      locParam && locParam !== "all" && locParam !== "portfolio"
        ? locParam
        : null;
    if (locationFilter) {
      whereClauses.push(
        "(location_id = ? OR location_id IN (SELECT id FROM locations WHERE slug = ?))",
      );
      params.push(locationFilter, locationFilter);
    }
    const kindFilter = (url.searchParams.get("kind") ?? "all")
      .trim()
      .toLowerCase();
    if (kindFilter && kindFilter !== "all") {
      whereClauses.push("lower(kind) = ?");
      params.push(kindFilter);
    }
    const qFilter = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    if (qFilter) {
      const like = `%${qFilter}%`;
      whereClauses.push(
        "(lower(COALESCE(original_filename, '')) LIKE ? OR lower(COALESCE(alt_text, '')) LIKE ? OR lower(COALESCE(squarespace_url, '')) LIKE ? OR lower(id) LIKE ?)",
      );
      params.push(like, like, like, like);
    }

    const whereSql = whereClauses.length
      ? `WHERE ${whereClauses.join(" AND ")}`
      : "";
    const [rows, placementCounts] = await Promise.all([
      d1Select(
        `SELECT id, location_id, kind, original_filename, squarespace_asset_id, squarespace_url, width, height, alt_text, created_at, updated_at FROM media_assets ${whereSql} ORDER BY CASE WHEN squarespace_url IS NOT NULL AND trim(squarespace_url) != '' THEN 0 ELSE 1 END ASC, updated_at DESC, created_at DESC, id ASC LIMIT ? OFFSET ?`,
        [...params, limitParam + 1, offset],
      ),
      d1Select(
        "SELECT media_asset_id, COUNT(*) AS cnt FROM media_placements GROUP BY media_asset_id",
      ),
    ]);
    if (!rows) return null;
    const countByAsset = new Map<string, number>();
    for (const pc of placementCounts ?? []) {
      const assetId = optStr(pc.media_asset_id);
      if (assetId) countByAsset.set(assetId, num(pc.cnt, 0));
    }
    const hasMore = rows.length > limitParam;
    const pageRows = hasMore ? rows.slice(0, limitParam) : rows;
    return json({
      items: pageRows.map((r) => {
        const assetId = str(r.id);
        const sourceUrl = optStr(r.squarespace_url);
        const filename = optStr(r.original_filename) ?? assetId;
        return {
          id: assetId,
          mediaId: assetId,
          locationId: optStr(r.location_id),
          kind: optStr(r.kind) ?? "image",
          filename,
          originalFilename: filename,
          sourceAssetId: optStr(r.squarespace_asset_id),
          sourceUrl,
          url: sourceUrl,
          width: num(r.width) || null,
          height: num(r.height) || null,
          altText: optStr(r.alt_text),
          description: null,
          caption: null,
          tags: [],
          attribution: null,
          status: "active",
          currentVersionId: `${assetId}-v1`,
          version: 1,
          cloudinaryPublicId: null,
          cloudinaryVersion: null,
          sha256: null,
          byteSize: null,
          mimeType: null,
          createdAt: optStr(r.created_at),
          updatedAt: optStr(r.updated_at),
          placementsCount: countByAsset.get(assetId) ?? 0,
        };
      }),
      nextCursor: hasMore ? String(offset + pageRows.length) : null,
      hasMore,
    });
  }

  const mediaDetailMatch = pathname.match(/^\/api\/admin\/media\/([^/]+)$/);
  if (mediaDetailMatch) {
    const mediaId = decodeURIComponent(mediaDetailMatch[1]);
    const [rows, placements] = await Promise.all([
      d1Select(
        "SELECT id, location_id, kind, original_filename, squarespace_asset_id, squarespace_url, width, height, alt_text, created_at, updated_at FROM media_assets WHERE id = ? LIMIT 1",
        [mediaId],
      ),
      d1Select(
        "SELECT id, target_table, target_id, placement_type, alt_text_override, caption_override, display_order, created_at, updated_at FROM media_placements WHERE media_asset_id = ? ORDER BY target_table ASC, display_order ASC",
        [mediaId],
      ),
    ]);
    if (!rows) return null;
    if (rows.length === 0) {
      return json({ error: "not_found" }, 404);
    }
    const r = rows[0];
    const assetId = str(r.id);
    const sourceUrl = optStr(r.squarespace_url);
    const width = num(r.width) || null;
    const height = num(r.height) || null;
    const createdAt = optStr(r.created_at) ?? "";
    const updatedAt = optStr(r.updated_at) ?? createdAt;
    const versionId = `${assetId}-v1`;
    const mappedPlacements = (placements ?? []).map((p, idx) => ({
      id: str(p.id),
      targetTable: optStr(p.target_table) ?? "",
      targetId: optStr(p.target_id) ?? "",
      placementType: optStr(p.placement_type) ?? "gallery",
      altTextOverride: optStr(p.alt_text_override),
      captionOverride: optStr(p.caption_override),
      descriptionOverride: null,
      displayOrder: num(p.display_order, idx),
      excluded: false,
      createdAt: optStr(p.created_at) ?? "",
      updatedAt: optStr(p.updated_at) ?? "",
    }));
    return json({
      item: {
        id: assetId,
        mediaId: assetId,
        filename: optStr(r.original_filename) ?? assetId,
        originalFilename: optStr(r.original_filename) ?? assetId,
        sourceAssetId: optStr(r.squarespace_asset_id),
        sourceUrl,
        url: sourceUrl,
        width,
        height,
        altText: optStr(r.alt_text),
        description: null,
        caption: null,
        tags: [],
        attribution: null,
        status: "active",
        currentVersionId: versionId,
        version: 1,
        locationId: optStr(r.location_id),
        kind: optStr(r.kind) ?? "image",
        cloudinaryPublicId: null,
        cloudinaryVersion: null,
        sha256: null,
        byteSize: null,
        mimeType: null,
        createdAt: createdAt || null,
        updatedAt: updatedAt || null,
        placementsCount: mappedPlacements.length,
      },
      versions: [
        {
          id: versionId,
          version: 1,
          sourceAssetId: optStr(r.squarespace_asset_id),
          sourceUrl,
          width,
          height,
          cloudinaryPublicId: null,
          cloudinaryVersion: null,
          sha256: null,
          byteSize: null,
          mimeType: null,
          createdAt,
        },
      ],
      aliases: [],
      placements: mappedPlacements,
      revisions: [],
    });
  }

  if (pathname === "/api/admin/policies/lookups") {
    const [policyTypes, locations, rates] = await Promise.all([
      d1Select(
        "SELECT id AS code, name, active FROM policy_types ORDER BY sort_order ASC, name ASC",
      ),
      d1Select("SELECT id, name, slug FROM locations ORDER BY name ASC"),
      d1Select(
        "SELECT id, name, location_id FROM rates ORDER BY sort_order ASC, name ASC",
      ),
    ]);
    if (!locations) return null;
    return json({
      policyTypes: policyTypes ?? [],
      timeUnits: [
        { code: "hours", name: "Hours" },
        { code: "days", name: "Days" },
      ],
      locations,
      rates: rates ?? [],
      geoRegions: [
        { code: "europe", name: "Europe" },
        { code: "asia", name: "Asia" },
        { code: "mexico", name: "Mexico" },
        { code: "canada", name: "Canada" },
        { code: "united_states", name: "United States" },
      ],
    });
  }

  if (pathname === "/api/admin/policies") {
    const filterType = url.searchParams.get("type")?.trim() || null;
    const sql = filterType
      ? "SELECT * FROM policies WHERE type_id = ? ORDER BY sort_order ASC, name ASC"
      : "SELECT * FROM policies ORDER BY sort_order ASC, name ASC";
    const rows = await d1Select(sql, filterType ? [filterType] : []);
    if (!rows) return null;
    const links = await d1Select(
      "SELECT lp.policy_id, lp.location_id, l.name AS location_name, lp.enabled FROM location_policies lp LEFT JOIN locations l ON l.id = lp.location_id",
    );
    const linkMap = new Map<string, Row[]>();
    for (const link of links ?? []) {
      const pid = str(link.policy_id);
      const list = linkMap.get(pid) ?? [];
      list.push(link);
      linkMap.set(pid, list);
    }
    return json({
      items: rows.map((p) => {
        const av = linkMap.get(str(p.id)) ?? [];
        return {
          ...p,
          availability_scope: boolFlag(p.is_global)
            ? "all"
            : av.length
              ? "selected"
              : "unknown",
          availability_locations: av,
        };
      }),
    });
  }

  if (pathname === "/api/admin/app-copy") {
    const [groupRows, defRows, locRows] = await Promise.all([
      d1Select(
        "SELECT id, name, description, sort_order FROM sys_app_copy_groups ORDER BY sort_order ASC, name ASC",
      ),
      d1Select(
        "SELECT c.copy_key, c.group_id, g.name AS group_name, c.subgroup, c.subgroup_description, c.portal_name, c.description, c.content_slot, c.value_type, c.default_text, c.default_icon_path, c.max_characters, c.is_global, c.sort_order FROM sys_app_copy c LEFT JOIN sys_app_copy_groups g ON g.id = c.group_id ORDER BY c.sort_order ASC, c.copy_key ASC",
      ),
      TENANT_ID
        ? d1Select(
            "SELECT id, name, slug FROM locations WHERE tenant_id = ? ORDER BY name ASC",
            [TENANT_ID],
          )
        : d1Select("SELECT id, name, slug FROM locations ORDER BY name ASC"),
    ]);
    if (!groupRows || !defRows) return null;

    const locations = (locRows ?? []).map((row) => ({
      id: str(row.id),
      name: str(row.name),
      slug: str(row.slug),
    }));

    const normalizedLoc =
      locParam && locParam !== "all" && locParam !== "portfolio"
        ? locParam
        : null;
    const matchedLoc = normalizedLoc
      ? (locations.find(
          (loc) => loc.id === normalizedLoc || loc.slug === normalizedLoc,
        ) ?? null)
      : null;
    const selectedLocationId = matchedLoc ? matchedLoc.id : normalizedLoc;

    const tenantRows = TENANT_ID
      ? await d1Select(
          "SELECT id, copy_key, custom_text, icon_id FROM app_copy WHERE tenant_id = ?",
          [TENANT_ID],
        )
      : await d1Select(
          "SELECT id, copy_key, custom_text, icon_id FROM app_copy",
        );

    const tenantByKey = new Map<
      string,
      { id: string; text: string | null; iconId: string | null }
    >();
    const copyIdToKey = new Map<string, string>();
    for (const row of tenantRows ?? []) {
      const copyKey = str(row.copy_key);
      const id = str(row.id);
      const text = typeof row.custom_text === "string" ? row.custom_text : null;
      const iconId =
        typeof row.icon_id === "string" && row.icon_id.length > 0
          ? row.icon_id
          : null;
      if (copyKey) {
        tenantByKey.set(copyKey, { id, text, iconId });
        if (id) copyIdToKey.set(id, copyKey);
      }
    }

    const propByKey = new Map<
      string,
      { text: string | null; iconId: string | null }
    >();
    if (selectedLocationId) {
      const propRows = TENANT_ID
        ? await d1Select(
            "SELECT copy_id, custom_text, icon_id FROM app_copy_locations WHERE tenant_id = ? AND location_id = ?",
            [TENANT_ID, selectedLocationId],
          )
        : await d1Select(
            "SELECT copy_id, custom_text, icon_id FROM app_copy_locations WHERE location_id = ?",
            [selectedLocationId],
          );
      for (const row of propRows ?? []) {
        const copyKey = copyIdToKey.get(str(row.copy_id));
        if (!copyKey) continue;
        const text =
          typeof row.custom_text === "string" ? row.custom_text : null;
        const iconId =
          typeof row.icon_id === "string" && row.icon_id.length > 0
            ? row.icon_id
            : null;
        propByKey.set(copyKey, { text, iconId });
      }
    }

    const groups = groupRows.map((g) => ({
      id: str(g.id),
      name: str(g.name),
      description: optStr(g.description),
      sortOrder: num(g.sort_order, 0),
    }));

    const definitions = defRows.map((row) => {
      const copyKey = str(row.copy_key);
      const isGlobal = boolFlag(row.is_global);
      const isIcon = str(row.value_type) === "icon";
      const defaultText =
        typeof row.default_text === "string" ? row.default_text : "";
      const defaultIconPath = optStr(row.default_icon_path);
      const maxCharsRaw = row.max_characters;
      const maxCharacters =
        typeof maxCharsRaw === "number" && Number.isFinite(maxCharsRaw)
          ? maxCharsRaw
          : typeof maxCharsRaw === "string" && maxCharsRaw.trim() !== ""
            ? Number.isFinite(Number(maxCharsRaw))
              ? Number(maxCharsRaw)
              : null
            : null;

      const tenantRec = tenantByKey.get(copyKey) ?? null;
      const tenantText = tenantRec ? tenantRec.text : null;
      const tenantIconId = tenantRec ? tenantRec.iconId : null;
      const hasTenantOverride = tenantText !== null || tenantIconId !== null;

      const propRec =
        selectedLocationId && !isGlobal
          ? (propByKey.get(copyKey) ?? null)
          : null;
      const propText = propRec ? propRec.text : null;
      const propIconId = propRec ? propRec.iconId : null;
      const hasPropOverride = propText !== null || propIconId !== null;

      const effectiveText = isIcon
        ? null
        : propText !== null
          ? propText
          : tenantText !== null
            ? tenantText
            : defaultText;

      const effectiveIconId = isIcon
        ? propIconId !== null
          ? propIconId
          : tenantIconId !== null
            ? tenantIconId
            : null
        : null;

      const effectiveIconPath = isIcon
        ? effectiveIconId
          ? `/api/icons/${encodeURIComponent(effectiveIconId)}.svg${selectedLocationId ? `?location=${encodeURIComponent(selectedLocationId)}` : ""}`
          : defaultIconPath
        : null;

      const source: "system" | "tenant" | "property" = isIcon
        ? propIconId !== null
          ? "property"
          : tenantIconId !== null
            ? "tenant"
            : "system"
        : propText !== null
          ? "property"
          : tenantText !== null
            ? "tenant"
            : "system";

      return {
        copyKey,
        groupId: optStr(row.group_id),
        groupName: str(row.group_name) || optStr(row.group_id) || "General",
        subgroup: optStr(row.subgroup),
        subgroupDescription: optStr(row.subgroup_description),
        portalName: str(row.portal_name) || copyKey,
        description: optStr(row.description),
        contentSlot: optStr(row.content_slot),
        valueType: isIcon ? ("icon" as const) : ("text" as const),
        defaultText,
        defaultIconPath,
        maxCharacters,
        isGlobal,
        sortOrder: num(row.sort_order, 0),
        tenantOverride: hasTenantOverride
          ? { text: tenantText, iconId: tenantIconId }
          : null,
        propertyOverride: hasPropOverride
          ? { text: propText, iconId: propIconId }
          : null,
        effectiveText,
        effectiveIconId,
        effectiveIconPath,
        source,
      };
    });

    return json({ groups, definitions, locations, selectedLocationId });
  }

  if (pathname === "/api/admin/wordsmith") {
    const rows = await d1Select(
      "SELECT id, copy_key, group_name, portal_name, description, default_text, custom_text, updated_at FROM app_copy ORDER BY group_name ASC, copy_key ASC",
    );
    if (!rows?.length) return null;
    return json({
      items: rows.map((r) => ({
        ...r,
        value: optStr(r.custom_text) ?? str(r.default_text),
      })),
    });
  }

  if (pathname === "/api/content/policy-language") {
    const rows = await d1Select(
      "SELECT copy_key, default_text, custom_text FROM app_copy",
    );
    if (!rows?.length) return null;
    const byKey = new Map(
      rows.map((r) => [
        str(r.copy_key),
        optStr(r.custom_text) ?? str(r.default_text),
      ]),
    );
    const pick = (k: string, fallback: string) => byKey.get(k) || fallback;
    return json({
      language: {
        refundableLanguage: pick("policy_milestone_1_title", "Full refund"),
        refundableLanguageSubTitle: pick(
          "policy_milestone_1_subtitle",
          "Cancel and get your deposit back",
        ),
        partiallyRefundableLanguage: pick(
          "policy_milestone_2_title",
          "Deposit kept",
        ),
        partiallyRefundableLanguageSubTitle: pick(
          "policy_milestone_2_subtitle",
          "Cancellation fee applies",
        ),
        nonRefundableLanguage: pick("policy_milestone_3_title", "Nothing back"),
        nonRefundableLanguageSubTitle: pick(
          "policy_milestone_3_subtitle",
          "Stay is fully paid and locked",
        ),
        atTimeOfBooking: pick("policy_deposit_due_now_title", "Due today"),
        atTimeOfBookingSubTitle: pick(
          "policy_deposit_due_now_subtitle",
          "Amount charged once confirmed",
        ),
        nextDueDate: pick("policy_deposit_next_due_title", "Final payment"),
        nextDueDateSubTitle: pick(
          "policy_deposit_next_due_subtitle",
          "Remaining amount due",
        ),
      },
    });
  }

  if (pathname === "/api/content/offers") {
    const rows = await d1Select(
      "SELECT * FROM rates ORDER BY sort_order ASC, name ASC",
    );
    if (!rows) return null;
    return json({
      items: rows.map((r) => ({
        ...r,
        rateProductId: optStr(r.rate_product_id),
        ctaLabel: optStr(r.cta_label),
        promoCode: optStr(r.promo_code),
      })),
    });
  }

  if (pathname === "/api/d1/add-ons") {
    const rows = await d1Select(
      "SELECT * FROM extras ORDER BY sort_order ASC, name ASC",
    );
    if (!rows) return null;
    const links = await d1Select(
      "SELECT extra_id, location_id FROM location_extras",
    ).catch(() => null);
    const linkMap = new Map<string, string[]>();
    for (const l of links ?? []) {
      const eid = str(l.extra_id);
      const list = linkMap.get(eid) ?? [];
      list.push(str(l.location_id));
      linkMap.set(eid, list);
    }
    return json({
      items: rows.map((e) => ({
        id: str(e.id),
        name: str(e.name),
        itemName: optStr(e.item_name) ?? str(e.name),
        slug: str(e.slug),
        shortDescription: optStr(e.short_description),
        description: optStr(e.long_description) ?? optStr(e.short_description),
        status: optStr(e.status) ?? "published",
        mewsProductId: optStr(e.mews_product_id),
        iconMediaAssetId: optStr(e.icon_media_asset_id),
        quantityCap: num(e.quantity_cap) || null,
        enableQuantity: boolFlag(e.enable_quantity),
        sortOrder: num(e.sort_order),
        locationIds: linkMap.get(str(e.id)) ?? [],
      })),
    });
  }

  if (pathname === "/api/content/upgrades") {
    const rows = await d1Select(
      "SELECT * FROM upgrades ORDER BY priority ASC, name ASC",
    );
    if (!rows) return null;
    return json({
      items: rows.map((u) => ({
        ...u,
        audienceRule: optStr(u.audience_rule),
        roomRule: optStr(u.room_rule),
      })),
    });
  }

  if (pathname === "/api/admin/outlets") {
    const rows = await d1Select("SELECT * FROM outlets ORDER BY name ASC");
    if (!rows) return null;
    return json({ outlets: rows, items: rows });
  }

  if (pathname === "/api/admin/outlet-types") {
    const rows = await d1Select(
      "SELECT id, name FROM outlet_types ORDER BY sort_order ASC, name ASC",
    );
    if (!rows) return null;
    return json({
      types: rows.map((r) => ({
        id: str(r.id),
        code: str(r.id),
        name: str(r.name),
      })),
    });
  }

  if (pathname === "/api/admin/events") {
    const rows = await d1Select(
      "SELECT * FROM events ORDER BY starts_at DESC, title ASC LIMIT 100",
    );
    if (!rows) return null;
    return json({ events: rows, items: rows });
  }

  if (pathname === "/api/admin/themes") {
    const rows = await d1Select(
      "SELECT * FROM rate_card_themes ORDER BY name ASC",
    );
    if (!rows) return null;
    return json({
      themes: rows,
      items: rows,
      colors: [],
      fonts: [],
      fontPairs: [],
    });
  }

  if (pathname === "/api/admin/audit-logs") {
    const rows = await d1Select(
      "SELECT id, actor, action, target_type, target_id, metadata_json, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 100",
    );
    if (!rows) return null;
    const actions = [
      ...new Set(rows.map((r) => str(r.action)).filter(Boolean)),
    ];
    const targetTypes = [
      ...new Set(rows.map((r) => str(r.target_type)).filter(Boolean)),
    ];
    return json({
      tenantId: TENANT_ID,
      scope: locParam ? "Location" : "portfolio",
      items: rows.map((r) => {
        const meta = safeParseJson(r.metadata_json) as Record<
          string,
          unknown
        > | null;
        return {
          id: str(r.id),
          action: str(r.action),
          targetType: str(r.target_type),
          targetId: str(r.target_id),
          targetLabel:
            typeof meta?.label === "string" ? meta.label : str(r.target_id),
          actor: str(r.actor),
          redactedKeys: [],
          createdAt: str(r.created_at),
        };
      }),
      nextCursor: null,
      filters: { actions, targetTypes },
    });
  }

  if (pathname === "/api/admin/data-sync") {
    const rows = await d1Select(
      "SELECT id, location_id, reference_type, reference_id, payload_json, source_system, synced_at, reconciled_at, created_at FROM mews_reference_sync ORDER BY synced_at DESC LIMIT 100",
    );
    if (!rows) return null;
    const now = Date.now();
    const items = rows.map((r) => {
      const payload = safeParseJson(r.payload_json) as Record<
        string,
        unknown
      > | null;
      const syncedAt = optStr(r.synced_at);
      const ageHours = syncedAt
        ? Math.max(0, Math.round((now - Date.parse(syncedAt)) / 3_600_000))
        : 0;
      const stale = ageHours > 24;
      return {
        id: str(r.id),
        referenceType: str(r.reference_type),
        referenceId: str(r.reference_id),
        internalName:
          typeof payload?.name === "string"
            ? payload.name
            : str(r.reference_id),
        internalId: str(r.reference_id),
        mewsName:
          typeof payload?.name === "string"
            ? payload.name
            : str(r.reference_id),
        mewsId: str(r.reference_id),
        status: stale ? "stale" : "healthy",
        mappingStatus: "mapped",
        syncedAt,
        reconciledAt: optStr(r.reconciled_at),
        ageHours,
        staleReasons: stale ? ["older_than_24h"] : [],
      };
    });
    const staleCount = items.filter((i) => i.status === "stale").length;
    return json({
      tenantId: TENANT_ID,
      caller: { canTriggerSync: true },
      summary: {
        totalReferences: items.length,
        healthyCount: items.length - staleCount,
        staleCount,
        failedCount: 0,
        unreconciledCount: items.filter((i) => !i.reconciledAt).length,
        staleMappingsCount: 0,
        unsyncedCanonicalCount: 0,
        lastSyncedAt: items[0]?.syncedAt ?? null,
        lastReconciledAt: items[0]?.reconciledAt ?? null,
        lastFailureAt: null,
        lastFailureCode: null,
        staleThresholdHours: 24,
      },
      items,
      mappings: [],
      unsyncedCanonical: [],
      recentSyncEvents: [],
      recentEvents: [],
      events: [],
    });
  }

  if (pathname === "/api/admin/users") {
    const [users, locations, userLocRows] = await Promise.all([
      d1Select(
        "SELECT id, email, display_name, role, status, is_global, last_sign_in_at FROM users ORDER BY email ASC",
      ),
      d1Select("SELECT id, name, slug FROM locations ORDER BY name ASC"),
      d1Select(
        "SELECT ul.user_id, ul.location_id, l.name, l.slug FROM user_locations ul LEFT JOIN locations l ON l.id = ul.location_id",
      ).catch(() => null),
    ]);
    if (!users) return null;
    const locByUser = new Map<
      string,
      Array<{ id: string; name: string; slug: string }>
    >();
    for (const row of userLocRows ?? []) {
      const uid = str(row.user_id);
      const list = locByUser.get(uid) ?? [];
      list.push({
        id: str(row.location_id),
        name: optStr(row.name) ?? str(row.location_id),
        slug: optStr(row.slug) ?? str(row.location_id),
      });
      locByUser.set(uid, list);
    }
    return json({
      items: users.map((u) => {
        const id = str(u.id);
        const isGlobal = boolFlag(u.is_global);
        return {
          id,
          email: str(u.email),
          displayName: optStr(u.display_name),
          role: str(u.role),
          isGlobal,
          scope: isGlobal ? "portfolio" : "location",
          locations: locByUser.get(id) ?? [],
          status: str(u.status),
          lastSignInAt: optStr(u.last_sign_in_at),
        };
      }),
      locations: locations ?? [],
      caller: {
        canManageUsers: true,
        canGrantAdmin: true,
        portfolio: true,
        authorizedLocations: null,
      },
    });
  }

  if (pathname === "/api/admin/recovery/campaigns") {
    const rows = await d1Select(
      "SELECT * FROM recovery_campaigns ORDER BY created_at DESC LIMIT 50",
    );
    if (!rows) return null;
    return json({ campaigns: rows, items: rows });
  }

  if (pathname === "/api/admin/recovery/carts") {
    const rows = await d1Select(
      "SELECT session_id, reservation_id, status, recovered_value, created_at, updated_at FROM cart_abandonments ORDER BY created_at DESC LIMIT 50",
    );
    if (!rows) return null;
    return json({ carts: rows, items: rows });
  }

  if (pathname === "/api/admin/system-users") {
    const [users, accessRows, permRows] = await Promise.all([
      d1Select(
        "SELECT id, email, external_subject, display_name, role_id, status FROM system_users ORDER BY email ASC",
      ),
      d1Select(
        "SELECT id, system_user_id, tenant_id, access_mode FROM system_user_tenant_access",
      ),
      d1Select(
        "SELECT access_id, permission_id FROM system_user_tenant_permissions",
      ),
    ]);
    if (!users) return null;
    const permsByAccess = new Map<string, string[]>();
    for (const p of permRows ?? []) {
      const aid = str(p.access_id);
      const list = permsByAccess.get(aid) ?? [];
      list.push(str(p.permission_id));
      permsByAccess.set(aid, list);
    }
    const assignments: Row[] = [];
    for (const a of accessRows ?? []) {
      const perms = permsByAccess.get(str(a.id)) ?? [];
      if (!perms.length) {
        assignments.push({
          system_user_id: str(a.system_user_id),
          tenant_id: str(a.tenant_id),
          access_mode:
            str(a.access_mode) === "delegated" ? "delegated" : "read",
          permission_id: null,
        });
      } else {
        for (const pid of perms) {
          assignments.push({
            system_user_id: str(a.system_user_id),
            tenant_id: str(a.tenant_id),
            access_mode:
              str(a.access_mode) === "delegated" ? "delegated" : "read",
            permission_id: pid,
          });
        }
      }
    }
    return json({ items: users, assignments });
  }

  if (pathname === "/api/admin/system-roles") {
    const rows = await d1Select(
      "SELECT id, code, name, description, active FROM system_roles ORDER BY name ASC",
    );
    if (!rows) return null;
    return json({ items: rows });
  }

  if (pathname === "/api/admin/system-tenants") {
    const rows = await d1Select(
      "SELECT id, slug, name, created_at FROM tenants ORDER BY name ASC",
    );
    if (!rows) return null;
    return json({ items: rows });
  }

  if (pathname === "/api/admin/system-permissions") {
    const rows = await d1Select(
      "SELECT id, code, name, description, active FROM system_permissions ORDER BY name ASC",
    );
    if (!rows) return null;
    return json({ items: rows });
  }

  if (pathname === "/api/admin/system-users/audit") {
    const rows = await d1Select(
      "SELECT id, actor, action, target_id, created_at FROM audit_logs WHERE target_type LIKE 'system_%' OR action LIKE 'system_%' ORDER BY created_at DESC LIMIT 100",
    );
    if (!rows) return null;
    return json({ items: rows });
  }

  if (pathname === "/api/analytics/summary") {
    const rows = await d1Select(
      "SELECT location_id, day, metric, value, tenant_id FROM analytics_daily ORDER BY day DESC LIMIT 200",
    );
    if (!rows?.length) return null;
    return json({ items: rows });
  }

  return null;
}
