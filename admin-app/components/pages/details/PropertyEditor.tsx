"use client";

import { ActionsRowButtonGroup } from "@components/globals/actions-button-group.tsx";
import { IconAssetField } from "@components/globals/icon-upload-editor.tsx";
import { PhotoAssetField } from "@components/globals/photo-upload-editor.tsx";
import { SmartImage } from "@/components/globals/SmartImage";
import { StatusBadge } from "@components/globals/status-badge.tsx";
import {
  MediaAssetPicker,
  type MediaPickerAsset,
  type PlacementOverrides,
} from "@components/globals/media-asset-picker.tsx";
import { LocationPoliciesBlueprintTab } from "@components/pages/policies/LocationPolicyTabs.tsx";
import { SiteSettingsPanel } from "@components/pages/settings/SettingsPanel.tsx";
import { Button } from "@components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@components/ui/card.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@components/ui/dialog.tsx";
import { Input } from "@components/ui/input.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select";
import { Textarea } from "@components/ui/textarea.tsx";
import { ItemLayout } from "@components/layouts/ItemLayout";
import { PageLayout } from "@components/layouts/PageLayout";
import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { createAdminApi } from "@lib/api.ts";
import { useAdminLocation } from "@lib/property-context.tsx";
import { FolderOpen, Image as ImageIcon, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

type EntityKind = "locations" | "buildings";
type PlacementType = "hero" | "gallery" | "icon";

interface PropertyOption {
  id: string;
  name: string;
  slug?: string | null;
  location_id?: string | null;
  locationId?: string | null;
}

interface EditorItem {
  id: string;
  kind: string;
  slug: string;
  status: string;
  currentRevisionId: string | null;
  workingRevisionId: string | null;
}

interface MediaPlacement {
  mediaAssetId: string;
  placementType: PlacementType;
  displayOrder: number;
  altTextOverride?: string | null;
  captionOverride?: string | null;
  descriptionOverride?: string | null;
  sourceUrl?: string | null;
  filename?: string | null;
  sourceAliases?: Array<{ type: string; value: string }>;
  assetStatus?: string;
}

interface PropertyRecord {
  id: string;
  name: string;
  slug?: string | null;
  locationId?: string | null;
  [key: string]: unknown;
}

interface FieldDefinition {
  key: string;
  label: string;
  type?: "url" | "email" | "tel" | "number";
  multiline?: boolean;
  wide?: boolean;
}

const LOCATION_FIELDS: FieldDefinition[] = [
  { key: "fullName", label: "Property Name" },
  { key: "shortName", label: "Location Label" },
  { key: "mewsRoomCategory", label: "Mews room category" },
  { key: "timeZone", label: "Time zone" },
  { key: "addressLine1", label: "Address line 1" },
  { key: "addressLine2", label: "Address line 2" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "postalCode", label: "ZIP code" },
  { key: "primaryPhone", label: "Phone", type: "tel" },
  {
    key: "frontDeskOperationsEmails",
    label: "Front desk operations email",
    type: "email",
  },
  { key: "reservationsEmail", label: "Reservations email", type: "email" },
  { key: "salesEmail", label: "Sales email", type: "email" },
  { key: "generalEmail", label: "General email", type: "email" },
  { key: "website", label: "Website", type: "url" },
  { key: "instagram", label: "Instagram", type: "url" },
  { key: "instagramHandle", label: "Instagram Handle" },
  { key: "linkedin", label: "LinkedIn", type: "url" },
  { key: "facebook", label: "Facebook", type: "url" },
  { key: "x", label: "X", type: "url" },
  { key: "tripadvisorUrl", label: "Tripadvisor", type: "url" },
  { key: "youtube", label: "YouTube", type: "url" },
  { key: "googleMapsUrl", label: "Google Maps URL", type: "url" },
  { key: "privacyPolicy", label: "Privacy policy URL", type: "url" },
  { key: "termsConditions", label: "Terms and conditions URL", type: "url" },
  { key: "accessibility", label: "Accessibility URL", type: "url" },
  {
    key: "shortDescription",
    label: "Short description",
    multiline: true,
    wide: true,
  },
  {
    key: "longDescription",
    label: "Long description",
    multiline: true,
    wide: true,
  },
  {
    key: "locationDetails",
    label: "Location Details",
    multiline: true,
    wide: true,
  },
];

const BUILDING_FIELDS: FieldDefinition[] = [
  { key: "name", label: "Building name" },
  { key: "slug", label: "Slug" },
  { key: "subheadline", label: "Subheadline" },
  {
    key: "shortDescription",
    label: "Short description",
    multiline: true,
    wide: true,
  },
  {
    key: "longDescription",
    label: "Long description",
    multiline: true,
    wide: true,
  },
  {
    key: "featureBenefits",
    label: "Feature benefits",
    multiline: true,
    wide: true,
  },
  { key: "sortOrder", label: "Display order", type: "number" },
];

const US_STATES =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(
    " ",
  );

const INPUT_CLASS = "w-full";

function asText(value: unknown): string {
  return value == null ? "" : String(value);
}

function formatUsPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 10);
  if (digits.length === 0) return "";
  if (digits.length < 4) return `(${digits}`;
  if (digits.length < 7) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function toPayloadMedia(placements: MediaPlacement[]) {
  return placements.map((placement) => ({
    mediaAssetId: placement.mediaAssetId,
    placementType: placement.placementType,
    displayOrder: placement.displayOrder,
    altTextOverride: placement.altTextOverride ?? null,
    captionOverride: placement.captionOverride ?? null,
    descriptionOverride: placement.descriptionOverride ?? null,
  }));
}

function Field({
  definition,
  value,
  onChange,
}: {
  definition: FieldDefinition;
  value: unknown;
  onChange: (value: string | number | null) => void;
}) {
  return (
    <label
      className={
        "flex min-w-0 flex-col gap-1.5 " +
        (definition.wide ? "sm:col-span-2" : "")
      }
    >
      <span className="text-sm font-medium">{definition.label}</span>
      {definition.key === "state" ? (
        <Select
          value={asText(value)}
          onValueChange={(nextValue) => {
            onChange(nextValue || null);
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select state" />
          </SelectTrigger>

          <SelectContent>
            {asText(value) && !US_STATES.includes(asText(value)) && (
              <SelectItem value={asText(value)}>{asText(value)}</SelectItem>
            )}
            {US_STATES.map((state) => (
              <SelectItem key={state} value={state}>
                {state}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : definition.multiline ? (
        <Textarea
          className={INPUT_CLASS + " min-h-28 resize-y"}
          value={asText(value)}
          onChange={(event) => onChange(event.target.value || null)}
        />
      ) : (
        <Input
          className={INPUT_CLASS}
          type={definition.type ?? "text"}
          value={asText(value)}
          onChange={(event) =>
            onChange(
              definition.type === "number"
                ? event.target.value === ""
                  ? null
                  : Number(event.target.value)
                : event.target.value || null,
            )
          }
        />
      )}
    </label>
  );
}

function SocialChannelField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: unknown;
  onChange: (value: string | null) => void;
}) {
  const inputId = React.useId();
  return (
    <div className="grid grid-cols-[60px_minmax(0,1fr)] items-center gap-4 min-w-0">
      <span
        className="flex h-15 w-15 items-center justify-center rounded-md border border-dashed border-border bg-muted/20 text-muted-foreground"
        aria-hidden="true"
      >
        <ImageIcon className="h-5 w-5" aria-hidden="true" />
      </span>
      <label htmlFor={inputId} className="flex min-w-0 flex-col gap-1.5">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <Input
          id={inputId}
          className="w-full"
          type="url"
          value={asText(value)}
          onChange={(event) => onChange(event.target.value || null)}
        />
      </label>
    </div>
  );
}

function PlacementGroup({
  api,
  locationId,
  placementType,
  title,
  placements,
  maxCount,
  onChange,
}: {
  api: ReturnType<typeof createAdminApi>;
  locationId: string;
  placementType: PlacementType;
  title: string;
  placements: MediaPlacement[];
  maxCount: number;
  onChange: (next: MediaPlacement[]) => void;
}) {
  const ordered = [...placements].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );
  const [selectionError, setSelectionError] = React.useState<string | null>(
    null,
  );
  const add = (asset: MediaPickerAsset, overrides?: PlacementOverrides) => {
    if (ordered.some((placement) => placement.mediaAssetId === asset.id)) {
      setSelectionError(
        "This asset is already assigned to this placement role.",
      );
      return;
    }
    setSelectionError(null);
    const next = [
      ...ordered,
      {
        mediaAssetId: asset.id,
        placementType,
        displayOrder: ordered.length,
        altTextOverride: overrides?.altTextOverride ?? null,
        captionOverride: overrides?.captionOverride ?? null,
        descriptionOverride: overrides?.descriptionOverride ?? null,
        sourceUrl: asset.sourceUrl,
        filename: asset.filename,
        assetStatus: asset.status,
      },
    ];
    onChange(next.map((item, index) => ({ ...item, displayOrder: index })));
  };
  const update = (
    index: number,
    asset: MediaPickerAsset,
    overrides?: PlacementOverrides,
  ) => {
    if (
      ordered.some(
        (placement, current) =>
          current !== index && placement.mediaAssetId === asset.id,
      )
    ) {
      setSelectionError(
        "This asset is already assigned to this placement role.",
      );
      return;
    }
    setSelectionError(null);
    const overrideValue = (
      key: keyof PlacementOverrides,
      current: string | null | undefined,
    ) =>
      overrides && Object.hasOwn(overrides, key)
        ? ((overrides[key] as string | null | undefined) ?? null)
        : (current ?? null);
    onChange(
      ordered.map((item, current) =>
        current === index
          ? {
              ...item,
              mediaAssetId: asset.id,
              sourceUrl: asset.sourceUrl,
              filename: asset.filename,
              assetStatus: asset.status,
              altTextOverride: overrideValue(
                "altTextOverride",
                item.altTextOverride,
              ),
              captionOverride: overrideValue(
                "captionOverride",
                item.captionOverride,
              ),
              descriptionOverride: overrideValue(
                "descriptionOverride",
                item.descriptionOverride,
              ),
              displayOrder: index,
            }
          : item,
      ),
    );
  };
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= ordered.length) return;
    const next = [...ordered];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next.map((item, order) => ({ ...item, displayOrder: order })));
  };

  return (
    <section className="space-y-3 rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground">
            {ordered.length} selected · original source URL and aliases stay in
            the Media Library.
          </p>
        </div>
        {ordered.length < maxCount && (
          <MediaAssetPicker
            api={api}
            locationId={locationId}
            kind="image"
            title={"Select " + title}
            showPlacementOverrides
            onSelect={add}
            trigger={
              <Button type="button" size="sm" variant="outline">
                Add media
              </Button>
            }
          />
        )}
      </div>
      {selectionError && (
        <p role="alert" className="text-xs text-destructive">
          {selectionError}
        </p>
      )}
      {ordered.length === 0 ? (
        <p className="rounded-md bg-muted/40 p-3 text-xs text-muted-foreground">
          No media assigned.
        </p>
      ) : (
        <div className="space-y-2">
          {ordered.map((placement, index) => (
            <div
              key={placement.mediaAssetId}
              className="flex flex-wrap items-center gap-3 rounded-md border border-border p-3"
            >
              <div className="h-16 w-20 shrink-0 overflow-hidden rounded bg-muted">
                {placement.sourceUrl ? (
                  <SmartImage
                    src={placement.sourceUrl}
                    alt={
                      placement.altTextOverride ?? placement.filename ?? title
                    }
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-[10px] text-muted-foreground">
                    Preview unavailable
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {placement.filename ?? placement.mediaAssetId}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {placement.sourceUrl ?? "Source URL unavailable"}
                </p>
                {placement.assetStatus === "retired" && (
                  <p className="text-xs text-destructive">
                    This asset is retired and cannot be republished.
                  </p>
                )}
                <div className="mt-1 flex flex-wrap gap-2">
                  <MediaAssetPicker
                    api={api}
                    value={placement.mediaAssetId}
                    locationId={locationId}
                    kind="image"
                    showPlacementOverrides
                    initialOverrides={{
                      altTextOverride: placement.altTextOverride,
                      captionOverride: placement.captionOverride,
                      descriptionOverride: placement.descriptionOverride,
                      displayOrder: placement.displayOrder,
                    }}
                    onSelect={(asset, overrides) =>
                      update(index, asset, overrides)
                    }
                    trigger={
                      <Button type="button" size="sm" variant="outline">
                        Replace
                      </Button>
                    }
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    Move up
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={index === ordered.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    Move down
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onChange(
                        ordered
                          .filter((_, current) => current !== index)
                          .map((item, order) => ({
                            ...item,
                            displayOrder: order,
                          })),
                      )
                    }
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function PropertyEditor({
  entity,
  pageMeta,
  initialItemId,
}: {
  entity: EntityKind;
  pageMeta?: SectionPageMeta;
  initialItemId?: string;
}) {
  const property = useAdminLocation();
  const scopeKey = `${entity}:${property.currentProperty.isPortfolio ? "portfolio" : property.currentPropertyId}:${initialItemId ?? "index"}`;
  return (
    <PropertyEditorialPanelInner
      key={scopeKey}
      entity={entity}
      pageMeta={pageMeta}
      initialItemId={initialItemId}
    />
  );
}

function PropertyEditorialPanelInner({
  entity,
  pageMeta,
  initialItemId,
}: {
  entity: EntityKind;
  pageMeta?: SectionPageMeta;
  initialItemId?: string;
}) {
  const router = useRouter();
  const property = useAdminLocation();
  const api = React.useMemo(
    () =>
      createAdminApi(
        property.currentProperty.isPortfolio
          ? {}
          : { locationId: property.currentPropertyId },
      ),
    [property.currentPropertyId, property.currentProperty.isPortfolio],
  );
  const [locations, setLocations] = React.useState<PropertyOption[]>([]);
  const [buildings, setBuildings] = React.useState<PropertyOption[]>([]);
  const [allBuildings, setAllBuildings] = React.useState<PropertyOption[]>([]);
  const [searchFilter, setSearchFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [viewMode, setViewMode] = React.useState<"cards" | "list">("cards");
  const [editingRecord, setEditingRecord] = React.useState(
    Boolean(initialItemId),
  );
  const [recordStatuses, setRecordStatuses] = React.useState<
    Record<string, string>
  >({});
  const [selectedLocationId, setSelectedLocationId] = React.useState(
    entity === "locations" && initialItemId
      ? initialItemId
      : property.currentProperty.isPortfolio
        ? ""
        : property.currentPropertyId,
  );
  const [selectedBuildingId, setSelectedBuildingId] = React.useState(
    entity === "buildings" && initialItemId ? initialItemId : "",
  );
  const [payload, setPayload] = React.useState<Record<string, unknown>>({});
  const [placements, setPlacements] = React.useState<MediaPlacement[]>([]);
  const [item, setItem] = React.useState<EditorItem | null>(null);
  const [revisionId, setRevisionId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState("Overview");
  const [recordActive, setRecordActive] = React.useState(true);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [discardDialogOpen, setDiscardDialogOpen] = React.useState(false);
  const [localLogoPreview, setLocalLogoPreview] = React.useState<string | null>(
    null,
  );
  const [localHeroPreview, setLocalHeroPreview] = React.useState<string | null>(
    null,
  );
  const logoUploadRef = React.useRef<HTMLInputElement | null>(null);
  const heroUploadRef = React.useRef<HTMLInputElement | null>(null);
  const loadSequence = React.useRef(0);

  React.useEffect(() => {
    let active = true;
    const loadReferences = async () => {
      try {
        if (property.currentProperty.isPortfolio) {
          const all = await api.get<{
            domains?: {
              locations?: PropertyOption[];
              buildings?: PropertyOption[];
            };
          }>("/api/admin/references", {});
          const scoped = selectedLocationId
            ? await api.get<{
                domains?: {
                  locations?: PropertyOption[];
                  buildings?: PropertyOption[];
                };
              }>("/api/admin/references", { location: selectedLocationId })
            : all;
          if (!active) return;
          const fetchedLocations = all.domains?.locations ?? [];
          const fetchedAllBuildings = all.domains?.buildings ?? [];
          const scopedBuildings = scoped.domains?.buildings ?? [];
          setLocations(fetchedLocations);
          setAllBuildings(fetchedAllBuildings);
          setBuildings(scopedBuildings);
          if (entity === "buildings" && initialItemId) {
            const matchedBuilding = fetchedAllBuildings.find(
              (building) => building.id === initialItemId,
            );
            if (matchedBuilding) {
              const parentLocationId =
                matchedBuilding.location_id ?? matchedBuilding.locationId ?? "";
              if (parentLocationId && parentLocationId !== selectedLocationId) {
                setSelectedLocationId(parentLocationId);
              }
              setSelectedBuildingId(matchedBuilding.id);
            } else {
              setSelectedBuildingId(initialItemId);
            }
          } else {
            if (!selectedLocationId && fetchedLocations.length) {
              setSelectedLocationId(fetchedLocations[0].id);
            }
            setSelectedBuildingId((current) =>
              scopedBuildings.some((building) => building.id === current)
                ? current
                : (scopedBuildings[0]?.id ?? ""),
            );
          }
          setError(null);
        } else {
          const response = await api.get<{
            domains?: {
              locations?: PropertyOption[];
              buildings?: PropertyOption[];
            };
          }>(
            "/api/admin/references",
            selectedLocationId ? { location: selectedLocationId } : {},
          );
          if (!active) return;
          const nextBuildings = response.domains?.buildings ?? [];
          setLocations(response.domains?.locations ?? []);
          setAllBuildings(nextBuildings);
          setBuildings(nextBuildings);
          if (entity === "buildings" && initialItemId) {
            setSelectedBuildingId(initialItemId);
          } else {
            setSelectedBuildingId((current) =>
              nextBuildings.some((building) => building.id === current)
                ? current
                : (nextBuildings[0]?.id ?? ""),
            );
          }
          setError(null);
        }
      } catch (cause) {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load property references.",
          );
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadReferences();
    return () => {
      active = false;
    };
  }, [
    api,
    entity,
    initialItemId,
    selectedLocationId,
    property.currentProperty.isPortfolio,
  ]);

  const selectedTargetId =
    entity === "locations" ? selectedLocationId : selectedBuildingId;

  React.useEffect(() => {
    let active = true;
    const loadStatuses = async () => {
      const expectedKind =
        entity === "locations" ? "location_profile" : "building_content";
      const locationIds = property.currentProperty.isPortfolio
        ? locations.map((location) => location.id)
        : [property.currentPropertyId].filter(Boolean);
      const next: Record<string, string> = {};
      try {
        const responses = await Promise.all(
          locationIds.map((locationId) =>
            api.get<{ items: EditorItem[] }>("/api/content/editor/items", {
              location: locationId,
            }),
          ),
        );
        for (const response of responses) {
          for (const candidate of response.items ?? []) {
            if (candidate.kind === expectedKind)
              next[candidate.slug] = candidate.status || "draft";
          }
        }
        if (active) setRecordStatuses(next);
      } catch {
        if (active) setRecordStatuses({});
      }
    };
    if (locations.length || !property.currentProperty.isPortfolio)
      void loadStatuses();
    return () => {
      active = false;
    };
  }, [
    api,
    entity,
    locations,
    property.currentProperty.isPortfolio,
    property.currentPropertyId,
  ]);

  const collectionItems = React.useMemo(() => {
    const source =
      entity === "locations"
        ? property.currentProperty.isPortfolio
          ? locations
          : locations.filter(
              (location) => location.id === property.currentPropertyId,
            )
        : property.currentProperty.isPortfolio
          ? allBuildings
          : allBuildings.filter(
              (building) =>
                (building.location_id ?? building.locationId) ===
                property.currentPropertyId,
            );

    const query = searchFilter.trim().toLowerCase();
    return source.filter((candidate) => {
      if (
        query &&
        !candidate.name.toLowerCase().includes(query) &&
        !(candidate.slug ?? "").toLowerCase().includes(query)
      ) {
        return false;
      }
      const status = recordStatuses[candidate.id] ?? "draft";
      return statusFilter === "all" || status === statusFilter;
    });
  }, [
    entity,
    property.currentProperty.isPortfolio,
    property.currentPropertyId,
    locations,
    allBuildings,
    searchFilter,
    statusFilter,
    recordStatuses,
  ]);

  const openCollectionRecord = (candidate: PropertyOption) => {
    if (entity === "locations") {
      setSelectedLocationId(candidate.id);
      setSelectedBuildingId("");
    } else {
      const locationId =
        candidate.location_id ??
        candidate.locationId ??
        property.currentPropertyId;
      setSelectedLocationId(locationId);
      setSelectedBuildingId(candidate.id);
    }
    setActiveTab("Overview");
    setEditingRecord(true);
  };

  const loadRecord = React.useCallback(async () => {
    const requestId = ++loadSequence.current;
    if (!selectedTargetId || !selectedLocationId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const endpoint =
        "/api/admin/property-editor/" +
        entity +
        "/" +
        encodeURIComponent(selectedTargetId);
      const detail = await api.get<{
        record: PropertyRecord;
        mediaPlacements: MediaPlacement[];
        linkedFeatureItemIds?: string[];
      }>(endpoint);
      if (requestId !== loadSequence.current) return;
      const list = await api.get<{ items: EditorItem[] }>(
        "/api/content/editor/items",
        { location: selectedLocationId },
      );
      if (requestId !== loadSequence.current) return;
      const expectedKind =
        entity === "locations" ? "location_profile" : "building_content";
      const existing =
        (list.items ?? []).find(
          (candidate) =>
            candidate.kind === expectedKind &&
            candidate.slug === selectedTargetId,
        ) ?? null;
      let nextPayload: Record<string, unknown> = detail.record;
      let nextPlacements = Array.isArray(detail.mediaPlacements)
        ? detail.mediaPlacements
        : [];
      let nextItem: EditorItem | null = existing;
      let nextRevisionId: string | null = null;
      if (existing) {
        const editor = await api.get<{
          item: EditorItem;
          preview: Record<string, unknown> | null;
        }>("/api/content/editor/items/" + encodeURIComponent(existing.id));
        if (requestId !== loadSequence.current) return;
        nextItem = editor.item;
        nextRevisionId =
          editor.item.workingRevisionId ?? editor.item.currentRevisionId;
        if (editor.preview)
          nextPayload = { ...detail.record, ...editor.preview };
        const byAsset = new Map(
          nextPlacements.map((placement) => [
            placement.mediaAssetId,
            placement,
          ]),
        );
        const payloadPlacements = Array.isArray(editor.preview?.mediaPlacements)
          ? (editor.preview.mediaPlacements as MediaPlacement[])
          : nextPlacements;
        nextPlacements = payloadPlacements.map((placement) => ({
          ...byAsset.get(placement.mediaAssetId),
          ...placement,
          sourceUrl:
            byAsset.get(placement.mediaAssetId)?.sourceUrl ??
            placement.sourceUrl ??
            null,
          filename:
            byAsset.get(placement.mediaAssetId)?.filename ??
            placement.filename ??
            null,
          sourceAliases:
            byAsset.get(placement.mediaAssetId)?.sourceAliases ?? [],
        }));
      }
      if (requestId !== loadSequence.current) return;
      setPayload(nextPayload);
      setPlacements(nextPlacements);
      setItem(nextItem);
      setRevisionId(nextRevisionId);
      setRecordActive(
        nextPayload.active !== undefined && nextPayload.active !== null
          ? Boolean(Number(nextPayload.active))
          : nextItem?.status !== "archived",
      );
      setDirty(false);
    } catch (cause) {
      if (requestId === loadSequence.current) {
        setError(
          cause instanceof Error
            ? cause.message
            : "Unable to load the selected record.",
        );
      }
    } finally {
      if (requestId === loadSequence.current) setLoading(false);
    }
  }, [api, entity, selectedLocationId, selectedTargetId]);

  React.useEffect(() => {
    const requestId = ++loadSequence.current;
    if (!selectedTargetId || !selectedLocationId) {
      return;
    }
    const run = async () => {
      try {
        const endpoint =
          "/api/admin/property-editor/" +
          entity +
          "/" +
          encodeURIComponent(selectedTargetId);
        const detail = await api.get<{
          record: PropertyRecord;
          mediaPlacements: MediaPlacement[];
          linkedFeatureItemIds?: string[];
        }>(endpoint);
        if (requestId !== loadSequence.current) return;
        const list = await api.get<{ items: EditorItem[] }>(
          "/api/content/editor/items",
          { location: selectedLocationId },
        );
        if (requestId !== loadSequence.current) return;
        const expectedKind =
          entity === "locations" ? "location_profile" : "building_content";
        const existing =
          (list.items ?? []).find(
            (candidate) =>
              candidate.kind === expectedKind &&
              candidate.slug === selectedTargetId,
          ) ?? null;
        let nextPayload: Record<string, unknown> = detail.record;
        let nextPlacements = Array.isArray(detail.mediaPlacements)
          ? detail.mediaPlacements
          : [];
        let nextItem: EditorItem | null = existing;
        let nextRevisionId: string | null = null;
        if (existing) {
          const editor = await api.get<{
            item: EditorItem;
            preview: Record<string, unknown> | null;
          }>("/api/content/editor/items/" + encodeURIComponent(existing.id));
          if (requestId !== loadSequence.current) return;
          nextItem = editor.item;
          nextRevisionId =
            editor.item.workingRevisionId ?? editor.item.currentRevisionId;
          if (editor.preview)
            nextPayload = { ...detail.record, ...editor.preview };
          const byAsset = new Map(
            nextPlacements.map((placement) => [
              placement.mediaAssetId,
              placement,
            ]),
          );
          const payloadPlacements = Array.isArray(
            editor.preview?.mediaPlacements,
          )
            ? (editor.preview.mediaPlacements as MediaPlacement[])
            : nextPlacements;
          nextPlacements = payloadPlacements.map((placement) => ({
            ...byAsset.get(placement.mediaAssetId),
            ...placement,
            sourceUrl:
              byAsset.get(placement.mediaAssetId)?.sourceUrl ??
              placement.sourceUrl ??
              null,
            filename:
              byAsset.get(placement.mediaAssetId)?.filename ??
              placement.filename ??
              null,
            sourceAliases:
              byAsset.get(placement.mediaAssetId)?.sourceAliases ?? [],
          }));
        }
        if (requestId !== loadSequence.current) return;
        setPayload(nextPayload);
        setPlacements(nextPlacements);
        setItem(nextItem);
        setRevisionId(nextRevisionId);
        setRecordActive(
          nextPayload.active !== undefined && nextPayload.active !== null
            ? Boolean(Number(nextPayload.active))
            : nextItem?.status !== "archived",
        );
        setDirty(false);
        setError(null);
      } catch (cause) {
        if (requestId === loadSequence.current) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load the selected record.",
          );
        }
      } finally {
        if (requestId === loadSequence.current) setLoading(false);
      }
    };
    void run();
    return () => {
      loadSequence.current += 1;
    };
  }, [api, entity, selectedLocationId, selectedTargetId]);

  const updateField = (key: string, value: string | number | null) => {
    setPayload((current) => ({ ...current, [key]: value }));
    setDirty(true);
  };

  const updatePlacements = (type: PlacementType, next: MediaPlacement[]) => {
    setPlacements((current) => [
      ...current.filter((placement) => placement.placementType !== type),
      ...next,
    ]);
    setDirty(true);
  };

  const buildPayload = () => {
    const fields = entity === "locations" ? LOCATION_FIELDS : BUILDING_FIELDS;
    const result: Record<string, unknown> = {};
    for (const field of fields) result[field.key] = payload[field.key] ?? null;
    if (entity === "buildings") {
      result.status = "draft";
      if (result.sortOrder === null) delete result.sortOrder;
    }
    result.mediaPlacements = toPayloadMedia(placements);
    return result;
  };

  const resetEditorState = () => {
    setPayload({});
    setPlacements([]);
    setItem(null);
    setRevisionId(null);
    setDirty(false);
    setError(null);
    setMessage(null);
    setActiveTab("Overview");
    setEditingRecord(false);
    if (pageMeta) {
      router.push(`/${entity}`);
    }
  };

  const requestBackToCollection = () => {
    if (saving) return;
    if (dirty) {
      setDiscardDialogOpen(true);
      return;
    }
    resetEditorState();
  };

  const persistDraft = async (): Promise<{
    itemId: string;
    revisionId: string;
  }> => {
    const document = buildPayload();
    if (item) {
      if (!revisionId)
        throw new Error(
          "This editorial item has no working revision and must be repaired before it can be saved.",
        );
      const saved = await api.saveEditorDraft<{
        id: string;
        revisionId: string;
      }>(item.id, { payload: document, expectedRevisionId: revisionId });
      setRevisionId(saved.revisionId);
      setItem({ ...item, workingRevisionId: saved.revisionId });
      setDirty(false);
      return { itemId: item.id, revisionId: saved.revisionId };
    }
    const kind =
      entity === "locations" ? "location_profile" : "building_content";
    const created = await api.createEditorItem<{
      id: string;
      revisionId: string;
    }>({
      kind,
      slug: selectedTargetId,
      locationId: selectedLocationId,
      entityLink:
        entity === "locations"
          ? { locationId: selectedLocationId }
          : { buildingId: selectedBuildingId },
      groupName: entity === "locations" ? "Locations" : "Buildings",
      portalName:
        entity === "locations"
          ? (locations.find((location) => location.id === selectedLocationId)
              ?.name ?? "Location")
          : (buildings.find((building) => building.id === selectedBuildingId)
              ?.name ?? "Building"),
      payload: document,
    });
    const nextItem: EditorItem = {
      id: created.id,
      kind,
      slug: selectedTargetId,
      status: "draft",
      currentRevisionId: null,
      workingRevisionId: created.revisionId,
    };
    setItem(nextItem);
    setRevisionId(created.revisionId);
    setDirty(false);
    return { itemId: created.id, revisionId: created.revisionId };
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      if (!item || dirty || !revisionId) await persistDraft();
      setMessage(
        "Draft saved. Guest-facing content is unchanged until publication.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to save the draft.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      let itemId = item?.id;
      if (!itemId || dirty || !revisionId)
        itemId = (await persistDraft()).itemId;
      if (!itemId) throw new Error("The editorial item could not be created.");
      await api.publishEditorItem(itemId);
      setMessage(
        "Published. The canonical record and guest snapshot have been refreshed.",
      );
      await loadRecord();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to publish the selected record.",
      );
    } finally {
      setSaving(false);
    }
  };

  const entityLabel = entity === "locations" ? "Locations" : "Buildings";
  const entitySingular = entity === "locations" ? "location" : "building";
  const entityDescription =
    entity === "locations"
      ? "Property profiles and canonical location media."
      : "Property-scoped building details and canonical building media.";
  const itemDescription =
    entity === "locations"
      ? "Manage the identity and configuration of this property."
      : "Configure building content, display order and canonical media.";

  const groups =
    entity === "locations"
      ? [
          {
            label: "Overview",
            keys: [
              "fullName",
              "shortName",
              "mewsRoomCategory",
              "timeZone",
              "shortDescription",
              "longDescription",
            ],
          },
          {
            label: "Contact & address",
            keys: [
              "addressLine1",
              "addressLine2",
              "city",
              "state",
              "postalCode",
              "primaryPhone",
              "generalEmail",
              "frontDeskOperationsEmails",
              "reservationsEmail",
              "salesEmail",
              "website",
              "googleMapsUrl",
              "instagram",
              "linkedin",
              "facebook",
              "x",
              "tripadvisorUrl",
              "youtube",
            ],
          },
          { label: "Booking Settings", keys: [] },
          {
            label: "Policies",
            keys: ["privacyPolicy", "termsConditions", "accessibility"],
          },
        ]
      : [
          {
            label: "Overview",
            keys: BUILDING_FIELDS.map((field) => field.key),
          },
        ];
  const activeGroup =
    groups.find((group) => group.label === activeTab) ?? groups[0];
  const locationFieldByKey = React.useMemo(
    () => new Map(LOCATION_FIELDS.map((field) => [field.key, field])),
    [],
  );

  const scopedApi = React.useMemo(
    () => createAdminApi({ locationId: selectedLocationId }),
    [selectedLocationId],
  );
  const hero = placements.filter(
    (placement) => placement.placementType === "hero",
  );
  const gallery = placements.filter(
    (placement) => placement.placementType === "gallery",
  );
  const icons = placements.filter(
    (placement) => placement.placementType === "icon",
  );
  const locationName =
    locations.find((location) => location.id === selectedLocationId)?.name ??
    selectedLocationId;
  const targetName =
    entity === "locations"
      ? locationName
      : (buildings.find((building) => building.id === selectedBuildingId)
          ?.name ?? selectedBuildingId);

  const isPublished =
    item?.status === "published" || Boolean(item?.currentRevisionId);
  const hasDraft = Boolean(item && item.status === "draft");
  const statusLabel = (() => {
    if (dirty && hasDraft) return "Draft pending · Unsaved changes";
    if (dirty)
      return isPublished
        ? "Published · Unsaved changes"
        : "Unpublished · Unsaved changes";
    if (hasDraft && isPublished) return "Published, Draft Pending";
    if (hasDraft) return "Draft pending";
    return isPublished ? "Published" : "Unpublished";
  })();

  const formatCandidateStatus = (status: string | undefined) => {
    if (status === "published") return "Published";
    if (status === "archived") return "Inactive";
    return "Draft pending";
  };

  const handleOpenCandidate = (candidate: PropertyOption) => {
    if (pageMeta) {
      router.push(`/${entity}/${encodeURIComponent(candidate.id)}`);
      return;
    }
    openCollectionRecord(candidate);
  };

  const switcherSource =
    entity === "locations"
      ? locations
      : property.currentProperty.isPortfolio
        ? allBuildings
        : buildings;

  const switcherItems = switcherSource.map((option) => ({
    id: option.id,
    title: option.name,
    subtitle: option.slug ?? undefined,
    active: (recordStatuses[option.id] ?? "draft") !== "archived",
  }));

  const statusFilterConfig = {
    id: `${entity}-status-filter`,
    value: statusFilter,
    onChange: setStatusFilter,
    ariaLabel: "Filter by status",
    placeholder: "All statuses",
    options: [
      { value: "all", label: "All statuses" },
      { value: "published", label: "Published" },
      { value: "draft", label: "Draft pending" },
      { value: "archived", label: "Inactive" },
    ],
  };

  const baseBreadcrumb = pageMeta?.breadcrumb ?? [{ label: entityLabel }];
  const itemBreadcrumb = [
    ...baseBreadcrumb.map((seg) =>
      seg.href === `/${entity}`
        ? { ...seg, onClick: requestBackToCollection }
        : seg,
    ),
    { label: targetName || entitySingular },
  ];

  return (
    <>
      {!editingRecord ? (
        <PageLayout
          breadcrumb={baseBreadcrumb}
          title={pageMeta?.title ?? entityLabel}
          description={pageMeta?.description ?? entityDescription}
          directoryMode={true}
          searchValue={searchFilter}
          onSearchChange={setSearchFilter}
          searchPlaceholder={`Search ${entityLabel.toLowerCase()}...`}
          searchAriaLabel={`Search ${entityLabel.toLowerCase()}`}
          filters={[statusFilterConfig]}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          items={collectionItems}
          keyExtractor={(candidate) => candidate.id}
          gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          emptyState={
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No {entity} match the selected filters.
              </CardContent>
            </Card>
          }
          renderCard={(candidate) => {
            const candidateStatus = formatCandidateStatus(
              recordStatuses[candidate.id],
            );
            const parentLocation =
              entity === "buildings"
                ? locations.find(
                    (loc) =>
                      loc.id ===
                      (candidate.location_id ?? candidate.locationId),
                  )?.name
                : null;
            return (
              <Card className="flex flex-col justify-between transition-colors hover:bg-foreground/[0.03]">
                <CardHeader className="gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">
                      <button
                        type="button"
                        onClick={() => handleOpenCandidate(candidate)}
                        className="cursor-pointer border-0 bg-transparent p-0 text-left font-inherit text-foreground hover:underline focus-visible:outline-none focus-visible:underline"
                      >
                        {candidate.name}
                      </button>
                    </CardTitle>
                    <StatusBadge label={candidateStatus} />
                  </div>
                  <CardDescription className="truncate">
                    {[parentLocation, candidate.slug]
                      .filter(Boolean)
                      .join(" · ") || entityLabel}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-end pt-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label={`Edit ${entitySingular} ${candidate.name}`}
                    onClick={() => handleOpenCandidate(candidate)}
                    className="bg-card hover:bg-foreground/[0.16] hover:text-foreground"
                  >
                    Edit
                  </Button>
                </CardContent>
              </Card>
            );
          }}
          renderListItem={(candidate) => {
            const candidateStatus = formatCandidateStatus(
              recordStatuses[candidate.id],
            );
            const parentLocation =
              entity === "buildings"
                ? (locations.find(
                    (loc) =>
                      loc.id ===
                      (candidate.location_id ?? candidate.locationId),
                  )?.name ?? "—")
                : null;
            return (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm transition-colors hover:bg-foreground/[0.04]">
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => handleOpenCandidate(candidate)}
                    className="cursor-pointer truncate border-0 bg-transparent p-0 text-left font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:underline"
                  >
                    {candidate.name}
                  </button>
                  <p className="truncate text-xs text-muted-foreground">
                    {[parentLocation, candidate.slug]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <StatusBadge label={candidateStatus} />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label={`Edit ${entitySingular} ${candidate.name}`}
                    onClick={() => handleOpenCandidate(candidate)}
                    className="bg-card hover:bg-foreground/[0.16] hover:text-foreground"
                  >
                    Edit
                  </Button>
                </div>
              </div>
            );
          }}
        />
      ) : (
        <PageLayout
          breadcrumb={itemBreadcrumb}
          title={pageMeta?.title ?? entityLabel}
          description={pageMeta?.description ?? entityDescription}
          directoryMode={false}
        >
          <ItemLayout
            title={targetName || entitySingular}
            tooltip={itemDescription}
            showTabs={groups.length > 1}
            tabs={groups.map((group) => ({
              value: group.label,
              label: group.label,
            }))}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            showDropdown={true}
            items={switcherItems}
            selectedItemId={selectedTargetId || null}
            onSelectItem={(nextId) => {
              if (pageMeta) {
                router.push(`/${entity}/${encodeURIComponent(nextId)}`);
                return;
              }
              const option = switcherSource.find((item) => item.id === nextId);
              if (option) openCollectionRecord(option);
            }}
            dropdownLabel={`Switch ${entitySingular}`}
            dropdownPlaceholder={`Select ${entitySingular}`}
            showActiveToggle={true}
            isItemActive={recordActive}
            onItemActiveChange={(checked) => {
              setRecordActive(checked);
              setDirty(true);
            }}
          >
            <div className="flex min-w-0 flex-col gap-6">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}
          {message && (
            <div
              role="status"
              className="rounded-md border border-border bg-muted/30 p-3 text-sm"
            >
              {message}
            </div>
          )}

          {loading ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Loading property record…
              </CardContent>
            </Card>
          ) : !selectedTargetId ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No authorized record is available for this property.
              </CardContent>
            </Card>
          ) : (
            <>
              {entity === "locations" ? (
                <div className="min-w-0">
                  <input
                    ref={logoUploadRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    aria-label="Upload logo"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      const objectUrl = URL.createObjectURL(file);
                      setLocalLogoPreview(objectUrl);
                      setMessage(
                        `Selected local logo preview: ${file.name}. Use Choose existing to persist a Media Library asset.`,
                      );
                      event.target.value = "";
                    }}
                  />
                  <input
                    ref={heroUploadRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    aria-label="Upload hero image"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      const objectUrl = URL.createObjectURL(file);
                      setLocalHeroPreview(objectUrl);
                      setMessage(
                        `Selected local hero image preview: ${file.name}. Use Choose Existing to persist a Media Library asset.`,
                      );
                      event.target.value = "";
                    }}
                  />

                  {activeGroup.label === "Booking Settings" ? (
                    <SiteSettingsPanel api={scopedApi} />
                  ) : activeGroup.label === "Overview" ? (
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
                      {/* Left column: place-body */}
                      <div className="min-w-0 space-y-6">
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
                          <Field
                            definition={{
                              ...locationFieldByKey.get("fullName")!,
                              label: "Property name",
                            }}
                            value={payload.fullName}
                            onChange={(value) => updateField("fullName", value)}
                          />
                          <Field
                            definition={{
                              ...locationFieldByKey.get("shortName")!,
                              label: "Location label",
                            }}
                            value={payload.shortName}
                            onChange={(value) =>
                              updateField("shortName", value)
                            }
                          />
                          <div className="flex flex-col items-start gap-1">
                            <IconAssetField
                              label="Logo"
                              tooltip="Upload or choose a logo"
                              src={
                                localLogoPreview ?? icons[0]?.sourceUrl ?? null
                              }
                              name={`${targetName || "Location"} logo`}
                              previewClassName="h-16 w-16"
                              actionsOrientation="horizontal"
                              className="justify-start"
                              onUpload={() => logoUploadRef.current?.click()}
                              onSelectExisting={() => {
                                const trigger = document.getElementById(
                                  "loc-logo-picker-trigger",
                                );
                                trigger?.click();
                              }}
                              onRemove={() => {
                                setLocalLogoPreview(null);
                                updatePlacements("icon", []);
                              }}
                              removeDisabled={
                                !localLogoPreview && icons.length === 0
                              }
                            />
                            <div className="hidden">
                              <MediaAssetPicker
                                api={api}
                                locationId={selectedLocationId}
                                kind="image"
                                title="Select location logo"
                                onSelect={(asset) => {
                                  setLocalLogoPreview(null);
                                  updatePlacements("icon", [
                                    {
                                      mediaAssetId: asset.id,
                                      placementType: "icon",
                                      displayOrder: 0,
                                      sourceUrl: asset.sourceUrl,
                                      filename: asset.filename,
                                      assetStatus: asset.status,
                                    },
                                  ]);
                                }}
                                trigger={
                                  <button
                                    id="loc-logo-picker-trigger"
                                    type="button"
                                  >
                                    Pick logo
                                  </button>
                                }
                              />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                          <Field
                            definition={
                              locationFieldByKey.get("mewsRoomCategory")!
                            }
                            value={
                              payload.mewsRoomCategory ??
                              payload.mews_room_category
                            }
                            onChange={(value) =>
                              updateField("mewsRoomCategory", value)
                            }
                          />
                          <Field
                            definition={locationFieldByKey.get("timeZone")!}
                            value={
                              payload.timeZone ??
                              payload.time_zone ??
                              "America/New_York"
                            }
                            onChange={(value) => updateField("timeZone", value)}
                          />
                        </div>

                        <div className="space-y-5">
                          <Field
                            definition={{
                              ...locationFieldByKey.get("shortDescription")!,
                              wide: false,
                            }}
                            value={payload.shortDescription}
                            onChange={(value) =>
                              updateField("shortDescription", value)
                            }
                          />
                          <Field
                            definition={{
                              ...locationFieldByKey.get("longDescription")!,
                              wide: false,
                            }}
                            value={payload.longDescription}
                            onChange={(value) =>
                              updateField("longDescription", value)
                            }
                          />
                        </div>
                      </div>

                      {/* Right column: place-hero */}
                      <div className="min-w-0 lg:justify-self-end lg:w-full">
                        <PhotoAssetField
                          label="Hero Image"
                          placeholder="Hero image preview"
                          src={localHeroPreview ?? hero[0]?.sourceUrl ?? null}
                          alt={`${targetName || "Location"} hero image`}
                          onUpload={() => heroUploadRef.current?.click()}
                          onChooseExisting={() => {
                            const trigger = document.getElementById(
                              "loc-hero-picker-trigger",
                            );
                            trigger?.click();
                          }}
                          onRemove={() => {
                            setLocalHeroPreview(null);
                            updatePlacements("hero", []);
                          }}
                          removeDisabled={
                            !localHeroPreview && hero.length === 0
                          }
                        />
                        <div className="hidden">
                          <MediaAssetPicker
                            api={api}
                            locationId={selectedLocationId}
                            kind="image"
                            title="Select location hero image"
                            onSelect={(asset) => {
                              setLocalHeroPreview(null);
                              updatePlacements("hero", [
                                {
                                  mediaAssetId: asset.id,
                                  placementType: "hero",
                                  displayOrder: 0,
                                  sourceUrl: asset.sourceUrl,
                                  filename: asset.filename,
                                  assetStatus: asset.status,
                                },
                              ]);
                            }}
                            trigger={
                              <button
                                id="loc-hero-picker-trigger"
                                type="button"
                              >
                                Pick hero
                              </button>
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ) : activeGroup.label === "Contact & address" ? (
                    <div className="space-y-12" data-location-contact-form>
                      {/* Group 1: Address and phone */}
                      <fieldset
                        className="grid min-w-0 grid-cols-1 gap-6 border-0 p-0 sm:grid-cols-2"
                        aria-label="Address and phone"
                      >
                        <Field
                          definition={{
                            ...locationFieldByKey.get("addressLine1")!,
                            wide: true,
                          }}
                          value={payload.addressLine1}
                          onChange={(value) =>
                            updateField("addressLine1", value)
                          }
                        />
                        <Field
                          definition={{
                            ...locationFieldByKey.get("addressLine2")!,
                            wide: true,
                          }}
                          value={payload.addressLine2}
                          onChange={(value) =>
                            updateField("addressLine2", value)
                          }
                        />
                        <Field
                          definition={locationFieldByKey.get("city")!}
                          value={payload.city}
                          onChange={(value) => updateField("city", value)}
                        />
                        <Field
                          definition={locationFieldByKey.get("state")!}
                          value={payload.state}
                          onChange={(value) => updateField("state", value)}
                        />
                        <Field
                          definition={locationFieldByKey.get("postalCode")!}
                          value={payload.postalCode}
                          onChange={(value) => updateField("postalCode", value)}
                        />
                        <label className="flex min-w-0 flex-col gap-1.5">
                          <span className="text-sm font-medium">Phone</span>
                          <Input
                            className="w-full"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel-national"
                            placeholder="(123) 456-7890"
                            value={formatUsPhone(asText(payload.primaryPhone))}
                            onChange={(event) => {
                              const formatted = formatUsPhone(
                                event.target.value,
                              );
                              updateField("primaryPhone", formatted || null);
                            }}
                          />
                        </label>
                      </fieldset>

                      {/* Group 2: Email and links */}
                      <fieldset
                        className="grid min-w-0 grid-cols-1 gap-6 border-0 p-0 sm:grid-cols-2"
                        aria-label="Email and links"
                      >
                        <Field
                          definition={{
                            ...locationFieldByKey.get("generalEmail")!,
                            label: "Email",
                            wide: true,
                          }}
                          value={payload.generalEmail}
                          onChange={(value) =>
                            updateField("generalEmail", value)
                          }
                        />
                        <Field
                          definition={
                            locationFieldByKey.get("frontDeskOperationsEmails")!
                          }
                          value={payload.frontDeskOperationsEmails}
                          onChange={(value) =>
                            updateField("frontDeskOperationsEmails", value)
                          }
                        />
                        <Field
                          definition={
                            locationFieldByKey.get("reservationsEmail")!
                          }
                          value={payload.reservationsEmail}
                          onChange={(value) =>
                            updateField("reservationsEmail", value)
                          }
                        />
                        <Field
                          definition={locationFieldByKey.get("salesEmail")!}
                          value={payload.salesEmail}
                          onChange={(value) => updateField("salesEmail", value)}
                        />
                        <Field
                          definition={locationFieldByKey.get("website")!}
                          value={payload.website}
                          onChange={(value) => updateField("website", value)}
                        />
                        <Field
                          definition={{
                            ...locationFieldByKey.get("googleMapsUrl")!,
                            wide: true,
                          }}
                          value={payload.googleMapsUrl}
                          onChange={(value) =>
                            updateField("googleMapsUrl", value)
                          }
                        />
                      </fieldset>

                      {/* Group 3: Socials (2-column blueprint grid with 60×60 square placeholder) */}
                      <section
                        aria-labelledby="locationSocialHeading"
                        className="space-y-6"
                      >
                        <h3
                          id="locationSocialHeading"
                          className="text-lg font-medium text-foreground"
                        >
                          Socials
                        </h3>
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                          <SocialChannelField
                            label="Instagram"
                            value={payload.instagram}
                            onChange={(value) =>
                              updateField("instagram", value)
                            }
                          />
                          <SocialChannelField
                            label="LinkedIn"
                            value={payload.linkedin}
                            onChange={(value) => updateField("linkedin", value)}
                          />
                          <SocialChannelField
                            label="Facebook"
                            value={payload.facebook}
                            onChange={(value) => updateField("facebook", value)}
                          />
                          <SocialChannelField
                            label="X"
                            value={payload.x}
                            onChange={(value) => updateField("x", value)}
                          />
                          <SocialChannelField
                            label="Tripadvisor"
                            value={payload.tripadvisorUrl}
                            onChange={(value) =>
                              updateField("tripadvisorUrl", value)
                            }
                          />
                          <SocialChannelField
                            label="YouTube"
                            value={payload.youtube}
                            onChange={(value) => updateField("youtube", value)}
                          />
                        </div>
                      </section>
                    </div>
                  ) : (
                    <LocationPoliciesBlueprintTab
                      api={scopedApi}
                      locationId={selectedLocationId}
                      locationName={targetName || entityLabel}
                      canEdit={property.canEdit ?? true}
                      legalValues={{
                        privacyPolicy: payload.privacyPolicy,
                        termsConditions: payload.termsConditions,
                        accessibility: payload.accessibility,
                      }}
                      onLegalChange={(key, value) => updateField(key, value)}
                    />
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                  <div className="min-w-0">
                    <Card>
                      <CardHeader>
                        <CardTitle>{activeGroup.label}</CardTitle>
                      </CardHeader>
                      <CardContent className="grid gap-4 sm:grid-cols-2">
                        {BUILDING_FIELDS.filter((field) =>
                          activeGroup.keys.includes(field.key),
                        ).map((field) => (
                          <Field
                            key={field.key}
                            definition={field}
                            value={payload[field.key]}
                            onChange={(value) => updateField(field.key, value)}
                          />
                        ))}
                      </CardContent>
                    </Card>
                  </div>
                  <aside
                    aria-label="Property media"
                    className="min-w-0 space-y-4"
                  >
                    <Card>
                      <CardHeader>
                        <CardTitle>Media placements</CardTitle>
                        <CardDescription>
                          Select existing Media Library assets or register their
                          original Webflow URLs. No image bytes are uploaded or
                          rehosted.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <PlacementGroup
                          api={api}
                          locationId={selectedLocationId}
                          placementType="hero"
                          title="Building exterior / hero"
                          placements={hero}
                          maxCount={1}
                          onChange={(next) => updatePlacements("hero", next)}
                        />
                        <PlacementGroup
                          api={api}
                          locationId={selectedLocationId}
                          placementType="gallery"
                          title="Building gallery"
                          placements={gallery}
                          maxCount={50}
                          onChange={(next) => updatePlacements("gallery", next)}
                        />
                        <PlacementGroup
                          api={api}
                          locationId={selectedLocationId}
                          placementType="icon"
                          title="Building icon"
                          placements={icons}
                          maxCount={1}
                          onChange={(next) => updatePlacements("icon", next)}
                        />
                      </CardContent>
                    </Card>
                  </aside>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/40 pt-4">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge label={statusLabel} />
                  <span className="text-xs text-muted-foreground">
                    {placements.length} media placement
                    {placements.length === 1 ? "" : "s"}
                  </span>
                </div>
                <ActionsRowButtonGroup
                  isNew={false}
                  hasDraft={hasDraft}
                  isDirty={dirty}
                  isSaving={saving}
                  isPublishing={saving}
                  onPreview={() => setPreviewOpen(true)}
                  onCancel={() => void loadRecord()}
                  onCancelDraft={() => void loadRecord()}
                  onSaveDraft={() => void handleSave()}
                  onEditDraft={() => void handleSave()}
                  onPublish={() => void handlePublish()}
                  onDelete={() =>
                    setError(
                      `${entityLabel} are managed by the source catalog and cannot be deleted here.`,
                    )
                  }
                />
              </div>
            </>
          )}
            </div>
          </ItemLayout>
        </PageLayout>
      )}

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{targetName || entityLabel}</DialogTitle>
            <DialogDescription>
              Guest-facing snapshot preview ({entitySingular})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <StatusBadge label={statusLabel} />
            </div>
            {asText(payload.subheadline) ? (
              <p className="font-medium text-foreground">
                {asText(payload.subheadline)}
              </p>
            ) : null}
            <p className="text-muted-foreground">
              {asText(payload.shortDescription) ||
                "No short description added yet."}
            </p>
            {asText(payload.longDescription) ? (
              <p className="whitespace-pre-line text-foreground/90">
                {asText(payload.longDescription)}
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              {placements.length} linked media placement
              {placements.length === 1 ? "" : "s"}
              {asText(payload.city) || asText(payload.state)
                ? ` · ${[asText(payload.city), asText(payload.state)].filter(Boolean).join(", ")}`
                : ""}
            </p>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPreviewOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={discardDialogOpen} onOpenChange={setDiscardDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard unsaved changes?</DialogTitle>
            <DialogDescription>
              You have unsaved edits on {targetName || entitySingular}. Leaving
              now will discard them.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDiscardDialogOpen(false)}
            >
              Keep editing
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setDiscardDialogOpen(false);
                resetEditorState();
              }}
            >
              Discard changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
