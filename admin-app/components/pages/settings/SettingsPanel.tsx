"use client";
import type { AdminApi } from "@lib/api";
import {
  EmptyPanel,
  ErrorPanel,
  LoadingPanel,
} from "@components/ui/panel-states";
import { useAdminResource } from "@lib/use-admin-resource";
import {
  SITE_SETTING_FIELDS as FIELDS,
  hasUnsavedChanges,
} from "@lib/site-settings-form";
import { Button } from "@components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select";
// COW-68 admin Settings panel for the five published property controls.
// Draft saves never reach guests; only publish updates the published revision.
import { useCallback, useEffect, useRef, useState } from "react";
import type { SiteSettings } from "@_types/site-settings";

interface RevisionSummary {
  id: string;
  revision: number;
  publishedAt: string | null;
  createdBy: string | null;
  createdAt: string;
}

interface AdminSettingsResponse {
  itemId: string;
  source: string;
  published: SiteSettings | null;
  working: SiteSettings | null;
  workingRevisionId: string;
  revisions: RevisionSummary[];
}

const EMPTY_FORM: SiteSettings = {
  productionLayout: "card",
  demoLayout: "card",
  enableDemoEngine: false,
  enableEventDatesQuickSelection: false,
  enableFeatureSection: false,
  multiRoomLayout: "list",
};

export function SiteSettingsPanel({ api }: { api: AdminApi }) {
  const load = useCallback(
    () => api.get<AdminSettingsResponse>("/api/admin/site-settings"),
    [api],
  );
  const { data, loading, error, reload } = useAdminResource(load);
  const [form, setForm] = useState<SiteSettings>(EMPTY_FORM);
  const [actionError, setActionError] = useState<string | null>(null);
  const [rollbackRevision, setRollbackRevision] = useState("");
  const [busy, setBusy] = useState(false);
  const workingRef = useRef(data?.working);
  workingRef.current = data?.working;

  useEffect(() => {
    if (data?.workingRevisionId && workingRef.current) {
      setForm(workingRef.current);
    }
    // Keyed on the revision id so a reload of identical content does not
    // overwrite in-progress edits in the form.
  }, [data?.workingRevisionId]);

  const act = async (run: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await run();
      reload();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingPanel label="Loading property settings" />;
  if (error) return <ErrorPanel message={error} onRetry={reload} />;
  if (!data) return <EmptyPanel message="No property settings found." />;

  const changed = FIELDS.filter(
    ({ key }) => data.published && form[key] !== data.published[key],
  );
  const dirty = hasUnsavedChanges(form, data.working);

  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-heading text-xl text-foreground">
          Property settings
        </h2>
        <p className="text-sm text-muted-foreground">
          Source: {data.source} · published revision:{" "}
          {data.published ? "available" : "missing"} · drafts are private until
          published.
        </p>
      </div>

      <div className="space-y-4 rounded-(--ap-card-radius,var(--radius)) border-(length:--ap-card-border-width,1px)] border-border bg-card p-(--ap-card-padding,1.5rem)">
        <div className="grid gap-4 sm:grid-cols-2">
          {(["productionLayout", "demoLayout"] as const).map((key) => (
            <fieldset key={key} className="grid gap-2">
              <legend className="text-sm text-muted-foreground">
                {key === "productionLayout"
                  ? "Guest booking layout"
                  : "Studio default layout"}
              </legend>
              <div className="flex flex-wrap gap-2">
                {(["card", "photo"] as const).map((value) => (
                  <Button
                    variant={form[key] === value ? "default" : "outline"}
                    key={value}
                    type="button"
                    aria-pressed={form[key] === value}
                    onClick={() =>
                      setForm((current) => ({ ...current, [key]: value }))
                    }
                  >
                    {value === "photo" ? "Photo Journey" : "Card"}
                  </Button>
                ))}
              </div>
            </fieldset>
          ))}
          <fieldset className="grid gap-2">
            <legend className="text-sm text-muted-foreground">
              Multi Room View layout
            </legend>
            <div className="flex flex-wrap gap-2">
              {(["list", "fitted"] as const).map((value) => (
                <Button
                  variant={
                    form.multiRoomLayout === value ? "default" : "outline"
                  }
                  key={value}
                  type="button"
                  aria-pressed={form.multiRoomLayout === value}
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      multiRoomLayout: value,
                    }))
                  }
                >
                  {value === "fitted" ? "Fitted" : "Row per building"}
                </Button>
              ))}
            </div>
          </fieldset>
        </div>
        {(
          [
            "enableDemoEngine",
            "enableEventDatesQuickSelection",
            "enableFeatureSection",
          ] as const
        ).map((key) => (
          <label
            key={key}
            className="flex items-center justify-between gap-3 border-t border-border pt-3 text-sm font-medium"
          >
            <span>{FIELDS.find((field) => field.key === key)?.label}</span>
            <input
              className="size-5 accent-primary"
              type="checkbox"
              checked={form[key]}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  [key]: event.target.checked,
                }))
              }
            />
          </label>
        ))}
      </div>

      <div
        className="space-y-3 rounded-(--ap-card-radius,var(--radius)) border-(length:--ap-card-border-width,1px)] border-border bg-card p-(--ap-card-padding,1.5rem)"
        role="status"
      >
        <h3 className="font-heading text-lg text-foreground">
          Draft vs published
        </h3>
        {changed.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No unpublished changes.
          </p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm text-foreground">
            {changed.map(({ key, label }) => (
              <li key={key}>
                {label}: {String(data.published?.[key])} → {String(form[key])}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button
          variant="default"
          size="sm"
          disabled={busy}
          onClick={() =>
            void act(() =>
              api.patch(`/api/content/editor/items/${data.itemId}`, {
                payload: form,
                expectedRevisionId: data.workingRevisionId,
              }),
            )
          }
        >
          Save draft
        </Button>
        <Button
          variant="default"
          size="sm"
          disabled={busy || dirty}
          onClick={() =>
            void act(() =>
              api.post(`/api/content/editor/items/${data.itemId}/publish`, {
                revisionId: data.workingRevisionId,
              }),
            )
          }
        >
          Publish
        </Button>
      </div>
      {dirty && (
        <p className="text-sm text-muted-foreground" role="status">
          You have unsaved changes. Save draft before publishing so the edits
          are included.
        </p>
      )}
      {actionError && <ErrorPanel message={actionError} />}

      <div className="space-y-3 rounded-(--ap-card-radius,var(--radius)) border-(length:--ap-card-border-width,1px)] border-border bg-card p-(--ap-card-padding,1.5rem)">
        <h3 className="font-heading text-lg text-foreground">
          Revision history
        </h3>
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {data.revisions.map((revision) => (
            <li key={revision.id}>
              r{revision.revision} · {revision.createdBy ?? "unknown"} ·{" "}
              {revision.createdAt}
              {revision.publishedAt ? " · published" : ""}
            </li>
          ))}
        </ul>
        <label className="mt-3 grid min-w-0 gap-2 text-sm font-medium">
          <span>Roll back to revision</span>
          <Select
            value={rollbackRevision}
            onValueChange={(value) => {
              setRollbackRevision(value ?? "");
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a revision" />
            </SelectTrigger>

            <SelectContent>
              {data.revisions.map((revision) => (
                <SelectItem key={revision.id} value={revision.id}>
                  r{revision.revision}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <div className="mt-3 flex justify-start">
          <Button
            variant="outline"
            size="sm"
            disabled={busy || !rollbackRevision}
            onClick={() =>
              void act(() =>
                api.post(`/api/content/editor/items/${data.itemId}/rollback`, {
                  revisionId: rollbackRevision,
                }),
              )
            }
          >
            Roll back
          </Button>
        </div>
      </div>
    </section>
  );
}
