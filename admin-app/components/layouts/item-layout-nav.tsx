"use client";

import { LayoutGrid, List, Plus, Search } from "lucide-react";
import type * as React from "react";
import { cn } from "@lib/utils.ts";
import { Button } from "@components/ui/button.tsx";
import { Input } from "@components/ui/input.tsx";
import { NativeSelect } from "@components/ui/native-select.tsx";
import { Switch } from "@components/ui/switch.tsx";
import { Tabs, TabsList, TabsTrigger } from "@components/ui/tabs.tsx";
import { InfoTooltip } from "@components/ui/tooltip.tsx";

export interface ItemLayoutNavTab {
  value: string;
  label: string;
}

export interface ItemLayoutNavFilterOption {
  value: string;
  label: string;
}

export interface ItemLayoutNavFilter {
  id: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly ItemLayoutNavFilterOption[];
}

export interface ItemLayoutNavProps {
  /** Reduced-size item heading (ItemLayoutNav intentionally omits breadcrumbs). */
  title: React.ReactNode;
  /** Reduced-size item description. */
  description?: React.ReactNode;
  /** Optional right-aligned Active switch (distinct from Published status). Stacks below on narrow screens. */
  showActiveToggle?: boolean;
  isActive?: boolean;
  onActiveChange?: (checked: boolean) => void;
  activeLabel?: string;
  /** Optional underline tabs (e.g. Details, Photos, Amenities, Policies). */
  showTabs?: boolean;
  tabs?: readonly ItemLayoutNavTab[];
  activeTab?: string;
  onTabChange?: (value: string) => void;
  /** Optional borderless right-aligned dropdown rendered on the tabs row. */
  showUpperDropdown?: boolean;
  upperDropdown?: ItemLayoutNavFilter;
  /** Optional search bar for nested item collections. */
  showSearch?: boolean;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  /** Optional dropdown filters. */
  showFilters?: boolean;
  filters?: readonly ItemLayoutNavFilter[];
  /** Optional icon-only Cards / List view toggle. */
  showViewToggle?: boolean;
  viewMode?: "cards" | "list";
  onViewModeChange?: (mode: "cards" | "list") => void;
  /** Optional primary "+ New Item" action. */
  showPrimaryAction?: boolean;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  primaryAction?: React.ReactNode;
  toolbarExtras?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Prebuilt Item Layout Nav (used for an item or nested item-collection inside a menu).
 * Intentionally omits breadcrumbs — the parent PageLayoutNav owns the full breadcrumb trail.
 * Uses a reduced heading and description size, supports an inline right-aligned Active toggle
 * (distinct from Published state) that stacks on smaller screens, plus opt-in slots for
 * tabs, a borderless upper dropdown (which centers the Active toggle when both are active),
 * search, filter dropdowns, icon-only Cards/List toggle, and primary action.
 */
export function ItemLayoutNav({
  title,
  description,
  showActiveToggle = false,
  isActive = true,
  onActiveChange,
  activeLabel = "Active",
  showTabs = true,
  tabs,
  activeTab,
  onTabChange,
  showUpperDropdown = false,
  upperDropdown,
  showSearch = true,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search items...",
  searchAriaLabel = "Search items",
  showFilters = true,
  filters = [],
  showViewToggle = true,
  viewMode,
  onViewModeChange,
  showPrimaryAction = true,
  primaryActionLabel,
  onPrimaryAction,
  primaryAction,
  toolbarExtras,
  className,
  children,
}: ItemLayoutNavProps) {
  const renderTabs = showTabs && tabs && tabs.length > 0;
  const renderUpperDropdown = showUpperDropdown && Boolean(upperDropdown);
  const centerActiveToggle = showActiveToggle && renderUpperDropdown;
  const renderSearch = showSearch && onSearchChange !== undefined;
  const renderFilters = showFilters && filters.length > 0;
  const renderViewToggle =
    showViewToggle && viewMode !== undefined && onViewModeChange !== undefined;
  const renderPrimaryAction =
    showPrimaryAction &&
    (Boolean(primaryAction) || Boolean(primaryActionLabel));
  const showToolbar =
    renderSearch ||
    renderFilters ||
    renderViewToggle ||
    renderPrimaryAction ||
    Boolean(toolbarExtras);
  const showTabsRow = renderTabs || renderUpperDropdown || centerActiveToggle;

  const activeToggleElement = showActiveToggle ? (
    <div className="flex shrink-0 items-center gap-2.5">
      <Switch
        checked={isActive}
        onCheckedChange={(next) => onActiveChange?.(next)}
        aria-label={activeLabel}
      />
      <span className="font-(family-name:--ap-font-label) text-sm font-medium text-foreground">
        {activeLabel}
      </span>
    </div>
  ) : null;

  const tabsElement = renderTabs ? (
    <Tabs
      value={activeTab}
      defaultValue={activeTab === undefined ? tabs[0]?.value : undefined}
      onValueChange={onTabChange}
      className="w-auto"
    >
      <TabsList>
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  ) : null;

  const upperDropdownElement =
    renderUpperDropdown && upperDropdown ? (
      <NativeSelect
        id={upperDropdown.id}
        value={upperDropdown.value}
        onChange={(e) => upperDropdown.onChange(e.target.value)}
        aria-label={upperDropdown.ariaLabel}
        className="w-auto min-w-36 border-0! bg-transparent! font-bold shadow-none! focus-visible:ring-2! focus-visible:ring-ring/50!"
      >
        {upperDropdown.options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </NativeSelect>
    ) : null;

  return (
    <div
      data-slot="item-layout-nav"
      className={cn("flex min-w-0 flex-col gap-4", className)}
    >
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-1.5">
          <h2 className="break-words font-(family-name:--ap-font-headline) text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            {title}
          </h2>
          {description ? (
            <InfoTooltip
              content={description}
              label={typeof title === "string" ? title : "item"}
            />
          ) : null}
        </div>

        {!centerActiveToggle ? activeToggleElement : null}
      </div>

      {showTabsRow ? (
        centerActiveToggle ? (
          <div className="grid w-full min-w-0 grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <div className="min-w-0 justify-self-start">{tabsElement}</div>
            <div className="justify-self-center">{activeToggleElement}</div>
            <div className="justify-self-end">{upperDropdownElement}</div>
          </div>
        ) : (
          <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-3">
            {tabsElement ? <div className="min-w-0">{tabsElement}</div> : null}
            {upperDropdownElement ? (
              <div className="ml-auto shrink-0">{upperDropdownElement}</div>
            ) : null}
          </div>
        )
      ) : null}

      {showToolbar ? (
        <div
          data-slot="item-layout-toolbar"
          className="flex min-w-0 flex-wrap items-center gap-3"
        >
          {renderSearch ? (
            <div className="relative min-w-[200px] flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchValue ?? ""}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchAriaLabel}
                className="w-full pl-8"
              />
            </div>
          ) : null}

          {renderFilters
            ? filters.map((filter) => (
                <NativeSelect
                  key={filter.id}
                  value={filter.value}
                  onChange={(e) => filter.onChange(e.target.value)}
                  aria-label={filter.ariaLabel}
                  className="w-auto min-w-36"
                >
                  {filter.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </NativeSelect>
              ))
            : null}

          {toolbarExtras}

          {renderViewToggle ? (
            <fieldset
              data-slot="view-mode-toggle"
              aria-label="View mode toggle"
              className="m-0 box-border inline-flex h-(--ap-control-height,var(--ap-button-height,2.25rem)) items-center rounded-(--ap-button-radius,var(--radius)) border-(length:--ap-button-border-width,1px) border-border bg-transparent p-0.5"
            >
              <Button
                type="button"
                size="icon-sm"
                variant={viewMode === "cards" ? "secondary" : "ghost"}
                aria-label="Cards view"
                aria-pressed={viewMode === "cards"}
                onClick={() => onViewModeChange("cards")}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant={viewMode === "list" ? "secondary" : "ghost"}
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                onClick={() => onViewModeChange("list")}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </Button>
            </fieldset>
          ) : null}

          {renderPrimaryAction
            ? (primaryAction ?? (
                <Button
                  type="button"
                  variant="default"
                  onClick={onPrimaryAction}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {primaryActionLabel}
                </Button>
              ))
            : null}
        </div>
      ) : null}

      {children}
    </div>
  );
}
