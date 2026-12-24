"use client";

import type { AdminApi } from "@lib/api.ts";
import { ActionsRowButtonGroup } from "@components/globals/actions-button-group.tsx";
import {
  type AttachedItem,
  AttachedItemsLayout,
} from "@components/globals/attached-items-layout.tsx";
import { Button } from "@components/ui/button.tsx";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@components/ui/card.tsx";
import { Input } from "@components/ui/input.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select";
import { StatusBadge } from "@components/globals/status-badge.tsx";
import { Switch } from "@components/ui/switch.tsx";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@components/ui/tabs.tsx";
import { Textarea } from "@components/ui/textarea.tsx";
import { Plus } from "lucide-react";
import * as React from "react";

interface PolicyRecord {
  id: string;
  type_id?: string;
  typeId?: string;
  name: string;
  slug?: string;
  short_name?: string | null;
  shortName?: string | null;
  short_description?: string | null;
  shortDescription?: string | null;
  long_description?: string | null;
  longDescription?: string | null;
  icon_id?: string | null;
  iconId?: string | null;
  sort_order?: number;
  sortOrder?: number;
  display_order?: number;
  override_priority?: number;
  active?: number | boolean;
  enabled?: number | boolean;
  is_global?: number | boolean;
  member_only?: number | boolean;
}

interface PolicyAssignmentRow {
  id?: string;
  policyId?: string;
  policy_id?: string;
  policyName?: string;
  policy_name?: string;
  enabled?: number | boolean;
  memberOnly?: number | boolean;
  displayOrder?: number;
  overridePriority?: number;
}

function asBool(val: unknown, fallback = false): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "number") return val !== 0;
  if (typeof val === "string")
    return val === "1" || val.toLowerCase() === "true";
  return fallback;
}

function getPolicyType(policy: PolicyRecord): string {
  return String(policy.type_id ?? policy.typeId ?? "property").toLowerCase();
}

function asText(value: unknown): string {
  return value == null ? "" : String(value);
}

function makeBlankPropertyPolicy(): PolicyRecord {
  return {
    id: "",
    type_id: "property",
    name: "",
    short_name: "",
    short_description: "",
    long_description: "",
    icon_id: "",
    sort_order: 0,
    display_order: 0,
    override_priority: 0,
    active: 1,
    enabled: 1,
    is_global: 0,
    member_only: 0,
  };
}

export interface LocationPoliciesBlueprintTabProps {
  api: AdminApi;
  locationId: string;
  locationName: string;
  canEdit: boolean;
  legalValues: {
    privacyPolicy: unknown;
    termsConditions: unknown;
    accessibility: unknown;
  };
  onLegalChange: (
    key: "privacyPolicy" | "termsConditions" | "accessibility",
    value: string | null,
  ) => void;
}

/**
 * Mirrors docs/admin-blueprint/urban-cowboy-admin-blueprint.html:
 * Locations -> Policies tab (`openPolicy(true, 'property', locationPolicyHost)` + `layoutItemPolicies`).
 * Includes both "Property Assignments" (using AttachedItemsLayout) and "Policy Content"
 * (master-detail library & identity/icon/descriptions/eligibility form), plus location legal URLs.
 */
export function LocationPoliciesBlueprintTab({
  api,
  locationId,
  locationName,
  canEdit,
  legalValues,
  onLegalChange,
}: LocationPoliciesBlueprintTabProps) {
  const [subTab, setSubTab] = React.useState<"assign" | "content">("assign");
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const [allPolicies, setAllPolicies] = React.useState<PolicyRecord[]>([]);
  const [initialAssignedIds, setInitialAssignedIds] = React.useState<string[]>(
    [],
  );
  const [assignedIds, setAssignedIds] = React.useState<string[]>([]);

  // Policy Content master-detail state
  const [librarySearch, setLibrarySearch] = React.useState("");
  const [selectedPolicyId, setSelectedPolicyId] = React.useState<string>("");
  const [isCreatingPolicy, setIsCreatingPolicy] = React.useState(false);
  const [policyDraftState, setPolicyDraftState] = React.useState<{
    key: string;
    draft: PolicyRecord | null;
    dirty: boolean;
  }>({ key: "", draft: null, dirty: false });

  const assignSectionRef = React.useRef<HTMLDivElement | null>(null);

  const propertyPolicies = React.useMemo(
    () => allPolicies.filter((p) => getPolicyType(p) === "property"),
    [allPolicies],
  );

  const policyById = React.useMemo(
    () => new Map(propertyPolicies.map((p) => [p.id, p])),
    [propertyPolicies],
  );

  const draftSyncKey = isCreatingPolicy ? "__creating__" : selectedPolicyId;
  const resolvedSelectedPolicy = selectedPolicyId
    ? (policyById.get(selectedPolicyId) ?? null)
    : null;
  const policyDraft = isCreatingPolicy
    ? policyDraftState.draft
    : policyDraftState.key === draftSyncKey
      ? policyDraftState.draft
      : resolvedSelectedPolicy
        ? { ...resolvedSelectedPolicy }
        : null;
  const policyDirty =
    policyDraftState.key === draftSyncKey ? policyDraftState.dirty : false;
  const setPolicyDraft = (
    next:
      | PolicyRecord
      | null
      | ((prev: PolicyRecord | null) => PolicyRecord | null),
  ) =>
    setPolicyDraftState((prev) => {
      const current = isCreatingPolicy
        ? prev.draft
        : prev.key === draftSyncKey
          ? prev.draft
          : resolvedSelectedPolicy
            ? { ...resolvedSelectedPolicy }
            : null;
      return {
        key: draftSyncKey,
        draft: typeof next === "function" ? next(current) : next,
        dirty: prev.key === draftSyncKey ? prev.dirty : false,
      };
    });
  const setPolicyDirty = (dirty: boolean) =>
    setPolicyDraftState((prev) => ({
      key: draftSyncKey,
      draft: isCreatingPolicy
        ? prev.draft
        : prev.key === draftSyncKey
          ? prev.draft
          : resolvedSelectedPolicy
            ? { ...resolvedSelectedPolicy }
            : null,
      dirty,
    }));

  const loadData = React.useCallback(async () => {
    if (!locationId) return;
    setLoading(true);
    setError(null);
    try {
      const [policiesRes, assignmentsRes] = await Promise.all([
        api
          .get<{ items?: PolicyRecord[] }>("/api/admin/policies")
          .catch(() => ({
            items: [] as PolicyRecord[],
          })),
        api
          .get<{ items?: PolicyAssignmentRow[] }>(
            `/api/admin/policy-targets/locations/${encodeURIComponent(locationId)}/assignments`,
          )
          .catch(() => ({ items: [] as PolicyAssignmentRow[] })),
      ]);

      const fetchedPolicies = Array.isArray(policiesRes?.items)
        ? policiesRes.items
        : [];
      setAllPolicies(fetchedPolicies);

      const propList = fetchedPolicies.filter(
        (p) => getPolicyType(p) === "property",
      );
      setSelectedPolicyId((prev) =>
        prev && propList.some((p) => p.id === prev)
          ? prev
          : (propList[0]?.id ?? ""),
      );

      const linkedRows = Array.isArray(assignmentsRes?.items)
        ? [...assignmentsRes.items].sort(
          (a, b) => Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0),
        )
        : [];
      const linkedIds = linkedRows
        .map((row) => String(row.policyId ?? row.policy_id ?? ""))
        .filter(Boolean);
      setInitialAssignedIds(linkedIds);
      setAssignedIds(linkedIds);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to load property policies.",
      );
    } finally {
      setLoading(false);
    }
  }, [api, locationId]);

  React.useEffect(() => {
    if (!locationId) return;
    let cancelled = false;
    const run = async () => {
      try {
        const [policiesRes, assignmentsRes] = await Promise.all([
          api
            .get<{ items?: PolicyRecord[] }>("/api/admin/policies")
            .catch(() => ({
              items: [] as PolicyRecord[],
            })),
          api
            .get<{ items?: PolicyAssignmentRow[] }>(
              `/api/admin/policy-targets/locations/${encodeURIComponent(locationId)}/assignments`,
            )
            .catch(() => ({ items: [] as PolicyAssignmentRow[] })),
        ]);
        if (cancelled) return;

        const fetchedPolicies = Array.isArray(policiesRes?.items)
          ? policiesRes.items
          : [];
        setAllPolicies(fetchedPolicies);

        const propList = fetchedPolicies.filter(
          (p) => getPolicyType(p) === "property",
        );
        setSelectedPolicyId((prev) =>
          prev && propList.some((p) => p.id === prev)
            ? prev
            : (propList[0]?.id ?? ""),
        );

        const linkedRows = Array.isArray(assignmentsRes?.items)
          ? [...assignmentsRes.items].sort(
            (a, b) =>
              Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0),
          )
          : [];
        const linkedIds = linkedRows
          .map((row) => String(row.policyId ?? row.policy_id ?? ""))
          .filter(Boolean);
        setInitialAssignedIds(linkedIds);
        setAssignedIds(linkedIds);
        setError(null);
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load property policies.",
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
  }, [api, locationId]);

  const assignmentsDirty =
    JSON.stringify(assignedIds) !== JSON.stringify(initialAssignedIds);

  const attachedItems: AttachedItem[] = React.useMemo(
    () =>
      assignedIds.map((id) => {
        const policy = policyById.get(id);
        return {
          id,
          title: policy?.name ?? id,
          subtitle: policy ? "Property policy" : "Unresolved reference",
          meta: policy && !asBool(policy.active, true) ? "Inactive" : "Active",
        };
      }),
    [assignedIds, policyById],
  );

  const availableItems: AttachedItem[] = React.useMemo(
    () =>
      propertyPolicies
        .filter(
          (policy) =>
            asBool(policy.active, true) && !assignedIds.includes(policy.id),
        )
        .map((policy) => ({
          id: policy.id,
          title: policy.name,
          subtitle: "Property",
          meta: "Active",
        })),
    [propertyPolicies, assignedIds],
  );

  const filteredLibraryPolicies = React.useMemo(() => {
    const query = librarySearch.trim().toLowerCase();
    if (!query) return propertyPolicies;
    return propertyPolicies.filter((policy) =>
      policy.name.toLowerCase().includes(query),
    );
  }, [propertyPolicies, librarySearch]);

  const startCreatePolicy = () => {
    setIsCreatingPolicy(true);
    setSelectedPolicyId("");
    setPolicyDraft(makeBlankPropertyPolicy());
    setPolicyDirty(true);
    setNotice(null);
    setError(null);
    setSubTab("content");
  };

  const handleSaveAssignments = async () => {
    if (!canEdit) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await api.put(
        `/api/admin/policy-targets/locations/${encodeURIComponent(locationId)}/assignments`,
        {
          items: assignedIds.map((policyId, index) => ({
            policyId,
            enabled: true,
            memberOnly: false,
            displayOrder: index,
            overridePriority: 0,
            bookingStartDate: null,
            bookingStartTime: null,
            bookingEndDate: null,
            bookingEndTime: null,
            stayStartDate: null,
            stayStartTime: null,
            stayEndDate: null,
            stayEndTime: null,
          })),
        },
      );
      setInitialAssignedIds([...assignedIds]);
      setNotice("Property policy assignments saved.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to save policy assignments.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSavePolicyContent = async () => {
    if (!policyDraft || !canEdit) return;
    const trimmedName = policyDraft.name.trim();
    if (!trimmedName) {
      setError("Policy full name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const body = {
        name: trimmedName,
        typeId: "property",
        shortName: policyDraft.short_name ?? policyDraft.shortName ?? null,
        shortDescription:
          policyDraft.short_description ?? policyDraft.shortDescription ?? null,
        longDescription:
          policyDraft.long_description ?? policyDraft.longDescription ?? null,
        sortOrder: Number(policyDraft.sort_order ?? policyDraft.sortOrder ?? 0),
        active: asBool(policyDraft.active, true) ? 1 : 0,
        isGlobal: asBool(policyDraft.is_global, false) ? 1 : 0,
      };
      if (isCreatingPolicy || !policyDraft.id) {
        const created = await api.post<{ id?: string; policy?: PolicyRecord }>(
          "/api/admin/policies",
          body,
        );
        const createdId = created?.id ?? created?.policy?.id ?? "";
        setIsCreatingPolicy(false);
        await loadData();
        if (createdId) setSelectedPolicyId(createdId);
        setNotice("Property policy created.");
      } else {
        await api.put(
          `/api/admin/policies/${encodeURIComponent(policyDraft.id)}`,
          body,
        );
        await loadData();
        setNotice("Property policy updated.");
      }
      setPolicyDirty(false);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to save policy.",
      );
    } finally {
      setSaving(false);
    }
  };

  const updatePolicyField = <K extends keyof PolicyRecord>(
    key: K,
    value: PolicyRecord[K],
  ) => {
    setPolicyDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
    setPolicyDirty(true);
  };

  return (
    <div className="space-y-6">
      {error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}
      {notice ? (
        <div
          role="status"
          className="rounded-md border border-border bg-muted/30 p-3 text-sm"
        >
          {notice}
        </div>
      ) : null}

      <Tabs
        value={subTab}
        onValueChange={(value) =>
          setSubTab(value === "content" ? "content" : "assign")
        }
        className="w-full"
      >
        <TabsList>
          <TabsTrigger value="assign">Property Assignments</TabsTrigger>
          <TabsTrigger value="content">Policy Content</TabsTrigger>
        </TabsList>

        <TabsContent value="assign" className="mt-5">
          {loading ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Loading property policies…
              </CardContent>
            </Card>
          ) : (
            <div ref={assignSectionRef}>
              <AttachedItemsLayout
                title="Selected policies"
                description="Manage property policy associations and display order."
                items={attachedItems}
                availableItems={availableItems}
                onReorder={(next) => {
                  setAssignedIds(next.map((item) => item.id));
                  setNotice(null);
                }}
                onAttach={(id) => {
                  setAssignedIds((prev) =>
                    prev.includes(id) ? prev : [...prev, id],
                  );
                  setNotice(null);
                }}
                onRemove={(id) => {
                  setAssignedIds((prev) =>
                    prev.filter((itemId) => itemId !== id),
                  );
                  setNotice(null);
                }}
                headerActions={
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const input = assignSectionRef.current?.querySelector(
                          'input[type="search"]',
                        ) as HTMLInputElement | null;
                        input?.focus();
                      }}
                    >
                      Assign existing policy
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!canEdit}
                      onClick={startCreatePolicy}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Create Property Policy
                    </Button>
                  </>
                }
                availableTitle="Available Property policies"
                availableDescription={`Attach an active property policy to ${locationName || "this location"}.`}
                searchPlaceholder="Search policies…"
                emptyAttachedText="No policies assigned to this record."
                emptyAvailableText="No matching published policies."
                auxHint={<span>Drag or use arrows to reorder.</span>}
                aside={
                  <Card className="h-full">
                    <CardHeader className="gap-1">
                      <CardTitle className="text-base">
                        Policy assignment rules
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-muted-foreground">
                      Only active, published property policies can be assigned
                      to the selected record.
                    </CardContent>
                  </Card>
                }
                footer={
                  <>
                    <StatusBadge
                      label={
                        assignmentsDirty
                          ? "Draft pending · Unsaved changes"
                          : "Published"
                      }
                    />
                    <ActionsRowButtonGroup
                      isNew={false}
                      hasDraft={assignmentsDirty}
                      isDirty={assignmentsDirty}
                      isSaving={saving}
                      isPublishing={saving}
                      onCancel={() => {
                        setAssignedIds([...initialAssignedIds]);
                        setNotice(null);
                      }}
                      onCancelDraft={() => {
                        setAssignedIds([...initialAssignedIds]);
                        setNotice(null);
                      }}
                      onSaveDraft={() => void handleSaveAssignments()}
                      onEditDraft={() => void handleSaveAssignments()}
                      onPublish={() => void handleSaveAssignments()}
                    />
                  </>
                }
              />
            </div>
          )}
        </TabsContent>

        <TabsContent value="content" className="mt-5">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(260px,280px)_minmax(0,1fr)]">
            {/* Left rail: Policy library */}
            <aside className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Policy library
                </h3>
                <span className="text-xs text-muted-foreground">
                  {propertyPolicies.length}{" "}
                  {propertyPolicies.length === 1 ? "item" : "items"}
                </span>
              </div>

              <Button
                type="button"
                variant="default"
                size="sm"
                className="w-full"
                disabled={!canEdit}
                onClick={startCreatePolicy}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Create Property Policy
              </Button>

              <Input
                type="search"
                aria-label="Search property policies"
                placeholder="Search library…"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
              />

              <div className="flex max-h-96 flex-col gap-1.5 overflow-y-auto">
                {filteredLibraryPolicies.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    No results.
                  </p>
                ) : (
                  filteredLibraryPolicies.map((policy) => {
                    const isSelected =
                      !isCreatingPolicy && policy.id === selectedPolicyId;
                    return (
                      <button
                        key={policy.id}
                        type="button"
                        onClick={() => {
                          setIsCreatingPolicy(false);
                          setSelectedPolicyId(policy.id);
                          setNotice(null);
                          setError(null);
                        }}
                        className={`flex cursor-pointer flex-col gap-0.5 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isSelected
                            ? "border-primary bg-primary/5 text-foreground"
                            : "border-border/70 bg-background text-foreground hover:bg-muted/40"
                          }`}
                      >
                        <span className="truncate text-sm font-medium">
                          {policy.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Property ·{" "}
                          {asBool(policy.active, true) ? "Active" : "Inactive"}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Right panel: Property policy editor form */}
            <section className="min-w-0 space-y-5">
              {!policyDraft ? (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    Select a policy from the library or create one.
                  </CardContent>
                </Card>
              ) : (
                <>
                  {/* Identity group */}
                  <Card>
                    <CardContent className="grid grid-cols-1 gap-5 pt-6 sm:grid-cols-2">
                      <label className="flex flex-col gap-1.5 text-sm">
                        <span className="font-medium">Full name</span>
                        <Input
                          value={policyDraft.name}
                          onChange={(e) =>
                            updatePolicyField("name", e.target.value)
                          }
                          placeholder="e.g., Check-in & Arrival Policy"
                        />
                      </label>

                      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border/60 bg-muted/20 px-4 py-3">
                        <div className="space-y-0.5 text-sm">
                          <span className="block text-xs text-muted-foreground">
                            Policy type
                          </span>
                          <span className="font-medium text-foreground">
                            Property
                          </span>
                        </div>
                        <label className="flex items-center gap-2 text-sm font-medium">
                          <span>Active</span>
                          <Switch
                            aria-label="Active"
                            checked={asBool(policyDraft.active, true)}
                            onCheckedChange={(checked) =>
                              updatePolicyField("active", checked ? 1 : 0)
                            }
                          />
                        </label>
                      </div>

                      <label className="flex flex-col gap-1.5 text-sm">
                        <span className="font-medium">Short name</span>
                        <Input
                          value={asText(
                            policyDraft.short_name ?? policyDraft.shortName,
                          )}
                          onChange={(e) =>
                            updatePolicyField("short_name", e.target.value)
                          }
                        />
                      </label>

                      <label className="flex flex-col gap-1.5 text-sm">
                        <span className="font-medium">Sort order</span>
                        <Input
                          type="number"
                          min={0}
                          step={1}
                          value={String(
                            policyDraft.sort_order ??
                            policyDraft.sortOrder ??
                            0,
                          )}
                          onChange={(e) =>
                            updatePolicyField(
                              "sort_order",
                              Number(e.target.value || 0),
                            )
                          }
                        />
                      </label>
                    </CardContent>
                  </Card>

                  {/* Icon group */}
                  <Card>
                    <CardContent className="pt-6">
                      <label className="flex max-w-sm flex-col gap-1.5 text-sm">
                        <span className="font-medium">Icon</span>
                        <Select
                          value={asText(policyDraft.icon_id ?? policyDraft.iconId)}
                          onValueChange={(value) => {
                            updatePolicyField("icon_id", value ?? "");
                          }}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="No icon selected" />
                          </SelectTrigger>

                          <SelectContent>
                            {asText(policyDraft.icon_id ?? policyDraft.iconId) ? (
                              <SelectItem value={asText(policyDraft.icon_id ?? policyDraft.iconId)}>
                                {asText(policyDraft.icon_id ?? policyDraft.iconId)}
                              </SelectItem>
                            ) : null}
                          </SelectContent>
                        </Select>
                      </label>
                    </CardContent>
                  </Card>

                  {/* Descriptions group */}
                  <Card>
                    <CardContent className="grid grid-cols-1 gap-5 pt-6">
                      <label className="flex flex-col gap-1.5 text-sm">
                        <span className="font-medium">Short description</span>
                        <Textarea
                          className="min-h-24 resize-y"
                          value={asText(
                            policyDraft.short_description ??
                            policyDraft.shortDescription,
                          )}
                          onChange={(e) =>
                            updatePolicyField(
                              "short_description",
                              e.target.value,
                            )
                          }
                        />
                      </label>

                      <label className="flex flex-col gap-1.5 text-sm">
                        <span className="font-medium">Long description</span>
                        <Textarea
                          className="min-h-32 resize-y"
                          value={asText(
                            policyDraft.long_description ??
                            policyDraft.longDescription,
                          )}
                          onChange={(e) =>
                            updatePolicyField(
                              "long_description",
                              e.target.value,
                            )
                          }
                        />
                      </label>
                    </CardContent>
                  </Card>

                  {/* Eligibility and visibility group */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">
                        Eligibility and visibility
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                      <label className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2.5 text-sm">
                        <span>Enabled</span>
                        <Switch
                          checked={asBool(policyDraft.enabled, true)}
                          onCheckedChange={(checked) =>
                            updatePolicyField("enabled", checked ? 1 : 0)
                          }
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2.5 text-sm">
                        <span>Global</span>
                        <Switch
                          checked={asBool(policyDraft.is_global, false)}
                          onCheckedChange={(checked) =>
                            updatePolicyField("is_global", checked ? 1 : 0)
                          }
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2.5 text-sm">
                        <span>Member only</span>
                        <Switch
                          checked={asBool(policyDraft.member_only, false)}
                          onCheckedChange={(checked) =>
                            updatePolicyField("member_only", checked ? 1 : 0)
                          }
                        />
                      </label>
                    </CardContent>
                  </Card>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/40 pt-4">
                    <StatusBadge
                      label={
                        policyDirty
                          ? "Draft pending · Unsaved changes"
                          : "Published"
                      }
                    />
                    <ActionsRowButtonGroup
                      isNew={isCreatingPolicy}
                      hasDraft={policyDirty}
                      isDirty={policyDirty}
                      isSaving={saving}
                      isPublishing={saving}
                      onCancel={() => {
                        setIsCreatingPolicy(false);
                        const found = selectedPolicyId
                          ? policyById.get(selectedPolicyId)
                          : propertyPolicies[0];
                        setPolicyDraft(found ? { ...found } : null);
                        setPolicyDirty(false);
                      }}
                      onCancelDraft={() => {
                        setIsCreatingPolicy(false);
                        const found = selectedPolicyId
                          ? policyById.get(selectedPolicyId)
                          : propertyPolicies[0];
                        setPolicyDraft(found ? { ...found } : null);
                        setPolicyDirty(false);
                      }}
                      onSaveDraft={() => void handleSavePolicyContent()}
                      onEditDraft={() => void handleSavePolicyContent()}
                      onPublish={() => void handleSavePolicyContent()}
                    />
                  </div>
                </>
              )}
            </section>
          </div>
        </TabsContent>
      </Tabs>

      {/* Location legal URLs preserved from the existing record */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Legal links</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Privacy policy URL</span>
            <Input
              type="url"
              value={asText(legalValues.privacyPolicy)}
              onChange={(e) =>
                onLegalChange("privacyPolicy", e.target.value || null)
              }
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Terms and conditions URL</span>
            <Input
              type="url"
              value={asText(legalValues.termsConditions)}
              onChange={(e) =>
                onLegalChange("termsConditions", e.target.value || null)
              }
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Accessibility URL</span>
            <Input
              type="url"
              value={asText(legalValues.accessibility)}
              onChange={(e) =>
                onLegalChange("accessibility", e.target.value || null)
              }
            />
          </label>
        </CardContent>
      </Card>
    </div>
  );
}
