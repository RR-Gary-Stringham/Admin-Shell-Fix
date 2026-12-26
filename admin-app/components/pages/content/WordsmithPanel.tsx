"use client";

import {
  ItemCopyAssetEditor,
  type ItemCopyAssetEditorFeedback,
} from "@components/globals/ItemCopyAssetEditor";
import { ItemLayout } from "@components/layouts/ItemLayout";
import {
  PageLayout,
  type PageLayoutViewMode,
} from "@components/layouts/PageLayout";
import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { Button } from "@components/ui/button";
import { Card } from "@components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@components/ui/dialog";
import { ErrorPanel } from "@components/ui/panel-states";
import type { AdminApi } from "@lib/api";
import { cn } from "@lib/utils";
import {
  type AppCopyDefinitionView,
  type AppCopyGroupView,
  type AppCopyLocationOption,
  POLICY_LANGUAGE_GROUP,
  POLICY_LANGUAGE_MAX_LENGTH,
  validateAppCopyText,
} from "@_types/app-copy";
import { ArrowLeft, ArrowRight, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IconPicker } from "./IconPicker";

interface WordsmithResponse {
  groups?: AppCopyGroupView[];
  definitions: AppCopyDefinitionView[];
  locations: AppCopyLocationOption[];
  selectedLocationId: string | null;
}

interface CopyGroupSummary {
  id: string;
  name: string;
  description: string | null;
  sortOrder: number;
  definitions: AppCopyDefinitionView[];
  customizedCount: number;
}

interface CopySubgroupSlot {
  id: string;
  label: string;
  previewDescription: string | null;
  previewSubgroupDescription: string | null;
  showIcon: boolean;
  showHeadline: boolean;
  showSubheadline: boolean;
  showBody: boolean;
  isGlobal: boolean;
  headlineDef?: AppCopyDefinitionView;
  subheadlineDef?: AppCopyDefinitionView;
  bodyDef?: AppCopyDefinitionView;
  iconDef?: AppCopyDefinitionView;
}

interface FieldDraft {
  text?: string;
  iconId?: string | null;
}

const WORDSMITH_TITLE = "Wordsmith";
const WORDSMITH_DESCRIPTION =
  "Customize guest-facing policy labels and feature copy across your portfolio or override individual properties.";

function toGroupIdFallback(groupName: string): string {
  return groupName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getFieldLimit(def: AppCopyDefinitionView | undefined): number | undefined {
  if (!def) return undefined;
  if (
    typeof def.maxCharacters === "number" &&
    Number.isFinite(def.maxCharacters) &&
    def.maxCharacters > 0
  ) {
    return def.maxCharacters;
  }
  if (def.groupName === POLICY_LANGUAGE_GROUP) {
    return POLICY_LANGUAGE_MAX_LENGTH;
  }
  return undefined;
}

function getSavedOverrideText(
  def: AppCopyDefinitionView | undefined,
  locationId: string | null,
): string | null {
  if (!def) return null;
  const override = locationId ? def.propertyOverride : def.tenantOverride;
  if (!override) return null;
  return override.text !== null && override.text !== undefined
    ? override.text
    : null;
}

function getSavedOverrideIconId(
  def: AppCopyDefinitionView | undefined,
  locationId: string | null,
): string | null {
  if (!def) return null;
  const override = locationId ? def.propertyOverride : def.tenantOverride;
  if (!override) return null;
  return override.iconId !== null && override.iconId !== undefined
    ? override.iconId
    : null;
}

function hasTextOverride(
  def: AppCopyDefinitionView | undefined,
  locationId: string | null,
): boolean {
  return getSavedOverrideText(def, locationId) !== null;
}

function hasIconOverride(
  def: AppCopyDefinitionView | undefined,
  locationId: string | null,
): boolean {
  return getSavedOverrideIconId(def, locationId) !== null;
}

function hasAnyOverride(def: AppCopyDefinitionView): boolean {
  const tenantCustom =
    def.tenantOverride !== null &&
    (def.tenantOverride.text !== null || def.tenantOverride.iconId !== null);
  const propCustom =
    def.propertyOverride !== null &&
    (def.propertyOverride.text !== null || def.propertyOverride.iconId !== null);
  return tenantCustom || propCustom;
}

function makeDraftKey(locationId: string | null, copyKey: string): string {
  const scope = locationId ? `property:${locationId}` : "tenant";
  return `${scope}::${copyKey}`;
}

/**
 * Group definitions strictly by their metadata `subgroup` and bind fields
 * strictly by `contentSlot` (`headline` | `subheadline` | `body` | `icon`) and
 * `valueType`. No hardcoded copy keys or suffix inference.
 */
function buildSubgroupSlots(
  definitions: AppCopyDefinitionView[],
): CopySubgroupSlot[] {
  const sorted = [...definitions].sort((a, b) => a.sortOrder - b.sortOrder);
  const bySubgroup = new Map<string, AppCopyDefinitionView[]>();

  for (const def of sorted) {
    const groupKey = def.subgroup?.trim() || def.copyKey;
    const list = bySubgroup.get(groupKey) ?? [];
    list.push(def);
    bySubgroup.set(groupKey, list);
  }

  const slots: CopySubgroupSlot[] = [];

  for (const [subgroupKey, defs] of bySubgroup.entries()) {
    let headlineDef: AppCopyDefinitionView | undefined;
    let subheadlineDef: AppCopyDefinitionView | undefined;
    let bodyDef: AppCopyDefinitionView | undefined;
    let iconDef: AppCopyDefinitionView | undefined;
    const extras: AppCopyDefinitionView[] = [];

    for (const def of defs) {
      const slotName = def.contentSlot?.trim().toLowerCase();
      if (def.valueType === "icon" || slotName === "icon") {
        if (!iconDef) iconDef = def;
        else extras.push(def);
      } else if (slotName === "headline") {
        if (!headlineDef) headlineDef = def;
        else extras.push(def);
      } else if (slotName === "subheadline") {
        if (!subheadlineDef) subheadlineDef = def;
        else extras.push(def);
      } else if (slotName === "body") {
        if (!bodyDef) bodyDef = def;
        else extras.push(def);
      } else {
        extras.push(def);
      }
    }

    const subgroupHeading =
      defs.find((d) => d.subgroup?.trim())?.subgroup?.trim() ??
      headlineDef?.portalName ??
      defs[0]?.portalName ??
      subgroupKey;
    const previewDescription =
      headlineDef?.description?.trim() ??
      defs.find((d) => d.description?.trim())?.description?.trim() ??
      null;

    if (headlineDef || subheadlineDef || bodyDef || iconDef) {
      const slotDefs = [headlineDef, subheadlineDef, bodyDef, iconDef].filter(
        (d): d is AppCopyDefinitionView => Boolean(d),
      );
      slots.push({
        id: subgroupKey,
        label: subgroupHeading,
        previewDescription,
        previewSubgroupDescription: null,
        showIcon: Boolean(iconDef),
        showHeadline: Boolean(headlineDef),
        showSubheadline: Boolean(subheadlineDef),
        showBody: Boolean(bodyDef),
        isGlobal:
          slotDefs.length > 0 && slotDefs.every((def) => def.isGlobal),
        headlineDef,
        subheadlineDef,
        bodyDef,
        iconDef,
      });
    }

    // Ensure definitions with duplicate or unmapped slots still render cleanly
    for (const extra of extras) {
      const isIcon = extra.valueType === "icon";
      slots.push({
        id: `${subgroupKey}::${extra.copyKey}`,
        label: extra.portalName,
        previewDescription: extra.description?.trim() ?? null,
        previewSubgroupDescription: extra.subgroup?.trim() ?? null,
        showIcon: isIcon,
        showHeadline: !isIcon,
        showSubheadline: false,
        showBody: false,
        isGlobal: extra.isGlobal,
        headlineDef: isIcon ? undefined : extra,
        iconDef: isIcon ? extra : undefined,
      });
    }
  }

  return slots;
}

function WordsmithGroupSkeleton() {
  return (
    <div
      className="space-y-4"
      aria-busy="true"
      aria-label="Loading copy group"
    >
      {[0, 1, 2].map((card) => (
        <Card key={card} className="p-(--ap-card-padding,1.25rem) sm:p-6">
          <div className="grid gap-5 lg:grid-cols-[minmax(260px,0.9fr)_minmax(0,1.4fr)]">
            <div className="h-32 animate-pulse bg-muted/50" />
            <div className="space-y-3">
              <div className="h-16 animate-pulse bg-muted/60" />
              <div className="h-24 animate-pulse bg-muted/50" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

interface CopySlotCardProps {
  api: AdminApi;
  slot: CopySubgroupSlot;
  locationId: string | null;
  locationName: string | null;
  drafts: Record<string, FieldDraft>;
  disabled: boolean;
  onDraftChange: (copyKey: string, next: FieldDraft | null) => void;
  onReloadCanonical: () => Promise<boolean>;
}

function CopySlotCard({
  api,
  slot,
  locationId,
  locationName,
  drafts,
  disabled,
  onDraftChange,
  onReloadCanonical,
}: CopySlotCardProps) {
  const scope = locationId ? "property" : "tenant";
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<ItemCopyAssetEditorFeedback | null>(
    null,
  );
  const [iconDialogOpen, setIconDialogOpen] = useState(false);

  const readTextState = (def: AppCopyDefinitionView | undefined) => {
    const savedOverride = getSavedOverrideText(def, locationId);
    const baseline = savedOverride ?? "";
    const draft = def ? drafts[makeDraftKey(locationId, def.copyKey)] : undefined;
    const value = draft && draft.text !== undefined ? draft.text : baseline;
    const dirty = Boolean(def) && value !== baseline;
    const hasOverride = savedOverride !== null;
    const explicitEmpty = savedOverride === "";
    const preview = dirty
      ? value
      : (def?.effectiveText ?? def?.defaultText ?? null);
    const fieldDisabled = disabled || Boolean(locationId && def?.isGlobal);
    const note =
      locationId && def?.isGlobal
        ? "Global — portfolio only"
        : explicitEmpty && !dirty
          ? "Explicit empty override"
          : null;
    return {
      value,
      baseline,
      dirty,
      hasOverride,
      preview,
      fieldDisabled,
      note,
    };
  };

  const headlineState = readTextState(slot.headlineDef);
  const subheadlineState = readTextState(slot.subheadlineDef);
  const bodyState = readTextState(slot.bodyDef);

  const savedIconOverride = getSavedOverrideIconId(slot.iconDef, locationId);
  const iconDraft = slot.iconDef
    ? drafts[makeDraftKey(locationId, slot.iconDef.copyKey)]
    : undefined;
  const iconOverrideId =
    iconDraft && iconDraft.iconId !== undefined
      ? iconDraft.iconId
      : savedIconOverride;
  const iconDirty = Boolean(slot.iconDef) && iconOverrideId !== savedIconOverride;
  const iconHasOverride = savedIconOverride !== null;
  const iconDisabled =
    disabled || Boolean(locationId && slot.iconDef?.isGlobal);
  const iconPreviewSrc = iconDirty
    ? iconOverrideId
      ? `/api/icons/${encodeURIComponent(iconOverrideId)}.svg${locationId ? `?location=${encodeURIComponent(locationId)}` : ""}`
      : (slot.iconDef?.defaultIconPath ?? null)
    : (slot.iconDef?.effectiveIconPath ?? slot.iconDef?.defaultIconPath ?? null);

  const dirty =
    headlineState.dirty ||
    subheadlineState.dirty ||
    bodyState.dirty ||
    iconDirty;

  const hasScopeOverride =
    headlineState.hasOverride ||
    subheadlineState.hasOverride ||
    bodyState.hasOverride ||
    iconHasOverride;

  const validationError = (() => {
    const check = (
      def: AppCopyDefinitionView | undefined,
      state: ReturnType<typeof readTextState>,
    ) => {
      if (!def || !state.dirty) return null;
      const err = validateAppCopyText(
        def.groupName,
        state.value,
        def.maxCharacters,
      );
      return err ? err.replaceAll("_", " ") : null;
    };
    return (
      check(slot.headlineDef, headlineState) ??
      check(slot.subheadlineDef, subheadlineState) ??
      check(slot.bodyDef, bodyState)
    );
  })();

  const clearSlotDrafts = () => {
    for (const def of [
      slot.headlineDef,
      slot.subheadlineDef,
      slot.bodyDef,
      slot.iconDef,
    ]) {
      if (def) onDraftChange(def.copyKey, null);
    }
  };

  async function handleSave() {
    if (validationError || !dirty || disabled) return;
    setBusy(true);
    setFeedback(null);

    try {
      const scopePayload = locationId ? { scope, locationId } : { scope };
      const updates: Array<Promise<unknown>> = [];
      const savedKeys: string[] = [];

      const queueText = (
        def: AppCopyDefinitionView | undefined,
        state: ReturnType<typeof readTextState>,
      ) => {
        if (!def || !state.dirty || state.fieldDisabled) return;
        savedKeys.push(def.copyKey);
        updates.push(
          api.put(`/api/admin/app-copy/${encodeURIComponent(def.copyKey)}`, {
            ...scopePayload,
            text: state.value,
          }),
        );
      };

      queueText(slot.headlineDef, headlineState);
      queueText(slot.subheadlineDef, subheadlineState);
      queueText(slot.bodyDef, bodyState);

      if (slot.iconDef && iconDirty && !iconDisabled) {
        savedKeys.push(slot.iconDef.copyKey);
        updates.push(
          api.put(
            `/api/admin/app-copy/${encodeURIComponent(slot.iconDef.copyKey)}`,
            iconOverrideId
              ? { ...scopePayload, iconId: iconOverrideId }
              : { ...scopePayload, inherit: true },
          ),
        );
      }

      if (!updates.length) return;
      await Promise.all(updates);
      const refreshed = await onReloadCanonical();
      if (refreshed) {
        for (const key of savedKeys) onDraftChange(key, null);
        setFeedback({ kind: "ok", text: "Changes saved." });
      } else {
        setFeedback({
          kind: "error",
          text: "Saved, but failed to refresh resolved copy. Reload to verify.",
        });
      }
    } catch (cause) {
      // Retain drafts on rejected write so the user can fix and retry
      setFeedback({
        kind: "error",
        text: cause instanceof Error ? cause.message : String(cause),
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    if (dirty) {
      clearSlotDrafts();
      setFeedback(null);
      return;
    }
    if (!hasScopeOverride || disabled) return;

    setBusy(true);
    setFeedback(null);
    try {
      const scopePayload = locationId ? { scope, locationId } : { scope };
      const resets: Array<Promise<unknown>> = [];
      for (const def of [
        slot.headlineDef,
        slot.subheadlineDef,
        slot.bodyDef,
        slot.iconDef,
      ]) {
        if (!def) continue;
        if (locationId && def.isGlobal) continue;
        if (hasTextOverride(def, locationId) || hasIconOverride(def, locationId)) {
          resets.push(
            api.put(`/api/admin/app-copy/${encodeURIComponent(def.copyKey)}`, {
              ...scopePayload,
              inherit: true,
            }),
          );
        }
      }
      if (!resets.length) return;
      await Promise.all(resets);
      const refreshed = await onReloadCanonical();
      if (refreshed) {
        clearSlotDrafts();
        setFeedback({ kind: "ok", text: "Reverted to inherited copy." });
      } else {
        setFeedback({
          kind: "error",
          text: "Override cleared, but failed to refresh resolved copy. Reload to verify.",
        });
      }
    } catch (cause) {
      setFeedback({
        kind: "error",
        text: cause instanceof Error ? cause.message : String(cause),
      });
    } finally {
      setBusy(false);
    }
  }

  const helperText =
    locationId && slot.isGlobal
      ? "Global definition — switch to Portfolio to edit"
      : locationId
        ? hasScopeOverride
          ? `Property override active for ${locationName ?? locationId}`
          : `Editing for ${locationName ?? locationId} — saves as a property override`
        : hasScopeOverride
          ? "Portfolio override saved"
          : null;

  return (
    <>
      <ItemCopyAssetEditor
        showIcon={slot.showIcon}
        showHeadline={slot.showHeadline}
        showSubheadline={slot.showSubheadline}
        showBody={slot.showBody}
        previewHeading={slot.label}
        previewDescription={slot.previewDescription}
        iconId={iconOverrideId}
        iconSrc={iconPreviewSrc}
        iconSource={slot.iconDef?.source ?? null}
        iconName={slot.label}
        iconLabel={slot.iconDef?.portalName ?? "Icon"}
        iconTooltip={
          slot.iconDef?.description ??
          "Select an icon from your registry for this slot."
        }
        iconDisabled={iconDisabled}
        iconRemoveDisabled={!iconHasOverride && !iconDirty}
        onSelectIcon={() => setIconDialogOpen(true)}
        onRemoveIcon={() => {
          if (!slot.iconDef) return;
          setFeedback(null);
          onDraftChange(slot.iconDef.copyKey, { iconId: null });
        }}
        headline={headlineState.value}
        headlinePreview={headlineState.preview}
        headlineSource={slot.headlineDef?.source ?? null}
        headlineDisabled={headlineState.fieldDisabled}
        headlineNote={headlineState.note}
        onHeadlineChange={(value) => {
          if (!slot.headlineDef) return;
          setFeedback(null);
          onDraftChange(slot.headlineDef.copyKey, { text: value });
        }}
        headlineLabel={slot.headlineDef?.portalName ?? "Headline"}
        headlineTooltip={slot.headlineDef?.description ?? undefined}
        headlinePlaceholder={slot.headlineDef?.defaultText ?? ""}
        headlineMaxLength={getFieldLimit(slot.headlineDef)}
        subheadline={subheadlineState.value}
        subheadlinePreview={subheadlineState.preview}
        subheadlineSource={slot.subheadlineDef?.source ?? null}
        subheadlineDisabled={subheadlineState.fieldDisabled}
        subheadlineNote={subheadlineState.note}
        onSubheadlineChange={(value) => {
          if (!slot.subheadlineDef) return;
          setFeedback(null);
          onDraftChange(slot.subheadlineDef.copyKey, { text: value });
        }}
        subheadlineLabel={slot.subheadlineDef?.portalName ?? "Subheadline"}
        subheadlineTooltip={slot.subheadlineDef?.description ?? undefined}
        subheadlinePlaceholder={slot.subheadlineDef?.defaultText ?? ""}
        subheadlineMaxLength={getFieldLimit(slot.subheadlineDef)}
        body={bodyState.value}
        bodyPreview={bodyState.preview}
        bodySource={slot.bodyDef?.source ?? null}
        bodyDisabled={bodyState.fieldDisabled}
        bodyNote={bodyState.note}
        onBodyChange={(value) => {
          if (!slot.bodyDef) return;
          setFeedback(null);
          onDraftChange(slot.bodyDef.copyKey, { text: value });
        }}
        bodyLabel={slot.bodyDef?.portalName ?? "Body"}
        bodyTooltip={slot.bodyDef?.description ?? undefined}
        bodyPlaceholder={slot.bodyDef?.defaultText ?? ""}
        bodyMaxLength={getFieldLimit(slot.bodyDef)}
        bodySingleLine={slot.bodyDef?.groupName === POLICY_LANGUAGE_GROUP}
        showGlobalToggle={true}
        isGlobal={slot.isGlobal}
        globalDisabled={true}
        globalTooltip="Global definitions are shared across all properties and cannot be overridden per location."
        error={validationError}
        feedback={feedback}
        helperText={helperText}
        dirty={dirty}
        saving={busy}
        disabled={disabled}
        canReset={dirty || (hasScopeOverride && !(locationId && slot.isGlobal))}
        resetLabel={dirty ? "Discard changes" : "Reset to inherited copy"}
        onSave={() => void handleSave()}
        onReset={() => void handleReset()}
      />

      {slot.showIcon && slot.iconDef ? (
        <Dialog open={iconDialogOpen} onOpenChange={setIconDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Select Icon</DialogTitle>
              <DialogDescription>
                Choose an active icon from your library for {slot.label}.
              </DialogDescription>
            </DialogHeader>
            <IconPicker
              api={api}
              label="Registry icon"
              value={iconOverrideId}
              locationId={locationId}
              disabled={iconDisabled}
              onChange={(nextIconId) => {
                if (!slot.iconDef) return;
                setFeedback(null);
                onDraftChange(slot.iconDef.copyKey, { iconId: nextIconId });
              }}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIconDialogOpen(false)}
              >
                Done
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}

export function WordsmithPanel({
  api,
  pageMeta,
  initialItemId,
  expectedLocationId = null,
}: {
  api: AdminApi;
  pageMeta?: SectionPageMeta;
  initialItemId?: string | null;
  expectedLocationId?: string | null;
}) {
  const router = useRouter();
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
    initialItemId ?? null,
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState<PageLayoutViewMode>("cards");

  const [data, setData] = useState<WordsmithResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, FieldDraft>>({});
  const requestSeq = useRef(0);

  const activeItemParam = pageMeta
    ? (initialItemId ?? null)
    : selectedGroupId;

  const fetchCanonical = useCallback(async (): Promise<boolean> => {
    const seq = ++requestSeq.current;
    setLoading(true);
    try {
      const response = await api.get<WordsmithResponse>("/api/admin/app-copy");
      if (seq !== requestSeq.current) return false;
      const responseLoc = response.selectedLocationId ?? null;
      if (
        expectedLocationId !== null &&
        responseLoc !== null &&
        responseLoc !== expectedLocationId
      ) {
        return false;
      }
      setData(response);
      setError(null);
      return true;
    } catch (cause) {
      if (seq !== requestSeq.current) return false;
      setError(cause instanceof Error ? cause.message : String(cause));
      return false;
    } finally {
      if (seq === requestSeq.current) {
        setLoading(false);
      }
    }
  }, [api, expectedLocationId]);

  useEffect(() => {
    const seq = ++requestSeq.current;
    const run = async () => {
      try {
        const response = await api.get<WordsmithResponse>("/api/admin/app-copy");
        if (seq !== requestSeq.current) return;
        const responseLoc = response.selectedLocationId ?? null;
        if (
          expectedLocationId !== null &&
          responseLoc !== null &&
          responseLoc !== expectedLocationId
        ) {
          return;
        }
        setData(response);
        setError(null);
      } catch (cause) {
        if (seq !== requestSeq.current) return;
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        if (seq === requestSeq.current) {
          setLoading(false);
        }
      }
    };
    void run();
    return () => {
      requestSeq.current += 1;
    };
  }, [api, expectedLocationId]);

  const activeLocation = data?.selectedLocationId ?? null;
  const scopeMismatch =
    expectedLocationId !== activeLocation && data !== null && error === null;
  const staleErrorScope =
    expectedLocationId !== activeLocation && error !== null;

  const locations = useMemo(() => data?.locations ?? [], [data?.locations]);
  const locationName = useMemo(
    () =>
      activeLocation
        ? (locations.find((entry) => entry.id === activeLocation)?.name ??
          activeLocation)
        : null,
    [activeLocation, locations],
  );

  const definitions = useMemo(
    () => data?.definitions ?? [],
    [data?.definitions],
  );

  // Build Main Layout cards strictly from the API `groups` catalog (including empty groups)
  const groups = useMemo<CopyGroupSummary[]>(() => {
    const catalog = data?.groups;
    const map = new Map<string, CopyGroupSummary>();

    if (Array.isArray(catalog) && catalog.length > 0) {
      for (const group of [...catalog].sort(
        (a, b) => a.sortOrder - b.sortOrder,
      )) {
        map.set(group.id, {
          id: group.id,
          name: group.name,
          description: group.description?.trim() || null,
          sortOrder: group.sortOrder,
          definitions: [],
          customizedCount: 0,
        });
      }
    }

    for (const def of definitions) {
      const targetId =
        (def.groupId && map.has(def.groupId) ? def.groupId : null) ??
        [...map.values()].find((g) => g.name === def.groupName)?.id ??
        def.groupId ??
        toGroupIdFallback(def.groupName);

      let summary = map.get(targetId);
      if (!summary) {
        summary = {
          id: targetId,
          name: def.groupName,
          description: def.description?.trim() || null,
          sortOrder: map.size + 1,
          definitions: [],
          customizedCount: 0,
        };
        map.set(targetId, summary);
      }

      summary.definitions.push(def);
      if (hasAnyOverride(def)) {
        summary.customizedCount += 1;
      }
    }

    return [...map.values()].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [data?.groups, definitions]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups.filter((group) => {
      if (statusFilter === "customized" && group.customizedCount === 0) {
        return false;
      }
      if (!q) return true;
      const groupHaystack =
        `${group.name} ${group.description ?? ""}`.toLowerCase();
      if (groupHaystack.includes(q)) return true;
      return group.definitions.some((def) =>
        `${def.portalName} ${def.subgroup ?? ""} ${def.copyKey} ${def.defaultText} ${def.effectiveText ?? ""}`
          .toLowerCase()
          .includes(q),
      );
    });
  }, [groups, search, statusFilter]);

  const handleDraftChange = useCallback(
    (copyKey: string, next: FieldDraft | null) => {
      const key = makeDraftKey(activeLocation, copyKey);
      setDrafts((prev) => {
        if (next === null) {
          if (!(key in prev)) return prev;
          const copy = { ...prev };
          delete copy[key];
          return copy;
        }
        return {
          ...prev,
          [key]: { ...prev[key], ...next },
        };
      });
    },
    [activeLocation],
  );

  const openGroup = (groupId: string) => {
    if (pageMeta) {
      router.push(`/wordsmith/${encodeURIComponent(groupId)}`);
      return;
    }
    setSelectedGroupId(groupId);
  };

  const returnToDirectory = () => {
    if (pageMeta) {
      router.push("/wordsmith");
      return;
    }
    setSelectedGroupId(null);
    void fetchCanonical();
  };

  const baseBreadcrumb = pageMeta?.breadcrumb ?? [{ label: WORDSMITH_TITLE }];
  const title = pageMeta?.title ?? WORDSMITH_TITLE;
  const description = pageMeta?.description ?? WORDSMITH_DESCRIPTION;

  // ── ItemLayout Detail View (/wordsmith/[groupId]) ──────────────────────────
  if (activeItemParam) {
    const activeGroup =
      groups.find(
        (group) =>
          group.id === activeItemParam ||
          toGroupIdFallback(group.name) === activeItemParam ||
          group.name.toLowerCase() === activeItemParam.toLowerCase(),
      ) ?? null;

    const subgroupSlots = activeGroup
      ? buildSubgroupSlots(activeGroup.definitions)
      : [];

    const itemTitle =
      activeGroup?.name ??
      (loading && !data ? "Loading copy group…" : activeItemParam);
    const itemBreadcrumb = [
      ...baseBreadcrumb.map((seg) =>
        seg.href === "/wordsmith" ? { ...seg, onClick: returnToDirectory } : seg,
      ),
      { label: itemTitle },
    ];

    return (
      <PageLayout
        breadcrumb={itemBreadcrumb}
        title={title}
        description={description}
        directoryMode={false}
      >
        <ItemLayout
          title={itemTitle}
          tooltip={
            activeGroup?.description ??
            "Edit guest-facing copy items in this group."
          }
          showTabs={false}
          showDropdown={true}
          items={groups.map((group) => ({
            id: group.id,
            title: group.name,
            subtitle: `${group.definitions.length} field${group.definitions.length === 1 ? "" : "s"}`,
            active: group.customizedCount > 0,
          }))}
          selectedItemId={activeGroup?.id ?? null}
          onSelectItem={openGroup}
          dropdownLabel="Switch copy group"
          dropdownPlaceholder="Select copy group"
          showActiveToggle={false}
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={returnToDirectory}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                <span>All copy groups</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void fetchCanonical()}
                disabled={loading}
              >
                <RefreshCw
                  className={cn("size-3.5", loading && "animate-spin")}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </Button>
            </div>

            {(loading && !data) || scopeMismatch ? (
              <WordsmithGroupSkeleton />
            ) : error || staleErrorScope ? (
              <ErrorPanel
                message={error ?? "Unable to load selected location."}
                onRetry={() => void fetchCanonical()}
              />
            ) : !activeGroup ? (
              <Card className="flex min-h-48 flex-col items-center justify-center gap-3 p-(--ap-card-padding,1.5rem) text-center">
                <p className="font-(family-name:--ap-font-subheading) text-base font-medium text-foreground">
                  Copy group not found
                </p>
                <p className="max-w-md text-sm text-muted-foreground">
                  No copy group matches{" "}
                  <span className="font-mono text-xs">{activeItemParam}</span>.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={returnToDirectory}
                >
                  Back to Wordsmith
                </Button>
              </Card>
            ) : subgroupSlots.length === 0 ? (
              <Card className="flex min-h-48 flex-col items-center justify-center gap-2 p-(--ap-card-padding,1.5rem) text-center text-sm text-muted-foreground">
                No copy definitions are assigned to this group yet.
              </Card>
            ) : (
              <div className="space-y-5">
                {subgroupSlots.map((slot) => (
                  <CopySlotCard
                    key={`${activeLocation ?? "tenant"}::${slot.id}`}
                    api={api}
                    slot={slot}
                    locationId={activeLocation}
                    locationName={locationName}
                    drafts={drafts}
                    disabled={loading}
                    onDraftChange={handleDraftChange}
                    onReloadCanonical={fetchCanonical}
                  />
                ))}
              </div>
            )}
          </div>
        </ItemLayout>
      </PageLayout>
    );
  }

  // ── Main Directory View (/wordsmith) ───────────────────────────────────────
  // Breadcrumbs / Heading / Description
  // SearchBar | Filter Dropdown | List/Card view Toggle
  return (
    <PageLayout
      breadcrumb={baseBreadcrumb}
      title={title}
      description={description}
      directoryMode={true}
      showTabs={false}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search copy groups..."
      searchAriaLabel="Search copy groups"
      filters={[
        {
          id: "wordsmith-status-filter",
          value: statusFilter,
          onChange: setStatusFilter,
          ariaLabel: "Filter copy groups",
          placeholder: "All",
          options: [
            { value: "all", label: "All" },
            { value: "customized", label: "Customized" },
          ],
        },
      ]}
      viewMode={viewMode}
      onViewModeChange={setViewMode}
      items={filteredGroups}
      keyExtractor={(group) => group.id}
      gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      emptyState={
        <div className="space-y-4">
          {error ? (
            <ErrorPanel
              message={error}
              onRetry={() => void fetchCanonical()}
            />
          ) : null}
          <Card className="flex min-h-48 flex-col items-center justify-center gap-2 p-(--ap-card-padding,1.5rem) text-center text-sm text-muted-foreground">
            {loading && !data
              ? "Loading copy groups…"
              : "No copy groups match the selected filters."}
          </Card>
        </div>
      }
      renderCard={(group) => (
        <button
          type="button"
          onClick={() => openGroup(group.id)}
          className="group flex h-full cursor-pointer flex-col justify-between gap-6 rounded-(--ap-card-radius,var(--radius)) border border-border/60 bg-card p-(--ap-card-padding,1.5rem) text-left transition-colors hover:border-foreground/40 hover:bg-foreground/3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="min-w-0 space-y-2">
            <h2 className="wrap-break-words font-(family-name:--ap-font-headline) text-lg font-semibold leading-snug text-foreground">
              {group.name}
            </h2>
            {group.description ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {group.description}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border/35 pt-3 text-xs">
            <span className="font-(family-name:--ap-font-label) text-muted-foreground">
              <span className="font-(family-name:--ap-font-number) tabular-nums">
                {group.definitions.length} field
                {group.definitions.length === 1 ? "" : "s"}
              </span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span
                className={cn(
                  group.customizedCount > 0 && "font-medium text-foreground",
                )}
              >
                {group.customizedCount > 0
                  ? `${group.customizedCount} customized`
                  : "System default"}
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 font-(family-name:--ap-font-button) font-medium text-foreground opacity-80 transition-opacity group-hover:opacity-100">
              <span>Open</span>
              <ArrowRight
                className="size-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </button>
      )}
      renderListItem={(group) => (
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-foreground/3">
          <div className="min-w-0 flex-1 space-y-1">
            <button
              type="button"
              onClick={() => openGroup(group.id)}
              className="cursor-pointer border-0 bg-transparent p-0 text-left font-(family-name:--ap-font-subheading) text-base font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:underline"
            >
              {group.name}
            </button>
            {group.description ? (
              <p className="text-sm text-muted-foreground">
                {group.description}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-4">
            <span className="font-(family-name:--ap-font-label) text-xs text-muted-foreground">
              <span className="font-(family-name:--ap-font-number) tabular-nums">
                {group.definitions.length} field
                {group.definitions.length === 1 ? "" : "s"}
              </span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span
                className={cn(
                  group.customizedCount > 0 && "font-medium text-foreground",
                )}
              >
                {group.customizedCount > 0
                  ? `${group.customizedCount} customized`
                  : "System default"}
              </span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={`Open ${group.name}`}
              onClick={() => openGroup(group.id)}
            >
              Open
            </Button>
          </div>
        </div>
      )}
    />
  );
}
