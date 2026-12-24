import type { EditorialEntityLinkInput } from "@_types/editor-contracts";

// One place builds /api URLs and turns failed responses into typed errors.
// Protected Worker routes use Cloudflare Access: the browser sends the
// Access cookie on same-origin requests and Cloudflare injects the verified JWT
// header before the request reaches the Worker. No Supabase token is forwarded
// here; that token authorizes Supabase data only.

export class AdminApiError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly data: any;

  constructor(
    message: string,
    status: number,
    code: string | null = null,
    data: any = null,
  ) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export interface AdminApiOptions {
  fetchImpl?: typeof fetch;
  locationId?: string;
}

// Bound every admin network call so a stalled connection rejects into the
// panel's existing error/retry state instead of leaving it loading forever.
const REQUEST_TIMEOUT_MS = 10_000;

interface DeadlineSignal {
  signal: AbortSignal;
  /** Release timers and listeners once the fetch settles. */
  dispose: () => void;
}

/**
 * Combine the deadline with the caller's signal. A runtime can have timeout()
 * but not any(), so composition must not depend on any() being present or the
 * caller's cancellation would be silently dropped.
 */
function requestSignal(existing?: AbortSignal | null): DeadlineSignal {
  if (
    typeof AbortSignal.timeout === "function" &&
    typeof AbortSignal.any === "function"
  ) {
    const deadline = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    return {
      signal: AbortSignal.any(existing ? [existing, deadline] : [deadline]),
      dispose: () => {},
    };
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let deadline: AbortSignal | undefined;
  if (typeof AbortSignal.timeout === "function") {
    deadline = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  } else {
    timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  }

  const abortFromDeadline = () => controller.abort(deadline?.reason);
  if (deadline) {
    if (deadline.aborted) abortFromDeadline();
    else deadline.addEventListener("abort", abortFromDeadline, { once: true });
  }
  const abortFromCaller = () => controller.abort(existing?.reason);
  if (existing) {
    if (existing.aborted) abortFromCaller();
    else existing.addEventListener("abort", abortFromCaller, { once: true });
  }

  return {
    signal: controller.signal,
    dispose: () => {
      if (timer) clearTimeout(timer);
      deadline?.removeEventListener("abort", abortFromDeadline);
      existing?.removeEventListener("abort", abortFromCaller);
    },
  };
}

export interface AdminApi {
  get<T>(
    path: string,
    params?: Record<string, string | number | undefined>,
    init?: RequestInit,
  ): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
  put<T>(path: string, body: unknown): Promise<T>;
  patch<T>(path: string, body: unknown): Promise<T>;
  delete<T>(path: string): Promise<T>;
  del<T>(path: string): Promise<T>;
  getAdminRooms<T>(): Promise<T[]>;
  getRoomGallery<T>(roomId: string): Promise<T>;
  /**  durable hotspot editor; writes are  revisioned and admin-scoped. */
  getRoomHotspots<T>(roomId: string): Promise<T>;
  createRoomHotspot<T>(roomId: string, input: unknown): Promise<T>;
  updateRoomHotspot<T>(
    roomId: string,
    mappingId: string,
    input: unknown,
  ): Promise<T>;
  deleteRoomHotspot<T>(
    roomId: string,
    mappingId: string,
    input: unknown,
  ): Promise<T>;
  planHotspotReplacement<T>(roomId: string, input: unknown): Promise<T>;
  applyHotspotReplacement<T>(roomId: string, input: unknown): Promise<T>;
  publishRoomHotspots<T>(roomId: string, input: unknown): Promise<T>;
  rollbackRoomHotspots<T>(roomId: string, input: unknown): Promise<T>;
  /**  image catalog for linking room gallery photos. */
  getAdminMedia<T>(
    params?: Record<string, string | number | undefined>,
  ): Promise<T[]>;
  getAdminMediaPage<T>(
    params?: Record<string, string | number | undefined>,
  ): Promise<{
    items: T[];
    nextCursor: string | null;
    hasMore: boolean;
  }>;
  getAdminMediaItem<T>(mediaId: string): Promise<T>;
  createAdminMedia<T>(input: unknown): Promise<T>;
  replaceAdminMediaVersion<T>(mediaId: string, input: unknown): Promise<T>;
  setAdminMediaPlacement<T>(mediaId: string, input: unknown): Promise<T>;
  retireAdminMedia<T>(mediaId: string, input?: unknown): Promise<T>;
  linkAdminMediaAlias<T>(mediaId: string, input: unknown): Promise<T>;
  /**  amenity admin reads and the shared  editor writes. */
  getAdminAmenities<T>(): Promise<T[]>;
  getRoomAmenities<T>(roomId: string): Promise<T>;
  getEditorItem<T>(itemId: string): Promise<T>;
  createEditorItem<T>(input: {
    kind: string;
    slug: string;
    payload: unknown;
    locationId?: string | null;
    entityLink?: EditorialEntityLinkInput;
    groupName?: string | null;
    portalName?: string | null;
  }): Promise<T>;
  saveEditorDraft<T>(
    itemId: string,
    input: { payload: unknown; expectedRevisionId: string },
  ): Promise<T>;
  publishEditorItem<T>(itemId: string): Promise<T>;
  rollbackEditorItem<T>(itemId: string, revisionId: string): Promise<T>;
}

function errorFrom(status: number, text: string): AdminApiError {
  let code: string | null = null;
  let message = `Request failed with ${status}`;
  let data: any = null;
  try {
    const body: unknown = JSON.parse(text);
    if (body && typeof body === "object") {
      data = body;
      const record = body as { error?: unknown; message?: unknown };
      if (typeof record.error === "string") code = record.error;
      if (typeof record.message === "string") message = record.message;
      else if (code) message = code;
    }
  } catch {
    if (text.trim()) message = text.trim().slice(0, 300);
  }
  return new AdminApiError(message, status, code, data);
}

export function createAdminApi(
  options: AdminApiOptions = {},
): AdminApi {
  const doFetch = options.fetchImpl ?? fetch;
  const scopedLocation =
    options.locationId && options.locationId !== "all"
      ? options.locationId
      : undefined;

  function scopedPath(path: string): string {
    if (!scopedLocation) return path;
    const url = new URL(path, "https://admin.invalid");
    for (const key of ["location", "location_id", "locationId"]) {
      if (
        url.searchParams.getAll(key).some((value) => value !== scopedLocation)
      )
        throw new Error("Conflicting property scope");
      url.searchParams.delete(key);
    }
    url.searchParams.set("location", scopedLocation);
    return url.pathname + url.search;
  }

  // Central transport: tenant authorization is resolved by the server-side
  // admin proxy and Worker, not by a client-specific default.
  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    if (!path.startsWith("/api/"))
      throw new Error("Admin API paths must start with /api/");
    const requestPath = scopedPath(path);
    const headers = new Headers(init.headers);
    headers.set("accept", "application/json");
    const timed = requestSignal(init.signal);
    try {
      const response = await doFetch(requestPath, {
        ...init,
        headers,
        credentials: "same-origin",
        signal: timed.signal,
      });
      if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw errorFrom(response.status, text);
      }
      return (await response.json()) as T;
    } finally {
      timed.dispose();
    }
  }

  function get<T>(
    path: string,
    params: Record<string, string | number | undefined> = {},
    init: RequestInit = {},
  ): Promise<T> {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") query.set(key, String(value));
    }
    const search = query.toString();
    return request<T>(search ? `${path}${path.includes("?") ? "&" : "?"}${search}` : path, init);
  }

  function write<T>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
    return request<T>(path, {
      method,
      ...(method === "DELETE" && body === undefined
        ? {}
        : {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
  }

  const post = <T>(path: string, body: unknown) => write<T>("POST", path, body);
  const put = <T>(path: string, body: unknown) => write<T>("PUT", path, body);
  const patch = <T>(path: string, body: unknown) => write<T>("PATCH", path, body);
  const del = <T>(path: string, body?: unknown) => write<T>("DELETE", path, body);

  return {
    get,
    post,
    put,
    patch,
    delete: del,
    del,
    async getAdminRooms<T>(): Promise<T[]> {
      const data = await get<{ items?: T[] }>("/api/admin/rooms");
      return data.items ?? [];
    },
    async getRoomGallery<T>(roomId: string): Promise<T> {
      return get<T>(`/api/admin/rooms/${encodeURIComponent(roomId)}/photos`);
    },
    async getRoomHotspots<T>(roomId: string): Promise<T> {
      return get<T>(`/api/admin/rooms/${encodeURIComponent(roomId)}/hotspots`);
    },
    async createRoomHotspot<T>(roomId: string, input: unknown): Promise<T> {
      return post<T>(
        `/api/admin/rooms/${encodeURIComponent(roomId)}/hotspots`,
        input,
      );
    },
    async updateRoomHotspot<T>(
      roomId: string,
      mappingId: string,
      input: unknown,
    ): Promise<T> {
      return patch<T>(
        `/api/admin/rooms/${encodeURIComponent(roomId)}/hotspots/${encodeURIComponent(mappingId)}`,
        input,
      );
    },
    async deleteRoomHotspot<T>(
      roomId: string,
      mappingId: string,
      input: unknown,
    ): Promise<T> {
      return del<T>(
        `/api/admin/rooms/${encodeURIComponent(roomId)}/hotspots/${encodeURIComponent(mappingId)}`,
        input,
      );
    },
    async planHotspotReplacement<T>(
      roomId: string,
      input: unknown,
    ): Promise<T> {
      return post<T>(
        `/api/admin/rooms/${encodeURIComponent(roomId)}/hotspots/plan`,
        input,
      );
    },
    async applyHotspotReplacement<T>(
      roomId: string,
      input: unknown,
    ): Promise<T> {
      return post<T>(
        `/api/admin/rooms/${encodeURIComponent(roomId)}/hotspots/apply`,
        input,
      );
    },
    async publishRoomHotspots<T>(roomId: string, input: unknown): Promise<T> {
      return post<T>(
        `/api/admin/rooms/${encodeURIComponent(roomId)}/hotspots/publish`,
        input,
      );
    },
    async rollbackRoomHotspots<T>(roomId: string, input: unknown): Promise<T> {
      return post<T>(
        `/api/admin/rooms/${encodeURIComponent(roomId)}/hotspots/rollback`,
        input,
      );
    },
    async getAdminMedia<T>(
      params?: Record<string, string | number | undefined>,
    ): Promise<T[]> {
      const data = await get<{ items?: T[] }>("/api/admin/media", params);
      return data.items ?? [];
    },
    async getAdminMediaPage<T>(
      params?: Record<string, string | number | undefined>,
    ): Promise<{
      items: T[];
      nextCursor: string | null;
      hasMore: boolean;
    }> {
      const data = await get<{
        items?: T[];
        nextCursor?: string | null;
        hasMore?: boolean;
      }>("/api/admin/media", params);
      return {
        items: data.items ?? [],
        nextCursor: data.nextCursor ?? null,
        hasMore: data.hasMore === true,
      };
    },
    async getAdminMediaItem<T>(mediaId: string): Promise<T> {
      return get<T>(`/api/admin/media/${encodeURIComponent(mediaId)}`);
    },
    async createAdminMedia<T>(input: unknown): Promise<T> {
      return post<T>("/api/admin/media", input);
    },
    async replaceAdminMediaVersion<T>(
      mediaId: string,
      input: unknown,
    ): Promise<T> {
      return post<T>(
        `/api/admin/media/${encodeURIComponent(mediaId)}/replace`,
        input,
      );
    },
    async setAdminMediaPlacement<T>(
      mediaId: string,
      input: unknown,
    ): Promise<T> {
      return post<T>(
        `/api/admin/media/${encodeURIComponent(mediaId)}/placements`,
        input,
      );
    },
    async retireAdminMedia<T>(
      mediaId: string,
      input: unknown = {},
    ): Promise<T> {
      return post<T>(
        `/api/admin/media/${encodeURIComponent(mediaId)}/retire`,
        input,
      );
    },
    async linkAdminMediaAlias<T>(mediaId: string, input: unknown): Promise<T> {
      return post<T>(
        `/api/admin/media/${encodeURIComponent(mediaId)}/aliases`,
        input,
      );
    },
    async getAdminAmenities<T>(): Promise<T[]> {
      const data = await get<{ items: T[] }>("/api/admin/amenities-features");
      if (!Array.isArray(data.items))
        throw new Error("Invalid amenity catalog response");
      return data.items;
    },
    async getRoomAmenities<T>(roomId: string): Promise<T> {
      return get<T>(`/api/admin/rooms/${encodeURIComponent(roomId)}/amenities`);
    },
    async getEditorItem<T>(itemId: string): Promise<T> {
      return get<T>(`/api/content/editor/items/${encodeURIComponent(itemId)}`);
    },
    async createEditorItem<T>(input: {
      kind: string;
      slug: string;
      payload: unknown;
      locationId?: string | null;
      entityLink?: EditorialEntityLinkInput;
      groupName?: string | null;
      portalName?: string | null;
    }): Promise<T> {
      return post<T>("/api/content/editor/items", input);
    },
    async saveEditorDraft<T>(
      itemId: string,
      input: { payload: unknown; expectedRevisionId: string },
    ): Promise<T> {
      return patch<T>(
        `/api/content/editor/items/${encodeURIComponent(itemId)}`,
        input,
      );
    },
    async publishEditorItem<T>(itemId: string): Promise<T> {
      return post<T>(
        `/api/content/editor/items/${encodeURIComponent(itemId)}/publish`,
        {},
      );
    },
    async rollbackEditorItem<T>(
      itemId: string,
      revisionId: string,
    ): Promise<T> {
      return post<T>(
        `/api/content/editor/items/${encodeURIComponent(itemId)}/rollback`,
        { revisionId },
      );
    },
  };
}
