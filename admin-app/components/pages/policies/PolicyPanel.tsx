"use client";

import { type AdminApi, createAdminApi } from "@lib/api.ts";
import { Button } from "@components/ui/button";
import { HumanSelect } from "@components/ui/human-select.tsx";
import { Input } from "@components/ui/input.tsx";
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAdminLocation } from "@lib/property-context.tsx";

interface PolicyLookups {
  policyTypes: Array<{ code: string; name: string; active: number }>;
  timeUnits: Array<{ code: string; name: string }>;
  locations: Array<{ id: string; name: string; slug: string }>;
}

interface PolicyRow {
  id: string;
  type_id: string;
  type_name?: string;
  name: string;
  slug: string;
  short_name: string | null;
  short_description: string | null;
  long_description: string | null;
  active: number;
  sort_order: number;
  availability_scope: "unknown" | "tenant" | "location";
  availability_count?: number;
  assignment_count?: number;
  cancellation_penalty_window: number | null;
  cancellation_penalty_timeline_id: string | null;
  cancellation_full_forfeit_window: number | null;
  cancellation_full_forfeit_timeline_id: string | null;
  availability_locations?: Array<{
    location_id: string;
    location_name: string;
    enabled: number;
  }>;
}

interface PolicyDetail extends PolicyRow {
  availabilityLocations?: Array<{
    locationId?: string;
    location_id: string;
    locationName?: string;
    location_name: string;
    enabled: number;
  }>;
  assignments?: Array<{
    id: string;
    policyId?: string;
    policy_id: string;
    targetType: string;
    targetId: string | null;
    targetName?: string;
    target_name?: string;
    overridePriority?: number;
    override_priority: number;
    displayOrder?: number;
    display_order: number;
  }>;
}

const EMPTY_LOOKUPS: PolicyLookups = {
  policyTypes: [],
  timeUnits: [],
  locations: [],
};

export function PolicyPanel({ api: externalApi }: { api?: AdminApi }) {
  const defaultApi = useMemo(() => createAdminApi(), []);
  const api = externalApi ?? defaultApi;
  const { canEdit = true } = useAdminLocation();
  const [lookups, setLookups] = useState<PolicyLookups>(EMPTY_LOOKUPS);
  const [policies, setPolicies] = useState<PolicyRow[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<PolicyDetail | null>(null);
  const [filterType, setFilterType] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState("rate");
  const [form, setForm] = useState<Partial<PolicyRow>>({});
  const [availabilityLocationIds, setAvailabilityLocationIds] = useState<
    string[]
  >([]);

  const loadLookups = useCallback(async () => {
    const payload = await api.get<PolicyLookups>("/api/admin/policies/lookups");
    setLookups({
      policyTypes: payload.policyTypes ?? [],
      timeUnits: payload.timeUnits ?? [],
      locations: payload.locations ?? [],
    });
  }, [api]);

  const loadPolicies = useCallback(async () => {
    const query = filterType ? `?type=${filterType}` : "";
    const payload = await api.get<{ items?: PolicyRow[] }>(
      `/api/admin/policies${query}`,
    );
    setPolicies(payload.items ?? []);
  }, [api, filterType]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([loadLookups(), loadPolicies()]);
    } catch (cause: any) {
      setError(cause?.message ?? "Unable to load policies.");
    } finally {
      setLoading(false);
    }
  }, [loadLookups, loadPolicies]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const query = filterType ? `?type=${filterType}` : "";
        const [lookupsPayload, policiesPayload] = await Promise.all([
          api.get<PolicyLookups>("/api/admin/policies/lookups"),
          api.get<{ items?: PolicyRow[] }>(`/api/admin/policies${query}`),
        ]);
        if (!cancelled) {
          setLookups({
            policyTypes: lookupsPayload.policyTypes ?? [],
            timeUnits: lookupsPayload.timeUnits ?? [],
            locations: lookupsPayload.locations ?? [],
          });
          setPolicies(policiesPayload.items ?? []);
          setError(null);
        }
      } catch (cause: unknown) {
        if (!cancelled) {
          setError(
            cause instanceof Error ? cause.message : "Unable to load policies.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [api, filterType]);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    const run = async () => {
      try {
        const payload = await api.get<PolicyDetail>(
          `/api/admin/policies/${encodeURIComponent(selectedId)}`,
        );
        if (!cancelled) {
          setDetail(payload);
          setForm(payload);
          setAvailabilityLocationIds(
            (
              payload.availabilityLocations ??
              payload.availability_locations ??
              []
            )
              .filter((row) => row.enabled === 1)
              .map((row) => row.location_id),
          );
          setError(null);
        }
      } catch (cause: unknown) {
        if (!cancelled) {
          setError(
            cause instanceof Error ? cause.message : "Unable to load policy.",
          );
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [api, selectedId]);

  const typeOptions = useMemo(
    () =>
      lookups.policyTypes
        .filter((type) => type.active === 1)
        .map((type) => ({ value: type.code, label: type.name })),
    [lookups.policyTypes],
  );

  const setField = (key: keyof PolicyRow, value: unknown) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const save = async () => {
    if (!detail) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const payload = await api.patch<PolicyDetail>(
        `/api/admin/policies/${encodeURIComponent(detail.id)}`,
        {
          name: form.name,
          active: form.active === 1,
          sortOrder: form.sort_order,
          shortDescription: form.short_description,
          longDescription: form.long_description,
          cancellationPenaltyWindow: form.cancellation_penalty_window,
          cancellationPenaltyTimelineId: form.cancellation_penalty_timeline_id,
          cancellationFullForfeitWindow: form.cancellation_full_forfeit_window,
          cancellationFullForfeitTimelineId:
            form.cancellation_full_forfeit_timeline_id,
        },
      );
      setDetail(payload);
      setForm(payload);
      setFeedback("Policy saved.");
      await loadPolicies();
    } catch (cause: any) {
      setError(cause?.message ?? "Unable to save policy.");
    } finally {
      setSaving(false);
    }
  };

  const create = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const payload = await api.post<PolicyDetail>("/api/admin/policies", {
        typeId: newType,
        name: newName.trim(),
      });
      setNewName("");
      setCreating(false);
      await loadPolicies();
      setSelectedId(payload.id);
    } catch (cause: any) {
      setError(cause?.message ?? "Unable to create policy.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!detail) return;
    setSaving(true);
    setError(null);
    try {
      await api.delete(`/api/admin/policies/${encodeURIComponent(detail.id)}`);
      setSelectedId("");
      setDetail(null);
      setFeedback("Policy deleted.");
      await loadPolicies();
    } catch (cause: any) {
      setError(cause?.message ?? "Unable to delete policy.");
    } finally {
      setSaving(false);
    }
  };

  const saveAvailability = async (scope: "unknown" | "tenant" | "location") => {
    if (!detail) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const payload = await api.put<PolicyDetail>(
        `/api/admin/policies/${encodeURIComponent(detail.id)}/availability`,
        {
          availabilityScope: scope,
          locationIds: scope === "location" ? availabilityLocationIds : [],
        },
      );
      setDetail(payload);
      setForm(payload);
      setFeedback("Availability saved.");
      await loadPolicies();
    } catch (cause: any) {
      setError(cause?.message ?? "Unable to save availability.");
    } finally {
      setSaving(false);
    }
  };

  const toggleLocation = (id: string) =>
    setAvailabilityLocationIds((previous) =>
      previous.includes(id)
        ? previous.filter((entry) => entry !== id)
        : [...previous, id],
    );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground">
            <ShieldAlert className="h-4 w-4 text-muted-foreground" />
            Policy definitions
          </h2>
          <p className="text-sm text-muted-foreground">
            Definitions own copy and cancellation thresholds. Targets, order and
            priority live in the contextual assignment editors.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <HumanSelect
            className="w-40"
            value={filterType}
            onChange={(event) => setFilterType(event.target.value)}
            options={[{ value: "", label: "All types" }, ...typeOptions]}
            helperText={undefined}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw className="mr-1 h-3.5 w-3.5" /> Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setCreating((value) => !value)}
            disabled={!canEdit}
          >
            <Plus className="mr-1 h-3.5 w-3.5" /> New policy
          </Button>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle className="h-4 w-4" /> {error}
        </p>
      ) : null}
      {feedback ? (
        <p
          role="status"
          className="flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-xs"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {feedback}
        </p>
      ) : null}

      {creating ? (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-muted/20 p-3">
          <label className="flex min-w-48 flex-col gap-1 text-xs">
            <span className="font-medium">Name</span>
            <Input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Pet policy"
            />
          </label>
          <label className="flex w-40 flex-col gap-1 text-xs">
            <span className="font-medium">Type</span>
            <HumanSelect
              value={newType}
              onChange={(event) => setNewType(event.target.value)}
              options={typeOptions}
            />
          </label>
          <Button
            type="button"
            size="sm"
            onClick={() => void create()}
            disabled={saving || !newName.trim()}
          >
            Create
          </Button>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section className="rounded-xl border border-border/30 bg-card">
          <h3 className="border-b border-border/20 px-5 py-3 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground tabular-nums">
            {loading
              ? "Loading…"
              : `${policies.length} definition${policies.length === 1 ? "" : "s"}`}
          </h3>
          {policies.length === 0 && !loading ? (
            <p className="px-5 py-6 text-sm text-muted-foreground">
              No policy definitions yet.
            </p>
          ) : (
            <ul className="divide-y divide-border/20">
              {policies.map((policy) => (
                <li key={policy.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(policy.id)}
                    className={`flex w-full flex-col gap-1 px-5 py-3 text-left text-xs transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selectedId === policy.id ? "bg-muted/60" : ""}`}
                    aria-pressed={selectedId === policy.id}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {policy.name}
                      </span>
                      <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        {policy.type_name ?? policy.type_id}
                      </span>
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {policy.slug} · {policy.assignment_count ?? 0} assignment
                      {(policy.assignment_count ?? 0) === 1 ? "" : "s"} ·{" "}
                      {policy.availability_scope}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-6 rounded-(--ap-card-radius,var(--radius)) border-[length:var(--ap-card-border-width,1px)] border-border/30 bg-card p-(--ap-card-padding,1.5rem)">
          {!detail ? (
            <p className="text-sm text-muted-foreground">
              Select a definition to edit it.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/20 pb-3">
                <h3 className="text-base font-semibold tracking-tight text-foreground">
                  {detail.name}
                </h3>
                <span className="text-xs uppercase tracking-wide text-muted-foreground">
                  {detail.type_id}
                </span>
              </div>

              <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Name</span>
                  <Input
                    value={form.name ?? ""}
                    onChange={(event) => setField("name", event.target.value)}
                    disabled={!canEdit || saving}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Slug</span>
                  <Input
                    className="font-mono"
                    value={detail.slug}
                    readOnly
                    aria-readonly="true"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Short description</span>
                  <Input
                    value={form.short_description ?? ""}
                    onChange={(event) =>
                      setField("short_description", event.target.value)
                    }
                    disabled={!canEdit || saving}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Sort order</span>
                  <Input
                    type="number"
                    min={0}
                    value={form.sort_order ?? 0}
                    onChange={(event) =>
                      setField("sort_order", Number(event.target.value) || 0)
                    }
                    disabled={!canEdit || saving}
                  />
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={form.active === 1}
                    onChange={(event) =>
                      setField("active", event.target.checked ? 1 : 0)
                    }
                    disabled={!canEdit || saving}
                  />
                  Active
                </label>
              </div>

              {detail.type_id === "rate" ? (
                <fieldset className="flex flex-col gap-4 rounded-lg border border-border/25 p-4">
                  <legend className="px-1 text-xs font-semibold text-foreground">
                    Cancellation thresholds
                  </legend>
                  <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                    {(
                      [
                        [
                          "cancellation_penalty_window",
                          "cancellation_penalty_timeline_id",
                          "Partial forfeit",
                        ],
                        [
                          "cancellation_full_forfeit_window",
                          "cancellation_full_forfeit_timeline_id",
                          "Full forfeit",
                        ],
                      ] as const
                    ).map(([windowKey, unitKey, label]) => (
                      <div key={windowKey} className="flex items-end gap-2.5">
                        <label className="flex flex-1 flex-col gap-2 text-xs">
                          <span className="font-medium">{label}</span>
                          <Input
                            className="min-h-[42px] tabular-nums"
                            type="number"
                            min={0}
                            value={(form[windowKey] as number | null) ?? ""}
                            onChange={(event) =>
                              setField(
                                windowKey,
                                event.target.value === ""
                                  ? null
                                  : Number(event.target.value),
                              )
                            }
                            disabled={!canEdit || saving}
                          />
                        </label>
                        <label className="flex w-28 flex-col gap-2 text-xs">
                          <span className="font-medium">Unit</span>
                          <HumanSelect
                            value={(form[unitKey] as string | null) ?? ""}
                            onChange={(event) =>
                              setField(unitKey, event.target.value || null)
                            }
                            options={[
                              { value: "", label: "None" },
                              ...lookups.timeUnits.map((unit) => ({
                                value: unit.code,
                                label: unit.name,
                              })),
                            ]}
                            disabled={!canEdit || saving}
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              <fieldset className="flex flex-col gap-2 rounded-md border border-border p-3">
                <legend className="px-1 text-xs font-medium">
                  Definition availability
                </legend>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <HumanSelect
                    className="w-44"
                    value={detail.availability_scope}
                    onChange={(event) => {
                      const scope = event.target.value as
                        | "unknown"
                        | "tenant"
                        | "location";
                      setDetail({ ...detail, availability_scope: scope });
                      setForm({ ...form, availability_scope: scope });
                    }}
                    options={[
                      { value: "unknown", label: "Unknown" },
                      { value: "tenant", label: "All properties" },
                      { value: "location", label: "Selected properties" },
                    ]}
                    disabled={!canEdit || saving}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void saveAvailability(detail.availability_scope)
                    }
                    disabled={!canEdit || saving}
                  >
                    Save availability
                  </Button>
                </div>
                {detail.availability_scope === "location" ? (
                  <div className="grid gap-1 sm:grid-cols-2">
                    {lookups.locations.map((location) => (
                      <label
                        key={location.id}
                        className="flex items-center gap-2 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={availabilityLocationIds.includes(
                            location.id,
                          )}
                          onChange={() => toggleLocation(location.id)}
                          disabled={!canEdit || saving}
                        />
                        {location.name}
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Unknown availability is not global. Choose Selected
                    properties to restrict assignment to specific locations.
                  </p>
                )}
              </fieldset>

              <div className="rounded-md border border-border bg-muted/20 p-3 text-xs text-muted-foreground">
                {detail.assignments?.length
                  ? `${detail.assignments.length} assignment${detail.assignments.length === 1 ? "" : "s"} in use. Edit them from Locations, Rooms or Rates.`
                  : "No assignments. Assign this definition from a Location, Room or Rate editor."}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border/20 pt-4">
                <Button
                  type="button"
                  size="default"
                  variant="outline"
                  onClick={() => void remove()}
                  disabled={!canEdit || saving}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
                </Button>
                <Button
                  type="button"
                  size="default"
                  onClick={() => void save()}
                  disabled={!canEdit || saving}
                >
                  Save policy
                </Button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
