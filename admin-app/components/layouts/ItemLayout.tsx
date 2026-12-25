"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InfoTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import type * as React from "react";

export interface ItemTab {
  value: string;
  label: React.ReactNode;
}

export interface ItemOption {
  id: string;
  title: string;
  subtitle?: string;
  active?: boolean;
}

export interface ItemSlotContext<
  TItem extends ItemOption = ItemOption,
> {
  selectedItem: TItem | null;
  activeTab?: ItemTab;
}

export interface ItemLayoutProps<
  TItem extends ItemOption = ItemOption,
> {
  /** Subheadline (h2) for the active item or section. */
  title: React.ReactNode;
  /** Optional helper text shown in an InfoTooltip next to the h2 title. */
  tooltip?: React.ReactNode;
  tooltipLabel?: string;

  /** Item-level tabs rendered on the left side of Row 2. */
  showTabs?: boolean;
  tabs?: readonly ItemTab[];
  activeTab?: string;
  onTabChange?: (value: string) => void;

  /**
   * Controls whether the item switcher dropdown is visible in Row 2:
   * - true: Active toggle mounts in Row 2 beside the DropdownMenu.
   * - false: Active toggle moves up to Row 1 (right of the h2 title).
   */
  showDropdown?: boolean;
  items?: readonly TItem[];
  selectedItemId?: string | null;
  onSelectItem?: (itemId: string) => void;
  dropdownLabel?: string;
  dropdownPlaceholder?: string;
  newItemLabel?: string;
  onNewItem?: () => void;

  /** Active / Published switch. */
  showActiveToggle?: boolean;
  isItemActive?: boolean;
  onItemActiveChange?: (checked: boolean, item: TItem | null) => void;
  activeLabel?: string;

  /** Component Slot for the selected item's form or editor body. */
  renderForm?: (context: ItemSlotContext<TItem>) => React.ReactNode;
  children?:
    | React.ReactNode
    | ((context: ItemSlotContext<TItem>) => React.ReactNode);
  className?: string;
}

/**
 * Layer 3: ItemLayout (mounted inside PageLayout's Component Slot).
 * Owns the item h2 subheadline + optional InfoTooltip, item-level Tabs,
 * item switcher DropdownMenu, and adaptive Active Switch that moves between
 * Row 2 (when showDropdown is true) and Row 1 (when showDropdown is false).
 */
export function ItemLayout<
  TItem extends ItemOption = ItemOption,
>({
  title,
  tooltip,
  tooltipLabel = "More information",
  showTabs = true,
  tabs = [],
  activeTab,
  onTabChange,
  showDropdown = true,
  items = [],
  selectedItemId = null,
  onSelectItem,
  dropdownLabel = "Switch item",
  dropdownPlaceholder = "Switch item",
  newItemLabel = "New item",
  onNewItem,
  showActiveToggle = true,
  isItemActive = false,
  onItemActiveChange,
  activeLabel = "Active",
  renderForm,
  children,
  className,
}: ItemLayoutProps<TItem>) {
  const selectedItem =
    items.find((item) => item.id === selectedItemId) ?? null;

  const resolvedActiveTab =
    tabs.find((tab) => tab.value === activeTab) ?? tabs[0];

  const renderTabs = showTabs && tabs.length > 0;
  const renderDropdown = showDropdown;
  const renderRow2 = renderTabs || renderDropdown;

  const activeToggleControl = showActiveToggle ? (
    <label
      data-slot="item-active-toggle"
      className="inline-flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md border border-border/60 bg-background px-3 py-1.5 text-xs font-medium text-foreground select-none"
    >
      <Switch
        checked={isItemActive}
        onCheckedChange={(checked) =>
          onItemActiveChange?.(Boolean(checked), selectedItem)
        }
        aria-label={activeLabel}
      />
      <span>{activeLabel}</span>
    </label>
  ) : null;

  const slotContext: ItemSlotContext<TItem> = {
    selectedItem,
    activeTab: resolvedActiveTab,
  };

  const bodyContent = renderForm
    ? renderForm(slotContext)
    : typeof children === "function"
      ? children(slotContext)
      : children;

  return (
    <section
      data-slot="item-view-layout"
      className={cn("flex min-w-0 flex-1 flex-col gap-5", className)}
    >
      {/* Item Header + Tabs + Adaptive Active Toggle + Dropdown */}
      <div className="flex min-w-0 flex-col gap-4">
        {/* ROW 1: Subheadline (h2) + Tooltip | [Active Toggle when Dropdown OFF] */}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="wrap-break-words font-(family-name:--ap-font-headline) text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {title}
            </h2>
            {tooltip ? (
              <InfoTooltip content={tooltip} label={tooltipLabel} />
            ) : null}
          </div>

          {/* Active Toggle Mount Point: Row 1 when Dropdown is OFF */}
          {!renderDropdown && activeToggleControl ? (
            <div className="flex shrink-0 items-center">
              {activeToggleControl}
            </div>
          ) : null}
        </div>

        {/* ROW 2: Tabs | [Active Toggle when Dropdown ON] | [Item Dropdown when ON] */}
        {renderRow2 ? (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 border-b border-border/50 pb-3">
            {renderTabs ? (
              <Tabs
                value={activeTab}
                defaultValue={
                  activeTab === undefined ? tabs[0]?.value : undefined
                }
                onValueChange={onTabChange}
                className="min-w-0"
              >
                <TabsList>
                  {tabs.map((tab) => (
                    <TabsTrigger key={tab.value} value={tab.value}>
                      {tab.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            ) : (
              <div />
            )}

            {renderDropdown ? (
              <div className="flex flex-1 flex-wrap items-center justify-between gap-3 sm:justify-end">
                {/* Active Toggle Mount Point: Row 2 when Dropdown is ON */}
                {activeToggleControl ? (
                  <div className="flex items-center sm:mx-auto">
                    {activeToggleControl}
                  </div>
                ) : null}

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        className="flex min-h-9 max-w-64 items-center justify-between gap-2 px-3 text-xs font-medium"
                      />
                    }
                  >
                    <span className="truncate">
                      {selectedItem?.title ?? dropdownPlaceholder}
                    </span>
                    <ChevronsUpDown
                      className="h-3.5 w-3.5 shrink-0 opacity-60"
                      aria-hidden="true"
                    />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64 p-1.5">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">
                        {dropdownLabel}
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {items.length > 0 ? (
                        items.map((item) => {
                          const isSelected = item.id === selectedItem?.id;
                          return (
                            <DropdownMenuItem
                              key={item.id}
                              onClick={() => onSelectItem?.(item.id)}
                              className={cn(
                                "flex cursor-pointer items-center justify-between gap-2 px-2 py-2 text-xs",
                                isSelected &&
                                  "bg-accent font-medium text-accent-foreground",
                              )}
                            >
                              <div className="flex min-w-0 flex-col">
                                <span className="truncate">{item.title}</span>
                                {item.subtitle ? (
                                  <span className="truncate text-[11px] text-muted-foreground">
                                    {item.subtitle}
                                  </span>
                                ) : null}
                              </div>
                              {isSelected ? (
                                <Check
                                  className="h-4 w-4 shrink-0 text-primary"
                                  aria-hidden="true"
                                />
                              ) : null}
                            </DropdownMenuItem>
                          );
                        })
                      ) : (
                        <div className="px-2 py-2 text-xs text-muted-foreground">
                          No items available
                        </div>
                      )}
                      {onNewItem ? (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={onNewItem}
                            className="flex cursor-pointer items-center gap-2 px-2 py-2 text-xs font-medium"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{newItemLabel}</span>
                          </DropdownMenuItem>
                        </>
                      ) : null}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Component Slot: Selected Item Form / Editor Body */}
      <div data-slot="item-view-body" className="min-w-0 flex-1">
        {bodyContent}
      </div>
    </section>
  );
}
