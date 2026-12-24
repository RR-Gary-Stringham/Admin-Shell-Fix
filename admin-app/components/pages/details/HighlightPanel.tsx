"use client";

import { IconUploadControl } from "@components/pages/content/IconRegistryPanel.tsx";
import { ActionsRowButtonGroup } from "@components/globals/actions-button-group.tsx";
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
import { IconAssetField } from "@components/globals/icon-upload-editor.tsx";
import { Input } from "@components/ui/input.tsx";
import { MultiPropertySelect } from "@components/globals/multi-property-select.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select";
import { NumberStepper } from "@components/globals/number-stepper.tsx";
import { StatusBadge } from "@components/globals/status-badge.tsx";
import { Textarea } from "@components/ui/textarea.tsx";
import { ImageIcon, Search } from "lucide-react";
import * as React from "react";
import { ItemLayout } from "@components/layouts/ItemLayout";
import { PageLayout } from "@components/layouts/PageLayout";
import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { createAdminApi } from "@lib/api.ts";
import { useAdminLocation } from "@lib/property-context.tsx";
import { SmartImage } from "@/components/globals/SmartImage";
import { useRouter } from "next/navigation";

const HIGHLIGHT_CATEGORIES = ["Property"] as const;

interface HighlightRecord {
  id: string;
  name: string;
  fullName?: string | null;
  full_name?: string | null;
  shortName?: string | null;
  short_name?: string | null;
  slug?: string | null;
  categoryId?: string | null;
  category_id?: string | null;
  category?: string | null;
  typeId?: string | null;
  type_id?: string | null;
  type_name?: string | null;
  iconId?: string | null;
  icon_id?: string | null;
  imageName?: string | null;
  image_name?: string | null;
  imagePath?: string | null;
  image_path?: string | null;
  shortDescription?: string | null;
  short_description?: string | null;
  longDescription?: string | null;
  long_description?: string | null;
  benefitHeadline?: string | null;
  benefit_headline?: string | null;
  benefitBody?: string | null;
  benefit_body?: string | null;
  marketingHeadline?: string | null;
  marketing_headline?: string | null;
  marketingSubheadline?: string | null;
  marketing_subheadline?: string | null;
  active?: boolean | number | null;
  sortOrder?: number | null;
  sort_order?: number | null;
  isGlobal?: boolean | number | null;
  is_global?: boolean | number | null;
  location_ids?: string[];
  updated_at?: string | null;
}

interface RefOption {
  id: string;
  name: string;
}

interface IconOption {
  id: string;
  name: string;
  slug?: string | null;
  category?: string | null;
  image_url?: string | null;
}

interface HighlightFormState {
  id: string | null;
  name: string;
  fullName: string;
  shortName: string;
  slug: string;
  categoryId: string;
  typeId: string;
  iconId: string;
  imageName: string;
  imagePath: string;
  shortDescription: string;
  longDescription: string;
  benefitHeadline: string;
  benefitBody: string;
  marketingHeadline: string;
  marketingSubheadline: string;
  active: boolean;
  sortOrder: number;
  isGlobal: boolean;
  locationIds: string[];
}

function asStr(value: unknown): string {
  return value == null ? "" : String(value);
}

function asBool(value: unknown, fallback = true): boolean {
  if (value === undefined || value === null) return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  return value === "1" || value === "true";
}

function recordToForm(record: HighlightRecord): HighlightFormState {
  return {
    id: record.id,
    name: asStr(record.name),
    fullName: asStr(record.fullName ?? record.full_name),
    shortName: asStr(record.shortName ?? record.short_name),
    slug: asStr(record.slug),
    categoryId: asStr(record.categoryId ?? record.category_id),
    typeId: asStr(record.typeId ?? record.type_id) || "feature",
    iconId: asStr(record.iconId ?? record.icon_id),
    imageName: asStr(record.imageName ?? record.image_name),
    imagePath: asStr(record.imagePath ?? record.image_path),
    shortDescription: asStr(
      record.shortDescription ?? record.short_description,
    ),
    longDescription: asStr(record.longDescription ?? record.long_description),
    benefitHeadline: asStr(record.benefitHeadline ?? record.benefit_headline),
    benefitBody: asStr(record.benefitBody ?? record.benefit_body),
    marketingHeadline: asStr(
      record.marketingHeadline ?? record.marketing_headline,
    ),
    marketingSubheadline: asStr(
      record.marketingSubheadline ?? record.marketing_subheadline,
    ),
    active: asBool(record.active, true),
    sortOrder: Number(record.sortOrder ?? record.sort_order ?? 0) || 0,
    isGlobal: asBool(record.isGlobal ?? record.is_global, false),
    locationIds: Array.isArray(record.location_ids)
      ? [...record.location_ids]
      : [],
  };
}

function emptyForm(
  defaultCategoryId: string,
  defaultTypeId: string,
  scopedLocationId: string | null,
): HighlightFormState {
  return {
    id: null,
    name: "",
    fullName: "",
    shortName: "",
    slug: "",
    categoryId: defaultCategoryId,
    typeId: defaultTypeId || "feature",
    iconId: "",
    imageName: "",
    imagePath: "",
    shortDescription: "",
    longDescription: "",
    benefitHeadline: "",
    benefitBody: "",
    marketingHeadline: "",
    marketingSubheadline: "",
    active: true,
    sortOrder: 0,
    isGlobal: !scopedLocationId,
    locationIds: scopedLocationId ? [scopedLocationId] : [],
  };
}

function formsEqual(
  a: HighlightFormState | null,
  b: HighlightFormState | null,
): boolean {
  if (!a || !b) return a === b;
  const locA = [...a.locationIds].sort().join(",");
  const locB = [...b.locationIds].sort().join(",");
  return (
    a.name === b.name &&
    a.fullName === b.fullName &&
    a.shortName === b.shortName &&
    a.slug === b.slug &&
    a.categoryId === b.categoryId &&
    a.typeId === b.typeId &&
    a.iconId === b.iconId &&
    a.imageName === b.imageName &&
    a.imagePath === b.imagePath &&
    a.shortDescription === b.shortDescription &&
    a.longDescription === b.longDescription &&
    a.benefitHeadline === b.benefitHeadline &&
    a.benefitBody === b.benefitBody &&
    a.marketingHeadline === b.marketingHeadline &&
    a.marketingSubheadline === b.marketingSubheadline &&
    a.active === b.active &&
    a.sortOrder === b.sortOrder &&
    a.isGlobal === b.isGlobal &&
    locA === locB
  );
}

function HighlightIconThumb({
  iconId,
  name,
  className = "h-8 w-8",
}: {
  iconId?: string | null;
  name: string;
  className?: string;
}) {
  const [failedIconId, setFailedIconId] = React.useState<string | null>(null);
  const failed = Boolean(iconId && failedIconId === iconId);

  if (!iconId || failed) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-muted/40 text-muted-foreground ${className}`}
      >
        <ImageIcon className="h-4 w-4" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-border/60 bg-card p-1 ${className}`}
    >
      <SmartImage
        src={`/api/icons/${encodeURIComponent(iconId)}.svg`}
        alt={`${name} icon`}
        className="h-full w-full object-contain"
        onError={() => setFailedIconId(iconId)}
      />
    </span>
  );
}

export function HighlightPanel({
  pageMeta,
  initialItemId,
}: {
  pageMeta?: SectionPageMeta;
  initialItemId?: string;
} = {}) {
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

  const [items, setItems] = React.useState<HighlightRecord[]>([]);
  const [categories, setCategories] = React.useState<RefOption[]>([]);
  const [types, setTypes] = React.useState<RefOption[]>([]);
  const [locations, setLocations] = React.useState<RefOption[]>([]);
  const [icons, setIcons] = React.useState<IconOption[]>([]);

  const [searchFilter, setSearchFilter] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [viewMode, setViewMode] = React.useState<"cards" | "list">("cards");

  const [editing, setEditing] = React.useState(false);
  const [isNew, setIsNew] = React.useState(false);
  const [hasDraft, setHasDraft] = React.useState(false);
  const [form, setForm] = React.useState<HighlightFormState | null>(null);
  const [baseline, setBaseline] = React.useState<HighlightFormState | null>(
    null,
  );

  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [discardOpen, setDiscardOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [iconPickerOpen, setIconPickerOpen] = React.useState(false);
  const [iconUploadOpen, setIconUploadOpen] = React.useState(false);
  const [iconSearch, setIconSearch] = React.useState("");
  const [iconCategoryFilter, setIconCategoryFilter] = React.useState("all");

  const allowedCategories = React.useMemo(() => {
    const scopeSet = new Set(HIGHLIGHT_CATEGORIES.map((c) => c.toLowerCase()));
    const matched = categories.filter((c) =>
      scopeSet.has(c.name.trim().toLowerCase()),
    );
    if (matched.length > 0) return matched;
    return HIGHLIGHT_CATEGORIES.map((name) => ({
      id: name.toLowerCase(),
      name,
    }));
  }, [categories]);

  const categoryNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) map.set(c.id, c.name);
    for (const c of allowedCategories)
      if (!map.has(c.id)) map.set(c.id, c.name);
    return map;
  }, [categories, allowedCategories]);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [amenitiesList, refsRes, iconsRes] = await Promise.all([
        api.getAdminAmenities<HighlightRecord>(),
        api
          .get<{
            domains?: {
              amenity_feature_categories?: RefOption[];
              amenity_feature_types?: RefOption[];
              locations?: RefOption[];
            };
          }>("/api/admin/references")
          .catch(() => null),
        api.get<{ items?: IconOption[] }>("/api/admin/icons").catch(() => null),
      ]);
      setItems(Array.isArray(amenitiesList) ? amenitiesList : []);
      setCategories(refsRes?.domains?.amenity_feature_categories ?? []);
      setTypes(refsRes?.domains?.amenity_feature_types ?? []);
      setLocations(refsRes?.domains?.locations ?? []);
      setIcons(iconsRes?.items ?? []);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to load highlights.",
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  React.useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [amenitiesList, refsRes, iconsRes] = await Promise.all([
          api.getAdminAmenities<HighlightRecord>(),
          api
            .get<{
              domains?: {
                amenity_feature_categories?: RefOption[];
                amenity_feature_types?: RefOption[];
                locations?: RefOption[];
              };
            }>("/api/admin/references")
            .catch(() => null),
          api
            .get<{ items?: IconOption[] }>("/api/admin/icons")
            .catch(() => null),
        ]);
        if (!cancelled) {
          setItems(Array.isArray(amenitiesList) ? amenitiesList : []);
          setCategories(refsRes?.domains?.amenity_feature_categories ?? []);
          setTypes(refsRes?.domains?.amenity_feature_types ?? []);
          setLocations(refsRes?.domains?.locations ?? []);
          setIcons(iconsRes?.items ?? []);
          setError(null);
        }
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load highlights.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [api]);

  const isInHighlightScope = React.useCallback(
    (record: HighlightRecord) => {
      const scopeSet = new Set(
        HIGHLIGHT_CATEGORIES.map((c) => c.toLowerCase()),
      );
      const catLabel = (
        record.category ??
        categoryNameById.get(asStr(record.categoryId ?? record.category_id)) ??
        asStr(record.categoryId ?? record.category_id)
      )
        .trim()
        .toLowerCase();
      if (!catLabel) return false;
      return scopeSet.has(catLabel);
    },
    [categoryNameById],
  );

  const scopedHighlights = React.useMemo(() => {
    return items.filter((record) => {
      if (!isInHighlightScope(record)) return false;
      if (!property.currentProperty.isPortfolio) {
        const isGlobal = asBool(record.isGlobal ?? record.is_global, false);
        const locs = record.location_ids ?? [];
        if (!isGlobal && !locs.includes(property.currentPropertyId)) {
          return false;
        }
      }
      return true;
    });
  }, [
    items,
    isInHighlightScope,
    property.currentProperty.isPortfolio,
    property.currentPropertyId,
  ]);

  const filteredHighlights = React.useMemo(() => {
    const query = searchFilter.trim().toLowerCase();
    return scopedHighlights.filter((record) => {
      const catName = (
        record.category ??
        categoryNameById.get(asStr(record.categoryId ?? record.category_id)) ??
        asStr(record.categoryId ?? record.category_id)
      ).trim();
      if (
        categoryFilter !== "all" &&
        catName.toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      const isActive = asBool(record.active, true);
      if (statusFilter === "published" && !isActive) return false;
      if (statusFilter === "inactive" && isActive) return false;
      if (query) {
        const haystack = [
          record.name,
          record.fullName ?? record.full_name,
          record.shortName ?? record.short_name,
          record.slug,
          catName,
          record.shortDescription ?? record.short_description,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [
    scopedHighlights,
    categoryFilter,
    statusFilter,
    searchFilter,
    categoryNameById,
  ]);

  const dirty = React.useMemo(
    () => !formsEqual(form, baseline),
    [form, baseline],
  );

  const hydratedItemIdRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!initialItemId) {
      hydratedItemIdRef.current = null;
      return;
    }
    if (loading) return;
    if (hydratedItemIdRef.current === initialItemId) return;
    if (initialItemId === "new") {
      hydratedItemIdRef.current = "new";
      const defaultCat = allowedCategories[0]?.id ?? "";
      const defaultType = types[0]?.id ?? "feature";
      const scopedLoc = property.currentProperty.isPortfolio
        ? null
        : property.currentPropertyId;
      const blank = emptyForm(defaultCat, defaultType, scopedLoc);
      setForm(blank);
      setBaseline(blank);
      setIsNew(true);
      setHasDraft(false);
      setEditing(true);
      setError(null);
      setMessage(null);
      return;
    }
    const match = items.find((record) => record.id === initialItemId);
    hydratedItemIdRef.current = initialItemId;
    if (match) {
      const mapped = recordToForm(match);
      setForm(mapped);
      setBaseline(mapped);
      setIsNew(false);
      setHasDraft(false);
      setEditing(true);
      setError(null);
      setMessage(null);
    } else {
      setForm(null);
      setBaseline(null);
      setIsNew(false);
      setEditing(true);
      setError("Highlight not found.");
    }
  }, [
    initialItemId,
    loading,
    items,
    allowedCategories,
    types,
    property.currentProperty.isPortfolio,
    property.currentPropertyId,
  ]);

  const openHighlight = (record: HighlightRecord) => {
    if (pageMeta) {
      router.push(`/highlights/${encodeURIComponent(record.id)}`);
      return;
    }
    const mapped = recordToForm(record);
    setForm(mapped);
    setBaseline(mapped);
    setIsNew(false);
    setHasDraft(false);
    setEditing(true);
    setError(null);
    setMessage(null);
  };

  const startNewHighlight = () => {
    if (pageMeta) {
      router.push("/highlights/new");
      return;
    }
    const defaultCat = allowedCategories[0]?.id ?? "";
    const defaultType = types[0]?.id ?? "feature";
    const scopedLoc = property.currentProperty.isPortfolio
      ? null
      : property.currentPropertyId;
    const blank = emptyForm(defaultCat, defaultType, scopedLoc);
    setForm(blank);
    setBaseline(blank);
    setIsNew(true);
    setHasDraft(false);
    setEditing(true);
    setError(null);
    setMessage(null);
  };

  const exitEditor = () => {
    setEditing(false);
    setIsNew(false);
    setHasDraft(false);
    setForm(null);
    setBaseline(null);
    setError(null);
    setMessage(null);
    if (pageMeta) {
      router.push("/highlights");
    }
  };

  const requestBackToList = () => {
    if (saving || deleting) return;
    if (dirty) {
      setDiscardOpen(true);
      return;
    }
    exitEditor();
  };

  const updateField = <K extends keyof HighlightFormState>(
    key: K,
    value: HighlightFormState[K],
  ) => {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  };

  const buildApiPayload = (
    state: HighlightFormState,
    overrideActive?: boolean,
  ) => ({
    name: state.name.trim(),
    fullName: state.fullName.trim() || state.name.trim(),
    shortName: state.shortName.trim() || state.name.trim(),
    slug: state.slug.trim() || undefined,
    categoryId: state.categoryId || null,
    typeId: state.typeId || "feature",
    iconId: state.iconId || null,
    imageName: state.imageName.trim() || null,
    imagePath: state.imagePath.trim() || null,
    shortDescription: state.shortDescription.trim() || null,
    longDescription: state.longDescription.trim() || null,
    benefitHeadline: state.benefitHeadline.trim() || null,
    benefitBody: state.benefitBody.trim() || null,
    marketingHeadline: state.marketingHeadline.trim() || null,
    marketingSubheadline: state.marketingSubheadline.trim() || null,
    active: overrideActive !== undefined ? overrideActive : state.active,
    sortOrder: Number.isFinite(state.sortOrder) ? state.sortOrder : 0,
    isGlobal: state.isGlobal,
    locationIds: state.isGlobal ? [] : state.locationIds,
  });

  const persistHighlight = async (mode: "draft" | "publish") => {
    if (!form) return;
    if (!form.name.trim()) {
      setError("Internal name is required before saving.");
      return;
    }
    if (
      !allowedCategories.some((category) => category.id === form.categoryId)
    ) {
      setError("Highlights require the Property category.");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const targetActive =
        mode === "publish" ? true : isNew ? false : form.active;
      const payload = buildApiPayload(form, targetActive);
      let savedRecord: HighlightRecord;

      if (isNew || !form.id) {
        savedRecord = await api.post<HighlightRecord>(
          "/api/admin/amenities-features",
          payload,
        );
      } else {
        savedRecord = await api.patch<HighlightRecord>(
          `/api/admin/amenities-features/${encodeURIComponent(form.id)}`,
          payload,
        );
      }

      const nextForm: HighlightFormState = {
        ...form,
        id: savedRecord?.id ?? form.id,
        slug: asStr(savedRecord?.slug) || form.slug,
        active: targetActive,
      };
      setForm(nextForm);
      setBaseline(nextForm);
      setIsNew(false);
      setHasDraft(mode === "draft");
      setMessage(
        mode === "publish"
          ? "Highlight published live."
          : "Draft saved. Click Publish changes when ready to go live.",
      );
      await loadData();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to save highlight.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!form?.id) {
      setDeleteOpen(false);
      exitEditor();
      return;
    }
    setDeleting(true);
    setError(null);
    setMessage(null);
    try {
      await api.delete(
        `/api/admin/amenities-features/${encodeURIComponent(form.id)}`,
      );
      setDeleteOpen(false);
      exitEditor();
      await loadData();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to delete highlight.",
      );
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const handleCancelEdit = () => {
    if (isNew) {
      exitEditor();
      return;
    }
    if (baseline) {
      setForm(baseline);
      setError(null);
      setMessage(null);
    }
  };

  const handleCancelDraft = () => {
    if (isNew) {
      setDiscardOpen(true);
      return;
    }
    setHasDraft(false);
    if (baseline) setForm(baseline);
    setMessage("Draft state cleared.");
  };

  const iconCategories = React.useMemo(() => {
    return [
      ...new Set(
        icons.map((i) => i.category).filter((c): c is string => Boolean(c)),
      ),
    ];
  }, [icons]);

  const filteredIcons = React.useMemo(() => {
    const q = iconSearch.trim().toLowerCase();
    return icons.filter((icon) => {
      if (iconCategoryFilter !== "all" && icon.category !== iconCategoryFilter)
        return false;
      if (!q) return true;
      return [icon.name, icon.slug, icon.category]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [icons, iconSearch, iconCategoryFilter]);

  const statusLabel = (() => {
    if (!form) return "Unpublished";
    if (isNew)
      return dirty ? "Draft pending · Unsaved changes" : "Draft pending";
    if (hasDraft && dirty) return "Draft pending · Unsaved changes";
    if (hasDraft)
      return form.active ? "Published, Draft Pending" : "Draft pending";
    if (dirty)
      return form.active
        ? "Published · Unsaved changes"
        : "Unpublished · Unsaved changes";
    return form.active ? "Published" : "Unpublished";
  })();

  const formatScopeSummary = (record: HighlightRecord) => {
    if (asBool(record.isGlobal ?? record.is_global, false)) return "Global";
    const locIds = record.location_ids ?? [];
    if (locIds.length === 0) return "Unassigned";
    if (locIds.length === 1) {
      return locations.find((l) => l.id === locIds[0])?.name ?? "1 location";
    }
    return `${locIds.length} locations`;
  };

  const formatCategory = (record: HighlightRecord) =>
    record.category ??
    categoryNameById.get(asStr(record.categoryId ?? record.category_id)) ??
    "—";

  const statusFilterConfig = {
    id: "highlights-status-filter",
    value: statusFilter,
    onChange: setStatusFilter,
    ariaLabel: "Filter highlights by status",
    placeholder: "All statuses",
    options: [
      { value: "all", label: "All statuses" },
      { value: "active", label: "Published" },
      { value: "inactive", label: "Unpublished" },
    ],
  };

  const isItemView = Boolean(initialItemId) || (editing && Boolean(form));
  const baseBreadcrumb = pageMeta?.breadcrumb ?? [{ label: "Highlights" }];
  const currentHighlightTitle =
    isNew || initialItemId === "new"
      ? "New Highlight"
      : form?.name || (loading ? "Loading highlight…" : "Highlight");
  const itemBreadcrumb = [
    ...baseBreadcrumb.map((seg) =>
      seg.href === "/highlights" ? { ...seg, onClick: requestBackToList } : seg,
    ),
    { label: currentHighlightTitle },
  ];

  const switcherItems = scopedHighlights.map((record) => ({
    id: record.id,
    title: record.name,
    subtitle: `${formatCategory(record)} · ${formatScopeSummary(record)}`,
    active: asBool(record.active, true),
  }));

  return (
    <>
      {!isItemView ? (
        <PageLayout
          breadcrumb={baseBreadcrumb}
          title={pageMeta?.title ?? "Highlights"}
          description={
            pageMeta?.description ??
            "Manage property-level highlights, icons, and guest-facing descriptions."
          }
          directoryMode={true}
          searchValue={searchFilter}
          onSearchChange={setSearchFilter}
          searchPlaceholder="Search highlights..."
          searchAriaLabel="Search highlights"
          filters={[statusFilterConfig]}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          primaryActionLabel="New Highlight"
          onPrimaryAction={startNewHighlight}
          items={filteredHighlights}
          keyExtractor={(record) => record.id}
          gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          emptyState={
            <div className="space-y-4">
              {error ? (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
                >
                  {error}
                </div>
              ) : null}
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  {loading
                    ? "Loading highlights…"
                    : "No highlights match the selected filters."}
                </CardContent>
              </Card>
            </div>
          }
          renderCard={(record) => {
            const isActive = asBool(record.active, true);
            const categoryLabel = formatCategory(record);
            const scopeLabel = formatScopeSummary(record);
            return (
              <Card className="flex flex-col justify-between transition-colors hover:bg-foreground/3">
                <CardHeader className="gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <HighlightIconThumb
                        iconId={record.iconId ?? record.icon_id}
                        name={record.name}
                      />
                      <CardTitle className="truncate text-base">
                        <button
                          type="button"
                          onClick={() => openHighlight(record)}
                          className="cursor-pointer truncate border-0 bg-transparent p-0 text-left font-inherit text-foreground hover:underline focus-visible:outline-none focus-visible:underline"
                        >
                          {record.name}
                        </button>
                      </CardTitle>
                    </div>
                    <StatusBadge
                      label={isActive ? "Published" : "Unpublished"}
                    />
                  </div>
                  <CardDescription>
                    {categoryLabel} · {scopeLabel}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-end justify-between gap-3 pt-0">
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {asStr(
                      record.shortDescription ?? record.short_description,
                    ) || "No short description yet."}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label={`Edit highlight ${record.name}`}
                    onClick={() => openHighlight(record)}
                    className="shrink-0 bg-card hover:bg-foreground/[0.16] hover:text-foreground"
                  >
                    Edit
                  </Button>
                </CardContent>
              </Card>
            );
          }}
          renderListItem={(record) => {
            const isActive = asBool(record.active, true);
            return (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm transition-colors hover:bg-foreground/6">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <HighlightIconThumb
                    iconId={record.iconId ?? record.icon_id}
                    name={record.name}
                  />
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => openHighlight(record)}
                      className="cursor-pointer truncate border-0 bg-transparent p-0 text-left font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:underline"
                    >
                      {record.name}
                    </button>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatCategory(record)} · {formatScopeSummary(record)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <StatusBadge label={isActive ? "Published" : "Unpublished"} />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label={`Edit highlight ${record.name}`}
                    onClick={() => openHighlight(record)}
                    className="bg-card hover:bg-foreground/6 hover:text-foreground"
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
          title={pageMeta?.title ?? "Highlights"}
          description={
            pageMeta?.description ??
            "Manage property-level highlights, icons, and guest-facing descriptions."
          }
          directoryMode={false}
        >
          <ItemLayout
            title={
              isNew || initialItemId === "new"
                ? "New Highlight"
                : form?.name ||
                  (loading ? "Loading highlight…" : "Untitled Highlight")
            }
            tooltip={
              form
                ? `${categoryNameById.get(form.categoryId) ?? "Highlight"} · ${statusLabel}`
                : "Configure highlight details and property visibility."
            }
            showTabs={false}
            showDropdown={true}
            items={switcherItems}
            selectedItemId={isNew ? null : (form?.id ?? null)}
            onSelectItem={(id) => {
              if (pageMeta) {
                router.push(`/highlights/${encodeURIComponent(id)}`);
                return;
              }
              const match = scopedHighlights.find((record) => record.id === id);
              if (match) openHighlight(match);
            }}
            onNewItem={startNewHighlight}
            newItemLabel="New highlight"
            dropdownLabel="Switch highlight"
            dropdownPlaceholder="Select highlight"
            showActiveToggle={Boolean(form)}
            isItemActive={form?.active ?? false}
            onItemActiveChange={(checked) => updateField("active", checked)}
          >
            <div className="flex min-w-0 flex-col gap-6">
              {error ? (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
                >
                  {error}
                </div>
              ) : null}
              {message ? (
                <div
                  role="status"
                  className="rounded-md border border-border bg-muted/30 p-3 text-sm"
                >
                  {message}
                </div>
              ) : null}
              {!form ? (
                <Card>
                  <CardContent className="flex flex-col items-center gap-4 py-10 text-center text-sm text-muted-foreground">
                    <span>
                      {loading ? "Loading highlight…" : "Highlight not found."}
                    </span>
                    {!loading ? (
                      <Button variant="outline" onClick={exitEditor}>
                        Back to highlights
                      </Button>
                    ) : null}
                  </CardContent>
                </Card>
              ) : (
                <>

          <div className="flex min-w-0 flex-col gap-5">
            {/* Group 1: Identity & Icon Row */}
            <Card>
              <CardContent className="pt-(--ap-card-padding,1.5rem)">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-end">
                  <div className="flex min-w-0 flex-col gap-5">
                    <label className="grid gap-1.5 text-sm">
                      <span className="font-medium text-foreground">
                        Internal name
                      </span>
                      <Input
                        value={form.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        placeholder="e.g., Wood-Fired Sauna"
                        required
                      />
                    </label>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <label className="grid min-w-0 gap-1.5 text-sm">
                        <span className="font-medium text-foreground">
                          Category
                        </span>
                        <Select
                          value={form.categoryId}
                          onValueChange={(value) =>
                            updateField("categoryId", value ?? "")
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select category..." />
                          </SelectTrigger>
                          <SelectContent>
                            {allowedCategories.map((cat) => (
                              <SelectItem key={cat.id} value={cat.id}>
                                {cat.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </label>

                      <label className="grid min-w-0 gap-1.5 text-sm">
                        <span className="font-medium text-foreground">
                          Feature type
                        </span>
                        <Select
                          value={form.typeId}
                          onValueChange={(value) =>
                            updateField("typeId", value ?? "")
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select feature type..." />
                          </SelectTrigger>
                          <SelectContent>
                            {types.length > 0 ? (
                              types.map((t) => (
                                <SelectItem key={t.id} value={t.id}>
                                  {t.name}
                                </SelectItem>
                              ))
                            ) : (
                              <SelectItem value={form.typeId || "feature"}>
                                {form.typeId || "Feature"}
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:items-end">
                    <div className="flex flex-col items-center justify-center gap-1.5 text-center sm:self-center">
                      <span
                        id="highlight-display-order-label"
                        className="text-sm font-medium text-foreground"
                      >
                        Display Order
                      </span>
                      <NumberStepper
                        value={form.sortOrder}
                        onChange={(next) => updateField("sortOrder", next)}
                        min={0}
                        aria-labelledby="highlight-display-order-label"
                      />
                    </div>

                    <IconAssetField
                      className="sm:self-center"
                      label="Icon asset"
                      tooltip={
                        form.iconId
                          ? `Linked icon: ${icons.find((i) => i.id === form.iconId)?.name ?? form.iconId}. Upload an SVG or choose an existing icon from the registry.`
                          : "Upload an SVG or choose an existing icon from the registry."
                      }
                      iconId={form.iconId || null}
                      name={form.name || "Highlight"}
                      onUpload={() => setIconUploadOpen(true)}
                      onSelectExisting={() => setIconPickerOpen(true)}
                      onRemove={() => {
                        updateField("iconId", "");
                        updateField("imageName", "");
                        updateField("imagePath", "");
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Group 2: Global / property scope */}
            <Card>
              <CardContent className="pt-(--ap-card-padding,1.5rem)">
                <MultiPropertySelect
                  options={locations.map((loc) => ({
                    id: loc.id,
                    label: loc.name,
                  }))}
                  isGlobal={form.isGlobal}
                  onGlobalChange={(checked) => updateField("isGlobal", checked)}
                  selectedIds={form.locationIds}
                  onSelectedIdsChange={(ids) => updateField("locationIds", ids)}
                  globalLabel="Global"
                  aria-label="Highlight properties"
                />
              </CardContent>
            </Card>

            {/* Group 3: Display names, descriptions & display order */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Display names &amp; descriptions
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm">
                    <span className="font-medium text-foreground">
                      Short name
                    </span>
                    <Input
                      value={form.shortName}
                      onChange={(e) => updateField("shortName", e.target.value)}
                      placeholder="Compact guest-facing label"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm">
                    <span className="font-medium text-foreground">
                      Full name
                    </span>
                    <Input
                      value={form.fullName}
                      onChange={(e) => updateField("fullName", e.target.value)}
                      placeholder="Full display title"
                    />
                  </label>
                </div>

                <label className="grid gap-1.5 text-sm">
                  <span className="font-medium text-foreground">
                    Short description · Guest feature panel
                  </span>
                  <Textarea
                    rows={2}
                    value={form.shortDescription}
                    onChange={(e) =>
                      updateField("shortDescription", e.target.value)
                    }
                    placeholder="Brief highlight description shown in cards and quick panels."
                  />
                </label>

                <label className="grid gap-1.5 text-sm">
                  <span className="font-medium text-foreground">
                    Long description · Detailed highlight content
                  </span>
                  <Textarea
                    rows={4}
                    value={form.longDescription}
                    onChange={(e) =>
                      updateField("longDescription", e.target.value)
                    }
                    placeholder="Detailed guest-facing editorial copy."
                  />
                </label>
              </CardContent>
            </Card>

            {/* Group 4: Headlines & benefit copy */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Headlines &amp; benefit copy
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <label className="grid gap-1.5 text-sm">
                  <span className="font-medium text-foreground">
                    Benefit headline
                  </span>
                  <Input
                    value={form.benefitHeadline}
                    onChange={(e) =>
                      updateField("benefitHeadline", e.target.value)
                    }
                    placeholder="Short editorial headline for the benefit block"
                  />
                </label>

                <label className="grid gap-1.5 text-sm">
                  <span className="font-medium text-foreground">
                    Benefit body
                  </span>
                  <Textarea
                    rows={3}
                    value={form.benefitBody}
                    onChange={(e) => updateField("benefitBody", e.target.value)}
                    placeholder="Supporting narrative copy for the benefit block."
                  />
                </label>
              </CardContent>
            </Card>
          </div>

          {/* Footer Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/40 pt-4">
            <StatusBadge label={statusLabel} />
            <ActionsRowButtonGroup
              isNew={isNew}
              hasDraft={hasDraft}
              isDirty={dirty}
              isSaving={saving}
              isPublishing={saving}
              isDeleting={deleting}
              onPreview={() => setPreviewOpen(true)}
              onCancel={handleCancelEdit}
              onCancelDraft={handleCancelDraft}
              onSaveDraft={() => void persistHighlight("draft")}
              onEditDraft={() => void persistHighlight("draft")}
              onPublish={() => void persistHighlight("publish")}
              onDelete={() => setDeleteOpen(true)}
            />
          </div>
                </>
              )}
            </div>
          </ItemLayout>
        </PageLayout>
      )}

      {/* Icon Registry Picker Dialog */}
      <Dialog open={iconPickerOpen} onOpenChange={setIconPickerOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Select icon from registry</DialogTitle>
            <DialogDescription>
              Choose a validated SVG icon from D1 to represent this highlight.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[180px] flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={iconSearch}
                onChange={(e) => setIconSearch(e.target.value)}
                placeholder="Search icons..."
                className="pl-8"
              />
            </div>
            {iconCategories.length > 0 ? (
              <Select
                value={iconCategoryFilter}
                onValueChange={(value) =>
                  setIconCategoryFilter(value ?? "all")
                }
              >
                <SelectTrigger
                  aria-label="Filter icons by category"
                  className="w-auto min-w-36"
                >
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {iconCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
          </div>
          <div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
            {filteredIcons.map((icon) => {
              const selected = form?.iconId === icon.id;
              return (
                <button
                  key={icon.id}
                  type="button"
                  onClick={() => {
                    updateField("iconId", icon.id);
                    if (icon.slug) updateField("imageName", `${icon.slug}.svg`);
                    setIconPickerOpen(false);
                  }}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-md border p-2.5 text-left text-xs transition-colors hover:bg-foreground/6] ${
                    selected
                      ? "border-foreground bg-foreground/6"
                      : "border-border bg-card"
                  }`}
                >
                  <HighlightIconThumb
                    iconId={icon.id}
                    name={icon.name}
                    className="h-8 w-8"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {icon.name}
                    </p>
                    {icon.category ? (
                      <p className="truncate text-muted-foreground">
                        {icon.category}
                      </p>
                    ) : null}
                  </div>
                </button>
              );
            })}
            {filteredIcons.length === 0 ? (
              <p className="col-span-full py-6 text-center text-sm text-muted-foreground">
                No icons match your search.
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIconPickerOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Icon Upload Dialog */}
      <Dialog open={iconUploadOpen} onOpenChange={setIconUploadOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload icon</DialogTitle>
            <DialogDescription>
              Upload a validated SVG to the icon registry, then select it for
              this highlight.
            </DialogDescription>
          </DialogHeader>
          <IconUploadControl
            api={api}
            onSaved={() => {
              void loadData();
              setIconUploadOpen(false);
              setIconPickerOpen(true);
            }}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIconUploadOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Guest Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {form?.fullName || form?.name || "Highlight preview"}
            </DialogTitle>
            <DialogDescription>
              Guest-facing feature highlight preview
            </DialogDescription>
          </DialogHeader>
          {form ? (
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-3">
                <HighlightIconThumb
                  iconId={form.iconId || null}
                  name={form.name || "Highlight"}
                  className="h-14 w-14"
                />
                <div className="space-y-1">
                  <StatusBadge label={statusLabel} />
                  <p className="text-xs text-muted-foreground">
                    {categoryNameById.get(form.categoryId) ?? "Highlight"}
                    {form.shortName ? ` · ${form.shortName}` : ""}
                  </p>
                </div>
              </div>
              {form.benefitHeadline ? (
                <p className="text-base font-semibold text-foreground">
                  {form.benefitHeadline}
                </p>
              ) : null}
              <p className="text-muted-foreground">
                {form.shortDescription || "No short description added yet."}
              </p>
              {form.longDescription ? (
                <p className="whitespace-pre-line text-foreground/90">
                  {form.longDescription}
                </p>
              ) : null}
              {form.benefitBody ? (
                <p className="border-t border-border/40 pt-3 text-xs text-muted-foreground">
                  {form.benefitBody}
                </p>
              ) : null}
            </div>
          ) : null}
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

      {/* Discard Changes Dialog */}
      <Dialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard unsaved changes?</DialogTitle>
            <DialogDescription>
              You have unsaved edits on {form?.name || "this highlight"}.
              Leaving now will discard them.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDiscardOpen(false)}
            >
              Keep editing
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setDiscardOpen(false);
                exitEditor();
              }}
            >
              Discard changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete highlight?</DialogTitle>
            <DialogDescription>
              Permanently remove &ldquo;{form?.name || "this highlight"}&rdquo;
              and its property links.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={deleting}
              onClick={() => void handleDelete()}
            >
              Delete highlight
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
