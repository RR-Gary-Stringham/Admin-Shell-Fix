"use client";

import { type AdminApi, createAdminApi } from "@lib/api";
import { ErrorPanel } from "@components/ui/panel-states";
import { useAdminResource } from "@lib/use-admin-resource";
import {
  type AmenityCreateForm,
  RoomAmenitiesPanel,
  type RoomAmenitiesPanelCollectionScope,
} from "@components/pages/rooms/RoomTypeAmenityPanel";
import { Button } from "@components/ui/button";
import { Card, CardContent } from "@components/ui/card";
import { ItemLayout } from "@components/layouts/ItemLayout";
import { PageLayout } from "@components/layouts/PageLayout";
import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SmartImage } from "@/components/globals/SmartImage";

interface BenefitCatalogItem {
  id: string;
  name: string;
  shortName?: string | null;
  shortDescription?: string | null;
  short_description?: string | null;
  categoryId?: string | null;
  category_id?: string | null;
  typeId?: string | null;
  type_id?: string | null;
  typeName?: string | null;
  type_name?: string | null;
  iconId?: string | null;
  icon_id?: string | null;
  active?: boolean;
}

const BENEFITS_TITLE = "The Benefits";
const BENEFITS_DESCRIPTION =
  "Showcase what comes with the stay. Manage amenities, comforts, conveniences and distinctive perks, and connect them to the accommodations where guests can enjoy them.";

function isBenefitActive(item: BenefitCatalogItem): boolean {
  return item.active !== false;
}

function getBenefitIconId(item: BenefitCatalogItem): string | null {
  const value = item.iconId ?? item.icon_id;
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function getBenefitCategory(item: BenefitCatalogItem): string | null {
  const value = item.categoryId ?? item.category_id;
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function getBenefitTypeLabel(item: BenefitCatalogItem): string {
  const value = item.typeName ?? item.type_name ?? item.typeId ?? item.type_id;
  return typeof value === "string" && value.trim() ? value.trim() : "—";
}

function BenefitIconBox({
  iconId,
  name,
  compact = false,
}: {
  iconId: string | null;
  name: string;
  compact?: boolean;
}) {
  const [failedIconId, setFailedIconId] = useState<string | null>(null);
  const showImage = Boolean(iconId) && failedIconId !== iconId;

  if (compact) {
    return (
      <span
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-muted/20 text-[10px] text-muted-foreground"
        aria-hidden="true"
      >
        {showImage ? (
          <img
            src={`/api/icons/${encodeURIComponent(iconId!)}.svg`}
            alt=""
            className="h-4 w-4 object-contain"
            onError={() => setFailedIconId(iconId)}
          />
        ) : (
          "Icon"
        )}
      </span>
    );
  }

  return (
    <div
      className="flex h-28 w-full items-center justify-center rounded-md border border-dashed border-border/80 bg-muted/15 text-xs text-muted-foreground"
      aria-hidden="true"
    >
      {showImage ? (
        <SmartImage
          src={`/api/icons/${encodeURIComponent(iconId!)}.svg`}
          alt={`${name} icon`}
          className="h-10 w-10 object-contain"
          onError={() => setFailedIconId(iconId)}
        />
      ) : (
        <span>Icon</span>
      )}
    </div>
  );
}

export function BenefitsPanel({
  api: externalApi,
  collectionScope,
  CreateForm,
  pageMeta,
  initialItemId,
}: {
  api?: AdminApi;
  collectionScope?: RoomAmenitiesPanelCollectionScope;
  CreateForm?: AmenityCreateForm;
  pageMeta?: SectionPageMeta;
  initialItemId?: string;
}) {
  const router = useRouter();
  const defaultApi = useMemo(() => createAdminApi(), []);
  const api = externalApi ?? defaultApi;
  const loadCatalog = useCallback(
    () => api.getAdminAmenities<BenefitCatalogItem>(),
    [api],
  );
  const catalog = useAdminResource(loadCatalog);

  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");

  const [editing, setEditing] = useState(Boolean(initialItemId));
  const [editorSessionKey, setEditorSessionKey] = useState(0);
  const [selectedId, setSelectedId] = useState(
    initialItemId && initialItemId !== "new" ? initialItemId : "",
  );
  const [initialAdding, setInitialAdding] = useState(initialItemId === "new");

  useEffect(() => {
    if (!initialItemId) {
      setEditing(false);
      setInitialAdding(false);
      setSelectedId("");
      return;
    }
    setEditing(true);
    setInitialAdding(initialItemId === "new");
    setSelectedId(initialItemId === "new" ? "" : initialItemId);
    setEditorSessionKey((k) => k + 1);
  }, [initialItemId]);

  // Mirror RoomAmenitiesPanel's fail-closed collection scope check.
  const scopedItems = useMemo(() => {
    const items = catalog.data ?? [];
    if (!collectionScope) return items;
    const allowed = new Set(
      collectionScope.filterCategories.map((category) =>
        category.trim().toLowerCase(),
      ),
    );
    return items.filter((item) => {
      const category = getBenefitCategory(item);
      return category !== null && allowed.has(category.toLowerCase());
    });
  }, [catalog.data, collectionScope]);

  const filteredItems = useMemo(() => {
    const query = searchValue.trim().toLowerCase();
    const filtered = scopedItems.filter((item) => {
      if (statusFilter === "active" && !isBenefitActive(item)) return false;
      if (statusFilter === "inactive" && isBenefitActive(item)) return false;
      if (!query) return true;
      const hay = [
        item.name,
        item.shortName,
        item.shortDescription ?? item.short_description,
        getBenefitTypeLabel(item),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(query);
    });

    return [...filtered].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );
  }, [scopedItems, searchValue, statusFilter]);

  const activeItem = useMemo(
    () => scopedItems.find((item) => item.id === selectedId) ?? null,
    [scopedItems, selectedId],
  );

  const openAmenity = (id: string) => {
    if (pageMeta) {
      router.push(`/amenities/${encodeURIComponent(id)}`);
      return;
    }
    setSelectedId(id);
    setInitialAdding(false);
    setEditorSessionKey((k) => k + 1);
    setEditing(true);
  };

  const openCreateAmenity = () => {
    if (pageMeta) {
      router.push("/amenities/new");
      return;
    }
    setSelectedId("");
    setInitialAdding(true);
    setEditorSessionKey((k) => k + 1);
    setEditing(true);
  };

  const returnToList = () => {
    if (pageMeta) {
      router.push("/amenities");
      return;
    }
    setEditing(false);
    setInitialAdding(false);
    void catalog.reload();
  };

  const baseBreadcrumb = pageMeta?.breadcrumb ?? [{ label: BENEFITS_TITLE }];
  const title = pageMeta?.title ?? BENEFITS_TITLE;
  const description = pageMeta?.description ?? BENEFITS_DESCRIPTION;

  const statusFilterConfig = {
    id: "benefits-status-filter",
    value: statusFilter,
    onChange: setStatusFilter,
    ariaLabel: "Filter benefits by status",
    placeholder: "All statuses",
    options: [
      { value: "all", label: "All statuses" },
      { value: "active", label: "Active" },
      { value: "inactive", label: "Inactive" },
    ],
  };

  if (editing) {
    const itemTitle = initialAdding
      ? "New Benefit"
      : activeItem?.name || (catalog.loading ? "Loading benefit…" : "Benefit");
    const itemBreadcrumb = [
      ...baseBreadcrumb.map((seg) =>
        seg.href === "/amenities" ? { ...seg, onClick: returnToList } : seg,
      ),
      { label: itemTitle },
    ];
    return (
      <PageLayout
        breadcrumb={itemBreadcrumb}
        title={title}
        description={description}
        directoryMode={false}
      >
        <ItemLayout
          title={itemTitle}
          tooltip={
            activeItem
              ? `${getBenefitTypeLabel(activeItem)} · ${isBenefitActive(activeItem) ? "Active" : "Inactive"}`
              : "Manage benefit details and room assignments."
          }
          showTabs={false}
          showDropdown={true}
          items={scopedItems.map((item) => ({
            id: item.id,
            title: item.name,
            subtitle: getBenefitTypeLabel(item),
            active: isBenefitActive(item),
          }))}
          selectedItemId={initialAdding ? null : selectedId || null}
          onSelectItem={openAmenity}
          onNewItem={openCreateAmenity}
          newItemLabel="New benefit"
          dropdownLabel="Switch benefit"
          dropdownPlaceholder="Select benefit"
          showActiveToggle={false}
        >
          <RoomAmenitiesPanel
            key={editorSessionKey}
            api={api}
            collectionScope={collectionScope}
            CreateForm={CreateForm}
            initialMode="content"
            initialSelectedId={selectedId}
            initialAdding={initialAdding}
            onSelectedChange={(id) => {
              if (pageMeta && id && id !== selectedId) {
                router.push(`/amenities/${encodeURIComponent(id)}`);
                return;
              }
              setSelectedId(id);
            }}
          />
        </ItemLayout>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      breadcrumb={baseBreadcrumb}
      title={title}
      description={description}
      directoryMode={true}
      searchValue={searchValue}
      onSearchChange={setSearchValue}
      searchPlaceholder="Search benefits..."
      searchAriaLabel="Search benefits"
      filters={[statusFilterConfig]}
      viewMode={viewMode}
      onViewModeChange={setViewMode}
      primaryActionLabel="New Benefit"
      onPrimaryAction={openCreateAmenity}
      items={filteredItems}
      keyExtractor={(item) => item.id}
      gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      emptyState={
        <div className="space-y-4">
          {catalog.error ? (
            <ErrorPanel message={catalog.error} onRetry={catalog.reload} />
          ) : null}
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              {catalog.loading && !catalog.data
                ? "Loading the benefits…"
                : "No benefits match the selected filters."}
            </CardContent>
          </Card>
        </div>
      }
      renderCard={(item) => {
        const active = isBenefitActive(item);
        return (
          <button
            type="button"
            onClick={() => openAmenity(item.id)}
            className="flex h-full cursor-pointer flex-col gap-4 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-foreground/3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BenefitIconBox iconId={getBenefitIconId(item)} name={item.name} />
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 px-1">
              <span className="wrap-break-words text-sm font-semibold leading-snug text-foreground">
                {item.name}
              </span>
              <span className="text-xs text-muted-foreground">
                {getBenefitTypeLabel(item)} · {active ? "Active" : "Inactive"}
              </span>
            </div>
          </button>
        );
      }}
      renderListItem={(item) => {
        const active = isBenefitActive(item);
        return (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm transition-colors hover:bg-foreground/6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <BenefitIconBox
                iconId={getBenefitIconId(item)}
                name={item.name}
                compact
              />
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => openAmenity(item.id)}
                  className="cursor-pointer truncate border-0 bg-transparent p-0 text-left font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:underline"
                >
                  {item.name}
                </button>
                <p className="truncate text-xs text-muted-foreground">
                  {getBenefitTypeLabel(item)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="text-xs text-muted-foreground">
                {active ? "Active" : "Inactive"}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label={`Edit ${item.name}`}
                onClick={() => openAmenity(item.id)}
              >
                Edit
              </Button>
            </div>
          </div>
        );
      }}
    />
  );
}
