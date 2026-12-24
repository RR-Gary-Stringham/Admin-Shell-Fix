"use client";

import { HumanSelect } from "@components/ui/human-select.tsx";
import { MapPin } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createAdminApi } from "@lib/api.ts";
import { useAdminLocation } from "@lib/property-context.tsx";
import { PolicyAssignmentEditor } from "@components/pages/policies//PolicyAssignmentEditor.tsx";

interface LocationOption {
  id: string;
  name: string;
  slug: string;
}

/** Contextual property-level policy assignments embedded in the Locations page. */
export function LocationPolicyPanel() {
  const {
    canEdit = true,
    currentProperty,
    currentPropertyId,
  } = useAdminLocation();
  const api = useMemo(
    () =>
      createAdminApi({
        locationId: currentProperty.isPortfolio
          ? undefined
          : currentProperty.id,
      }),
    [currentProperty.id, currentProperty.isPortfolio],
  );
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [locationId, setLocationId] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const payload = await api.get<{ locations?: LocationOption[] }>(
          "/api/admin/policies/lookups",
        );
        if (!cancelled) {
          const scoped =
            currentPropertyId && currentPropertyId !== "all"
              ? (payload.locations ?? []).filter(
                  (location) => location.id === currentPropertyId,
                )
              : (payload.locations ?? []);
          setLocations(scoped);
          setLocationId((previous) => previous || scoped[0]?.id || "");
          setError(null);
        }
      } catch (cause: unknown) {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load locations.",
          );
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [api, currentPropertyId]);

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <MapPin className="h-4 w-4 text-primary" /> Location policy
            assignments
          </h2>
          <p className="text-xs text-muted-foreground">
            Property-level policies apply to every room and rate at that
            location.
          </p>
        </div>
        <label className="ml-auto flex w-56 flex-col gap-1 text-xs">
          <span className="font-medium">Location</span>
          <HumanSelect
            value={locationId}
            onChange={(event) => setLocationId(event.target.value)}
            options={locations.map((location) => ({
              value: location.id,
              label: location.name,
            }))}
            placeholder="Select a location…"
          />
        </label>
      </section>
      {error ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
        >
          {error}
        </p>
      ) : null}
      {locationId ? (
        <PolicyAssignmentEditor
          api={api}
          targetType="property"
          targetId={locationId}
          targetLabel={
            locations.find((location) => location.id === locationId)?.name
          }
          canEdit={canEdit}
        />
      ) : null}
    </div>
  );
}
