"use client";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Globe,
  GripVertical,
  Plus,
  Search,
  X,
} from "lucide-react";
import * as React from "react";
import { cn } from "@lib/utils.ts";
import { Button } from "@components/ui/button.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@components/ui/card.tsx";
import { IconAssetPreview } from "@components/globals/icon-upload-editor.tsx";
import { Input } from "@components/ui/input.tsx";

export interface AttachedItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  isGlobal?: boolean;
  iconId?: string | null;
  src?: string | null;
}

export interface AttachedItemsLayoutProps<
  T extends AttachedItem = AttachedItem,
> {
  /** Heading for the attached items section. */
  title: string;
  /** Optional short description rendered under the section heading. */
  description?: string;
  /** Optional custom count label next to the title. Defaults to "{count} selected". */
  countLabel?: string;
  /** Optional action buttons aligned to the top-right of the section header. */
  headerActions?: React.ReactNode;
  /** Currently attached items in display order. */
  items: readonly T[];
  /** Additional items available to be attached to the main item. */
  availableItems: readonly T[];
  /** Called when the user attaches an item from the Available list. */
  onAttach: (id: string) => void;
  /** Called when the user removes an attached item. */
  onRemove: (id: string) => void;
  /** Called with the full reordered list after arrow or drag-and-drop sorting. */
  onReorder: (nextItems: T[]) => void;
  /** Show zero-padded sequence index (01, 02, ...) on each tile. Defaults to true. */
  showOrderIndex?: boolean;
  /** Show a square icon preview box (or dashed placeholder) when no icon URL is set. Defaults to true. */
  showIconPlaceholder?: boolean;
  /** Optional compact badge slot rendered in the top row of each attached tile. */
  renderItemBadge?: (item: T, index: number) => React.ReactNode;
  /** Optional extra control slot rendered in each attached tile's footer beside the sort arrows. */
  renderItemExtra?: (item: T, index: number) => React.ReactNode;
  /** Label for the attach button on each available row. Defaults to "Attach". */
  attachLabel?: string;
  /** Heading for the available items panel below the grid. Defaults to "Available items". */
  availableTitle?: string;
  /** Helper copy for the available items panel. */
  availableDescription?: string;
  /** Placeholder for the available items search input. */
  searchPlaceholder?: string;
  /** Empty state text shown when no items are attached. */
  emptyAttachedText?: string;
  /** Empty state text shown when all available items are already attached. */
  emptyAvailableText?: string;
  /** Optional helper/legend row rendered directly beneath the tile grid. */
  auxHint?: React.ReactNode;
  /** Optional secondary panel rendered beside the Available items panel on desktop (e.g., visibility rules). */
  aside?: React.ReactNode;
  /** Optional footer bar rendered beneath the below-grid panels (e.g., StatusBadge + ActionsRowButtonGroup). */
  footer?: React.ReactNode;
  /** Disable attaching, removing, and reordering interactions. */
  disabled?: boolean;
  className?: string;
}

function formatOrderNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function reorderList<T>(
  list: readonly T[],
  fromIndex: number,
  toIndex: number,
): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return [...list];
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Reusable assignment layout mirroring the blueprint "Room assignments" view:
 * header + count + actions, a sortable tile grid (drag-and-drop and arrow
 * controls) with remove actions, a searchable Available items panel below
 * (plus optional rules/context aside), and an optional footer action slot.
 */
export function AttachedItemsLayout<T extends AttachedItem = AttachedItem>({
  title,
  description,
  countLabel,
  headerActions,
  items,
  availableItems,
  onAttach,
  onRemove,
  onReorder,
  showOrderIndex = true,
  showIconPlaceholder = true,
  renderItemBadge,
  renderItemExtra,
  attachLabel = "Attach",
  availableTitle = "Available items",
  availableDescription = "Attach additional items from the catalog. New selections append to the end of the display order.",
  searchPlaceholder = "Search available items by name…",
  emptyAttachedText = "No items attached yet. Use the available list below to attach items.",
  emptyAvailableText = "All available items are currently attached.",
  auxHint,
  aside,
  footer,
  disabled = false,
  className,
}: AttachedItemsLayoutProps<T>) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [draggedId, setDraggedId] = React.useState<string | null>(null);
  const [dragOverId, setDragOverId] = React.useState<string | null>(null);
  const [announcement, setAnnouncement] = React.useState("");

  const filteredAvailable = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return availableItems;
    return availableItems.filter((item) =>
      [item.title, item.subtitle, item.meta]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(query)),
    );
  }, [availableItems, searchQuery]);

  function handleMove(fromIndex: number, toIndex: number) {
    if (disabled || fromIndex === toIndex) return;
    const movedItem = items[fromIndex];
    if (!movedItem) return;
    onReorder(reorderList(items, fromIndex, toIndex));
    setAnnouncement(
      `${movedItem.title} moved to position ${toIndex + 1} of ${items.length}.`,
    );
  }

  function handleRemove(item: T) {
    if (disabled) return;
    onRemove(item.id);
    setAnnouncement(`Removed ${item.title}.`);
  }

  function handleAttach(item: T) {
    if (disabled) return;
    onAttach(item.id);
    setAnnouncement(`Attached ${item.title} to the end of the list.`);
  }

  function handleDragStart(
    event: React.DragEvent<HTMLLIElement>,
    itemId: string,
  ) {
    if (disabled) {
      event.preventDefault();
      return;
    }
    setDraggedId(itemId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", itemId);
  }

  function handleDragOver(
    event: React.DragEvent<HTMLLIElement>,
    targetId: string,
  ) {
    if (disabled) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragOverId !== targetId) {
      setDragOverId(targetId);
    }
  }

  function handleDrop(
    event: React.DragEvent<HTMLLIElement>,
    targetIndex: number,
  ) {
    if (disabled) return;
    event.preventDefault();
    const sourceId = event.dataTransfer.getData("text/plain") || draggedId;
    setDraggedId(null);
    setDragOverId(null);
    if (!sourceId) return;
    const fromIndex = items.findIndex((item) => item.id === sourceId);
    if (fromIndex === -1 || fromIndex === targetIndex) return;
    handleMove(fromIndex, targetIndex);
  }

  function handleDragEnd() {
    setDraggedId(null);
    setDragOverId(null);
  }

  const resolvedCount = countLabel ?? `${items.length} selected`;

  return (
    <div
      data-slot="attached-items-layout"
      className={cn("flex flex-col gap-5", className)}
    >
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Section header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h3 className="text-base font-semibold tracking-tight text-foreground">
              {title}
            </h3>
            <span className="inline-flex items-center rounded-full border border-border/70 bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {resolvedCount}
            </span>
          </div>
          {description ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {headerActions ? (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {headerActions}
          </div>
        ) : null}
      </div>

      {/* Attached items tile shell */}
      <div className="rounded-(--ap-card-radius,var(--radius)) border border-dashed border-border bg-muted/15 p-4">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border/70 bg-card/50 px-4 py-10 text-center">
            <p className="text-sm text-muted-foreground">{emptyAttachedText}</p>
          </div>
        ) : (
          <ul
            aria-label={title}
            className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {items.map((item, index) => {
              const isDragged = draggedId === item.id;
              const isDragOver =
                dragOverId === item.id && draggedId !== item.id;
              const showPreview = Boolean(
                item.iconId || item.src || showIconPlaceholder,
              );

              return (
                <li
                  key={item.id}
                  draggable={!disabled}
                  onDragStart={(event) => handleDragStart(event, item.id)}
                  onDragOver={(event) => handleDragOver(event, item.id)}
                  onDragLeave={() => {
                    if (dragOverId === item.id) {
                      setDragOverId(null);
                    }
                  }}
                  onDrop={(event) => handleDrop(event, index)}
                  onDragEnd={handleDragEnd}
                  className={cn(
                    "group flex flex-col justify-between gap-3 rounded-(--ap-card-radius,var(--radius)) border border-border bg-card p-3 transition-colors",
                    item.isGlobal && "border-primary/30 bg-primary/[0.045]",
                    !disabled && "cursor-grab active:cursor-grabbing",
                    isDragged && "opacity-50",
                    isDragOver &&
                      "border-primary bg-accent/25 ring-2 ring-primary/40",
                  )}
                >
                  {/* Top metadata row: drag handle, order index, global marker, badge, remove */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <GripVertical
                        className="h-4 w-4 shrink-0 text-muted-foreground/70"
                        aria-hidden="true"
                      />
                      {showOrderIndex ? (
                        <span className="text-xs font-semibold tracking-wider text-muted-foreground tabular-nums">
                          {formatOrderNumber(index)}
                        </span>
                      ) : null}
                      {item.isGlobal ? (
                        <span
                          role="img"
                          title="Global item"
                          aria-label="Global item"
                          className="inline-flex shrink-0 items-center text-primary/80"
                        >
                          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      ) : null}
                      {renderItemBadge ? renderItemBadge(item, index) : null}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={disabled}
                      aria-label={`Remove ${item.title}`}
                      title={`Remove ${item.title}`}
                      onClick={() => handleRemove(item)}
                      className="shrink-0"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>

                  {/* Item preview (width matches both arrow buttons + gap below: 32 + 4 + 32 = 68px) + Name & Type Name */}
                  <div className="flex items-center gap-3">
                    {showPreview ? (
                      <IconAssetPreview
                        iconId={item.iconId}
                        src={item.src}
                        name={item.title}
                        className="h-17 w-17"
                      />
                    ) : null}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      {item.subtitle ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {item.subtitle}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {/* Bottom controls: reorder arrows + optional extra control slot */}
                  <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        disabled={disabled || index === 0}
                        aria-label={`Move ${item.title} earlier`}
                        title="Move earlier"
                        onClick={() => handleMove(index, index - 1)}
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        disabled={disabled || index === items.length - 1}
                        aria-label={`Move ${item.title} later`}
                        title="Move later"
                        onClick={() => handleMove(index, index + 1)}
                      >
                        <ArrowRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                    {renderItemExtra ? (
                      <div className="flex items-center gap-1 shrink-0">
                        {renderItemExtra(item, index)}
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Aux interaction hint row */}
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-xs text-muted-foreground">
          {auxHint ?? (
            <>
              <span className="inline-flex items-center gap-1">
                <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                Drag cards to reorder
              </span>
              <span aria-hidden="true">·</span>
              <span>← → Adjust order</span>
            </>
          )}
        </div>
      </div>

      {/* Below section: Available items list + optional aside rules/context card */}
      <div
        className={cn(
          "grid grid-cols-1 gap-4",
          aside && "lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,1fr)]",
        )}
      >
        <Card className="min-w-0">
          <CardHeader className="gap-1">
            <CardTitle className="text-base">{availableTitle}</CardTitle>
            {availableDescription ? (
              <CardDescription>{availableDescription}</CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  disabled={disabled}
                  className="pl-9"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled || !searchQuery}
                onClick={() => setSearchQuery("")}
                className="shrink-0"
              >
                Clear
              </Button>
            </div>

            {availableItems.length === 0 ? (
              <div className="rounded-md border border-dashed border-border/70 px-4 py-6 text-center text-sm text-muted-foreground">
                {emptyAvailableText}
              </div>
            ) : filteredAvailable.length === 0 ? (
              <div className="rounded-md border border-dashed border-border/70 px-4 py-6 text-center text-sm text-muted-foreground">
                No items match “{searchQuery}”.
              </div>
            ) : (
              <ul
                aria-label={availableTitle}
                className="m-0 flex max-h-72 list-none flex-col divide-y divide-border/60 overflow-y-auto rounded-md border border-border/70 p-0"
              >
                {filteredAvailable.map((item) => {
                  const showPreview = Boolean(
                    item.iconId || item.src || showIconPlaceholder,
                  );

                  return (
                    <li
                      key={item.id}
                      className={cn(
                        "flex items-center justify-between gap-3 bg-card px-3 py-2.5 transition-colors hover:bg-muted/35",
                        item.isGlobal && "bg-primary/[0.035]",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {showPreview ? (
                          <IconAssetPreview
                            iconId={item.iconId}
                            src={item.src}
                            name={item.title}
                            className="h-9 w-9"
                          />
                        ) : null}
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-medium text-foreground">
                              {item.title}
                            </p>
                            {item.isGlobal ? (
                              <span
                                role="img"
                                title="Global item"
                                aria-label="Global item"
                                className="inline-flex shrink-0 items-center text-primary/80"
                              >
                                <Globe
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </span>
                            ) : null}
                          </div>
                          {item.subtitle ? (
                            <p className="truncate text-xs text-muted-foreground">
                              {item.subtitle}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={disabled}
                        aria-label={`${attachLabel} ${item.title}`}
                        onClick={() => handleAttach(item)}
                        className="shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        {attachLabel}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {aside ? <div className="min-w-0">{aside}</div> : null}
      </div>

      {footer ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
