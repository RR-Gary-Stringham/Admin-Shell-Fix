"use client";

import { Inbox, Plus, RotateCcw, Search, X } from "lucide-react";
import * as React from "react";
import { cn } from "@lib/utils.ts";
import { Button } from "@components/ui/button.tsx";
import { Input } from "@components/ui/input.tsx";
import { ItemLayoutNav } from "./item-layout-nav.tsx";
import { NativeSelect } from "@components/ui/native-select.tsx";

export interface ItemViewSelectOption {
  value: string;
  label: string;
}

export interface ItemViewTab {
  value: string;
  label: React.ReactNode;
}

export interface ItemViewListItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  active?: boolean;
}

export interface ItemViewSlotContext<
  TItem extends ItemViewListItem = ItemViewListItem,
> {
  primaryOption?: ItemViewSelectOption;
  activeTab?: ItemViewTab;
  selectedItem: TItem | null;
  filteredItems: readonly TItem[];
  totalCount: number;
  searchQuery: string;
  clearSearch: () => void;
  onNewItem?: () => void;
}

export interface ItemViewLayoutProps<
  TItem extends ItemViewListItem = ItemViewListItem,
> {
  /** Optional primary selector metadata (legacy compatibility). */
  primarySelectorLabel?: string;
  primaryOptions?: readonly ItemViewSelectOption[];
  selectedPrimary?: string;
  onPrimaryChange?: (value: string) => void;
  /** Optional tab metadata (legacy compatibility). */
  tabs?: readonly ItemViewTab[];
  activeTab?: string;
  onTabChange?: (value: string) => void;
  /** Column 1 rail label, count, and primary "+ New Item" CTA. */
  itemLabel?: string;
  newItemLabel?: string;
  onNewItem?: () => void;
  items: readonly TItem[];
  selectedItemId?: string | null;
  onSelectItem: (itemId: string) => void;
  /** Column 1 search filter state. */
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Column 2 top ItemLayoutNav (heading + Active toggle only). */
  showItemHeader?: boolean;
  itemHeaderTitle?: React.ReactNode;
  itemHeaderDescription?: React.ReactNode;
  showActiveToggle?: boolean;
  isItemActive?: boolean;
  onItemActiveChange?: (checked: boolean, item: TItem) => void;
  activeLabel?: string;
  /** Column 2 form slot (function-as-prop, render-children, or static node). */
  renderForm?: (context: ItemViewSlotContext<TItem>) => React.ReactNode;
  renderEmptyState?: (context: ItemViewSlotContext<TItem>) => React.ReactNode;
  children?:
    | React.ReactNode
    | ((context: ItemViewSlotContext<TItem>) => React.ReactNode);
  className?: string;
}

/**
 * Formats an integer count to at least 2 digits (e.g. 0 -> "00", 4 -> "04").
 */
function formatItemCount(count: number): string {
  return String(Math.max(0, count)).padStart(2, "0");
}

/**
 * Default Column 2 empty state rendered whenever zero items match.
 */
function DefaultEmptyState({
  itemLabel,
  newItemLabel,
  searchQuery,
  onClearSearch,
  onNewItem,
}: {
  itemLabel: string;
  newItemLabel: string;
  searchQuery: string;
  onClearSearch: () => void;
  onNewItem?: () => void;
}) {
  const isFiltered = Boolean(searchQuery.trim());

  return (
    <div
      data-slot="item-view-empty-state"
      className="flex flex-1 flex-col items-center justify-center gap-3.5 px-6 py-10 text-center"
    >
      <div className="inline-flex size-12 items-center justify-center rounded-(--ap-card-radius) border border-border bg-secondary text-secondary-foreground">
        <Inbox className="size-5" aria-hidden="true" />
      </div>

      <div className="max-w-[40ch] space-y-1.5">
        <h3 className="text-base font-semibold text-foreground">
          {isFiltered
            ? `No matching ${itemLabel.toLowerCase()} found`
            : `No ${itemLabel.toLowerCase()} configured`}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {isFiltered
            ? `Nothing in this selection matches "${searchQuery}". Clear the filter or create a new item.`
            : "Create your first item in this category to configure its details."}
        </p>
      </div>

      <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
        {isFiltered ? (
          <Button type="button" variant="secondary" onClick={onClearSearch}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Clear Search
          </Button>
        ) : null}
        {onNewItem ? (
          <Button type="button" variant="default" onClick={onNewItem}>
            <Plus className="size-4" aria-hidden="true" />
            {newItemLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Reusable Item View Layout (e.g. "The Benefits").
 *
 * - Col 1: 25% width (260px floor), pinned label/[00] count/+ New Item/Search +
 *   height-locked scrollable list that collapses to a NativeSelect on mobile (<= 680px).
 * - Col 2: 75% width (min-w-0) pure form slot with automatic zero-item empty state.
 */

export function ItemViewLayout<
  TItem extends ItemViewListItem = ItemViewListItem,
>({
  primaryOptions = [],
  selectedPrimary,
  tabs = [],
  activeTab,
  itemLabel = "Items",
  newItemLabel = "New Item",
  onNewItem,
  items,
  selectedItemId,
  onSelectItem,
  searchQuery = "",
  onSearchChange,
  searchPlaceholder = "Filter items...",
  showItemHeader = true,
  itemHeaderTitle,
  itemHeaderDescription,
  showActiveToggle = true,
  isItemActive,
  onItemActiveChange,
  activeLabel = "Active",
  renderForm,
  renderEmptyState,
  children,
  className,
}: ItemViewLayoutProps<TItem>) {
  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const haystack =
        `${item.title} ${item.subtitle ?? ""} ${item.meta ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [items, searchQuery]);

  const activeItem = React.useMemo(() => {
    if (filteredItems.length === 0) return null;
    return (
      filteredItems.find((item) => item.id === selectedItemId) ??
      filteredItems[0]
    );
  }, [filteredItems, selectedItemId]);

  const activePrimaryOption =
    primaryOptions.find((opt) => opt.value === selectedPrimary) ??
    primaryOptions[0];
  const activeTabObj = tabs.find((t) => t.value === activeTab) ?? tabs[0];

  const slotContext: ItemViewSlotContext<TItem> = {
    primaryOption: activePrimaryOption,
    activeTab: activeTabObj,
    selectedItem: activeItem,
    filteredItems,
    totalCount: items.length,
    searchQuery,
    clearSearch: () => onSearchChange?.(""),
    onNewItem,
  };

  const mobileSelectId = React.useId();

  return (
    <section
      data-slot="item-view-layout"
      aria-label={`${itemLabel} workspace`}
      className={cn(
        "@container/item-view flex min-w-0 flex-col gap-(--ap-card-padding-compact,0.75rem)",
        className,
      )}
    >
      {/* Body: 2-Column Split (Col 1: 25% min 260px | Col 2: 75% min-w-0) */}
      <div
        data-slot="item-view-body"
        className="grid grid-cols-[max(260px,25%)_minmax(0,1fr)] items-stretch gap-(--ap-form-column-gap,1rem) @max-[680px]/item-view:grid-cols-1 @max-[680px]/item-view:gap-(--ap-card-padding-compact,0.75rem)"
      >
        {/* Column 1: Height-locked item rail (collapses to NativeSelect on mobile) */}
        <aside
          data-slot="item-view-rail"
          aria-label={`${itemLabel} list`}
          className="relative min-w-0"
        >
          <div className="absolute inset-0 flex flex-col overflow-hidden rounded-(--ap-card-radius,var(--radius)) border-[length:var(--ap-card-border-width,1px)] border-border bg-card @max-[680px]/item-view:static @max-[680px]/item-view:inset-auto">
            {/* Pinned Top Stack */}
            <div className="flex shrink-0 flex-col gap-3 border-b border-border p-(--ap-card-padding-compact,0.75rem) @max-[680px]/item-view:border-b-0">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  {itemLabel}
                </h2>
                <span
                  role="status"
                  aria-label={`${filteredItems.length} ${itemLabel.toLowerCase()}`}
                  className="inline-flex items-center justify-center rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-semibold tabular-nums text-secondary-foreground"
                >
                  {formatItemCount(filteredItems.length)}
                </span>
              </div>

              {onNewItem ? (
                <Button
                  type="button"
                  variant="default"
                  onClick={onNewItem}
                  className="min-h-(--ap-control-height) w-full"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {newItemLabel}
                </Button>
              ) : null}

              {onSearchChange !== undefined ? (
                <div className="relative w-full">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={`Filter ${itemLabel.toLowerCase()}`}
                    className={cn(
                      "min-h-(--ap-control-height) w-full pl-9",
                      searchQuery && "pr-9",
                    )}
                  />
                  {searchQuery ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Clear search filter"
                      onClick={() => onSearchChange("")}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Desktop Scrollable List Region (constrained to Column 2 height) */}

            <div
              role="listbox"
              tabIndex={0}
              aria-label={`Selectable ${itemLabel.toLowerCase()}`}
              className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2 @max-[680px]/item-view:hidden"
            >
              {filteredItems.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                  {searchQuery
                    ? `No ${itemLabel.toLowerCase()} match "${searchQuery}".`
                    : `No ${itemLabel.toLowerCase()} yet.`}
                </p>
              ) : (
                filteredItems.map((item) => {
                  const isSelected = activeItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => onSelectItem(item.id)}
                      className={cn(
                        "flex w-full flex-col gap-0.5 rounded-(--ap-button-radius) border border-transparent px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isSelected
                          ? "border-border bg-secondary text-secondary-foreground"
                          : "bg-transparent text-foreground hover:bg-secondary/15",
                      )}
                    >
                      <div className="flex w-full min-w-0 items-center justify-between gap-2">
                        <span
                          className={cn(
                            "truncate text-sm",
                            isSelected ? "font-semibold" : "font-medium",
                          )}
                        >
                          {item.title}
                        </span>
                        {item.meta ? (
                          <span
                            className={cn(
                              "shrink-0 text-xs tabular-nums",
                              isSelected
                                ? "text-secondary-foreground/80"
                                : "text-muted-foreground",
                            )}
                          >
                            {item.meta}
                          </span>
                        ) : null}
                      </div>
                      {item.subtitle ? (
                        <span
                          className={cn(
                            "truncate text-xs",
                            isSelected
                              ? "text-secondary-foreground/80"
                              : "text-muted-foreground",
                          )}
                        >
                          {item.subtitle}
                        </span>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>

            {/* Mobile Dropdown Collapse */}
            <div className="hidden px-(--ap-card-padding-compact,0.75rem) pb-(--ap-card-padding-compact,0.75rem) @max-[680px]/item-view:block">
              <label
                htmlFor={mobileSelectId}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Selected {itemLabel.replace(/s$/i, "")}
              </label>
              <NativeSelect
                id={mobileSelectId}
                value={activeItem?.id ?? ""}
                disabled={filteredItems.length === 0}
                onChange={(e) => onSelectItem(e.target.value)}
                className="min-h-(--ap-control-height,2.25rem) w-full"
              >
                {filteredItems.length === 0 ? (
                  <option value="">No items returned</option>
                ) : (
                  filteredItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                      {item.meta ? ` — ${item.meta}` : ""}
                    </option>
                  ))
                )}
              </NativeSelect>
            </div>
          </div>
        </aside>

        {/* Column 2: ItemLayoutNav (heading + Active toggle) + Form Slot */}
        <main
          data-slot="item-view-slot"
          className="flex min-h-[480px] min-w-0 flex-col gap-(--ap-form-column-gap,1rem) rounded-(--ap-card-radius,var(--radius)) border-[length:var(--ap-card-border-width,1px)] border-border bg-card p-(--ap-card-padding,1.5rem) @max-[680px]/item-view:min-h-[360px] @max-[680px]/item-view:p-(--ap-card-padding-compact,0.75rem)"
        >
          {filteredItems.length === 0 || !activeItem ? (
            renderEmptyState ? (
              renderEmptyState(slotContext)
            ) : (
              <DefaultEmptyState
                itemLabel={itemLabel}
                newItemLabel={newItemLabel}
                searchQuery={searchQuery}
                onClearSearch={slotContext.clearSearch}
                onNewItem={onNewItem}
              />
            )
          ) : (
            <>
              {showItemHeader ? (
                <div className="border-b border-border/60 pb-(--ap-card-padding-compact,0.75rem)">
                  <ItemLayoutNav
                    title={itemHeaderTitle ?? activeItem.title}
                    description={itemHeaderDescription ?? activeItem.subtitle}
                    showActiveToggle={showActiveToggle}
                    isActive={isItemActive ?? activeItem.active ?? true}
                    onActiveChange={(checked) =>
                      onItemActiveChange?.(checked, activeItem)
                    }
                    activeLabel={activeLabel}
                    showTabs={false}
                    showSearch={false}
                    showFilters={false}
                    showViewToggle={false}
                    showPrimaryAction={false}
                  />
                </div>
              ) : null}

              <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                {typeof renderForm === "function"
                  ? renderForm(slotContext)
                  : typeof children === "function"
                    ? children(slotContext)
                    : children}
              </div>
            </>
          )}
        </main>
      </div>
    </section>
  );
}

export default ItemViewLayout;
