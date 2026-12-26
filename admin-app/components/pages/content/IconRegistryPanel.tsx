/** Shared SVG upload / reuse UI with explicit duplicate confirmation. */
"use client";

import { RegistryIcon } from "@components/globals/RegistryIcon";
import { ItemLayout } from "@components/layouts/ItemLayout";
import {
  PageLayout,
  type PageLayoutViewMode,
} from "@components/layouts/PageLayout";
import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { Button } from "@components/ui/button";
import { Card } from "@components/ui/card";
import { Checkbox } from "@components/ui/checkbox";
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
import { Switch } from "@components/ui/switch";
import type { AdminApi } from "@lib/api";
import { useAdminResource } from "@lib/use-admin-resource";
import { cn } from "@lib/utils";
import {
  ArrowLeft,
  Image as ImageIcon,
  MoreHorizontal,
  RefreshCw,
  Upload,
  UploadCloud,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Location = { id: string; name: string; slug: string };
type Match = { id: string; name: string; slug: string; matchType: string };
type IconRecord = {
  id: string;
  name: string;
  slug: string;
  category: string;
  status?: string;
  view_box?: string | null;
  svg_hash: string;
  is_global: number;
  locationIds: string[];
  linked_ids: Record<string, string[]>;
  created_at?: string;
  updated_at?: string;
};
type ContentCategory = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
};
type Registry = { items: IconRecord[]; categories: ContentCategory[] };
type SnapshotResult = { snapshotRefreshed?: boolean };
type Defaults = {
  items: Array<{
    settingKey: string;
    value: unknown;
    defaultValue: unknown;
    enabled: boolean;
  }>;
  locations: Location[];
};

export type FeatureIconContext = {
  id: string;
  isGlobal: boolean;
  locationIds: string[];
  iconId: string | null;
};

const ICON_LIBRARY_TITLE = "Icon Library";
const ICON_LIBRARY_DESCRIPTION =
  "Reusable SVG icons for rooms, policies, amenities, and arrival stories.";

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/\.svg$/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 140);

function countLinkedRecords(icon: IconRecord): number {
  return Object.values(icon.linked_ids ?? {}).reduce(
    (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
    0,
  );
}

function formatScopeLabel(icon: IconRecord): string {
  if (icon.is_global === 1) return "Global";
  const count = icon.locationIds?.length ?? 0;
  if (count === 0) return "No properties";
  return `${count} ${count === 1 ? "property" : "properties"}`;
}

function formatCategoryName(
  code: string,
  categories: readonly ContentCategory[],
): string {
  const found = categories.find((cat) => cat.code === code);
  if (found?.name) return found.name;
  if (!code) return "Uncategorized";
  return code.charAt(0).toUpperCase() + code.slice(1);
}

function SnapshotRefreshWarning({
  api,
  onRecovered,
}: {
  api: AdminApi;
  onRecovered: () => void;
}) {
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState("");
  return (
    <div
      role="alert"
      className="space-y-2 rounded-md border border-border/60 bg-muted/40 p-3 text-sm"
    >
      <p>
        Saved, but guest snapshot refresh failed. Guest values may be stale.
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={retrying}
        onClick={() => {
          setRetrying(true);
          setError("");
          void api
            .post("/api/content/snapshots", { collection: "amenities" })
            .then(onRecovered)
            .catch((e) => setError(e instanceof Error ? e.message : String(e)))
            .finally(() => setRetrying(false));
        }}
      >
        <RefreshCw
          className={cn("size-3.5", retrying && "animate-spin")}
          aria-hidden="true"
        />
        <span>Retry snapshot refresh</span>
      </Button>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

export function IconUploadControl({
  api,
  feature,
  embedded = false,
  onSaved,
}: {
  api: AdminApi;
  feature?: FeatureIconContext;
  /** Strip outer card chrome when mounted inside a Dialog. */
  embedded?: boolean;
  onSaved?: () => void;
}) {
  const load = useCallback(async () => {
    const [registry, defaults] = await Promise.all([
      api.get<Registry>("/api/admin/icons"),
      api.get<Defaults>("/api/admin/app-settings"),
    ]);
    return { registry, defaults };
  }, [api]);
  const { data, error, loading, reload } = useAdminResource(load);
  const [category, setCategory] = useState("other");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [svg, setSvg] = useState("");
  const featureScopeKey = `${feature?.id ?? ""}:${feature?.isGlobal ? "1" : "0"}:${(feature?.locationIds ?? []).join("|")}`;
  const defaultSetting = data?.defaults.items.find(
    (s) => s.settingKey === "amenities_features.new_icon_global_default",
  );
  const defaultGlobal =
    defaultSetting?.enabled === true
      ? (defaultSetting.value ?? defaultSetting.defaultValue) === true
      : true;
  const defaultIsGlobal = feature?.isGlobal ? true : defaultGlobal;
  const defaultLocationIds = feature?.isGlobal
    ? []
    : (feature?.locationIds ?? []);

  const [scopeOverride, setScopeOverride] = useState<{
    key: string;
    isGlobal?: boolean;
    locationIds?: string[];
  }>({ key: featureScopeKey });
  const isGlobal =
    scopeOverride.key === featureScopeKey &&
    scopeOverride.isGlobal !== undefined
      ? scopeOverride.isGlobal
      : defaultIsGlobal;
  const locationIds =
    scopeOverride.key === featureScopeKey &&
    scopeOverride.locationIds !== undefined
      ? scopeOverride.locationIds
      : defaultLocationIds;
  const setIsGlobal = (next: boolean) =>
    setScopeOverride((prev) => ({
      ...(prev.key === featureScopeKey ? prev : {}),
      key: featureScopeKey,
      isGlobal: next,
    }));
  const setLocationIds = (next: string[] | ((current: string[]) => string[])) =>
    setScopeOverride((prev) => {
      const current =
        prev.key === featureScopeKey && prev.locationIds !== undefined
          ? prev.locationIds
          : defaultLocationIds;
      return {
        ...(prev.key === featureScopeKey ? prev : {}),
        key: featureScopeKey,
        locationIds: typeof next === "function" ? next(current) : next,
      };
    });

  const [matchesState, setMatchesState] = useState<{
    key: string;
    value: Match[] | null;
  }>({ key: featureScopeKey, value: null });
  const matches =
    matchesState.key === featureScopeKey ? matchesState.value : null;
  const setMatches = (value: Match[] | null) =>
    setMatchesState({ key: featureScopeKey, value });

  const [statusState, setStatusState] = useState<{
    key: string;
    value: string;
  }>({ key: featureScopeKey, value: "" });
  const status = statusState.key === featureScopeKey ? statusState.value : "";
  const setStatus = (value: string) =>
    setStatusState({ key: featureScopeKey, value });

  const [snapshotFailed, setSnapshotFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const available =
    data?.registry.items.filter((icon) => {
      if (!feature) return true;
      return (
        icon.is_global === 1 ||
        (!feature.isGlobal &&
          feature.locationIds.every((id) => icon.locationIds?.includes(id)))
      );
    }) ?? [];

  async function chooseExisting(iconId: string) {
    if (!feature) {
      setStatus("Existing icon selected. No duplicate was created.");
      setMatches(null);
      return;
    }
    setBusy(true);
    setStatus("");
    try {
      const result = await api.patch<SnapshotResult>(
        `/api/admin/amenities-features/${encodeURIComponent(feature.id)}/icon`,
        { iconId },
      );
      setSnapshotFailed(result.snapshotRefreshed === false);
      setStatus("Existing icon linked to this feature.");
      setMatches(null);
      reload();
      onSaved?.();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function submit(confirmUnique = false) {
    if (!svg || !name.trim() || !slug) {
      setStatus("Select an SVG file and provide its name.");
      return;
    }
    setBusy(true);
    setStatus("");
    try {
      if (!confirmUnique) {
        const result = await api.post<{ matches: Match[] }>(
          "/api/admin/icons/check",
          {
            name,
            slug,
            category: feature ? "rooms" : category,
            svgContent: svg,
          },
        );
        if (result.matches.length) {
          setMatches(result.matches);
          return;
        }
      }
      const result = await api.post<{ id: string } & SnapshotResult>(
        "/api/admin/icons",
        {
          name,
          slug,
          category: feature ? "rooms" : category,
          svgContent: svg,
          isGlobal,
          locationIds: isGlobal ? [] : locationIds,
          ...(feature ? { amenitiesFeaturesId: feature.id } : {}),
          confirmUnique,
        },
      );
      setSnapshotFailed(result.snapshotRefreshed === false);
      setStatus(
        `SVG uploaded as ${name}. ${feature ? "Icon linked to feature." : ""}`.trim(),
      );
      setMatches(null);
      setSvg("");
      setName("");
      setSlug("");
      reload();
      onSaved?.();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (loading && !data) return <LoadingPanel label="Loading icon registry" />;
  if (error) return <ErrorPanel message={error} onRetry={reload} />;

  const categories = data?.registry.categories ?? [];
  const selectedCategoryLabel = formatCategoryName(category, categories);

  return (
    <section
      className={cn(
        "space-y-5",
        !embedded && "rounded-xl border border-border/60 bg-card p-5",
      )}
    >
      {!embedded ? (
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-muted p-2">
            <UploadCloud className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="font-(family-name:--ap-font-subheading) text-base font-semibold text-foreground">
              {feature ? "Feature icon" : "Upload SVG icon"}
            </h3>
            <p className="text-sm text-muted-foreground">
              Add a reusable SVG asset to the shared icon registry.
            </p>
          </div>
        </div>
      ) : null}

      {feature ? (
        <div className="flex flex-col gap-1.5 text-sm">
          <Label>Select existing icon</Label>
          <Select
            value={feature.iconId ?? ""}
            disabled={busy}
            onValueChange={(value) => {
              if (value) void chooseExisting(value);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Choose an icon…">
                {available.find((i) => i.id === feature.iconId)?.name ??
                  "Choose an icon…"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {available.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name} · {item.category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="icon-svg-upload">SVG file</Label>
        <Input
          id="icon-svg-upload"
          type="file"
          accept=".svg,image/svg+xml"
          disabled={busy}
          className="h-auto cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-2 file:text-xs file:font-medium"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            if (file.size > 100_000) {
              setStatus("SVG files must be 100 KB or smaller.");
              return;
            }
            void file
              .text()
              .then((text) => {
                setSvg(text);
                setMatches(null);
                setStatus("");
                const n = file.name
                  .replace(/\.svg$/i, "")
                  .replace(/[-_]+/g, " ");
                setName(n);
                setSlug(slugify(file.name));
              })
              .catch((e) =>
                setStatus(e instanceof Error ? e.message : String(e)),
              );
          }}
        />
        <p className="text-xs text-muted-foreground">
          SVG only · maximum 100 KB.
        </p>
      </div>

      {svg ? (
        <>
          <div className="flex items-center gap-4 border-t border-border/35 pt-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-md bg-muted/40">
              <img
                alt="SVG preview"
                src={`data:image/svg+xml,${encodeURIComponent(svg)}`}
                className="h-11 w-11 object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">
                SVG ready to upload
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {slug || "untitled-icon"}.svg
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="icon-name">Icon name</Label>
              <Input
                id="icon-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setMatches(null);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="icon-slug">Slug</Label>
              <Input
                id="icon-slug"
                value={slug}
                onChange={(e) => {
                  setSlug(slugify(e.target.value));
                  setMatches(null);
                }}
              />
            </div>
            {!feature ? (
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Category</Label>
                <Select
                  value={category}
                  disabled={busy}
                  onValueChange={(value) => {
                    if (value) setCategory(value);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Category">
                      {selectedCategoryLabel}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((item) => (
                      <SelectItem key={item.id} value={item.code}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-border/35 pt-4">
            <div>
              <p className="text-sm font-medium text-foreground">
                Available at every property
              </p>
              <p className="text-xs text-muted-foreground">
                Share this icon across all locations.
              </p>
            </div>
            <Switch
              checked={isGlobal}
              disabled={busy}
              onCheckedChange={(checked) => {
                setIsGlobal(checked);
                if (checked) setLocationIds([]);
              }}
            />
          </div>

          {!isGlobal ? (
            <fieldset className="space-y-2.5">
              <legend className="text-xs font-medium text-muted-foreground">
                Available properties
              </legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {(data?.defaults?.locations ?? []).map((loc) => (
                  <label
                    key={loc.id}
                    className="flex cursor-pointer items-center gap-2 text-sm text-foreground"
                  >
                    <Checkbox
                      checked={locationIds.includes(loc.id)}
                      onCheckedChange={(checked) =>
                        setLocationIds((v) =>
                          checked
                            ? [...v, loc.id]
                            : v.filter((x) => x !== loc.id),
                        )
                      }
                    />
                    <span>{loc.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {!matches ? (
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="default"
                loading={busy}
                disabled={busy || (!isGlobal && locationIds.length === 0)}
                onClick={() => void submit()}
              >
                {busy ? "Checking…" : "Check duplicates & upload"}
              </Button>
            </div>
          ) : null}
        </>
      ) : null}

      {matches ? (
        <div
          className="space-y-3 border-t border-border/35 pt-4"
          role="status"
        >
          <div>
            <p className="text-sm font-medium text-foreground">
              Possible existing icons
            </p>
            <p className="text-xs text-muted-foreground">
              Reuse an existing icon or confirm this is a unique upload.
            </p>
          </div>
          <div className="divide-y divide-border/30">
            {matches.map((match) => {
              const existing = data?.registry.items.find(
                (icon) => icon.id === match.id,
              );
              return (
                <div
                  key={match.id}
                  className="flex items-center gap-3 py-2.5"
                >
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-muted/40 text-foreground">
                    <RegistryIcon
                      iconId={match.id}
                      svgHash={existing?.svg_hash}
                      adminPreview={true}
                      size={22}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {match.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {match.matchType.replaceAll("_", " ")}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => void chooseExisting(match.id)}
                  >
                    Reuse
                  </Button>
                </div>
              );
            })}
          </div>
          {matches.some((match) => match.matchType !== "similar_name") ? (
            <p className="text-xs text-muted-foreground">
              Identical SVG content must reuse the existing icon.
            </p>
          ) : (
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={busy || (!isGlobal && !locationIds.length)}
              onClick={() => void submit(true)}
            >
              Upload unique SVG
            </Button>
          )}
        </div>
      ) : null}

      {status ? (
        <p role="status" className="text-sm text-foreground">
          {status}
        </p>
      ) : null}
      {snapshotFailed ? (
        <SnapshotRefreshWarning
          api={api}
          onRecovered={() => setSnapshotFailed(false)}
        />
      ) : null}
    </section>
  );
}

interface IconDetailEditorProps {
  api: AdminApi;
  icon: IconRecord;
  categories: readonly ContentCategory[];
  locations: readonly Location[];
  activeLocationId: string | null;
  busy: boolean;
  onReplacePicked: (icon: IconRecord, svg: string) => void;
  onVisibilitySaved: (snapshotFailed: boolean) => void;
  onError: (message: string) => void;
}

function IconDetailEditor({
  api,
  icon,
  categories,
  locations,
  activeLocationId,
  busy,
  onReplacePicked,
  onVisibilitySaved,
  onError,
}: IconDetailEditorProps) {
  const [global, setGlobal] = useState(icon.is_global === 1);
  const [assigned, setAssigned] = useState<string[]>([
    ...(icon.locationIds ?? []),
  ]);
  const [saving, setSaving] = useState(false);

  const isDirty =
    global !== (icon.is_global === 1) ||
    [...assigned].sort().join("|") !==
      [...(icon.locationIds ?? [])].sort().join("|");

  const linkedCount = countLinkedRecords(icon);
  const categoryLabel = formatCategoryName(icon.category, categories);

  async function saveVisibility() {
    setSaving(true);
    onError("");
    try {
      const result = await api.patch<SnapshotResult>(
        `/api/admin/icons/${encodeURIComponent(icon.id)}/scope`,
        { isGlobal: global, locationIds: global ? [] : assigned },
      );
      onVisibilitySaved(result.snapshotRefreshed === false);
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-(--ap-card-padding,1.25rem) sm:p-6">
      <div className="grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-[minmax(240px,0.85fr)_minmax(0,1.4fr)]">
        {/* Left: Focal SVG preview + quiet metadata + replace trigger */}
        <div className="flex flex-col items-center gap-5 lg:border-r lg:border-border/35 lg:pr-8">
          <div className="grid aspect-square w-full max-w-60 place-items-center rounded-md bg-muted/35 text-foreground">
            <RegistryIcon
              iconId={icon.id}
              svgHash={icon.svg_hash}
              locationId={activeLocationId}
              adminPreview={true}
              label={`${icon.name} icon`}
              size={112}
            />
          </div>

          <div className="w-full space-y-1 text-center">
            <p className="font-(family-name:--ap-font-label) text-xs text-muted-foreground">
              {categoryLabel}
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              {formatScopeLabel(icon)}
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">{linkedCount} linked</span>
            </p>
            <p className="truncate font-mono text-[11px] text-muted-foreground/80">
              {icon.slug}
              {icon.view_box ? ` · ${icon.view_box}` : ""}
            </p>
          </div>

          <label className="inline-flex cursor-pointer">
            <span className="inline-flex h-9 items-center gap-2 rounded-md border border-border/60 bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted">
              <Upload className="size-3.5" aria-hidden="true" />
              <span>Replace SVG</span>
            </span>
            <input
              type="file"
              accept=".svg,image/svg+xml"
              className="sr-only"
              disabled={busy || saving}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (file.size > 100_000) {
                  onError("SVG files must be 100 KB or smaller.");
                  return;
                }
                try {
                  onReplacePicked(icon, await file.text());
                } catch (err) {
                  onError(err instanceof Error ? err.message : String(err));
                }
              }}
            />
          </label>
        </div>

        {/* Right: Property visibility controls */}
        <div className="flex min-w-0 flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-(family-name:--ap-font-subheading) text-base font-semibold text-foreground">
                  Property visibility
                </h3>
                <p className="text-sm text-muted-foreground">
                  Choose whether this icon is available across your entire
                  portfolio or only at selected properties.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border/35 pt-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Available at every property
                </p>
                <p className="text-xs text-muted-foreground">
                  Global icons can be selected from any location.
                </p>
              </div>
              <Switch
                checked={global}
                disabled={busy || saving}
                onCheckedChange={(checked) => {
                  setGlobal(checked);
                  if (checked) setAssigned([]);
                }}
              />
            </div>

            {!global ? (
              <fieldset className="space-y-3 border-t border-border/35 pt-4">
                <legend className="text-xs font-medium text-muted-foreground">
                  Assigned properties
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {locations.map((loc) => (
                    <label
                      key={loc.id}
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground"
                    >
                      <Checkbox
                        checked={assigned.includes(loc.id)}
                        disabled={busy || saving}
                        onCheckedChange={(checked) =>
                          setAssigned((current) =>
                            checked
                              ? [...current, loc.id]
                              : current.filter((id) => id !== loc.id),
                          )
                        }
                      />
                      <span>{loc.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/35 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!isDirty || busy || saving}
              onClick={() => {
                setGlobal(icon.is_global === 1);
                setAssigned([...(icon.locationIds ?? [])]);
              }}
            >
              Reset
            </Button>
            <Button
              type="button"
              variant={isDirty ? "default" : "outline"}
              size="sm"
              loading={saving}
              disabled={
                !isDirty || busy || saving || (!global && assigned.length === 0)
              }
              onClick={() => void saveVisibility()}
            >
              Save visibility
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function IconRegistryPanel({
  api,
  pageMeta,
  initialItemId,
  locationId = null,
}: {
  api: AdminApi;
  pageMeta?: SectionPageMeta;
  initialItemId?: string | null;
  locationId?: string | null;
}) {
  const router = useRouter();
  const [selectedIconId, setSelectedIconId] = useState<string | null>(
    initialItemId ?? null,
  );
  const [category, setCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<PageLayoutViewMode>("cards");
  const [uploadOpen, setUploadOpen] = useState(false);

  const load = useCallback(
    () =>
      Promise.all([
        api.get<Registry>("/api/admin/icons", {
          category: category !== "all" ? category : undefined,
          status: statusFilter,
        }),
        api.get<Defaults>("/api/admin/app-settings"),
      ]).then(([registry, defaults]) => ({ registry, defaults })),
    [api, category, statusFilter],
  );
  const { data, error, loading, reload } = useAdminResource(load);
  const reloadRef = useRef(reload);
  useEffect(() => {
    reloadRef.current = reload;
  }, [reload]);

  const [statusMsg, setStatusMsg] = useState("");
  const [snapshotFailed, setSnapshotFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [replacement, setReplacement] = useState<{
    icon: IconRecord;
    svg: string;
  } | null>(null);

  const activeItemParam = pageMeta
    ? (initialItemId ?? null)
    : selectedIconId;

  const icons = useMemo(() => data?.registry.items ?? [], [data?.registry.items]);
  const categories = useMemo(
    () => data?.registry.categories ?? [],
    [data?.registry.categories],
  );
  const locations = useMemo(
    () => data?.defaults?.locations ?? [],
    [data?.defaults?.locations],
  );

  const visibleIcons = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return icons;
    return icons.filter((icon) =>
      `${icon.name} ${icon.slug} ${icon.category}`.toLowerCase().includes(q),
    );
  }, [icons, search]);

  const openIcon = (iconId: string) => {
    setStatusMsg("");
    if (pageMeta) {
      router.push(`/icons/${encodeURIComponent(iconId)}`);
      return;
    }
    setSelectedIconId(iconId);
  };

  const returnToDirectory = () => {
    setStatusMsg("");
    if (pageMeta) {
      router.push("/icons");
      return;
    }
    setSelectedIconId(null);
  };

  async function changeStatus(icon: IconRecord) {
    const next = (icon.status ?? "active") === "active" ? "inactive" : "active";
    setBusy(true);
    setStatusMsg("");
    setSnapshotFailed(false);
    try {
      const result = await api.patch<{ status: string } & SnapshotResult>(
        `/api/admin/icons/${encodeURIComponent(icon.id)}/status`,
        { status: next },
      );
      setStatusMsg(`${icon.name} is now ${result.status}.`);
      setSnapshotFailed(result.snapshotRefreshed === false);
      reloadRef.current();
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function replaceArtwork() {
    if (!replacement) return;
    setBusy(true);
    setStatusMsg("");
    setSnapshotFailed(false);
    try {
      const result = await api.put<SnapshotResult>(
        `/api/admin/icons/${encodeURIComponent(replacement.icon.id)}/svg`,
        {
          svgContent: replacement.svg,
          expectedHash: replacement.icon.svg_hash,
        },
      );
      setSnapshotFailed(result.snapshotRefreshed === false);
      setStatusMsg(`${replacement.icon.name} artwork updated.`);
      setReplacement(null);
      reloadRef.current();
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const baseBreadcrumb = pageMeta?.breadcrumb ?? [
    { label: "Content" },
    { label: ICON_LIBRARY_TITLE },
  ];
  const title = pageMeta?.title ?? ICON_LIBRARY_TITLE;
  const description = pageMeta?.description ?? ICON_LIBRARY_DESCRIPTION;

  const uploadDialog = (
    <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New icon</DialogTitle>
          <DialogDescription>
            Upload a reusable SVG asset to the shared icon library.
          </DialogDescription>
        </DialogHeader>
        <IconUploadControl
          api={api}
          embedded={true}
          onSaved={() => {
            reloadRef.current();
            setUploadOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );

  const replaceDialog = (
    <Dialog
      open={Boolean(replacement)}
      onOpenChange={(open) => {
        if (!open) setReplacement(null);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Replace artwork</DialogTitle>
          <DialogDescription>
            Confirm the updated SVG for {replacement?.icon.name}.
          </DialogDescription>
        </DialogHeader>
        {replacement ? (
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="flex flex-col items-center gap-2">
              <div className="grid aspect-square w-full place-items-center rounded-md bg-muted/35 text-foreground">
                <RegistryIcon
                  iconId={replacement.icon.id}
                  svgHash={replacement.icon.svg_hash}
                  adminPreview={true}
                  size={56}
                />
              </div>
              <span className="text-xs text-muted-foreground">Current</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <div className="grid aspect-square w-full place-items-center rounded-md bg-muted/35">
                <img
                  className="h-14 w-14 object-contain"
                  alt="Replacement preview"
                  src={`data:image/svg+xml,${encodeURIComponent(replacement.svg)}`}
                />
              </div>
              <span className="text-xs text-muted-foreground">New SVG</span>
            </div>
          </div>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => setReplacement(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            loading={busy}
            disabled={busy}
            onClick={() => void replaceArtwork()}
          >
            Confirm replacement
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  // ── ItemLayout Detail View (/icons/[iconId]) ───────────────────────────────
  if (activeItemParam) {
    const activeIcon =
      icons.find(
        (icon) => icon.id === activeItemParam || icon.slug === activeItemParam,
      ) ?? null;

    const itemTitle =
      activeIcon?.name ??
      (loading && !data ? "Loading icon…" : activeItemParam);

    const itemBreadcrumb = [
      ...baseBreadcrumb.map((seg) =>
        seg.href === "/icons" ? { ...seg, onClick: returnToDirectory } : seg,
      ),
      { label: itemTitle },
    ];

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
            tooltip="Configure property visibility, replace artwork, or retire this icon."
            showTabs={false}
            showDropdown={true}
            items={icons.map((icon) => ({
              id: icon.id,
              title: icon.name,
              subtitle: formatCategoryName(icon.category, categories),
              active: (icon.status ?? "active") === "active",
            }))}
            selectedItemId={activeIcon?.id ?? null}
            onSelectItem={openIcon}
            dropdownLabel="Switch icon"
            dropdownPlaceholder="Select icon"
            newItemLabel="New icon"
            onNewItem={() => setUploadOpen(true)}
            showActiveToggle={Boolean(activeIcon)}
            activeLabel="Active"
            isItemActive={(activeIcon?.status ?? "active") === "active"}
            onItemActiveChange={() => {
              if (activeIcon) void changeStatus(activeIcon);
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
                  <span>All icons</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => reload()}
                  disabled={loading}
                >
                  <RefreshCw
                    className={cn("size-3.5", loading && "animate-spin")}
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
              {snapshotFailed ? (
                <SnapshotRefreshWarning
                  api={api}
                  onRecovered={() => setSnapshotFailed(false)}
                />
              ) : null}

              {loading && !data ? (
                <LoadingPanel label="Loading icon details" />
              ) : error ? (
                <ErrorPanel message={error} onRetry={reload} />
              ) : !activeIcon ? (
                <Card className="flex min-h-48 flex-col items-center justify-center gap-3 p-6 text-center">
                  <p className="text-sm font-medium text-foreground">
                    Icon not found
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={returnToDirectory}
                  >
                    Back to Icon Library
                  </Button>
                </Card>
              ) : (
                <IconDetailEditor
                  key={activeIcon.id}
                  api={api}
                  icon={activeIcon}
                  categories={categories}
                  locations={locations}
                  activeLocationId={locationId}
                  busy={busy}
                  onReplacePicked={(icon, svg) => {
                    setStatusMsg("");
                    setReplacement({ icon, svg });
                  }}
                  onVisibilitySaved={(didFailSnapshot) => {
                    setSnapshotFailed(didFailSnapshot);
                    setStatusMsg("Icon visibility updated.");
                    reloadRef.current();
                  }}
                  onError={setStatusMsg}
                />
              )}
            </div>
          </ItemLayout>
        </PageLayout>
        {uploadDialog}
        {replaceDialog}
      </>
    );
  }

  // ── Directory View (/icons) ────────────────────────────────────────────────
  return (
    <>
      <PageLayout
        breadcrumb={baseBreadcrumb}
        title={title}
        description={description}
        directoryMode={true}
        showTabs={false}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search icons..."
        searchAriaLabel="Search icons"
        filters={[
          {
            id: "icons-category-filter",
            value: category,
            onChange: (value) => {
              setCategory(value || "all");
              setStatusMsg("");
            },
            ariaLabel: "Filter by category",
            placeholder: "All categories",
            options: [
              { value: "all", label: "All categories" },
              ...categories.map((cat) => ({
                value: cat.code,
                label: cat.name,
              })),
            ],
          },
          {
            id: "icons-status-filter",
            value: statusFilter,
            onChange: (value) => {
              setStatusFilter(value || "active");
              setStatusMsg("");
            },
            ariaLabel: "Filter by status",
            placeholder: "Active",
            options: [
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
              { value: "archived", label: "Archived" },
              { value: "all", label: "All statuses" },
            ],
          },
        ]}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        showPrimaryAction={true}
        primaryActionLabel="New icon"
        onPrimaryAction={() => setUploadOpen(true)}
        toolbarExtras={
          statusMsg ? (
            <span role="status" className="text-xs text-muted-foreground">
              {statusMsg}
            </span>
          ) : null
        }
        items={visibleIcons}
        keyExtractor={(icon) => icon.id}
        gridClassName="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        emptyState={
          <div className="space-y-4">
            {error ? <ErrorPanel message={error} onRetry={reload} /> : null}
            {snapshotFailed ? (
              <SnapshotRefreshWarning
                api={api}
                onRecovered={() => setSnapshotFailed(false)}
              />
            ) : null}
            <Card className="flex min-h-56 flex-col items-center justify-center gap-3 p-6 text-center">
              <ImageIcon
                className="size-8 text-muted-foreground/60"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  {loading && !data ? "Loading icons…" : "No icons found"}
                </p>
                {!loading || data ? (
                  <p className="text-xs text-muted-foreground">
                    Try another search or upload a new SVG icon.
                  </p>
                ) : null}
              </div>
              {!loading || data ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setUploadOpen(true)}
                >
                  New icon
                </Button>
              ) : null}
            </Card>
          </div>
        }
        renderCard={(icon) => {
          const isActive = (icon.status ?? "active") === "active";
          const linked = countLinkedRecords(icon);
          const categoryLabel = formatCategoryName(icon.category, categories);

          return (
            <article className="group relative flex flex-col overflow-hidden rounded-(--ap-card-radius,var(--radius)) border border-border/60 bg-card transition-colors hover:border-foreground/35">
              {/* Quick actions menu positioned quietly at top-right */}
              <div className="absolute right-2 top-2 z-10 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Actions for ${icon.name}`}
                        className="h-7 w-7 bg-card/90 backdrop-blur-xs hover:bg-muted"
                      />
                    }
                  >
                    <MoreHorizontal className="size-4" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuGroup>
                      <DropdownMenuItem onClick={() => openIcon(icon.id)}>
                        Edit visibility
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={busy}
                        onClick={() => {
                          const input = document.getElementById(
                            `replace-svg-${icon.id}`,
                          ) as HTMLInputElement | null;
                          input?.click();
                        }}
                      >
                        Replace SVG
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        disabled={busy}
                        onClick={() => void changeStatus(icon)}
                      >
                        {isActive ? "Retire" : "Restore"}
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <input
                  id={`replace-svg-${icon.id}`}
                  type="file"
                  accept=".svg,image/svg+xml"
                  className="sr-only"
                  disabled={busy}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    if (file.size > 100_000) {
                      setStatusMsg("SVG files must be 100 KB or smaller.");
                      return;
                    }
                    try {
                      setReplacement({ icon, svg: await file.text() });
                      setStatusMsg("");
                    } catch (err) {
                      setStatusMsg(
                        err instanceof Error ? err.message : String(err),
                      );
                    }
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => openIcon(icon.id)}
                className="flex flex-1 cursor-pointer flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {/* Focal icon stage */}
                <div className="grid aspect-square w-full place-items-center bg-muted/30 p-6 text-foreground transition-colors group-hover:bg-muted/45">
                  <RegistryIcon
                    iconId={icon.id}
                    svgHash={icon.svg_hash}
                    locationId={locationId}
                    adminPreview={true}
                    label={`${icon.name} icon`}
                    size={56}
                    className={cn(
                      "transition-transform duration-150 group-hover:scale-105",
                      !isActive && "opacity-45",
                    )}
                  />
                </div>

                {/* Clean unboxed label + metadata */}
                <div className="space-y-1 border-t border-border/30 px-3.5 py-3">
                  <h3 className="truncate font-(family-name:--ap-font-subheading) text-sm font-medium text-foreground">
                    {icon.name}
                  </h3>
                  <p className="truncate font-(family-name:--ap-font-label) text-xs text-muted-foreground">
                    {categoryLabel}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    {formatScopeLabel(icon)}
                    {!isActive ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        {icon.status}
                      </>
                    ) : null}
                    {linked > 0 ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="tabular-nums">{linked} linked</span>
                      </>
                    ) : null}
                  </p>
                </div>
              </button>
            </article>
          );
        }}
        renderListItem={(icon) => {
          const isActive = (icon.status ?? "active") === "active";
          const linked = countLinkedRecords(icon);
          const categoryLabel = formatCategoryName(icon.category, categories);

          return (
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-foreground/3">
              <button
                type="button"
                onClick={() => openIcon(icon.id)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 border-0 bg-transparent p-0 text-left focus-visible:outline-none focus-visible:underline"
              >
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-muted/35 text-foreground">
                  <RegistryIcon
                    iconId={icon.id}
                    svgHash={icon.svg_hash}
                    locationId={locationId}
                    adminPreview={true}
                    size={26}
                    className={cn(!isActive && "opacity-45")}
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {icon.name}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {icon.slug}
                  </p>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-4">
                <span className="hidden font-(family-name:--ap-font-label) text-xs text-muted-foreground sm:inline">
                  {categoryLabel}
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  {formatScopeLabel(icon)}
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span className="tabular-nums">{linked} linked</span>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openIcon(icon.id)}
                >
                  Open
                </Button>
              </div>
            </div>
          );
        }}
      />

      {snapshotFailed ? (
        <div className="mt-4">
          <SnapshotRefreshWarning
            api={api}
            onRecovered={() => setSnapshotFailed(false)}
          />
        </div>
      ) : null}

      {uploadDialog}
      {replaceDialog}
    </>
  );
}

/** Scoped asset controls embedded in Amenities & Features content editor. */
export function FeatureAssetsPanel({
  api,
  feature,
  onSaved,
}: {
  api: AdminApi;
  feature: FeatureIconContext;
  onSaved: () => void;
}) {
  const load = useCallback(
    () => api.get<Defaults>("/api/admin/app-settings"),
    [api],
  );
  const { data, error, loading } = useAdminResource(load);
  const featureScopeKey = `${feature.id}:${feature.isGlobal ? "1" : "0"}:${feature.locationIds.join("|")}`;
  const [scopeDraft, setScopeDraft] = useState<{
    key: string;
    global: boolean;
    locations: string[];
  }>({
    key: featureScopeKey,
    global: feature.isGlobal,
    locations: feature.locationIds,
  });
  const global =
    scopeDraft.key === featureScopeKey ? scopeDraft.global : feature.isGlobal;
  const locations =
    scopeDraft.key === featureScopeKey
      ? scopeDraft.locations
      : feature.locationIds;
  const setGlobal = (next: boolean) =>
    setScopeDraft((prev) => ({
      key: featureScopeKey,
      global: next,
      locations:
        prev.key === featureScopeKey ? prev.locations : feature.locationIds,
    }));
  const setLocations = (next: string[] | ((previous: string[]) => string[])) =>
    setScopeDraft((prev) => {
      const current =
        prev.key === featureScopeKey ? prev.locations : feature.locationIds;
      return {
        key: featureScopeKey,
        global: prev.key === featureScopeKey ? prev.global : feature.isGlobal,
        locations: typeof next === "function" ? next(current) : next,
      };
    });
  const [message, setMessage] = useState("");
  const [snapshotFailed, setSnapshotFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  if (loading) return <LoadingPanel label="Loading feature visibility" />;
  if (error) return <ErrorPanel message={error} />;
  return (
    <section className="space-y-4">
      <div className="space-y-3 rounded-md border border-border/60 p-4">
        <h4 className="font-(family-name:--ap-font-subheading) text-base font-medium">
          Feature availability
        </h4>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox
            checked={global}
            onCheckedChange={(checked) => {
              setGlobal(Boolean(checked));
              if (checked) setLocations([]);
            }}
          />
          <span>Global — all locations</span>
        </label>
        {!global ? (
          <div className="flex flex-wrap gap-3">
            {(data?.locations ?? []).map((location) => (
              <label
                key={location.id}
                className="flex cursor-pointer items-center gap-2 text-sm"
              >
                <Checkbox
                  checked={locations.includes(location.id)}
                  onCheckedChange={(checked) =>
                    setLocations((previous) =>
                      checked
                        ? [...previous, location.id]
                        : previous.filter((id) => id !== location.id),
                    )
                  }
                />
                <span>{location.name}</span>
              </label>
            ))}
          </div>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy || (!global && !locations.length)}
          onClick={() => {
            setBusy(true);
            setMessage("");
            void api
              .patch<SnapshotResult>(
                `/api/admin/amenities-features/${encodeURIComponent(feature.id)}/scope`,
                { isGlobal: global, locationIds: global ? [] : locations },
              )
              .then((result) => {
                setSnapshotFailed(result.snapshotRefreshed === false);
                setMessage("Feature availability updated.");
                onSaved();
              })
              .catch((e) =>
                setMessage(e instanceof Error ? e.message : String(e)),
              )
              .finally(() => setBusy(false));
          }}
        >
          Save availability
        </Button>
        {message ? (
          <p role="status" className="text-sm">
            {message}
          </p>
        ) : null}
        {snapshotFailed ? (
          <SnapshotRefreshWarning
            api={api}
            onRecovered={() => setSnapshotFailed(false)}
          />
        ) : null}
      </div>
      <IconUploadControl
        key={feature.id}
        api={api}
        feature={feature}
        onSaved={onSaved}
      />
    </section>
  );
}
