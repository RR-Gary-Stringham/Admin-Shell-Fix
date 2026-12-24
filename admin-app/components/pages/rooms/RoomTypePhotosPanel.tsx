// COW-72 read-only gallery + COW-84 editing. All values come from D1 and edits
// go through the shared COW-38 editor; guests only see published placements.

import type { AdminApi } from "@lib/api";
import {
  EmptyPanel,
  ErrorPanel,
  LoadingPanel,
} from "@components/ui/panel-states";
import { useAdminResource } from "@lib/use-admin-resource";
import { Badge } from "@components/ui/badge";
import { Button } from "@components/ui/button";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Plus, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { SmartImage } from "@/components/globals/SmartImage";

interface Room {
  id: string;
  name: string;
  slug: string | null;
}

interface GalleryItem {
  placementId: string;
  mediaAssetId: string;
  displayOrder: number;
  originalFilename: string | null;
  sourceUrl: string | null;
  sourceAssetId: string | null;
  excluded: boolean;
  width: number | null;
  height: number | null;
  altText: string | null;
  caption: string | null;
  description: string | null;
  tags: string[] | null;
  currentVersionId: string | null;
  cloudinaryPublicId: string | null;
  cloudinaryVersion: string | null;
  sha256: string | null;
}

interface DraftItem {
  mediaAssetId: string;
  displayOrder: number;
  excluded: boolean;
  altText: string | null;
  caption: string | null;
  description: string | null;
}

interface Revision {
  id: string;
  revision: number;
  publishedAt: string | null;
  createdAt: string;
}

interface GalleryResponse {
  roomId: string;
  items: GalleryItem[];
  itemId: string | null;
  status: string | null;
  workingRevisionId: string | null;
  hasUnpublishedDraft: boolean;
  revisions: Revision[];
  draft: { items: DraftItem[] } | null;
}

interface MediaItem {
  id: string;
  filename: string | null;
  sourceAssetId: string | null;
  sourceUrl: string | null;
  width: number | null;
  height: number | null;
  altText: string | null;
}

type Feedback = { tone: "success" | "error"; message: string } | null;

/** COW-67 parks removed images above this offset; editors must not silently restore them. */
const GALLERY_PARK_OFFSET = 1_000_000;

export function RoomPhotosPanel({ api }: { api: AdminApi }) {
  const loadRooms = useCallback(() => api.getAdminRooms<Room>(), [api]);
  const loadMedia = useCallback(
    () =>
      api.getAdminMedia<MediaItem>({
        kind: "image",
        status: "active",
        limit: 100,
      }),
    [api],
  );
  const rooms = useAdminResource(loadRooms);
  const media = useAdminResource(loadMedia);
  const [roomIdState, setRoomId] = useState("");
  const roomId = roomIdState || rooms.data?.[0]?.id || "";

  if (rooms.loading || media.loading)
    return <LoadingPanel label="Loading room gallery" />;
  if (rooms.error)
    return <ErrorPanel message={rooms.error} onRetry={rooms.reload} />;
  if (media.error)
    return <ErrorPanel message={media.error} onRetry={media.reload} />;
  if (!rooms.data?.length)
    return <EmptyPanel message="No room types are available in D1 yet." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex min-w-64 flex-1 flex-col gap-1 text-sm">
          Room type
          <select
            value={roomId}
            onChange={(event) => setRoomId(event.target.value)}
            className="rounded-md border border-border bg-background px-3 py-2"
          >
            {rooms.data.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
          </select>
        </label>
        <Badge variant="outline">Webflow source URL registry</Badge>
      </div>

      <p className="text-sm text-muted-foreground">
        Photos are imported as ordered source-URL references. Images are shown
        directly from the registry; no upload or Cloudinary account is needed.
        Edits are saved as drafts and only affect guests after publishing.
      </p>

      {roomId ? (
        <RoomGallery
          key={roomId}
          api={api}
          roomId={roomId}
          catalog={media.data ?? []}
        />
      ) : (
        <EmptyPanel message="Select a room type to edit its gallery." />
      )}
    </div>
  );
}

function RoomGallery({
  api,
  roomId,
  catalog,
}: {
  api: AdminApi;
  roomId: string;
  catalog: MediaItem[];
}) {
  const load = useCallback(
    () => api.getRoomGallery<GalleryResponse>(roomId),
    [api, roomId],
  );
  const gallery = useAdminResource(load);
  const source = useMemo(
    () =>
      gallery.data
        ? (gallery.data.draft?.items ??
          gallery.data.items.filter(
            (item) => item.displayOrder < GALLERY_PARK_OFFSET,
          ))
        : [],
    [gallery.data],
  );
  const gallerySyncKey = useMemo(
    () =>
      gallery.data
        ? `${gallery.data.revisions[0]?.id ?? ""}:${source.map((item) => `${item.mediaAssetId}:${item.excluded ? 1 : 0}:${item.altText ?? ""}:${item.caption ?? ""}:${item.description ?? ""}`).join("|")}`
        : "",
    [gallery.data, source],
  );
  const derivedItems = useMemo<DraftItem[]>(
    () =>
      source.map((item, index) => ({
        mediaAssetId: item.mediaAssetId,
        displayOrder: index + 1,
        excluded: item.excluded ?? false,
        altText: item.altText ?? null,
        caption: item.caption ?? null,
        description: item.description ?? null,
      })),
    [source],
  );
  const [galleryDraft, setGalleryDraft] = useState<{
    key: string;
    items: DraftItem[];
    dirty: boolean;
    rollbackId: string;
    failedImages: Set<string>;
  }>({
    key: "",
    items: [],
    dirty: false,
    rollbackId: "",
    failedImages: new Set(),
  });
  const isCurrentDraft = galleryDraft.key === gallerySyncKey;
  const items = isCurrentDraft ? galleryDraft.items : derivedItems;
  const dirty = isCurrentDraft ? galleryDraft.dirty : false;
  const rollbackId = isCurrentDraft
    ? galleryDraft.rollbackId
    : (gallery.data?.revisions[0]?.id ?? "");
  const failedImages = isCurrentDraft
    ? galleryDraft.failedImages
    : new Set<string>();
  const setItems = (next: DraftItem[]) =>
    setGalleryDraft((prev) => ({
      key: gallerySyncKey,
      items: next,
      dirty: prev.key === gallerySyncKey ? prev.dirty : false,
      rollbackId:
        prev.key === gallerySyncKey
          ? prev.rollbackId
          : (gallery.data?.revisions[0]?.id ?? ""),
      failedImages: prev.key === gallerySyncKey ? prev.failedImages : new Set(),
    }));
  const setDirty = (next: boolean) =>
    setGalleryDraft((prev) => ({
      key: gallerySyncKey,
      items: prev.key === gallerySyncKey ? prev.items : derivedItems,
      dirty: next,
      rollbackId:
        prev.key === gallerySyncKey
          ? prev.rollbackId
          : (gallery.data?.revisions[0]?.id ?? ""),
      failedImages: prev.key === gallerySyncKey ? prev.failedImages : new Set(),
    }));
  const setRollbackId = (next: string) =>
    setGalleryDraft((prev) => ({
      key: gallerySyncKey,
      items: prev.key === gallerySyncKey ? prev.items : derivedItems,
      dirty: prev.key === gallerySyncKey ? prev.dirty : false,
      rollbackId: next,
      failedImages: prev.key === gallerySyncKey ? prev.failedImages : new Set(),
    }));
  const setFailedImages = (
    next: Set<string> | ((current: Set<string>) => Set<string>),
  ) =>
    setGalleryDraft((prev) => {
      const current =
        prev.key === gallerySyncKey ? prev.failedImages : new Set<string>();
      return {
        key: gallerySyncKey,
        items: prev.key === gallerySyncKey ? prev.items : derivedItems,
        dirty: prev.key === gallerySyncKey ? prev.dirty : false,
        rollbackId:
          prev.key === gallerySyncKey
            ? prev.rollbackId
            : (gallery.data?.revisions[0]?.id ?? ""),
        failedImages: typeof next === "function" ? next(current) : next,
      };
    });
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [saving, setSaving] = useState(false);
  const [addId, setAddId] = useState("");

  const previewFor = (mediaAssetId: string): string | null =>
    catalog.find((entry) => entry.id === mediaAssetId)?.sourceUrl ?? null;

  const change = (next: DraftItem[], message: string) => {
    setItems(next.map((item, index) => ({ ...item, displayOrder: index + 1 })));
    setDirty(true);
    setFeedback({ tone: "success", message });
  };

  const move = (index: number, direction: -1 | 1) => {
    const destination = index + direction;
    if (destination < 0 || destination >= items.length) return;
    const next = [...items];
    [next[index], next[destination]] = [next[destination], next[index]];
    change(next, `Moved ${next[destination].mediaAssetId} in the gallery.`);
  };

  const add = () => {
    if (!addId || items.some((item) => item.mediaAssetId === addId)) return;
    const mediaItem = catalog.find((entry) => entry.id === addId);
    change(
      [
        ...items,
        {
          mediaAssetId: addId,
          displayOrder: items.length + 1,
          excluded: false,
          altText: mediaItem?.altText ?? null,
          caption: null,
          description: null,
        },
      ],
      "Photo linked. Save the draft to keep it.",
    );
    setAddId("");
  };

  const saveDraft = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const payload = { items };
      if (gallery.data?.itemId && gallery.data.workingRevisionId) {
        await api.saveEditorDraft(gallery.data.itemId, {
          payload,
          expectedRevisionId: gallery.data.workingRevisionId,
        });
      } else {
        await api.createEditorItem({
          kind: "room_gallery",
          slug: roomId,
          payload,
        });
      }
      setDirty(false);
      setFeedback({
        tone: "success",
        message: "Draft saved. Publish to update the guest gallery.",
      });
      gallery.reload();
    } catch (cause) {
      setFeedback({
        tone: "error",
        message: cause instanceof Error ? cause.message : String(cause),
      });
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    if (dirty || !gallery.data?.itemId) {
      setFeedback({
        tone: "error",
        message: "Save your changes before publishing.",
      });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const result = await api.publishEditorItem<{
        snapshotRefreshed?: boolean;
        amenitySnapshotsRefreshed?: boolean;
      }>(gallery.data.itemId);
      const refreshed =
        result.snapshotRefreshed !== false &&
        result.amenitySnapshotsRefreshed !== false;
      setFeedback(
        refreshed
          ? {
              tone: "success",
              message: "Published. The guest gallery now uses these values.",
            }
          : {
              tone: "error",
              message:
                "Published, but the snapshot refresh failed. Please retry.",
            },
      );
      gallery.reload();
    } catch (cause) {
      setFeedback({
        tone: "error",
        message: cause instanceof Error ? cause.message : String(cause),
      });
    } finally {
      setSaving(false);
    }
  };

  const rollback = async () => {
    if (!gallery.data?.itemId || !rollbackId) return;
    setSaving(true);
    setFeedback(null);
    try {
      await api.rollbackEditorItem(gallery.data.itemId, rollbackId);
      setFeedback({
        tone: "success",
        message: "Rolled back to the selected revision.",
      });
      gallery.reload();
    } catch (cause) {
      setFeedback({
        tone: "error",
        message: cause instanceof Error ? cause.message : String(cause),
      });
    } finally {
      setSaving(false);
    }
  };

  if (gallery.loading) return <LoadingPanel label="Loading gallery" />;
  if (gallery.error)
    return <ErrorPanel message={gallery.error} onRetry={gallery.reload} />;
  if (!gallery.data)
    return <EmptyPanel message="No gallery data for this room." />;

  const available = catalog.filter(
    (entry) => !items.some((item) => item.mediaAssetId === entry.id),
  );

  return (
    <div className="space-y-6">
      <p
        className="text-sm text-muted-foreground"
        role="status"
        aria-live="polite"
      >
        {dirty
          ? "You have unsaved edits. Save the draft before publishing."
          : gallery.data.hasUnpublishedDraft
            ? "This room has unpublished gallery changes. Guests still see the published version."
            : "Showing published gallery order and metadata."}
      </p>
      {feedback && (
        <p
          className="text-sm"
          role={feedback.tone === "error" ? "alert" : "status"}
          data-tone={feedback.tone}
        >
          {feedback.message}
        </p>
      )}

      {items.length === 0 ? (
        <EmptyPanel message="No photos are linked to this room yet. Link one below." />
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => {
            const url = previewFor(item.mediaAssetId);
            const failed = failedImages.has(item.mediaAssetId);
            const meta = gallery.data?.items.find(
              (row) => row.mediaAssetId === item.mediaAssetId,
            );
            return (
              <li
                key={item.mediaAssetId}
                className="flex flex-col gap-3 rounded-lg border border-border p-4"
              >
                {url && !failed ? (
                  <SmartImage
                    src={url}
                    alt={item.altText ?? meta?.originalFilename ?? "Room photo"}
                    className="aspect-square w-full rounded-md object-cover"
                    onError={() =>
                      setFailedImages((current) =>
                        new Set(current).add(item.mediaAssetId),
                      )
                    }
                  />
                ) : (
                  <div className="flex aspect-square items-center justify-center rounded-md bg-muted text-sm text-muted-foreground">
                    {failed
                      ? "Image unavailable"
                      : "No preview URL in the registry"}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">#{index + 1}</Badge>
                  {item.excluded && <Badge variant="secondary">Excluded</Badge>}
                  <span className="truncate text-xs text-muted-foreground">
                    {meta?.originalFilename ?? item.mediaAssetId}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="icon-sm"
                    variant="outline"
                    aria-label={`Move ${item.mediaAssetId} earlier`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowLeft />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    aria-label={`Move ${item.mediaAssetId} later`}
                    disabled={index === items.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowRight />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant={item.excluded ? "default" : "outline"}
                    aria-label={`${item.excluded ? "Include" : "Exclude"} ${item.mediaAssetId}`}
                    aria-pressed={item.excluded}
                    onClick={() =>
                      change(
                        items.map((entry, position) =>
                          position === index
                            ? { ...entry, excluded: !entry.excluded }
                            : entry,
                        ),
                        "Exclusion updated.",
                      )
                    }
                  >
                    {item.excluded ? <EyeOff /> : <Eye />}
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    aria-label={`Unlink ${item.mediaAssetId}`}
                    onClick={() =>
                      change(
                        items.filter((_, position) => position !== index),
                        "Photo unlinked.",
                      )
                    }
                  >
                    <X />
                  </Button>
                </div>
                <label className="flex flex-col gap-1 text-xs">
                  Alt text
                  <input
                    className="rounded-md border border-border bg-background px-2 py-1"
                    value={item.altText ?? ""}
                    onChange={(event) =>
                      change(
                        items.map((entry, position) =>
                          position === index
                            ? { ...entry, altText: event.target.value || null }
                            : entry,
                        ),
                        "Alt text updated.",
                      )
                    }
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  Caption
                  <input
                    className="rounded-md border border-border bg-background px-2 py-1"
                    value={item.caption ?? ""}
                    onChange={(event) =>
                      change(
                        items.map((entry, position) =>
                          position === index
                            ? { ...entry, caption: event.target.value || null }
                            : entry,
                        ),
                        "Caption updated.",
                      )
                    }
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  Description
                  <textarea
                    rows={2}
                    className="rounded-md border border-border bg-background px-2 py-1"
                    value={item.description ?? ""}
                    onChange={(event) =>
                      change(
                        items.map((entry, position) =>
                          position === index
                            ? {
                                ...entry,
                                description: event.target.value || null,
                              }
                            : entry,
                        ),
                        "Description updated.",
                      )
                    }
                  />
                </label>
              </li>
            );
          })}
        </ul>
      )}

      <section
        aria-labelledby="link-photo"
        className="card flex flex-wrap items-end gap-3 p-4"
      >
        <div>
          <h3 id="link-photo" className="font-heading text-lg">
            Link a photo
          </h3>
          <p className="text-sm text-muted-foreground">
            Choose an image already in the tenant registry.
          </p>
        </div>
        {available.length === 0 ? (
          <EmptyPanel message="Every tenant image is already linked to this room." />
        ) : (
          <>
            <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm">
              Registry image
              <select
                value={addId}
                onChange={(event) => setAddId(event.target.value)}
                className="rounded-md border border-border bg-background px-3 py-2"
              >
                <option value="">Select an image</option>
                {available.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.filename ?? entry.id}
                  </option>
                ))}
              </select>
            </label>
            <Button variant="outline" size="sm" disabled={!addId} onClick={add}>
              <Plus /> Link photo
            </Button>
          </>
        )}
      </section>

      <section
        aria-labelledby="gallery-publish"
        className="card flex flex-wrap items-end gap-3 p-4"
      >
        <h3 id="gallery-publish" className="font-heading text-lg">
          Save and publish
        </h3>
        <Button
          variant="outline"
          size="sm"
          loading={saving}
          onClick={() => void saveDraft()}
        >
          Save draft
        </Button>
        <Button
          variant="default"
          size="sm"
          loading={saving}
          disabled={!gallery.data.itemId || dirty}
          onClick={() => void publish()}
        >
          Publish
        </Button>
        {gallery.data.revisions.length > 0 && (
          <>
            <label className="flex flex-col gap-1 text-sm">
              Revision
              <select
                value={rollbackId}
                onChange={(event) => setRollbackId(event.target.value)}
                className="rounded-md border border-border bg-background px-3 py-2"
              >
                {gallery.data.revisions.map((revision) => (
                  <option key={revision.id} value={revision.id}>
                    r{revision.revision}
                    {revision.publishedAt ? " (published)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <Button
              variant="outline"
              size="sm"
              loading={saving}
              onClick={() => void rollback()}
            >
              Roll back
            </Button>
          </>
        )}
      </section>
    </div>
  );
}
