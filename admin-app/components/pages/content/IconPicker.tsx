// COW-159 shared icon picker. Reads the tenant icon registry through the same
// scope-aware admin endpoint the Icon Library uses, and previews the selected
// icon through the public SVG route.

import type { AdminApi } from "@lib/api";
import { useEffect, useState } from "react";

interface RegistryIcon {
  id: string;
  name: string;
  slug: string;
  category: string;
  status?: string;
  is_global: number;
  locationIds: string[];
}

export interface IconPickerProps {
  api: AdminApi;
  value: string | null;
  onChange: (iconId: string | null) => void;
  /** Property used only to build a scope-aware preview URL. */
  locationId?: string | null;
  label?: string;
  disabled?: boolean;
}

export function IconPicker({
  api,
  value,
  onChange,
  locationId,
  label = "Icon",
  disabled = false,
}: IconPickerProps) {
  const [icons, setIcons] = useState<RegistryIcon[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const fetchAndApply = async () => {
      try {
        const registry = await api.get<{ items: RegistryIcon[] }>(
          "/api/admin/icons",
          { status: "active" },
        );
        if (!cancelled) {
          setIcons(registry.items ?? []);
          setError("");
        }
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      }
    };
    void fetchAndApply();
    return () => {
      cancelled = true;
    };
  }, [api]);

  const selected = icons.find((icon) => icon.id === value) ?? null;
  const preview = value
    ? `/api/icons/${encodeURIComponent(value)}.svg${locationId ? `?location=${encodeURIComponent(locationId)}` : ""}`
    : null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {preview && (
          <img
            alt=""
            src={preview}
            className="h-8 w-8 rounded border border-border object-contain p-0.5"
          />
        )}
        <label className="flex min-w-52 flex-1 flex-col gap-1 text-sm">
          {label}
          <select
            className="h-(--ap-input-height,var(--ap-control-height,2.25rem)) w-full rounded-(--ap-input-radius,var(--radius)) border-(length:--ap-input-border-width,1px) border-border/60 bg-background/70 px-(--ap-input-padding,0.75rem) py-(--ap-control-py,0.25rem) text-sm text-foreground shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/40"
            aria-label={label}
            value={value ?? ""}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value || null)}
          >
            <option value="">Inherit / no icon override</option>
            {icons.map((icon) => (
              <option key={icon.id} value={icon.id}>
                {icon.name} ({icon.category})
                {icon.is_global === 1 ? " · global" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      {selected && !selected.is_global && selected.locationIds.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Available at {selected.locationIds.length} propert
          {selected.locationIds.length === 1 ? "y" : "ies"}.
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
