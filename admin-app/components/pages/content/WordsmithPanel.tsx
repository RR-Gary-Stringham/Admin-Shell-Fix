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
import { useAdminResource } from "@lib/use-admin-resource";
import { cn } from "@lib/utils";
import {
  type AppCopyDefinitionView,
  FEATURE_SECTION_SLOTS,
  POLICY_LANGUAGE_GROUP,
  POLICY_LANGUAGE_MAX_LENGTH,
  validateAppCopyText,
} from "@_types/app-copy";
import { ArrowLeft, ArrowRight, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { IconPicker } from "./IconPicker";

interface LocationOption {
  id: string;
  name: string;
  slug: string;
}

/** Extended shape accommodating optional D1 subgroup description columns. */
interface WordsmithDefinition extends AppCopyDefinitionView {
  subgroupDescription?: string | null;
  subgroup_description?: string | null;
}

interface WordsmithResponse {
  definitions: WordsmithDefinition[];
  locations: LocationOption[];
  selectedLocationId: string | null;
}

interface CopyGroupSummary {
  slug: string;
  name: string;
  description: string | null;
  definitions: WordsmithDefinition[];
  customizedCount: number;
}

interface CopyAssetSlot {
  id: string;
  label: string;
  previewDescription: string | null;
  previewSubgroupDescription: string | null;
  showIcon: boolean;
  showHeadline: boolean;
  showSubheadline: boolean;
  showBody: boolean;
  headlineDef?: WordsmithDefinition;
  headlineLabel?: string;
  subheadlineDef?: WordsmithDefinition;
  subheadlineLabel?: string;
  bodyDef?: WordsmithDefinition;
  bodyLabel?: string;
  bodySingleLine?: boolean;
  iconDef?: WordsmithDefinition;
}

const WORDSMITH_TITLE = "Wordsmith";
const WORDSMITH_DESCRIPTION =
  "Customize guest-facing policy labels and feature copy across your portfolio or override individual properties.";

function toGroupSlug(groupName: string): string {
  return groupName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getSubgroupDescription(
  ...defs: (WordsmithDefinition | undefined)[]
): string | null {
  for (const def of defs) {
    const val = def?.subgroupDescription ?? def?.subgroup_description;
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return null;
}

function getDescription(
  ...defs: (WordsmithDefinition | undefined)[]
): string | null {
  for (const def of defs) {
    if (typeof def?.description === "string" && def.description.trim()) {
      return def.description.trim();
    }
  }
  return null;
}

/**
 * Group flat `sys_app_copy` definitions into logical `ItemCopyAssetEditor` slots:
 * - Feature Section pairs headline_i + paragraph_i (+ optional icon_i)
 * - Policy Language pairs each primary label with its matching `_subtitle`
 * - Any other keys render cleanly as standalone single-field editors
 */
function buildGroupSlots(definitions: WordsmithDefinition[]): CopyAssetSlot[] {
  const byKey = new Map(definitions.map((def) => [def.copyKey, def]));
  const consumed = new Set<string>();
  const slots: CopyAssetSlot[] = [];

  for (const featureSlot of FEATURE_SECTION_SLOTS) {
    const headlineDef = byKey.get(featureSlot.headline);
    const bodyDef = byKey.get(featureSlot.paragraph);
    const iconDef = byKey.get(featureSlot.icon);
    if (!headlineDef && !bodyDef && !iconDef) continue;

    if (headlineDef) consumed.add(headlineDef.copyKey);
    if (bodyDef) consumed.add(bodyDef.copyKey);
    if (iconDef) consumed.add(iconDef.copyKey);

    slots.push({
      id: `feature-slot-${featureSlot.index}`,
      label: headlineDef?.portalName ?? `Feature ${featureSlot.index}`,
      previewDescription: getDescription(headlineDef, bodyDef, iconDef),
      previewSubgroupDescription: getSubgroupDescription(
        headlineDef,
        bodyDef,
        iconDef,
      ),
      showIcon: Boolean(iconDef),
      showHeadline: Boolean(headlineDef),
      showSubheadline: false,
      showBody: Boolean(bodyDef),
      headlineDef,
      headlineLabel: headlineDef?.portalName ?? "Headline",
      bodyDef,
      bodyLabel: bodyDef?.portalName ?? "Body",
      bodySingleLine: false,
      iconDef,
    });
  }

  for (const def of definitions) {
    if (consumed.has(def.copyKey)) continue;

    const subtitleKey = `${def.copyKey}_subtitle`;
    const subtitleDef =
      !def.copyKey.endsWith("_subtitle") && byKey.has(subtitleKey)
        ? byKey.get(subtitleKey)
        : undefined;

    if (subtitleDef && !consumed.has(subtitleDef.copyKey)) {
      consumed.add(def.copyKey);
      consumed.add(subtitleDef.copyKey);
      slots.push({
        id: def.copyKey,
        label: def.portalName,
        previewDescription: getDescription(def, subtitleDef),
        previewSubgroupDescription: getSubgroupDescription(def, subtitleDef),
        showIcon: false,
        showHeadline: true,
        showSubheadline: false,
        showBody: true,
        headlineDef: def,
        headlineLabel: def.portalName,
        bodyDef: subtitleDef,
        bodyLabel: subtitleDef.portalName,
        bodySingleLine: def.groupName === POLICY_LANGUAGE_GROUP,
      });
      continue;
    }

    consumed.add(def.copyKey);
    const isIcon = def.valueType === "icon";
    slots.push({
      id: def.copyKey,
      label: def.portalName,
      previewDescription: getDescription(def),
      previewSubgroupDescription: getSubgroupDescription(def),
      showIcon: isIcon,
      showHeadline: !isIcon,
      showSubheadline: false,
      showBody: false,
      headlineDef: isIcon ? undefined : def,
      headlineLabel: def.portalName,
      iconDef: isIcon ? def : undefined,
    });
  }

  return slots;
}

function getEditableText(
  def: WordsmithDefinition | undefined,
  locationId: string | null,
): string {
  if (!def) return "";
  if (locationId) {
    return (
      def.propertyOverride?.text ??
      def.tenantOverride?.text ??
      def.defaultText ??
      ""
    );
  }
  return def.tenantOverride?.text ?? def.defaultText ?? "";
}

function getEditableIconId(
  def: WordsmithDefinition | undefined,
  locationId: string | null,
): string | null {
  if (!def) return null;
  if (locationId) {
    return (
      def.propertyOverride?.iconId ??
      def.tenantOverride?.iconId ??
      def.effectiveIconId ??
      null
    );
  }
  return def.tenantOverride?.iconId ?? def.effectiveIconId ?? null;
}

function hasActiveOverride(
  def: WordsmithDefinition | undefined,
  locationId: string | null,
): boolean {
  if (!def) return false;
  return locationId
    ? def.propertyOverride !== null
    : def.tenantOverride !== null;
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
  slot: CopyAssetSlot;
  locationId: string | null;
  locationName: string | null;
  onSaved: () => void;
}

function CopySlotCard({
  api,
  slot,
  locationId,
  locationName,
  onSaved,
}: CopySlotCardProps) {
  const scope = locationId ? "property" : "tenant";
  const initialHeadline = getEditableText(slot.headlineDef, locationId);
  const initialSubheadline = getEditableText(slot.subheadlineDef, locationId);
  const initialBody = getEditableText(slot.bodyDef, locationId);
  const initialIconId = getEditableIconId(slot.iconDef, locationId);

  const syncKey = `${scope}:${locationId ?? ""}:${initialHeadline}\0${initialSubheadline}\0${initialBody}\0${initialIconId ?? ""}`;
  const [draft, setDraft] = useState<{
    key: string;
    headline: string;
    subheadline: string;
    body: string;
    iconId: string | null;
    feedback: ItemCopyAssetEditorFeedback | null;
  }>({
    key: syncKey,
    headline: initialHeadline,
    subheadline: initialSubheadline,
    body: initialBody,
    iconId: initialIconId,
    feedback: null,
  });

  const headline = draft.key === syncKey ? draft.headline : initialHeadline;
  const subheadline =
    draft.key === syncKey ? draft.subheadline : initialSubheadline;
  const body = draft.key === syncKey ? draft.body : initialBody;
  const iconId = draft.key === syncKey ? draft.iconId : initialIconId;
  const feedback = draft.key === syncKey ? draft.feedback : null;

  const [busy, setBusy] = useState(false);
  const [iconDialogOpen, setIconDialogOpen] = useState(false);

  const updateDraft = (
    patch: Partial<{
      headline: string;
      subheadline: string;
      body: string;
      iconId: string | null;
      feedback: ItemCopyAssetEditorFeedback | null;
    }>,
  ) =>
    setDraft((prev) => ({
      key: syncKey,
      headline:
        patch.headline !== undefined
          ? patch.headline
          : prev.key === syncKey
            ? prev.headline
            : initialHeadline,
      subheadline:
        patch.subheadline !== undefined
          ? patch.subheadline
          : prev.key === syncKey
            ? prev.subheadline
            : initialSubheadline,
      body:
        patch.body !== undefined
          ? patch.body
          : prev.key === syncKey
            ? prev.body
            : initialBody,
      iconId:
        patch.iconId !== undefined
          ? patch.iconId
          : prev.key === syncKey
            ? prev.iconId
            : initialIconId,
      feedback:
        patch.feedback !== undefined
          ? patch.feedback
          : prev.key === syncKey
            ? prev.feedback
            : null,
    }));

  const headlineDirty = Boolean(slot.headlineDef) && headline !== initialHeadline;
  const subheadlineDirty =
    Boolean(slot.subheadlineDef) && subheadline !== initialSubheadline;
  const bodyDirty = Boolean(slot.bodyDef) && body !== initialBody;
  const iconDirty = Boolean(slot.iconDef) && iconId !== initialIconId;
  const dirty = headlineDirty || subheadlineDirty || bodyDirty || iconDirty;

  const hasOverride =
    hasActiveOverride(slot.headlineDef, locationId) ||
    hasActiveOverride(slot.subheadlineDef, locationId) ||
    hasActiveOverride(slot.bodyDef, locationId) ||
    hasActiveOverride(slot.iconDef, locationId);

  const validationError = (() => {
    if (slot.headlineDef && headlineDirty) {
      const err = validateAppCopyText(slot.headlineDef.groupName, headline);
      if (err) return err.replaceAll("_", " ");
    }
    if (slot.subheadlineDef && subheadlineDirty) {
      const err = validateAppCopyText(
        slot.subheadlineDef.groupName,
        subheadline,
      );
      if (err) return err.replaceAll("_", " ");
    }
    if (slot.bodyDef && bodyDirty) {
      const err = validateAppCopyText(slot.bodyDef.groupName, body);
      if (err) return err.replaceAll("_", " ");
    }
    return null;
  })();

  const isPolicyHeadline =
    slot.headlineDef?.groupName === POLICY_LANGUAGE_GROUP;
  const isPolicyBody = slot.bodyDef?.groupName === POLICY_LANGUAGE_GROUP;

  async function handleSave() {
    if (validationError || !dirty) return;
    setBusy(true);
    updateDraft({ feedback: null });

    try {
      const updates: Array<Promise<unknown>> = [];
      const scopePayload = locationId ? { scope, locationId } : { scope };

      if (slot.headlineDef && headlineDirty) {
        updates.push(
          api.put(
            `/api/admin/app-copy/${encodeURIComponent(slot.headlineDef.copyKey)}`,
            { ...scopePayload, text: headline },
          ),
        );
      }
      if (slot.subheadlineDef && subheadlineDirty) {
        updates.push(
          api.put(
            `/api/admin/app-copy/${encodeURIComponent(slot.subheadlineDef.copyKey)}`,
            { ...scopePayload, text: subheadline },
          ),
        );
      }
      if (slot.bodyDef && bodyDirty) {
        updates.push(
          api.put(
            `/api/admin/app-copy/${encodeURIComponent(slot.bodyDef.copyKey)}`,
            { ...scopePayload, text: body },
          ),
        );
      }
      if (slot.iconDef && iconDirty) {
        updates.push(
          api.put(
            `/api/admin/app-copy/${encodeURIComponent(slot.iconDef.copyKey)}`,
            iconId
              ? { ...scopePayload, iconId }
              : { ...scopePayload, inherit: true },
          ),
        );
      }

      await Promise.all(updates);
      updateDraft({
        feedback: { kind: "ok", text: "Changes saved." },
      });
      onSaved();
    } catch (cause) {
      updateDraft({
        feedback: {
          kind: "error",
          text: cause instanceof Error ? cause.message : String(cause),
        },
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    if (dirty) {
      updateDraft({
        headline: initialHeadline,
        subheadline: initialSubheadline,
        body: initialBody,
        iconId: initialIconId,
        feedback: null,
      });
      return;
    }
    if (!hasOverride) return;

    setBusy(true);
    updateDraft({ feedback: null });
    try {
      const scopePayload = locationId ? { scope, locationId } : { scope };
      const resets: Array<Promise<unknown>> = [];
      for (const def of [
        slot.headlineDef,
        slot.subheadlineDef,
        slot.bodyDef,
        slot.iconDef,
      ]) {
        if (hasActiveOverride(def, locationId) && def) {
          resets.push(
            api.put(
              `/api/admin/app-copy/${encodeURIComponent(def.copyKey)}`,
              { ...scopePayload, inherit: true },
            ),
          );
        }
      }
      await Promise.all(resets);
      updateDraft({
        feedback: { kind: "ok", text: "Reverted to inherited copy." },
      });
      onSaved();
    } catch (cause) {
      updateDraft({
        feedback: {
          kind: "error",
          text: cause instanceof Error ? cause.message : String(cause),
        },
      });
    } finally {
      setBusy(false);
    }
  }

  const helperText = locationId
    ? hasOverride
      ? `Property override active for ${locationName ?? locationId}`
      : `Editing for ${locationName ?? locationId} — saves as a property override`
    : hasOverride
      ? "Portfolio override saved"
      : null;

  return (
    <>
      <ItemCopyAssetEditor
        showIcon={slot.showIcon}
        showHeadline={slot.showHeadline}
        showSubheadline={slot.showSubheadline}
        showBody={slot.showBody}
        previewLabel={slot.previewDescription}
        previewFooter={slot.previewSubgroupDescription}
        iconId={iconId}
        iconSrc={
          iconId === initialIconId ? slot.iconDef?.effectiveIconPath : undefined
        }
        iconName={slot.label}
        iconLabel={slot.iconDef?.portalName ?? "Icon"}
        iconTooltip={
          slot.iconDef?.description ??
          "Select an icon from your registry for this slot."
        }
        onSelectIcon={() => setIconDialogOpen(true)}
        onRemoveIcon={() => updateDraft({ iconId: null, feedback: null })}
        headline={headline}
        onHeadlineChange={(value) =>
          updateDraft({ headline: value, feedback: null })
        }
        headlineLabel={slot.headlineLabel ?? "Headline"}
        headlineTooltip={slot.headlineDef?.description ?? undefined}
        headlineMaxLength={
          isPolicyHeadline ? POLICY_LANGUAGE_MAX_LENGTH : undefined
        }
        subheadline={subheadline}
        onSubheadlineChange={(value) =>
          updateDraft({ subheadline: value, feedback: null })
        }
        subheadlineLabel={slot.subheadlineLabel ?? "Subheadline"}
        subheadlineTooltip={slot.subheadlineDef?.description ?? undefined}
        body={body}
        onBodyChange={(value) => updateDraft({ body: value, feedback: null })}
        bodyLabel={slot.bodyLabel ?? "Body"}
        bodyTooltip={slot.bodyDef?.description ?? undefined}
        bodyMaxLength={isPolicyBody ? POLICY_LANGUAGE_MAX_LENGTH : undefined}
        bodySingleLine={slot.bodySingleLine}
        error={validationError}
        feedback={feedback}
        helperText={helperText}
        dirty={dirty}
        saving={busy}
        canReset={dirty || hasOverride}
        resetLabel={dirty ? "Discard changes" : "Reset to inherited copy"}
        onSave={() => void handleSave()}
        onReset={() => void handleReset()}
      />

      {slot.showIcon ? (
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
              value={iconId}
              locationId={locationId}
              onChange={(nextIconId) =>
                updateDraft({ iconId: nextIconId, feedback: null })
              }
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
}: {
  api: AdminApi;
  pageMeta?: SectionPageMeta;
  initialItemId?: string | null;
}) {
  const router = useRouter();
  const [selectedGroupSlug, setSelectedGroupSlug] = useState<string | null>(
    initialItemId ?? null,
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState<PageLayoutViewMode>("cards");

  const activeItemParam = pageMeta
    ? (initialItemId ?? null)
    : selectedGroupSlug;

  const load = useCallback(
    () => api.get<WordsmithResponse>("/api/admin/app-copy"),
    [api],
  );
  const { data, error, loading, reload } = useAdminResource(load);

  const activeLocation = data?.selectedLocationId ?? null;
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

  // Build directory items directly from sys_app_copy.group_name and description
  const groups = useMemo<CopyGroupSummary[]>(() => {
    const map = new Map<string, CopyGroupSummary>();
    for (const definition of definitions) {
      const existing = map.get(definition.groupName);
      const isCustom =
        definition.tenantOverride !== null ||
        definition.propertyOverride !== null;
      if (existing) {
        existing.definitions.push(definition);
        if (!existing.description && definition.description?.trim()) {
          existing.description = definition.description.trim();
        }
        if (isCustom) existing.customizedCount += 1;
      } else {
        map.set(definition.groupName, {
          slug: toGroupSlug(definition.groupName),
          name: definition.groupName,
          description: definition.description?.trim() || null,
          definitions: [definition],
          customizedCount: isCustom ? 1 : 0,
        });
      }
    }
    return [...map.values()];
  }, [definitions]);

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
        `${def.portalName} ${def.copyKey} ${def.defaultText} ${def.effectiveText ?? ""}`
          .toLowerCase()
          .includes(q),
      );
    });
  }, [groups, search, statusFilter]);

  const openGroup = (slug: string) => {
    if (pageMeta) {
      router.push(`/wordsmith/${encodeURIComponent(slug)}`);
      return;
    }
    setSelectedGroupSlug(slug);
  };

  const returnToDirectory = () => {
    if (pageMeta) {
      router.push("/wordsmith");
      return;
    }
    setSelectedGroupSlug(null);
    void reload();
  };

  const baseBreadcrumb = pageMeta?.breadcrumb ?? [{ label: WORDSMITH_TITLE }];
  const title = pageMeta?.title ?? WORDSMITH_TITLE;
  const description = pageMeta?.description ?? WORDSMITH_DESCRIPTION;

  // ── Group Detail View (/wordsmith/[groupSlug]) ─────────────────────────────
  // Renders ItemCopyAssetEditor items inside ItemLayout's body slot.
  if (activeItemParam) {
    const activeGroup =
      groups.find(
        (group) =>
          group.slug === activeItemParam ||
          group.name.toLowerCase() === activeItemParam.toLowerCase() ||
          group.definitions.some((def) => def.copyKey === activeItemParam),
      ) ?? null;

    const groupSlots = activeGroup
      ? buildGroupSlots(activeGroup.definitions)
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
            id: group.slug,
            title: group.name,
            subtitle: `${group.definitions.length} field${group.definitions.length === 1 ? "" : "s"}`,
            active: group.customizedCount > 0,
          }))}
          selectedItemId={activeGroup?.slug ?? null}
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
                onClick={reload}
                disabled={loading}
              >
                <RefreshCw
                  className={cn("size-3.5", loading && "animate-spin")}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </Button>
            </div>

            {loading && !data ? (
              <WordsmithGroupSkeleton />
            ) : error ? (
              <ErrorPanel message={error} onRetry={reload} />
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
            ) : (
              <div className="space-y-5">
                {groupSlots.map((slot) => (
                  <CopySlotCard
                    key={`${slot.id}:${activeLocation ?? "tenant"}`}
                    api={api}
                    slot={slot}
                    locationId={activeLocation}
                    locationName={locationName}
                    onSaved={reload}
                  />
                ))}
              </div>
            )}
          </div>
        </ItemLayout>
      </PageLayout>
    );
  }

  // ── Directory View (/wordsmith) ────────────────────────────────────────────
  // Matches the standard PageLayout chrome:
  //   Breadcrumbs / Heading / Description
  //   SearchBar | Filter Dropdown | List/Card view Toggle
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
      keyExtractor={(group) => group.slug}
      gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      emptyState={
        <div className="space-y-4">
          {error ? <ErrorPanel message={error} onRetry={reload} /> : null}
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
          onClick={() => openGroup(group.slug)}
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
              onClick={() => openGroup(group.slug)}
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
              onClick={() => openGroup(group.slug)}
            >
              Open
            </Button>
          </div>
        </div>
      )}
    />
  );
}
