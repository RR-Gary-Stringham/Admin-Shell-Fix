"use client";

import { X } from "lucide-react";
import { cn } from "@lib/utils.ts";
import { Button } from "@components/ui/button.tsx";

/* ============================================================================
 * Card-Level Actions Button Group: [ X ] [ Save ]
 * ========================================================================= */

export interface ActionsButtonGroupProps {
  onCancel?: () => void;
  onSave?: () => void;
  saveLabel?: string;
  cancelAriaLabel?: string;
  isSaving?: boolean;
  disabled?: boolean;
  saveDisabled?: boolean;
  cancelDisabled?: boolean;
  className?: string;
}

/**
 * Compact card-level action pair used inside an item card: [ X ] [ Save ].
 */
export function ActionsButtonGroup({
  onCancel,
  onSave,
  saveLabel = "Save",
  cancelAriaLabel = "Cancel",
  isSaving = false,
  disabled = false,
  saveDisabled = false,
  cancelDisabled = false,
  className,
}: ActionsButtonGroupProps) {
  return (
    <fieldset
      data-slot="actions-button-group"
      aria-label="Card actions"
      className={cn(
        "m-0 border-0 p-0 inline-flex items-center gap-2",
        className,
      )}
    >
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={cancelAriaLabel}
        disabled={disabled || cancelDisabled || isSaving}
        onClick={onCancel}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="default"
        size="default"
        loading={isSaving}
        disabled={disabled || saveDisabled}
        onClick={onSave}
      >
        {saveLabel}
      </Button>
    </fieldset>
  );
}

/* ============================================================================
 * Dynamic Item-Level Actions Row Button Group
 *
 * State matrix:
 * 1. Existing, clean, no draft:       [ Delete ] [ Preview ]
 * 2. Existing, dirty, no draft:       [ Preview ] [ Cancel ] [ Save Draft ] [ Publish Live ]
 * 3. New item (no saved draft):       [ Preview ] [ Cancel ] [ Save Draft ] [ Publish Live ]
 * 4. Saved draft, no new changes:     [ Delete ] [ Preview ] [ Cancel Draft ] [ Publish changes ]
 * 5. Saved draft, new changes made:   [ Cancel Draft ] [ Preview ] [ Edit Draft ] [ Publish changes ]
 * ========================================================================= */

export type ActionsRowState =
  | "existing-clean"
  | "existing-dirty"
  | "new-item"
  | "draft-clean"
  | "draft-dirty";

export function resolveActionsRowState({
  isNew,
  hasDraft,
  isDirty,
}: {
  isNew: boolean;
  hasDraft: boolean;
  isDirty: boolean;
}): ActionsRowState {
  if (hasDraft) {
    return isDirty ? "draft-dirty" : "draft-clean";
  }
  if (isNew) return "new-item";
  return isDirty ? "existing-dirty" : "existing-clean";
}

export interface ActionsRowButtonGroupProps {
  isNew?: boolean;
  hasDraft?: boolean;
  isDirty?: boolean;
  isSaving?: boolean;
  isPublishing?: boolean;
  isDeleting?: boolean;
  disabled?: boolean;
  onDelete?: () => void;
  onPreview?: () => void;
  onCancel?: () => void;
  onCancelDraft?: () => void;
  onSaveDraft?: () => void;
  onEditDraft?: () => void;
  onPublish?: () => void;
  className?: string;
}

/**
 * Dynamic item-collection action bar rendering the exact button set
 * for the record's lifecycle state (new, existing, dirty, draft saved).
 */
export function ActionsRowButtonGroup({
  isNew = false,
  hasDraft = false,
  isDirty = false,
  isSaving = false,
  isPublishing = false,
  isDeleting = false,
  disabled = false,
  onDelete,
  onPreview,
  onCancel,
  onCancelDraft,
  onSaveDraft,
  onEditDraft,
  onPublish,
  className,
}: ActionsRowButtonGroupProps) {
  const state = resolveActionsRowState({ isNew, hasDraft, isDirty });
  const busy = disabled || isSaving || isPublishing || isDeleting;

  return (
    <fieldset
      data-slot="actions-row-button-group"
      data-row-state={state}
      aria-label="Item actions"
      className={cn(
        "m-0 border-0 p-0 inline-flex flex-wrap items-center gap-2",
        className,
      )}
    >
      {state === "existing-clean" ? (
        <>
          <Button
            type="button"
            variant="destructive"
            loading={isDeleting}
            disabled={busy}
            onClick={onDelete}
          >
            Delete
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onPreview}
          >
            Preview
          </Button>
        </>
      ) : null}

      {state === "existing-dirty" || state === "new-item" ? (
        <>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onPreview}
          >
            Preview
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="secondary"
            loading={isSaving}
            disabled={busy}
            onClick={onSaveDraft}
          >
            Save Draft
          </Button>
          <Button
            type="button"
            variant="default"
            loading={isPublishing}
            disabled={busy}
            onClick={onPublish}
          >
            Publish Live
          </Button>
        </>
      ) : null}

      {state === "draft-clean" ? (
        <>
          <Button
            type="button"
            variant="destructive"
            loading={isDeleting}
            disabled={busy}
            onClick={onDelete}
          >
            Delete
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onPreview}
          >
            Preview
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onCancelDraft}
          >
            Cancel Draft
          </Button>
          <Button
            type="button"
            variant="default"
            loading={isPublishing}
            disabled={busy}
            onClick={onPublish}
          >
            Publish changes
          </Button>
        </>
      ) : null}

      {state === "draft-dirty" ? (
        <>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onCancelDraft}
          >
            Cancel Draft
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onPreview}
          >
            Preview
          </Button>
          <Button
            type="button"
            variant="secondary"
            loading={isSaving}
            disabled={busy}
            onClick={onEditDraft}
          >
            Edit Draft
          </Button>
          <Button
            type="button"
            variant="default"
            loading={isPublishing}
            disabled={busy}
            onClick={onPublish}
          >
            Publish changes
          </Button>
        </>
      ) : null}
    </fieldset>
  );
}
