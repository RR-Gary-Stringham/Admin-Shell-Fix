"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import * as React from "react";
import { cn } from "@lib/utils.ts";
import { ButtonGroup, ButtonGroupItem } from "@components/ui/button-group.tsx";
import { Input } from "@components/ui/input.tsx";
import { Switch } from "@components/ui/switch.tsx";

export interface MultiPropertyOption {
  id: string;
  label: string;
}

export interface MultiPropertySelectProps {
  options: readonly MultiPropertyOption[];
  isGlobal: boolean;
  onGlobalChange: (isGlobal: boolean) => void;
  selectedIds: string[];
  onSelectedIdsChange: (selectedIds: string[]) => void;
  globalLabel?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  /** Property count above which the dropdown includes a search input (and always renders as dropdown). Defaults to 10. */
  searchThreshold?: number;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  className?: string;
}

/**
 * MultiPropertySelect combines a Global toggle with either a connected
 * multi-select ButtonGroup (when all properties fit on a single row) or a
 * multi-select dropdown (when width overflows or count exceeds searchThreshold).
 * When options.length > searchThreshold, a search input is shown inside the dropdown.
 */
export function MultiPropertySelect({
  options,
  isGlobal,
  onGlobalChange,
  selectedIds,
  onSelectedIdsChange,
  globalLabel = "Global",
  placeholder = "Select properties...",
  searchPlaceholder = "Search properties...",
  searchThreshold = 10,
  disabled = false,
  id,
  "aria-label": ariaLabel = "Property selection",
  className,
}: MultiPropertySelectProps) {
  const generatedId = React.useId();
  const switchId = id ?? `${generatedId}-global`;
  const listId = `${generatedId}-listbox`;

  const containerRef = React.useRef<HTMLFieldSetElement | null>(null);
  const measureRef = React.useRef<HTMLDivElement | null>(null);
  const dropdownRef = React.useRef<HTMLDivElement | null>(null);
  const searchInputRef = React.useRef<HTMLInputElement | null>(null);

  const exceedsThreshold = options.length > searchThreshold;
  const [overflowsState, setOverflows] = React.useState(false);
  const [openState, setOpen] = React.useState(false);
  const [searchQueryState, setSearchQuery] = React.useState("");

  const overflows = exceedsThreshold ? false : overflowsState;
  const useDropdown = exceedsThreshold || overflows;
  const showSearch = exceedsThreshold;
  const controlsDisabled = disabled || isGlobal;
  const open = controlsDisabled ? false : openState;
  const searchQuery = controlsDisabled ? "" : searchQueryState;

  const optionLabelsKey = React.useMemo(
    () => options.map((option) => `${option.id}:${option.label}`).join("|"),
    [options],
  );

  // Measure whether the Global toggle + full ButtonGroup fit in a single row.
  // Skipped when options exceed searchThreshold because dropdown mode is always used.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when option or global labels change
  React.useLayoutEffect(() => {
    if (exceedsThreshold) {
      return;
    }

    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure) return;

    const checkFit = () => {
      const available = container.clientWidth;
      const needed = measure.scrollWidth;
      if (available > 0 && needed > 0) {
        setOverflows(needed > available + 1);
      }
    };

    checkFit();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(checkFit);
    observer.observe(container);
    return () => observer.disconnect();
  }, [exceedsThreshold, optionLabelsKey, globalLabel]);

  // Close dropdown on outside click or Escape key.
  React.useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // Focus search input when opening a searchable dropdown.
  React.useEffect(() => {
    if (open && showSearch) {
      const frame = requestAnimationFrame(() =>
        searchInputRef.current?.focus(),
      );
      return () => cancelAnimationFrame(frame);
    }
  }, [open, showSearch]);

  const toggleProperty = (propertyId: string) => {
    if (controlsDisabled) return;
    const exists = selectedIds.includes(propertyId);
    onSelectedIdsChange(
      exists
        ? selectedIds.filter((item) => item !== propertyId)
        : [...selectedIds, propertyId],
    );
  };

  const filteredOptions = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!showSearch || !query) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(query),
    );
  }, [options, searchQuery, showSearch]);

  const selectedCount = React.useMemo(() => {
    const validIds = new Set(options.map((option) => option.id));
    return selectedIds.filter((selectedId) => validIds.has(selectedId)).length;
  }, [options, selectedIds]);

  const triggerLabel = React.useMemo(() => {
    if (isGlobal) return `All properties (${globalLabel})`;
    if (selectedCount === 0) return placeholder;
    if (selectedCount === 1) {
      const match = options.find((option) => selectedIds.includes(option.id));
      return match?.label ?? "1 property selected";
    }
    if (options.length > 0 && selectedCount === options.length) {
      return `All properties selected (${selectedCount})`;
    }
    return `${selectedCount} properties selected`;
  }, [isGlobal, globalLabel, selectedCount, placeholder, options, selectedIds]);

  const handleSelectAllFiltered = () => {
    if (controlsDisabled) return;
    const next = new Set(selectedIds);
    for (const option of filteredOptions) next.add(option.id);
    onSelectedIdsChange([...next]);
  };

  const handleClearFiltered = () => {
    if (controlsDisabled) return;
    if (!showSearch || !searchQuery.trim()) {
      onSelectedIdsChange([]);
      return;
    }
    const filteredIds = new Set(filteredOptions.map((option) => option.id));
    onSelectedIdsChange(selectedIds.filter((item) => !filteredIds.has(item)));
  };

  return (
    <fieldset
      ref={containerRef}
      data-slot="multi-property-select"
      data-mode={useDropdown ? "dropdown" : "buttons"}
      aria-label={ariaLabel}
      className={cn(
        "relative flex w-full min-w-0 items-center gap-6 border-0 p-0",
        useDropdown && "flex-wrap sm:flex-nowrap",
        className,
      )}
    >
      {/* Hidden single-row measurement clone (skipped when count > searchThreshold) */}
      {!exceedsThreshold ? (
        <div
          ref={measureRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute left-0 top-0 -z-10 flex w-max items-center gap-6 whitespace-nowrap"
        >
          <span className="inline-flex shrink-0 items-center gap-2 text-sm font-medium">
            <span className="h-6 w-11" />
            <span>{globalLabel}</span>
          </span>
          <div className="inline-flex w-max items-center divide-x divide-border rounded-(--ap-button-radius) border border-border">
            {options.map((option) => (
              <span
                key={option.id}
                className="inline-flex h-9 items-center px-3.5 text-sm font-medium"
              >
                {option.label}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {/* Global toggle */}
      <label
        htmlFor={switchId}
        className={cn(
          "inline-flex shrink-0 cursor-pointer items-center gap-2 select-none text-sm font-medium text-foreground",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        <Switch
          id={switchId}
          checked={isGlobal}
          disabled={disabled}
          onCheckedChange={onGlobalChange}
          aria-label={globalLabel}
        />
        <span>{globalLabel}</span>
      </label>

      {/* Single-row connected ButtonGroup vs overflow multi-select dropdown */}
      {!useDropdown ? (
        <ButtonGroup
          aria-label={ariaLabel}
          aria-disabled={controlsDisabled}
          className={cn(
            "shrink-0 transition-opacity",
            controlsDisabled && "opacity-50",
          )}
        >
          {options.map((option) => {
            const active = selectedIds.includes(option.id);
            return (
              <ButtonGroupItem
                key={option.id}
                active={active}
                disabled={controlsDisabled}
                onClick={() => toggleProperty(option.id)}
              >
                {option.label}
              </ButtonGroupItem>
            );
          })}
        </ButtonGroup>
      ) : (
        <div
          ref={dropdownRef}
          className="relative min-w-[160px] flex-1 max-w-sm"
        >
          <button
            type="button"
            disabled={controlsDisabled}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => {
              if (!controlsDisabled) setOpen((prev) => !prev);
            }}
            className={cn(
              "inline-flex h-(--ap-control-height,2.25rem) w-full cursor-pointer items-center justify-between gap-2 rounded-(--ap-button-radius) border border-border bg-card px-3 text-left text-sm text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
              selectedCount === 0 && !isGlobal && "text-muted-foreground",
            )}
          >
            <span className="truncate">{triggerLabel}</span>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                open && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>

          {open ? (
            <div className="absolute left-0 top-full z-50 mt-1.5 w-full min-w-60 overflow-hidden rounded-(--ap-card-radius,var(--radius)) border border-border bg-popover text-popover-foreground shadow-md">
              {showSearch ? (
                <div className="border-b border-border/60 p-2">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder={searchPlaceholder}
                      aria-label={searchPlaceholder}
                      className="pl-8"
                    />
                  </div>
                </div>
              ) : null}

              <div
                id={listId}
                role="listbox"
                aria-multiselectable="true"
                aria-label={ariaLabel}
                className="max-h-60 overflow-y-auto p-1"
              >
                {filteredOptions.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                    No matching properties.
                  </p>
                ) : (
                  filteredOptions.map((option) => {
                    const selected = selectedIds.includes(option.id);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => toggleProperty(option.id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-2 rounded-(--ap-button-radius) px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                          selected &&
                            "bg-primary/10 font-medium text-foreground",
                        )}
                      >
                        <span className="truncate">{option.label}</span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border transition-colors",
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-transparent",
                          )}
                        >
                          {selected ? <Check className="h-3 w-3" /> : null}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-2.5 py-1.5 text-xs">
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="cursor-pointer font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:underline"
                >
                  {showSearch && searchQuery.trim()
                    ? "Select matching"
                    : "Select all"}
                </button>
                <span className="text-muted-foreground tabular-nums">
                  {selectedCount} selected
                </span>
                <button
                  type="button"
                  onClick={handleClearFiltered}
                  className="cursor-pointer text-muted-foreground hover:text-foreground hover:underline focus-visible:outline-none focus-visible:underline"
                >
                  Clear
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </fieldset>
  );
}
