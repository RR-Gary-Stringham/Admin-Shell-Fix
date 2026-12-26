"use client";

import { SmartImage } from "@components/globals/SmartImage";
import { ItemLayout } from "@components/layouts/ItemLayout";
import {
  PageLayout,
  type PageLayoutViewMode,
} from "@components/layouts/PageLayout";
import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { Button } from "@components/ui/button";
import { Card } from "@components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@components/ui/dropdown-menu";
import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import { ErrorPanel, LoadingPanel } from "@components/ui/panel-states";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select";
import type { AdminApi } from "@lib/api";
import { useAdminLocation } from "@lib/property-context";
import { useAdminResource } from "@lib/use-admin-resource";
import { cn } from "@lib/utils";
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  MoreHorizontal,
  RefreshCw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type MediaKind = "image" | "video" | "document";

interface MediaAssetSummary {
  id: string;
  mediaId: string;
  filename: string | null;
  originalFilename: string | null;
  sourceAssetId: string | null;
  sourceUrl: string | null;
  width: number | null;
  height: number | null;
  altText: string | null;
  description: string | null;
  caption: string | null;
  tags: string[];
  attribution: string | null;
  status: "active" | "retired";
  currentVersionId: string | null;
  version: number;
  locationId: string | null;
  kind: MediaKind;
  cloudinaryPublicId: string | null;
  cloudinaryVersion: string | null;
  sha256: string | null;
  byteSize: number | null;
  mimeType: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  placementsCount: number;
}

interface MediaAssetDetailResponse {
  item: MediaAssetSummary;
  versions: Array<{
    id: string;
    version: number;
    sourceAssetId: string | null;
    sourceUrl: string | null;
    width: number | null;
    height: number | null;
    cloudinaryPublicId: string | null;
    cloudinaryVersion: string | null;
    sha256: string | null;
    byteSize: number | null;
    mimeType: string | null;
    createdAt: string;
  }>;
  aliases: Array<{
    id: string;
    aliasType: string;
    aliasValue: string;
    createdAt: string;
  }>;
  placements: Array<{
    id: string;
    targetTable: string;
    targetId: string;
    placementType: string;
    altTextOverride: string | null;
    captionOverride: string | null;
    descriptionOverride: string | null;
    displayOrder: number;
    excluded: boolean;
    createdAt: string;
    updatedAt: string;
  }>;
  revisions: Array<{
    id: string;
    action: string;
    fromVersionId: string | null;
    toVersionId: string | null;
    targetTable: string | null;
    targetId: string | null;
    actor: string | null;
    note: string | null;
    metadataJson: string | null;
    createdAt: string;
  }>;
}

const MEDIA_LIBRARY_TITLE = "Media Library";
const MEDIA_LIBRARY_DESCRIPTION =
  "Versioned photos, videos, and documents shared across properties and editorial pages.";

const KIND_LABELS: Record<MediaKind, string> = {
  image: "Image",
  video: "Video",
  document: "Document",
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.length > 0
  ) {
    return error.message;
  }
  return fallback;
}

function isHttpSourceUrl(value: string): boolean {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

function safeDecode(value: string): string {
  let current = value;
  // Webflow asset filenames can be double-URL-encoded (e.g. %2520).
  for (let i = 0; i < 2; i++) {
    try {
      const next = decodeURIComponent(current);
      if (next === current) break;
      current = next;
    } catch {
      break;
    }
  }
  return current;
}

function formatMediaDisplayName(asset: MediaAssetSummary): string {
  const raw = asset.filename || asset.originalFilename;
  if (raw) {
    const decoded = safeDecode(raw);
    const cleaned = decoded
      .replace(/^(?:[0-9a-f]{24}_)+/i, "")
      .replace(/\.(?:jpe?g|png|webp|avif|gif|svg|mp4|webm|mov|pdf)$/i, "")
      .replace(/[_]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
    if (cleaned) return cleaned;
  }
  if (asset.altText?.trim()) return asset.altText.trim();
  return asset.id;
}

function formatByteSize(bytes: number | null): string | null {
  if (bytes === null || !Number.isFinite(bytes) || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatShortDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatPlacementsLabel(count: number): string {
  return `${count} ${count === 1 ? "placement" : "placements"}`;
}

function MediaPreview({
  asset,
  className,
  iconSize = "md",
  fit = "cover",
}: {
  asset: Pick<
    MediaAssetSummary,
    "kind" | "sourceUrl" | "altText" | "filename" | "id" | "status" | "mimeType" | "width"
  >;
  className?: string;
  iconSize?: "sm" | "md" | "lg";
  fit?: "cover" | "contain";
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url =
    asset.sourceUrl && isHttpSourceUrl(asset.sourceUrl) ? asset.sourceUrl : null;
  const isBroken = !url || failedUrl === url;
  const iconClass =
    iconSize === "sm" ? "size-4" : iconSize === "lg" ? "size-10" : "size-7";
  const label = asset.altText ?? asset.filename ?? asset.id;

  if (asset.kind === "image" && !isBroken && url) {
    return (
      <SmartImage
        src={url}
        alt={label}
        kind={asset.kind}
        mimeType={asset.mimeType}
        originalWidth={asset.width}
        sizes={
          iconSize === "lg"
            ? "(max-width: 1024px) 100vw, 480px"
            : iconSize === "sm"
              ? "64px"
              : "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 320px"
        }
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailedUrl(url)}
        className={cn(
          "h-full w-full",
          fit === "contain" ? "object-contain" : "object-cover",
          asset.status === "retired" && "opacity-55 grayscale-[0.35]",
          className,
        )}
      />
    );
  }

  if (asset.kind === "video" && !isBroken && url) {
    return (
      <video
        src={url}
        muted
        preload="metadata"
        onError={() => setFailedUrl(url)}
        className={cn(
          "h-full w-full",
          fit === "contain" ? "object-contain" : "object-cover",
          asset.status === "retired" && "opacity-55",
          className,
        )}
      />
    );
  }

  const FallbackIcon =
    asset.kind === "video"
      ? Film
      : asset.kind === "document"
        ? FileText
        : ImageIcon;

  return (
    <div
      className={cn(
        "flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted-foreground/65",
        className,
      )}
    >
      <FallbackIcon className={iconClass} aria-hidden="true" />
      {iconSize !== "sm" ? (
        <span className="text-xs">{KIND_LABELS[asset.kind]}</span>
      ) : null}
    </div>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[minmax(120px,150px)_minmax(0,1fr)] sm:gap-4">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "min-w-0 break-words text-sm text-foreground",
          mono && "font-mono text-xs",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

export function MediaLibraryPanel({
  api,
  pageMeta,
  initialItemId,
}: {
  api: AdminApi;
  pageMeta?: SectionPageMeta;
  initialItemId?: string | null;
}) {
  const router = useRouter();
  const { currentProperty, currentPropertyId, properties } = useAdminLocation();

  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(
    initialItemId ?? null,
  );
  const [activeTab, setActiveTab] = useState("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedKind, setSelectedKind] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("active");
  const [viewMode, setViewMode] = useState<PageLayoutViewMode>("cards");

  const [additionalItems, setAdditionalItems] = useState<MediaAssetSummary[]>(
    [],
  );
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const catalogRequestId = useRef(0);

  const [statusMsg, setStatusMsg] = useState("");

  // Detail state keyed by assetId for ItemLayout route
  const [detailState, setDetailState] = useState<{
    id: string;
    data: MediaAssetDetailResponse | null;
    error: string | null;
  } | null>(null);
  const detailRequestId = useRef(0);

  // Replace version dialog state
  const [replaceTarget, setReplaceTarget] = useState<MediaAssetSummary | null>(
    null,
  );
  const [replaceUrl, setReplaceUrl] = useState("");
  const [replaceSha256, setReplaceSha256] = useState("");
  const [replaceWidth, setReplaceWidth] = useState<number | "">("");
  const [replaceHeight, setReplaceHeight] = useState<number | "">("");
  const [replaceNote, setReplaceNote] = useState("");
  const [replacing, setReplacing] = useState(false);
  const [replaceError, setReplaceError] = useState<string | null>(null);

  // Create asset dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [createFilename, setCreateFilename] = useState("");
  const [createUrl, setCreateUrl] = useState("");
  const [createAltText, setCreateAltText] = useState("");
  const [createCaption, setCreateCaption] = useState("");
  const [createSha256, setCreateSha256] = useState("");
  const [createWidth, setCreateWidth] = useState<number | "">("");
  const [createHeight, setCreateHeight] = useState<number | "">("");
  const [createKind, setCreateKind] = useState<MediaKind>("image");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Retire confirmation dialog state (avoids window.confirm inside iframe)
  const [retireTarget, setRetireTarget] = useState<MediaAssetSummary | null>(
    null,
  );
  const [retiring, setRetiring] = useState(false);
  const [retireError, setRetireError] = useState<string | null>(null);

  const activeItemParam = pageMeta
    ? (initialItemId ?? null)
    : selectedAssetId;

  const propertyNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const prop of properties) {
      if (prop.id) map.set(prop.id, prop.shortName || prop.name);
    }
    return map;
  }, [properties]);

  const resolvePropertyName = useCallback(
    (locId: string | null) => {
      if (!locId) return "Portfolio";
      return propertyNames.get(locId) ?? locId;
    },
    [propertyNames],
  );

  const buildMediaParams = useCallback((): Record<
    string,
    string | number | undefined
  > => {
    const params: Record<string, string | number | undefined> = { limit: 60 };
    if (
      !currentProperty?.isPortfolio &&
      currentPropertyId &&
      currentPropertyId !== "all" &&
      currentPropertyId !== "portfolio"
    ) {
      params.location = currentPropertyId;
    }
    if (selectedKind !== "all") params.kind = selectedKind;
    if (selectedStatus !== "all") params.status = selectedStatus;
    if (searchQuery.trim()) params.q = searchQuery.trim();
    return params;
  }, [
    currentProperty?.isPortfolio,
    currentPropertyId,
    selectedKind,
    selectedStatus,
    searchQuery,
  ]);

  const loadMedia = useCallback(async () => {
    const requestId = ++catalogRequestId.current;
    setAdditionalItems([]);
    setNextCursor(null);
    setHasMore(false);
    setLoadingMore(false);
    setLoadMoreError(null);
    const page = await api.getAdminMediaPage<MediaAssetSummary>(
      buildMediaParams(),
    );
    if (requestId === catalogRequestId.current) {
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    }
    return page.items;
  }, [api, buildMediaParams]);

  const { data, loading, error, reload } = useAdminResource(loadMedia);
  const items = useMemo(
    () => [...(data ?? []), ...additionalItems],
    [data, additionalItems],
  );

  const detailData =
    activeItemParam && detailState?.id === activeItemParam
      ? detailState.data
      : null;
  const detailError =
    activeItemParam && detailState?.id === activeItemParam
      ? detailState.error
      : null;
  const detailLoading = Boolean(
    activeItemParam && detailState?.id !== activeItemParam,
  );

  const fetchAssetDetail = useCallback(
    async (assetId: string) => {
      const requestId = ++detailRequestId.current;
      try {
        const res =
          await api.getAdminMediaItem<MediaAssetDetailResponse>(assetId);
        if (detailRequestId.current !== requestId) return;
        if (res?.item) {
          setDetailState({ id: assetId, data: res, error: null });
        } else {
          setDetailState({
            id: assetId,
            data: null,
            error: "Asset details could not be loaded.",
          });
        }
      } catch (err) {
        if (detailRequestId.current !== requestId) return;
        setDetailState({
          id: assetId,
          data: null,
          error: getErrorMessage(err, "Failed to load asset details"),
        });
      }
    },
    [api],
  );

  useEffect(() => {
    if (!activeItemParam) return;
    let cancelled = false;
    const requestId = ++detailRequestId.current;
    api
      .getAdminMediaItem<MediaAssetDetailResponse>(activeItemParam)
      .then((res) => {
        if (cancelled || detailRequestId.current !== requestId) return;
        if (res?.item) {
          setDetailState({ id: activeItemParam, data: res, error: null });
        } else {
          setDetailState({
            id: activeItemParam,
            data: null,
            error: "Asset details could not be loaded.",
          });
        }
      })
      .catch((err) => {
        if (cancelled || detailRequestId.current !== requestId) return;
        setDetailState({
          id: activeItemParam,
          data: null,
          error: getErrorMessage(err, "Failed to load asset details"),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [api, activeItemParam]);

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return;
    const requestId = catalogRequestId.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await api.getAdminMediaPage<MediaAssetSummary>({
        ...buildMediaParams(),
        cursor: nextCursor,
      });
      if (requestId === catalogRequestId.current) {
        setAdditionalItems((current) => [
          ...current,
          ...page.items.filter(
            (item) =>
              !current.some((existing) => existing.id === item.id) &&
              !(data ?? []).some((existing) => existing.id === item.id),
          ),
        ]);
        setNextCursor(page.nextCursor);
        setHasMore(page.hasMore);
      }
    } catch (cause: unknown) {
      if (requestId === catalogRequestId.current) {
        setLoadMoreError(
          getErrorMessage(cause, "Failed to load more media assets"),
        );
      }
    } finally {
      if (requestId === catalogRequestId.current) setLoadingMore(false);
    }
  };

  const openAsset = (assetId: string) => {
    setStatusMsg("");
    setActiveTab("overview");
    if (pageMeta) {
      router.push(`/media/${encodeURIComponent(assetId)}`);
      return;
    }
    setSelectedAssetId(assetId);
  };

  const returnToDirectory = () => {
    setStatusMsg("");
    if (pageMeta) {
      router.push("/media");
      return;
    }
    setSelectedAssetId(null);
  };

  const handleReplaceVersion = async () => {
    if (!replaceTarget) return;
    setReplacing(true);
    setReplaceError(null);
    try {
      await api.replaceAdminMediaVersion(replaceTarget.id, {
        width: typeof replaceWidth === "number" ? replaceWidth : null,
        height: typeof replaceHeight === "number" ? replaceHeight : null,
        file: {
          sourceUrl: replaceUrl.trim(),
          sha256: replaceSha256.trim() || null,
        },
        note: replaceNote.trim() || `Replaced version for ${replaceTarget.id}`,
      });
      const updatedName = formatMediaDisplayName(replaceTarget);
      const updatedId = replaceTarget.id;
      setReplaceTarget(null);
      setReplaceUrl("");
      setReplaceSha256("");
      setReplaceWidth("");
      setReplaceHeight("");
      setReplaceNote("");
      setStatusMsg(`Registered new version for ${updatedName}.`);
      reload();
      if (activeItemParam === updatedId) {
        await fetchAssetDetail(updatedId);
      }
    } catch (err: unknown) {
      setReplaceError(
        getErrorMessage(err, "Failed to register replacement source URL"),
      );
    } finally {
      setReplacing(false);
    }
  };

  const handleCreateAsset = async () => {
    setCreating(true);
    setCreateError(null);
    try {
      const result = await api.createAdminMedia<{
        mediaAssetId?: string;
        id?: string;
      }>({
        locationId:
          !currentProperty?.isPortfolio &&
          currentPropertyId &&
          currentPropertyId !== "all" &&
          currentPropertyId !== "portfolio"
            ? currentPropertyId
            : null,
        kind: createKind,
        originalFilename: createFilename.trim() || null,
        width: typeof createWidth === "number" ? createWidth : null,
        height: typeof createHeight === "number" ? createHeight : null,
        altText: createAltText.trim() || null,
        file: {
          sourceUrl: createUrl.trim(),
          sha256: createSha256.trim() || null,
        },
        metadata: {
          caption: createCaption.trim() || null,
        },
      });
      setCreateOpen(false);
      setCreateFilename("");
      setCreateUrl("");
      setCreateAltText("");
      setCreateCaption("");
      setCreateSha256("");
      setCreateWidth("");
      setCreateHeight("");
      setStatusMsg("Media asset added.");
      reload();
      const newId = result?.mediaAssetId ?? result?.id;
      if (newId && activeItemParam) {
        openAsset(newId);
      }
    } catch (err: unknown) {
      setCreateError(getErrorMessage(err, "Failed to create media asset"));
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmRetire = async () => {
    if (!retireTarget) return;
    setRetiring(true);
    setRetireError(null);
    try {
      await api.retireAdminMedia(retireTarget.id, {
        note: "Retired from admin media library",
      });
      const retiredName = formatMediaDisplayName(retireTarget);
      const retiredId = retireTarget.id;
      setRetireTarget(null);
      setStatusMsg(`${retiredName} retired.`);
      reload();
      if (activeItemParam === retiredId) {
        await fetchAssetDetail(retiredId);
      }
    } catch (err: unknown) {
      setRetireError(getErrorMessage(err, "Failed to retire media asset"));
    } finally {
      setRetiring(false);
    }
  };

  const baseBreadcrumb = pageMeta?.breadcrumb ?? [
    { label: "Content" },
    { label: MEDIA_LIBRARY_TITLE },
  ];
  const title = pageMeta?.title ?? MEDIA_LIBRARY_TITLE;
  const description = pageMeta?.description ?? MEDIA_LIBRARY_DESCRIPTION;

  const createDialog = (
    <Dialog
      open={createOpen}
      onOpenChange={(open) => {
        setCreateOpen(open);
        if (!open) setCreateError(null);
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New media asset</DialogTitle>
          <DialogDescription>
            Register an image, video, or document with an immutable v1 source
            record.
          </DialogDescription>
        </DialogHeader>

        {createError ? (
          <p role="alert" className="text-sm text-destructive">
            {createError}
          </p>
        ) : null}

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Kind</Label>
            <Select
              value={createKind}
              onValueChange={(value) => {
                if (
                  value === "image" ||
                  value === "video" ||
                  value === "document"
                ) {
                  setCreateKind(value);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select kind">
                  {KIND_LABELS[createKind]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="image">Image</SelectItem>
                <SelectItem value="video">Video</SelectItem>
                <SelectItem value="document">Document</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="media-create-url">Source URL</Label>
            <Input
              id="media-create-url"
              type="url"
              placeholder="https://cdn.prod.website-files.com/..."
              value={createUrl}
              onChange={(e) => setCreateUrl(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="media-create-filename">Filename</Label>
            <Input
              id="media-create-filename"
              type="text"
              placeholder="e.g. catskills-suite.jpg"
              value={createFilename}
              onChange={(e) => setCreateFilename(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="media-create-alt">Alt text</Label>
              <Input
                id="media-create-alt"
                type="text"
                placeholder="Accessibility description"
                value={createAltText}
                onChange={(e) => setCreateAltText(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="media-create-caption">Caption</Label>
              <Input
                id="media-create-caption"
                type="text"
                placeholder="Optional editorial caption"
                value={createCaption}
                onChange={(e) => setCreateCaption(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="media-create-width">Width (px)</Label>
              <Input
                id="media-create-width"
                type="number"
                placeholder="1920"
                value={createWidth}
                onChange={(e) =>
                  setCreateWidth(
                    e.target.value ? parseInt(e.target.value, 10) : "",
                  )
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="media-create-height">Height (px)</Label>
              <Input
                id="media-create-height"
                type="number"
                placeholder="1080"
                value={createHeight}
                onChange={(e) =>
                  setCreateHeight(
                    e.target.value ? parseInt(e.target.value, 10) : "",
                  )
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="media-create-sha256">
              SHA-256 checksum (optional)
            </Label>
            <Input
              id="media-create-sha256"
              type="text"
              placeholder="Hex hash for duplicate detection"
              value={createSha256}
              onChange={(e) => setCreateSha256(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={creating}
            onClick={() => setCreateOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            loading={creating}
            disabled={creating || !isHttpSourceUrl(createUrl)}
            onClick={() => void handleCreateAsset()}
          >
            Add asset
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  const replaceDialog = (
    <Dialog
      open={Boolean(replaceTarget)}
      onOpenChange={(open) => {
        if (!open) {
          setReplaceTarget(null);
          setReplaceError(null);
        }
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Replace version</DialogTitle>
          <DialogDescription>
            {replaceTarget
              ? `Advance ${formatMediaDisplayName(replaceTarget)} from v${replaceTarget.version} to v${replaceTarget.version + 1} while keeping existing placements intact.`
              : "Register a replacement source URL."}
          </DialogDescription>
        </DialogHeader>

        {replaceError ? (
          <p role="alert" className="text-sm text-destructive">
            {replaceError}
          </p>
        ) : null}

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="media-replace-url">New source URL</Label>
            <Input
              id="media-replace-url"
              type="url"
              placeholder="https://cdn.prod.website-files.com/..."
              value={replaceUrl}
              onChange={(e) => setReplaceUrl(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="media-replace-width">Width (px)</Label>
              <Input
                id="media-replace-width"
                type="number"
                placeholder="1920"
                value={replaceWidth}
                onChange={(e) =>
                  setReplaceWidth(
                    e.target.value ? parseInt(e.target.value, 10) : "",
                  )
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="media-replace-height">Height (px)</Label>
              <Input
                id="media-replace-height"
                type="number"
                placeholder="1080"
                value={replaceHeight}
                onChange={(e) =>
                  setReplaceHeight(
                    e.target.value ? parseInt(e.target.value, 10) : "",
                  )
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="media-replace-sha256">
              SHA-256 checksum (optional)
            </Label>
            <Input
              id="media-replace-sha256"
              type="text"
              placeholder="Hex hash of replacement file"
              value={replaceSha256}
              onChange={(e) => setReplaceSha256(e.target.value)}
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="media-replace-note">Change note</Label>
            <Input
              id="media-replace-note"
              type="text"
              placeholder="Reason for replacement"
              value={replaceNote}
              onChange={(e) => setReplaceNote(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={replacing}
            onClick={() => setReplaceTarget(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            loading={replacing}
            disabled={replacing || !isHttpSourceUrl(replaceUrl)}
            onClick={() => void handleReplaceVersion()}
          >
            {replaceTarget
              ? `Save v${replaceTarget.version + 1}`
              : "Save version"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  const retireDialog = (
    <Dialog
      open={Boolean(retireTarget)}
      onOpenChange={(open) => {
        if (!open) {
          setRetireTarget(null);
          setRetireError(null);
        }
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Retire media asset</DialogTitle>
          <DialogDescription>
            {retireTarget
              ? `Retire ${formatMediaDisplayName(retireTarget)}? Historical placements will keep resolving, and the asset will move out of the active library.`
              : "Retire this asset?"}
          </DialogDescription>
        </DialogHeader>
        {retireError ? (
          <p role="alert" className="text-sm text-destructive">
            {retireError}
          </p>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={retiring}
            onClick={() => setRetireTarget(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            loading={retiring}
            disabled={retiring}
            onClick={() => void handleConfirmRetire()}
          >
            Retire asset
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  const fallbackItem = activeItemParam
    ? (items.find(
        (asset) =>
          asset.id === activeItemParam || asset.mediaId === activeItemParam,
      ) ?? null)
    : null;
  const activeAsset = activeItemParam
    ? (detailData?.item ?? fallbackItem)
    : null;

  const switcherItems = useMemo(() => {
    const list = [...items];
    if (activeAsset && !list.some((item) => item.id === activeAsset.id)) {
      list.unshift(activeAsset);
    }
    return list.map((asset) => ({
      id: asset.id,
      title: formatMediaDisplayName(asset),
      subtitle: `${KIND_LABELS[asset.kind]} · v${asset.version}`,
      active: asset.status === "active",
    }));
  }, [items, activeAsset]);

  // ── ItemLayout Detail View (/media/[itemId]) ──────────────────────────────
  if (activeItemParam) {
    const itemTitle = activeAsset
      ? formatMediaDisplayName(activeAsset)
      : detailLoading
        ? "Loading asset…"
        : activeItemParam;

    const itemBreadcrumb = [
      ...baseBreadcrumb.map((seg) =>
        seg.href === "/media" ? { ...seg, onClick: returnToDirectory } : seg,
      ),
      { label: itemTitle },
    ];

    const versionsCount = detailData?.versions?.length ?? 0;
    const placementsCount = detailData?.placements?.length ?? 0;
    const revisionsCount = detailData?.revisions?.length ?? 0;

    return (
      <>
        <PageLayout
          breadcrumb={itemBreadcrumb}
          title={title}
          description={description}
          directoryMode={false}
        >
          <ItemLayout
            title={itemTitle}
            tooltip="Inspect asset metadata, version history, and editorial placements."
            showTabs={Boolean(detailData?.item)}
            tabs={[
              { value: "overview", label: "Overview" },
              { value: "versions", label: `Versions (${versionsCount})` },
              { value: "placements", label: `Placements (${placementsCount})` },
              { value: "revisions", label: `Audit log (${revisionsCount})` },
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            showDropdown={true}
            items={switcherItems}
            selectedItemId={activeAsset?.id ?? null}
            onSelectItem={openAsset}
            dropdownLabel="Switch asset"
            dropdownPlaceholder="Select asset"
            newItemLabel="New asset"
            onNewItem={() => setCreateOpen(true)}
            showActiveToggle={activeAsset?.status === "active"}
            activeLabel="Active"
            isItemActive={activeAsset?.status === "active"}
            onItemActiveChange={(checked) => {
              if (!checked && activeAsset && activeAsset.status === "active") {
                setRetireError(null);
                setRetireTarget(activeAsset);
              }
            }}
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={returnToDirectory}
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  <span>All media</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    reload();
                    void fetchAssetDetail(activeItemParam);
                  }}
                  disabled={detailLoading}
                >
                  <RefreshCw
                    className={cn("size-3.5", detailLoading && "animate-spin")}
                    aria-hidden="true"
                  />
                  <span>Refresh</span>
                </Button>
              </div>

              {statusMsg ? (
                <p role="status" className="text-sm text-foreground">
                  {statusMsg}
                </p>
              ) : null}

              {detailLoading && !detailData ? (
                <LoadingPanel label="Loading asset details" />
              ) : detailError && !detailData ? (
                <ErrorPanel
                  message={detailError}
                  onRetry={() => void fetchAssetDetail(activeItemParam)}
                />
              ) : !detailData?.item ? (
                <Card className="flex min-h-48 flex-col items-center justify-center gap-3 p-6 text-center">
                  <p className="text-sm font-medium text-foreground">
                    Media asset not found
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={returnToDirectory}
                  >
                    Back to Media Library
                  </Button>
                </Card>
              ) : activeTab === "versions" ? (
                <Card className="overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/35 px-5 py-4">
                    <div>
                      <h3 className="font-(family-name:--ap-font-subheading) text-base font-semibold text-foreground">
                        Version history
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Source URL changes are stored as immutable versions
                        without breaking placements.
                      </p>
                    </div>
                    {detailData.item.status === "active" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setReplaceTarget(detailData.item)}
                      >
                        Replace version
                      </Button>
                    ) : null}
                  </div>
                  <div className="divide-y divide-border/35">
                    {detailData.versions.map((ver) => {
                      const isCurrent =
                        ver.id === detailData.item.currentVersionId;
                      const sizeLabel = formatByteSize(ver.byteSize);
                      return (
                        <div
                          key={ver.id}
                          className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="text-sm font-medium text-foreground tabular-nums">
                              Version {ver.version}
                              {isCurrent ? (
                                <span className="ml-2 text-xs font-normal text-muted-foreground">
                                  · Current
                                </span>
                              ) : null}
                            </p>
                            <p className="truncate font-mono text-xs text-muted-foreground">
                              {ver.id}
                            </p>
                            {ver.sha256 ? (
                              <p className="truncate font-mono text-xs text-muted-foreground/80">
                                SHA-256: {ver.sha256}
                              </p>
                            ) : null}
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-0.5 text-right text-xs text-muted-foreground tabular-nums">
                            <span>
                              {ver.width && ver.height
                                ? `${ver.width}×${ver.height}`
                                : "Dimensions unknown"}
                              {sizeLabel ? ` · ${sizeLabel}` : ""}
                            </span>
                            <span>{formatShortDate(ver.createdAt)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              ) : activeTab === "placements" ? (
                <Card className="overflow-hidden">
                  <div className="border-b border-border/35 px-5 py-4">
                    <h3 className="font-(family-name:--ap-font-subheading) text-base font-semibold text-foreground">
                      Placements
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Editorial records referencing this asset and any local copy
                      overrides.
                    </p>
                  </div>
                  {detailData.placements.length === 0 ? (
                    <div className="px-5 py-10 text-center text-sm text-muted-foreground">
                      No placements reference this asset yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-border/35">
                      {detailData.placements.map((placement) => (
                        <div
                          key={placement.id}
                          className="space-y-1.5 px-5 py-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium text-foreground">
                              {placement.targetTable} · {placement.placementType}
                            </p>
                            <span className="font-mono text-xs text-muted-foreground tabular-nums">
                              Order {placement.displayOrder}
                            </span>
                          </div>
                          <p className="font-mono text-xs text-muted-foreground">
                            {placement.targetId}
                          </p>
                          {placement.altTextOverride ? (
                            <p className="text-xs text-muted-foreground">
                              Alt override:{" "}
                              <span className="text-foreground">
                                {placement.altTextOverride}
                              </span>
                            </p>
                          ) : null}
                          {placement.captionOverride ? (
                            <p className="text-xs text-muted-foreground">
                              Caption override:{" "}
                              <span className="text-foreground">
                                {placement.captionOverride}
                              </span>
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ) : activeTab === "revisions" ? (
                <Card className="overflow-hidden">
                  <div className="border-b border-border/35 px-5 py-4">
                    <h3 className="font-(family-name:--ap-font-subheading) text-base font-semibold text-foreground">
                      Audit log
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Chronological record of changes made to this media asset.
                    </p>
                  </div>
                  {detailData.revisions.length === 0 ? (
                    <div className="px-5 py-10 text-center text-sm text-muted-foreground">
                      No mutations recorded yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-border/35">
                      {detailData.revisions.map((rev) => (
                        <div key={rev.id} className="space-y-1 px-5 py-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium capitalize text-foreground">
                              {rev.action.replaceAll("_", " ")}
                            </p>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {formatShortDate(rev.createdAt)}
                            </span>
                          </div>
                          {rev.actor ? (
                            <p className="text-xs text-muted-foreground">
                              By {rev.actor}
                            </p>
                          ) : null}
                          {rev.note ? (
                            <p className="text-sm text-foreground">
                              {rev.note}
                            </p>
                          ) : null}
                          {rev.fromVersionId && rev.toVersionId ? (
                            <p className="font-mono text-xs text-muted-foreground">
                              {rev.fromVersionId} → {rev.toVersionId}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ) : (
                <Card className="p-(--ap-card-padding,1.25rem) sm:p-6">
                  <div className="grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-[minmax(280px,1.05fr)_minmax(0,1.25fr)]">
                    {/* Left: Focal media preview + quiet metadata + primary actions */}
                    <div className="flex flex-col gap-5 lg:border-r lg:border-border/35 lg:pr-8">
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-md bg-muted/35">
                        <MediaPreview
                          asset={detailData.item}
                          iconSize="lg"
                          fit="contain"
                        />
                      </div>

                      <p className="text-center font-(family-name:--ap-font-label) text-xs text-muted-foreground tabular-nums">
                        {KIND_LABELS[detailData.item.kind]}
                        <span className="mx-2" aria-hidden="true">
                          ·
                        </span>
                        v{detailData.item.version}
                        {detailData.item.width && detailData.item.height ? (
                          <>
                            <span className="mx-2" aria-hidden="true">
                              ·
                            </span>
                            {detailData.item.width}×{detailData.item.height}
                          </>
                        ) : null}
                        <span className="mx-2" aria-hidden="true">
                          ·
                        </span>
                        {formatPlacementsLabel(placementsCount)}
                        {detailData.item.status === "retired" ? (
                          <>
                            <span className="mx-2" aria-hidden="true">
                              ·
                            </span>
                            Retired
                          </>
                        ) : null}
                      </p>

                      {detailData.item.status === "active" ? (
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setReplaceTarget(detailData.item)}
                          >
                            Replace version
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setRetireError(null);
                              setRetireTarget(detailData.item);
                            }}
                          >
                            Retire
                          </Button>
                        </div>
                      ) : null}
                    </div>

                    {/* Right: Structured unboxed asset metadata */}
                    <dl className="min-w-0 divide-y divide-border/35">
                      <DetailRow
                        label="Media ID"
                        value={detailData.item.id}
                        mono={true}
                      />
                      <DetailRow
                        label="Property"
                        value={resolvePropertyName(detailData.item.locationId)}
                      />
                      <DetailRow
                        label="Filename"
                        value={
                          detailData.item.filename ??
                          detailData.item.originalFilename ??
                          "—"
                        }
                        mono={true}
                      />
                      <DetailRow
                        label="Alt text"
                        value={detailData.item.altText || "—"}
                      />
                      <DetailRow
                        label="Caption"
                        value={detailData.item.caption || "—"}
                      />
                      {detailData.item.description ? (
                        <DetailRow
                          label="Description"
                          value={detailData.item.description}
                        />
                      ) : null}
                      <DetailRow
                        label="Source URL"
                        value={
                          detailData.item.sourceUrl &&
                          isHttpSourceUrl(detailData.item.sourceUrl) ? (
                            <a
                              href={detailData.item.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex max-w-full items-center gap-1.5 text-sm text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                            >
                              <span className="truncate">Open source file</span>
                              <ExternalLink
                                className="size-3.5 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                            </a>
                          ) : (
                            "—"
                          )
                        }
                      />
                      <DetailRow
                        label="Updated"
                        value={
                          <span className="tabular-nums">
                            {formatShortDate(detailData.item.updatedAt)}
                          </span>
                        }
                      />
                    </dl>
                  </div>
                </Card>
              )}
            </div>
          </ItemLayout>
        </PageLayout>
        {createDialog}
        {replaceDialog}
        {retireDialog}
      </>
    );
  }

  // ── Directory View (/media) ───────────────────────────────────────────────
  return (
    <>
      <PageLayout
        breadcrumb={baseBreadcrumb}
        title={title}
        description={description}
        directoryMode={true}
        showTabs={false}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search media..."
        searchAriaLabel="Search media"
        filters={[
          {
            id: "media-kind-filter",
            value: selectedKind,
            onChange: (value) => setSelectedKind(value || "all"),
            ariaLabel: "Filter by kind",
            placeholder: "All kinds",
            options: [
              { value: "all", label: "All kinds" },
              { value: "image", label: "Images" },
              { value: "video", label: "Videos" },
              { value: "document", label: "Documents" },
            ],
          },
          {
            id: "media-status-filter",
            value: selectedStatus,
            onChange: (value) => setSelectedStatus(value || "active"),
            ariaLabel: "Filter by status",
            placeholder: "Active",
            options: [
              { value: "active", label: "Active" },
              { value: "retired", label: "Retired" },
              { value: "all", label: "All statuses" },
            ],
          },
        ]}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        showPrimaryAction={true}
        primaryActionLabel="New asset"
        onPrimaryAction={() => setCreateOpen(true)}
        toolbarExtras={
          statusMsg ? (
            <span role="status" className="text-xs text-muted-foreground">
              {statusMsg}
            </span>
          ) : null
        }
        items={items}
        keyExtractor={(asset) => asset.id}
        gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        emptyState={
          <div className="space-y-4">
            {error ? <ErrorPanel message={error} onRetry={reload} /> : null}
            <Card className="flex min-h-56 flex-col items-center justify-center gap-3 p-6 text-center">
              <ImageIcon
                className="size-8 text-muted-foreground/60"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  {loading && !data ? "Loading media…" : "No media found"}
                </p>
                {!loading || data ? (
                  <p className="text-xs text-muted-foreground">
                    Try adjusting your search or register a new media asset.
                  </p>
                ) : null}
              </div>
              {!loading || data ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateOpen(true)}
                >
                  New asset
                </Button>
              ) : null}
            </Card>
          </div>
        }
        renderCard={(asset) => {
          const displayName = formatMediaDisplayName(asset);
          const isRetired = asset.status === "retired";

          return (
            <article className="group relative flex flex-col overflow-hidden rounded-(--ap-card-radius,var(--radius)) border border-border/60 bg-card transition-colors hover:border-foreground/35">
              {/* Quiet top-right hover/focus actions menu */}
              <div className="absolute right-2 top-2 z-10 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Actions for ${displayName}`}
                        className="h-7 w-7 bg-card/90 backdrop-blur-xs hover:bg-muted"
                      />
                    }
                  >
                    <MoreHorizontal className="size-4" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuGroup>
                      <DropdownMenuItem onClick={() => openAsset(asset.id)}>
                        View details
                      </DropdownMenuItem>
                      {!isRetired ? (
                        <>
                          <DropdownMenuItem
                            onClick={() => {
                              setReplaceError(null);
                              setReplaceTarget(asset);
                            }}
                          >
                            Replace version
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              setRetireError(null);
                              setRetireTarget(asset);
                            }}
                          >
                            Retire
                          </DropdownMenuItem>
                        </>
                      ) : null}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <button
                type="button"
                onClick={() => openAsset(asset.id)}
                className="flex flex-1 cursor-pointer flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {/* Focal media preview stage */}
                <div className="aspect-[4/3] w-full overflow-hidden bg-muted/35">
                  <MediaPreview
                    asset={asset}
                    className="transition-transform duration-150 group-hover:scale-[1.03]"
                  />
                </div>

                {/* Clean unboxed caption + metadata */}
                <div className="space-y-1 border-t border-border/30 px-3.5 py-3">
                  <h3
                    className="truncate font-(family-name:--ap-font-subheading) text-sm font-medium text-foreground"
                    title={asset.filename ?? displayName}
                  >
                    {displayName}
                  </h3>
                  <p className="truncate font-(family-name:--ap-font-label) text-xs text-muted-foreground tabular-nums">
                    {KIND_LABELS[asset.kind]}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    v{asset.version}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    {formatPlacementsLabel(asset.placementsCount)}
                    {isRetired ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        Retired
                      </>
                    ) : null}
                  </p>
                </div>
              </button>
            </article>
          );
        }}
        renderListItem={(asset) => {
          const displayName = formatMediaDisplayName(asset);
          const isRetired = asset.status === "retired";

          return (
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-foreground/3">
              <button
                type="button"
                onClick={() => openAsset(asset.id)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 border-0 bg-transparent p-0 text-left focus-visible:outline-none focus-visible:underline"
              >
                <div className="h-11 w-16 shrink-0 overflow-hidden rounded-md bg-muted/35">
                  <MediaPreview asset={asset} iconSize="sm" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {displayName}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {asset.id}
                  </p>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-4">
                <span className="hidden font-(family-name:--ap-font-label) text-xs text-muted-foreground tabular-nums sm:inline">
                  {KIND_LABELS[asset.kind]}
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  v{asset.version}
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  {formatPlacementsLabel(asset.placementsCount)}
                  {isRetired ? (
                    <>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      Retired
                    </>
                  ) : null}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openAsset(asset.id)}
                >
                  Open
                </Button>
              </div>
            </div>
          );
        }}
      />

      {!loading && hasMore ? (
        <div className="mt-5 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={loadingMore}
            disabled={loadingMore || !nextCursor}
            onClick={() => void loadMore()}
          >
            Load more
          </Button>
        </div>
      ) : null}
      {loadMoreError ? (
        <p role="alert" className="mt-2 text-center text-xs text-destructive">
          {loadMoreError}
        </p>
      ) : null}

      {createDialog}
      {replaceDialog}
      {retireDialog}
    </>
  );
}
