"use client";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupItem } from "@/components/ui/button-group";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { LayoutGrid, List, Plus, Search } from "lucide-react";
import Link from "next/link";
import { Fragment, type ReactNode, useState } from "react";

export interface BreadcrumbSegment {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface PageLayoutTab {
  value: string;
  label: string;
}

export interface PageLayoutFilterOption {
  value: string;
  label: string;
}

export interface PageLayoutFilter {
  id: string;
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  options: readonly PageLayoutFilterOption[];
}

export type PageLayoutViewMode = "cards" | "list";

export interface PageLayoutProps<TItem = unknown> {
  /** Top-level breadcrumb trail using | separators (e.g. Stay | Rooms | Alpine Bathing Suite). */
  breadcrumb?: readonly BreadcrumbSegment[];
  title: ReactNode;
  description?: ReactNode;
  /** Optional right-aligned header slot for page-level actions. */
  headerActions?: ReactNode;
  /**
   * Mutually exclusive bottom mode from the PageLayout wireframe:
   * - true (default): Option 1 — Directory Mode (Tabs + Toolbar + built-in Grid / List Container)
   * - false: Option 2 — Component Slot Mode (hides Tabs + Toolbar, renders {children} such as ItemView or utility panel)
   */
  directoryMode?: boolean;
  /** Optional underline tabs (only rendered when directoryMode is true). */
  showTabs?: boolean;
  tabs?: readonly PageLayoutTab[];
  activeTab?: string;
  onTabChange?: (value: string) => void;
  /** Optional search input (only rendered when directoryMode is true). */
  showSearch?: boolean;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  /** Optional filter dropdowns (only rendered when directoryMode is true). */
  showFilters?: boolean;
  filters?: readonly PageLayoutFilter[];
  /** Optional Grid / List view toggle (only rendered when directoryMode is true). */
  showViewToggle?: boolean;
  viewMode?: PageLayoutViewMode;
  defaultViewMode?: PageLayoutViewMode;
  onViewModeChange?: (mode: PageLayoutViewMode) => void;
  /** Optional primary "+ New Item" action (only rendered when directoryMode is true). */
  showPrimaryAction?: boolean;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  primaryAction?: ReactNode;
  toolbarExtras?: ReactNode;
  /**
   * Built-in Grid / List Container data & renderers (used when directoryMode is true).
   * When `items` is provided, PageLayout renders the Card Grid or List container directly.
   * When `items` is omitted, falls back to `{children}`.
   */
  items?: readonly TItem[];
  keyExtractor?: (item: TItem, index: number) => string;
  renderCard?: (item: TItem, index: number) => ReactNode;
  renderListItem?: (item: TItem, index: number) => ReactNode;
  emptyState?: ReactNode;
  gridClassName?: string;
  listClassName?: string;
  className?: string;
  /** Component slot (rendered when directoryMode is false, or as fallback when items is omitted). */
  children?: ReactNode;
}

export function AdminBreadcrumb({
  items,
}: {
  items: readonly BreadcrumbSegment[];
}) {
  if (!items.length) return null;

  return (
    <Breadcrumb className="font-(family-name:--ap-font-eyebrow) text-xs text-muted-foreground">
      <BreadcrumbList className="gap-1.5 text-xs sm:gap-2">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const isInteractive =
            !isLast && (Boolean(item.href) || Boolean(item.onClick));

          return (
            <Fragment
              key={item.href ? `${item.label}-${item.href}` : item.label}
            >
              {idx > 0 && (
                <BreadcrumbSeparator className="text-muted-foreground/60">
                  |
                </BreadcrumbSeparator>
              )}
              <BreadcrumbItem>
                {!isInteractive ? (
                  <BreadcrumbPage
                    className={
                      isLast
                        ? "font-semibold text-foreground"
                        : "font-normal text-muted-foreground"
                    }
                  >
                    {item.label}
                  </BreadcrumbPage>
                ) : item.onClick ? (
                  <BreadcrumbLink
                    render={
                      <button
                        type="button"
                        onClick={item.onClick}
                        className="cursor-pointer border-0 bg-transparent p-0 font-inherit text-muted-foreground no-underline transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline"
                      />
                    }
                  >
                    {item.label}
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbLink
                    render={
                      <Link
                        href={item.href!}
                        className="text-muted-foreground no-underline transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline"
                      />
                    }
                  >
                    {item.label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function PageStack({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-slot="page-stack"
      className={cn("flex min-w-0 flex-col gap-6", className)}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  breadcrumb,
  title,
  description,
  actions,
}: {
  breadcrumb?: readonly BreadcrumbSegment[];
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header
      data-slot="page-header"
      className="flex min-w-0 flex-wrap items-start justify-between gap-4 pb-2"
    >
      <div className="min-w-0 space-y-2">
        {breadcrumb && breadcrumb.length > 0 && (
          <AdminBreadcrumb items={breadcrumb} />
        )}
        <h1 className="wrap-break-words font-(family-name:--ap-font-headline) text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="max-w-3xl font-(family-name:--ap-font-body) text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  );
}

/**
 * Consolidated PageLayout component matching the PageLayout wireframe:
 * 1. Header Container (Always mounted: Breadcrumb, Heading, Description)
 * 2. Optional Tabs Container (directoryMode only)
 * 3. Optional Toolbar Container: Search, Filters, Grid/List Toggle, + New (directoryMode only)
 * 4. Mutually Exclusive Bottom Section:
 *    - directoryMode = true:  Built-in Grid / List Container (renders `items` via `renderCard` / `renderListItem`)
 *    - directoryMode = false: Component Slot (renders `{children}`, e.g. ItemView or utility panel)
 */
export function PageLayout<TItem = unknown>({
  breadcrumb,
  title,
  description,
  headerActions,
  directoryMode = true,
  showTabs = true,
  tabs,
  activeTab,
  onTabChange,
  showSearch = true,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search items...",
  searchAriaLabel = "Search items",
  showFilters = true,
  filters = [],
  showViewToggle = true,
  viewMode: controlledViewMode,
  defaultViewMode = "cards",
  onViewModeChange,
  showPrimaryAction = true,
  primaryActionLabel,
  onPrimaryAction,
  primaryAction,
  toolbarExtras,
  items,
  keyExtractor,
  renderCard,
  renderListItem,
  emptyState,
  gridClassName,
  listClassName,
  className,
  children,
}: PageLayoutProps<TItem>) {
  const [internalViewMode, setInternalViewMode] =
    useState<PageLayoutViewMode>(defaultViewMode);
  const activeViewMode = controlledViewMode ?? internalViewMode;

  const handleViewModeChange = (mode: PageLayoutViewMode) => {
    if (controlledViewMode === undefined) {
      setInternalViewMode(mode);
    }
    onViewModeChange?.(mode);
  };

  const renderTabs = directoryMode && showTabs && tabs && tabs.length > 0;
  const renderSearch =
    directoryMode && showSearch && onSearchChange !== undefined;
  const renderFilters = directoryMode && showFilters && filters.length > 0;
  const canSwitchView =
    Boolean(renderCard && renderListItem) ||
    (controlledViewMode !== undefined && onViewModeChange !== undefined);
  const renderViewToggle = directoryMode && showViewToggle && canSwitchView;
  const renderPrimaryAction =
    directoryMode &&
    showPrimaryAction &&
    (Boolean(primaryAction) || Boolean(primaryActionLabel));
  const showToolbar =
    renderSearch ||
    renderFilters ||
    renderViewToggle ||
    renderPrimaryAction ||
    (directoryMode && Boolean(toolbarExtras));

  const hasDirectoryItems = directoryMode && items !== undefined;

  return (
    <PageStack className={cn("gap-5", className)}>
      {/* 1. Page Header Container (Always Mounted) */}
      <PageHeader
        breadcrumb={breadcrumb}
        title={title}
        description={description}
        actions={headerActions}
      />

      {/* 2. Section Tabs Container */}
      {renderTabs ? (
        <Tabs
          value={activeTab}
          defaultValue={activeTab === undefined ? tabs[0]?.value : undefined}
          onValueChange={onTabChange}
          className="w-full"
        >
          <TabsList>
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : null}

      {/* 3. Collection Toolbar Container */}
      {showToolbar ? (
        <div
          data-slot="page-layout-toolbar"
          className="flex min-w-0 flex-wrap items-center gap-3"
        >
          {renderSearch ? (
            <div className="relative min-w-60 flex-1">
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
                <Select
                  key={filter.id}
                  value={filter.value}
                  onValueChange={(value) => filter.onChange(String(value ?? ""))}
                >
                  <SelectTrigger
                    aria-label={filter.ariaLabel}
                    className="w-auto min-w-36"
                  >
                    <SelectValue placeholder={filter.placeholder}>
                      {filter.options.find((opt) => opt.value === filter.value)
                        ?.label ?? filter.placeholder}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {filter.options.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ))
            : null}

          {directoryMode ? toolbarExtras : null}

          {renderViewToggle ? (
            <ButtonGroup aria-label="View mode toggle">
              <ButtonGroupItem
                type="button"
                active={activeViewMode === "cards"}
                aria-label="Cards view"
                aria-pressed={activeViewMode === "cards"}
                onClick={() => handleViewModeChange("cards")}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </ButtonGroupItem>
              <ButtonGroupItem
                type="button"
                active={activeViewMode === "list"}
                aria-label="List view"
                aria-pressed={activeViewMode === "list"}
                onClick={() => handleViewModeChange("list")}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </ButtonGroupItem>
            </ButtonGroup>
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

      {/* 4. Bottom Section (Mutually Exclusive: Directory Grid/List Container OR Component Slot) */}
      {hasDirectoryItems ? (
        items.length === 0 ? (
          (emptyState ?? (
            <div className="flex min-h-60 items-center justify-center rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No items found.
            </div>
          ))
        ) : activeViewMode === "cards" && renderCard ? (
          <div
            data-slot="collection-grid"
            className={cn(
              "grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5",
              gridClassName,
            )}
          >
            {items.map((item, idx) => (
              <Fragment
                key={keyExtractor ? keyExtractor(item, idx) : String(idx)}
              >
                {renderCard(item, idx)}
              </Fragment>
            ))}
          </div>
        ) : renderListItem ? (
          <div
            data-slot="collection-table"
            className={cn(
              "overflow-hidden rounded-xl border border-border/30 divide-y divide-border/20",
              listClassName,
            )}
          >
            {items.map((item, idx) => (
              <Fragment
                key={keyExtractor ? keyExtractor(item, idx) : String(idx)}
              >
                {renderListItem(item, idx)}
              </Fragment>
            ))}
          </div>
        ) : (
          children
        )
      ) : (
        <div data-slot="component-slot" className="min-w-0">
          {children}
        </div>
      )}
    </PageStack>
  );
}
