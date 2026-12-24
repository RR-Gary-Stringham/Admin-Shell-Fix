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
import { useCallback, useMemo, useState } from "react";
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
}: {
  api?: AdminApi;
  collectionScope?: RoomAmenitiesPanelCollectionScope;
  CreateForm?: AmenityCreateForm;
}) {
  const defaultApi = useMemo(() => createAdminApi(), []);
  const api = externalApi ?? defaultApi;
  const loadCatalog = useCallback(
    () => api.getAdminAmenities<BenefitCatalogItem>(),
    [api],
  );
  const catalog = useAdminResource(loadCatalog);

  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<"name-asc" | "name-desc">(
    "name-asc",
  );
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");

  const [editing, setEditing] = useState(false);
  const [editorSessionKey, setEditorSessionKey] = useState(0);
  const [selectedId, setSelectedId] = useState("");
  const [initialAdding, setInitialAdding] = useState(false);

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

    return [...filtered].sort((a, b) => {
      const cmp = a.name.localeCompare(b.name, undefined, {
        sensitivity: "base",
      });
      return sortOrder === "name-desc" ? -cmp : cmp;
    });
  }, [scopedItems, searchValue, statusFilter, sortOrder]);

  const activeItem = useMemo(
    () => scopedItems.find((item) => item.id === selectedId) ?? null,
    [scopedItems, selectedId],
  );

  const openAmenity = (id: string) => {
    setSelectedId(id);
    setInitialAdding(false);
    setEditorSessionKey((k) => k + 1);
    setEditing(true);
  };

  const openCreateAmenity = () => {
    setSelectedId("");
    setInitialAdding(true);
    setEditorSessionKey((k) => k + 1);
    setEditing(true);
  };

  const returnToList = () => {
    setEditing(false);
    setInitialAdding(false);
    void catalog.reload();
  };

  if (editing) {
    return (
      <div className="space-y-6">
        <RoomAmenitiesPanel
          key={editorSessionKey}
          api={api}
          collectionScope={collectionScope}
          CreateForm={CreateForm}
          initialMode="content"
          initialSelectedId={selectedId}
          initialAdding={initialAdding}
          onSelectedChange={setSelectedId}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {catalog.error ? (
        <ErrorPanel message={catalog.error} onRetry={catalog.reload} />
      ) : null}

      <p className="text-sm text-muted-foreground" role="status">
        {filteredItems.length} of {scopedItems.length} items
      </p>

      {catalog.loading && !catalog.data ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Loading the benefits…
          </CardContent>
        </Card>
      ) : filteredItems.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No benefits match the selected filters.
          </CardContent>
        </Card>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredItems.map((item) => {
            const active = isBenefitActive(item);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openAmenity(item.id)}
                className="flex h-full cursor-pointer flex-col gap-4 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-foreground/3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <BenefitIconBox
                  iconId={getBenefitIconId(item)}
                  name={item.name}
                />
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 px-1">
                  <span className="wrap-break-words text-sm font-semibold leading-snug text-foreground">
                    {item.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {active ? "Active" : "Inactive"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item, idx, arr) => {
                const active = isBenefitActive(item);
                return (
                  <tr
                    key={item.id}
                    className={`transition-colors hover:bg-foreground/6 ${
                      idx < arr.length - 1 ? "border-b border-border/60" : ""
                    }`}
                  >
                    <td className="px-4 py-4 font-medium text-foreground">
                      <div className="flex items-center gap-3">
                        <BenefitIconBox
                          iconId={getBenefitIconId(item)}
                          name={item.name}
                          compact
                        />
                        <button
                          type="button"
                          onClick={() => openAmenity(item.id)}
                          className="cursor-pointer border-0 bg-transparent p-0 text-left font-inherit text-foreground hover:underline focus-visible:outline-none focus-visible:underline"
                        >
                          {item.name}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {getBenefitTypeLabel(item)}
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {active ? "Active" : "Inactive"}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`Edit ${item.name}`}
                        onClick={() => openAmenity(item.id)}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
