"use client";

import { type AdminApi, createAdminApi } from "@lib/api";
import {
  EmptyPanel,
  ErrorPanel,
  LoadingPanel,
} from "@components/ui/panel-states";
import { useAdminResource } from "@lib/use-admin-resource";
import { Button } from "@components/ui/button";
import { Card } from "@components/ui/card.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@components/ui/tooltip.tsx";
import { Info } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import {
  BOOKING_ENGINE_OPTION_DEFINITIONS,
  type boookingEngineOptionValue,
  LAYOUT_OPTIONS,
  notifyBoookingEngineOptionsChanged,
} from "@lib/booking-engine-options";

interface bookingEngineOptionValueState {
  value: boookingEngineOptionValue;
  source: "system" | "tenant" | "property";
  configured: boolean;
  enabled: boolean;
}

interface bookingEngineOptionEntry {
  settingKey: string;
  groupName: string;
  portalName: string;
  description: string;
  valueType: "boolean" | "string";
  defaultValue: boookingEngineOptionValue;
  isGlobal: boolean;
  tenant: bookingEngineOptionValueState;
  properties: Record<string, bookingEngineOptionValueState>;
}

interface bookingEngineOptionsResponse {
  definitions: bookingEngineOptionEntry[];
  locations: Array<{ id: string; slug: string; name: string }>;
  rateCardsEnabled: boolean;
}

function stateKey(settingKey: string, locationId: string | null): string {
  return locationId ? `${settingKey}::${locationId}` : settingKey;
}

function Toggle({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={[
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "border-primary bg-primary" : "border-border bg-muted",
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className={[
          "block size-4 rounded-full bg-background shadow-sm transition-transform",
          checked ? "translate-x-5" : "translate-x-1",
        ].join(" ")}
      />
    </button>
  );
}

export function BookingEnginePanel({ api: externalApi }: { api?: AdminApi }) {
  const defaultApi = useMemo(() => createAdminApi(), []);
  const api = externalApi ?? defaultApi;
  const load = useCallback(
    () => api.get<bookingEngineOptionsResponse>("/api/admin/engine-options"),
    [api],
  );
  const { data, loading, error, reload } = useAdminResource(load);
  const [scopeId, setScopeId] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<
    Record<string, bookingEngineOptionValueState>
  >({});
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  function resolvedState(
    entry: bookingEngineOptionEntry,
    locationId: string | null,
  ): bookingEngineOptionValueState {
    const override = overrides[stateKey(entry.settingKey, locationId)];
    if (override) return override;
    if (locationId) {
      const propertyState = entry.properties[locationId];
      if (propertyState) return propertyState;
    }
    return entry.tenant;
  }

  async function save(
    entry: bookingEngineOptionEntry,
    value: boookingEngineOptionValue,
    locationId: string | null,
  ) {
    const key = stateKey(entry.settingKey, locationId);
    setPendingKey(key);
    setActionError(null);

    try {
      const body: {
        settingKey: string;
        value: boookingEngineOptionValue;
        locationId?: string;
      } = {
        settingKey: entry.settingKey,
        value,
      };

      if (locationId && !entry.isGlobal) body.locationId = locationId;

      const result = await api.patch<{
        settingKey: string;
        value: boookingEngineOptionValue;
        source: bookingEngineOptionValueState["source"];
      }>("/api/admin/engine-options", body);

      const previous = resolvedState(entry, locationId);
      const savedState: bookingEngineOptionValueState = {
        value: result.value,
        source: result.source,
        configured: true,
        enabled: previous.enabled,
      };

      const nextStates: Record<string, bookingEngineOptionValueState> = {
        [key]: savedState,
      };

      if (!locationId) {
        for (const [propertyId, propertyState] of Object.entries(
          entry.properties,
        )) {
          if (propertyState.source === "property") continue;
          nextStates[stateKey(entry.settingKey, propertyId)] = savedState;
        }
      }

      setOverrides((current) => ({ ...current, ...nextStates }));
      notifyBoookingEngineOptionsChanged();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setPendingKey(null);
    }
  }

  if (loading) return <LoadingPanel label="Loading booking engine options" />;
  if (error) return <ErrorPanel message={error} onRetry={reload} />;
  if (!data) return <EmptyPanel message="Engine options are unavailable." />;

  const definitions = Array.isArray(data.definitions) ? data.definitions : [];
  const locations = Array.isArray(data.locations) ? data.locations : [];
  const entryByKey = new Map(
    definitions.map((entry) => [entry.settingKey, entry]),
  );
  const visibleDefinitions = BOOKING_ENGINE_OPTION_DEFINITIONS.filter(
    (definition) =>
      entryByKey.has(definition.settingKey) &&
      (scopeId === null || !definition.isGlobal),
  );
  const selectedLocationName = scopeId
    ? (locations.find((location) => location.id === scopeId)?.name ?? scopeId)
    : "All Properties";

  const groupNames = Array.from(
    new Set(visibleDefinitions.map((definition) => definition.groupName)),
  );

  return (
    <section className="min-w-0 space-y-5" aria-label="Booking Engine options">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <label className="flex min-w-0 items-center gap-2 text-sm font-medium">
          <span>Scope</span>
          <Select
            value={scopeId ?? "all"}
            onValueChange={(value) => {
              setScopeId(!value || value === "all" ? null : value);
            }}
          >
            <SelectTrigger className="min-w-55">
              <SelectValue placeholder="All Properties">
                {selectedLocationName}
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="all">All Properties</SelectItem>
              {locations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>

      <TooltipProvider delay={200}>
        <Card className="p-8 sm:p-12">
          {groupNames.map((groupName, groupIndex) => (
            <section
              key={groupName}
              className={
                groupIndex === 0 ? "" : "mt-8 border-t border-border pt-8"
              }
            >
              <h3 className="mb-6 text-lg font-semibold">{groupName}</h3>

              <div className="space-y-6">
                {visibleDefinitions
                  .filter((definition) => definition.groupName === groupName)
                  .map((definition) => {
                    const entry = entryByKey.get(definition.settingKey);
                    if (!entry) return null;
                    const effectiveScopeId = definition.isGlobal
                      ? null
                      : scopeId;
                    const state = resolvedState(entry, effectiveScopeId);
                    const key = stateKey(
                      definition.settingKey,
                      effectiveScopeId,
                    );
                    const pending = pendingKey === key;

                    return (
                      <div
                        key={definition.settingKey}
                        className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <strong className="text-sm">
                            {entry.portalName}
                          </strong>
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <button
                                  type="button"
                                  className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  aria-label={`About ${entry.portalName}`}
                                >
                                  <Info
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                              }
                            />
                            <TooltipContent className="max-w-xs">
                              {entry.description}
                            </TooltipContent>
                          </Tooltip>
                        </div>

                        <div className="flex min-w-0 flex-wrap items-center gap-2 lg:justify-end">
                          {entry.valueType === "boolean" ? (
                            <Toggle
                              checked={state.value === true}
                              disabled={pending}
                              label={entry.portalName}
                              onChange={(checked) =>
                                void save(entry, checked, effectiveScopeId)
                              }
                            />
                          ) : (
                            <fieldset
                              className="m-0 border-0 p-0 flex flex-wrap gap-1"
                              aria-label={`${entry.portalName} layout`}
                            >
                              {LAYOUT_OPTIONS.map((option) => {
                                const selected = state.value === option;
                                return (
                                  <Button
                                    key={option}
                                    variant={selected ? "default" : "outline"}
                                    size="sm"
                                    aria-pressed={selected}
                                    disabled={pending}
                                    onClick={() =>
                                      void save(entry, option, effectiveScopeId)
                                    }
                                  >
                                    {option === "card"
                                      ? "Card Layout"
                                      : "Photo Layout"}
                                  </Button>
                                );
                              })}
                            </fieldset>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>
          ))}
        </Card>
      </TooltipProvider>

      {actionError && (
        <p role="alert" className="text-sm text-destructive">
          {actionError}
        </p>
      )}
    </section>
  );
}
