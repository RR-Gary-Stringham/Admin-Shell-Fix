"use client";

import { IconAssetField } from "@components/globals/icon-upload-editor";
import { Button } from "@components/ui/button";
import { Card } from "@components/ui/card";
import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import { Switch } from "@components/ui/switch";
import { Textarea } from "@components/ui/textarea";
import { InfoTooltip } from "@components/ui/tooltip";
import type { ImageConfig } from "@lib/image-config";
import { cn } from "@lib/utils";
import { AlertCircle, Check, RotateCcw } from "lucide-react";
import { useId } from "react";

export interface ItemCopyAssetEditorFeedback {
  kind: "ok" | "error";
  text: string;
}

export interface ItemCopyAssetEditorProps {
  /** Toggle visibility of each section for maximum flexibility across screens. */
  showIcon?: boolean;
  showHeadline?: boolean;
  showSubheadline?: boolean;
  showBody?: boolean;

  /** Heading and body description rendered in the left column text block. */
  previewHeading?: string | null;
  previewDescription?: string | null;
  emptyPreviewHeadline?: string;
  emptyPreviewBody?: string;

  /** Optional resolved effective values displayed separately from override-only inputs. */
  headlinePreview?: string | null;
  headlineSource?: string | null;
  headlineDisabled?: boolean;
  headlineNote?: string | null;

  subheadlinePreview?: string | null;
  subheadlineSource?: string | null;
  subheadlineDisabled?: boolean;
  subheadlineNote?: string | null;

  bodyPreview?: string | null;
  bodySource?: string | null;
  bodyDisabled?: boolean;
  bodyNote?: string | null;

  /** Icon state and callbacks (reuses IconAssetField when showIcon is true). */
  iconId?: string | null;
  iconSrc?: string | null;
  iconSource?: string | null;
  iconName?: string;
  iconLabel?: string;
  iconTooltip?: string;
  iconDisabled?: boolean;
  onUploadIcon?: (config?: Readonly<ImageConfig>) => void;
  onSelectIcon?: () => void;
  onRemoveIcon?: () => void;
  iconRemoveDisabled?: boolean;

  /** Headline field state and metadata. */
  headline?: string;
  onHeadlineChange?: (value: string) => void;
  headlineLabel?: string;
  headlineTooltip?: string;
  headlinePropHint?: string;
  headlinePlaceholder?: string;
  headlineMaxLength?: number;

  /** Optional Subheadline field state and metadata. */
  subheadline?: string;
  onSubheadlineChange?: (value: string) => void;
  subheadlineLabel?: string;
  subheadlineTooltip?: string;
  subheadlinePropHint?: string;
  subheadlinePlaceholder?: string;
  subheadlineMaxLength?: number;

  /** Body field state and metadata. */
  body?: string;
  onBodyChange?: (value: string) => void;
  bodyLabel?: string;
  bodyTooltip?: string;
  bodyPropHint?: string;
  bodyPlaceholder?: string;
  bodyMaxLength?: number;
  bodySingleLine?: boolean;
  bodyRows?: number;

  /** Optional Global toggle rendered on the left side of the bottom action bar. */
  showGlobalToggle?: boolean;
  isGlobal?: boolean;
  onGlobalChange?: (checked: boolean) => void;
  globalDisabled?: boolean;
  globalLabel?: string;
  globalTooltip?: string;

  /** Validation, status feedback, and footer action controls. */
  error?: string | null;
  feedback?: ItemCopyAssetEditorFeedback | null;
  helperText?: string | null;
  dirty?: boolean;
  saving?: boolean;
  disabled?: boolean;
  canReset?: boolean;
  saveLabel?: string;
  resetLabel?: string;
  onSave?: () => void;
  onReset?: () => void;

  /** Optional wrapper styling override. */
  className?: string;
}

function formatCharCount(length: number, maxLength?: number): string {
  if (typeof maxLength === "number" && maxLength > 0) {
    return `${length}/${maxLength} Characters`;
  }
  return `${length} ${length === 1 ? "Character" : "Characters"}`;
}

function formatSourceLabel(source?: string | null): string | null {
  if (!source) return null;
  const trimmed = source.trim().toLowerCase();
  if (!trimmed) return null;
  return `Source: ${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}`;
}

function resolvePreviewText(
  explicitPreview: string | null | undefined,
  inputValue: string,
  placeholder: string,
  fallback: string,
): { text: string; isFallback: boolean } {
  if (explicitPreview !== undefined) {
    if (explicitPreview === null) {
      return { text: fallback, isFallback: true };
    }
    if (explicitPreview === "") {
      return { text: "(empty)", isFallback: true };
    }
    return { text: explicitPreview, isFallback: false };
  }
  if (inputValue.trim()) return { text: inputValue, isFallback: false };
  if (placeholder.trim()) return { text: placeholder, isFallback: true };
  return { text: fallback, isFallback: true };
}

/**
 * Flexible two-column copy + icon asset editor aligned with
 * `admin-app/docs/component_specs/ItemCopyAssetEditor.html` and
 * `admin-app/docs/compoent_docs/ItemCopyAssetEdit - Wordsmith Menu.md`.
 *
 * Single-elevation card with clean whitespace and subtle hairline dividers.
 * Field order is Headline -> Subheadline -> Body, with bottom action bar
 * holding optional Global switch on the left and [Save] [Reset] on the right.
 */
export function ItemCopyAssetEditor({
  showIcon = false,
  showHeadline = true,
  showSubheadline = false,
  showBody = true,

  previewHeading,
  previewDescription,
  emptyPreviewHeadline = "Headline",
  emptyPreviewBody = "Body copy",

  headlinePreview,
  headlineSource,
  headlineDisabled = false,
  headlineNote,

  subheadlineSource,
  subheadlineDisabled = false,
  subheadlineNote,

  bodyPreview,
  bodySource,
  bodyDisabled = false,
  bodyNote,

  iconId,
  iconSrc,
  iconSource,
  iconName,
  iconLabel = "Icon asset",
  iconTooltip = "Upload an SVG or choose an existing icon from the registry.",
  iconDisabled = false,
  onUploadIcon,
  onSelectIcon,
  onRemoveIcon,
  iconRemoveDisabled,

  headline = "",
  onHeadlineChange,
  headlineLabel = "Headline",
  headlineTooltip,
  headlinePropHint,
  headlinePlaceholder = "Enter headline…",
  headlineMaxLength,

  subheadline = "",
  onSubheadlineChange,
  subheadlineLabel = "Subheadline",
  subheadlineTooltip,
  subheadlinePropHint,
  subheadlinePlaceholder = "Enter subheadline…",
  subheadlineMaxLength,

  body = "",
  onBodyChange,
  bodyLabel = "Body",
  bodyTooltip,
  bodyPropHint,
  bodyPlaceholder = "Enter body copy…",
  bodyMaxLength,
  bodySingleLine = false,
  bodyRows = 4,

  showGlobalToggle = false,
  isGlobal = false,
  onGlobalChange,
  globalDisabled = false,
  globalLabel = "Global",
  globalTooltip,

  error,
  feedback,
  helperText,
  dirty = false,
  saving = false,
  disabled = false,
  canReset,
  saveLabel = "Save",
  resetLabel = "Reset changes",
  onSave,
  onReset,
  className,
}: ItemCopyAssetEditorProps) {
  const baseId = useId();
  const headlineId = `${baseId}-headline`;
  const subheadlineId = `${baseId}-subheadline`;
  const bodyId = `${baseId}-body`;
  const globalId = `${baseId}-global`;

  const hasRightFields = showHeadline || showSubheadline || showBody;
  const hasLeftPreview =
    Boolean(previewHeading?.trim()) ||
    Boolean(previewDescription?.trim()) ||
    showHeadline ||
    showBody;
  const isBusy = disabled || saving;
  const isResetDisabled = isBusy || !(canReset ?? dirty);
  const isSaveDisabled = isBusy || !dirty || Boolean(error);

  const resolvedHeadline = resolvePreviewText(
    headlinePreview,
    headline,
    headlinePlaceholder,
    emptyPreviewHeadline,
  );
  const resolvedBody = resolvePreviewText(
    bodyPreview,
    body,
    bodyPlaceholder,
    emptyPreviewBody,
  );
  const displayHeading =
    previewHeading !== undefined ? previewHeading?.trim() || null : resolvedHeadline.text;
  const displayHeadingIsFallback =
    previewHeading !== undefined ? false : resolvedHeadline.isFallback;
  const displayDescription =
    previewDescription !== undefined
      ? previewDescription?.trim() || null
      : showBody
        ? resolvedBody.text
        : null;
  const displayDescriptionIsFallback =
    previewDescription !== undefined ? false : resolvedBody.isFallback;

  const headlineMeta = [headlineNote, formatSourceLabel(headlineSource)]
    .filter(Boolean)
    .join(" · ");
  const subheadlineMeta = [
    subheadlineNote,
    formatSourceLabel(subheadlineSource),
  ]
    .filter(Boolean)
    .join(" · ");
  const bodyMeta = [bodyNote, formatSourceLabel(bodySource)]
    .filter(Boolean)
    .join(" · ");
  const iconMeta = formatSourceLabel(iconSource);

  const showFooterBar = Boolean(
    onSave || onReset || showGlobalToggle || error || feedback || helperText,
  );

  return (
    <Card
      data-slot="item-copy-asset-editor"
      className={cn("p-(--ap-card-padding,1.25rem) sm:p-6", className)}
    >
      <div
        className={cn(
          "grid min-w-0 grid-cols-1 gap-5",
          (hasLeftPreview || showIcon) &&
            hasRightFields &&
            "lg:grid-cols-[minmax(260px,0.9fr)_minmax(0,1.4fr)]",
        )}
      >
        {/* LEFT COLUMN: Effective Preview + Optional IconAssetField */}
        {hasLeftPreview || showIcon ? (
          <div className="flex min-w-0 flex-col gap-6 lg:border-r lg:border-border/35 lg:pr-8">
            {hasLeftPreview ? (
              <div className="flex flex-col gap-2">
                {displayHeading ? (
                  <h3
                    className={cn(
                      "wrap-break-words font-(family-name:--ap-font-headline) text-2xl font-semibold leading-snug tracking-tight",
                      displayHeadingIsFallback
                        ? "text-muted-foreground/70"
                        : "text-foreground",
                    )}
                  >
                    {displayHeading}
                  </h3>
                ) : null}

                {displayDescription ? (
                  <p
                    className={cn(
                      "wrap-break-words font-(family-name:--ap-font-body) text-sm leading-relaxed",
                      displayDescriptionIsFallback
                        ? "text-muted-foreground/65"
                        : "text-muted-foreground",
                    )}
                  >
                    {displayDescription}
                  </p>
                ) : null}
              </div>
            ) : null}

            {showIcon ? (
              <div
                className={cn(
                  "flex flex-col gap-2",
                  hasLeftPreview && "border-t border-border/30 pt-5",
                )}
              >
                <IconAssetField
                  label={iconLabel}
                  tooltip={iconTooltip}
                  iconId={iconId}
                  src={iconSrc}
                  name={iconName ?? (resolvedHeadline.text || iconLabel)}
                  previewClassName="h-24 w-24"
                  actionsOrientation="vertical"
                  onUpload={onUploadIcon}
                  onSelectExisting={onSelectIcon}
                  onRemove={onRemoveIcon}
                  removeDisabled={iconRemoveDisabled}
                  disabled={isBusy || iconDisabled}
                  className="justify-start"
                />
                {iconMeta ? (
                  <p className="font-(family-name:--ap-font-label) text-[10px] text-muted-foreground">
                    {iconMeta}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* RIGHT COLUMN: Configurable Form Fields + Action Footer */}
        <div className="flex min-w-0 flex-col justify-between gap-5">
          {hasRightFields ? (
            <div className="flex flex-1 flex-col gap-5">
              {/* Field 1: Headline */}
              {showHeadline ? (
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Label
                        htmlFor={headlineId}
                        className="font-(family-name:--ap-font-label) text-xs font-semibold text-foreground"
                      >
                        {headlineLabel}
                      </Label>
                      {headlineTooltip ? (
                        <InfoTooltip
                          label={`${headlineLabel} info`}
                          content={headlineTooltip}
                        />
                      ) : null}
                    </div>
                    {headlinePropHint ? (
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {headlinePropHint}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-1">
                    <Input
                      id={headlineId}
                      type="text"
                      value={headline}
                      maxLength={headlineMaxLength}
                      placeholder={headlinePlaceholder}
                      disabled={isBusy || headlineDisabled}
                      className="h-10 bg-background/70 dark:bg-input/40"
                      onChange={(event) =>
                        onHeadlineChange?.(
                          event.target.value.replace(/[\r\n]/g, " "),
                        )
                      }
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] text-muted-foreground">
                        {headlineMeta}
                      </span>
                      <span
                        className={cn(
                          "ml-auto font-(family-name:--ap-font-number) text-[10px] tabular-nums",
                          typeof headlineMaxLength === "number" &&
                            headline.length > headlineMaxLength
                            ? "text-destructive"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatCharCount(headline.length, headlineMaxLength)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Field 2: Subheadline */}
              {showSubheadline ? (
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Label
                        htmlFor={subheadlineId}
                        className="font-(family-name:--ap-font-label) text-xs font-semibold text-foreground"
                      >
                        {subheadlineLabel}
                      </Label>
                      {subheadlineTooltip ? (
                        <InfoTooltip
                          label={`${subheadlineLabel} info`}
                          content={subheadlineTooltip}
                        />
                      ) : null}
                    </div>
                    {subheadlinePropHint ? (
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {subheadlinePropHint}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-1">
                    <Input
                      id={subheadlineId}
                      type="text"
                      value={subheadline}
                      maxLength={subheadlineMaxLength}
                      placeholder={subheadlinePlaceholder}
                      disabled={isBusy || subheadlineDisabled}
                      className="h-10 bg-background/70 dark:bg-input/40"
                      onChange={(event) =>
                        onSubheadlineChange?.(
                          event.target.value.replace(/[\r\n]/g, " "),
                        )
                      }
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] text-muted-foreground">
                        {subheadlineMeta}
                      </span>
                      <span
                        className={cn(
                          "ml-auto font-(family-name:--ap-font-number) text-[10px] tabular-nums",
                          typeof subheadlineMaxLength === "number" &&
                            subheadline.length > subheadlineMaxLength
                            ? "text-destructive"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatCharCount(
                          subheadline.length,
                          subheadlineMaxLength,
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Field 3: Body */}
              {showBody ? (
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Label
                        htmlFor={bodyId}
                        className="font-(family-name:--ap-font-label) text-xs font-semibold text-foreground"
                      >
                        {bodyLabel}
                      </Label>
                      {bodyTooltip ? (
                        <InfoTooltip
                          label={`${bodyLabel} info`}
                          content={bodyTooltip}
                        />
                      ) : null}
                    </div>
                    {bodyPropHint ? (
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {bodyPropHint}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col gap-1">
                    {bodySingleLine ? (
                      <Input
                        id={bodyId}
                        type="text"
                        value={body}
                        maxLength={bodyMaxLength}
                        placeholder={bodyPlaceholder}
                        disabled={isBusy || bodyDisabled}
                        className="h-10 bg-background/70 dark:bg-input/40"
                        onChange={(event) =>
                          onBodyChange?.(
                            event.target.value.replace(/[\r\n]/g, " "),
                          )
                        }
                      />
                    ) : (
                      <Textarea
                        id={bodyId}
                        rows={bodyRows}
                        value={body}
                        maxLength={bodyMaxLength}
                        placeholder={bodyPlaceholder}
                        disabled={isBusy || bodyDisabled}
                        className="min-h-24 flex-1 bg-background/70 dark:bg-input/40"
                        onChange={(event) => onBodyChange?.(event.target.value)}
                      />
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] text-muted-foreground">
                        {bodyMeta}
                      </span>
                      <span
                        className={cn(
                          "ml-auto font-(family-name:--ap-font-number) text-[10px] tabular-nums",
                          typeof bodyMaxLength === "number" &&
                            body.length > bodyMaxLength
                            ? "text-destructive"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatCharCount(body.length, bodyMaxLength)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Bottom Action Bar: [Global toggle] + feedback ... [Save] [Reset icon button] */}
          {showFooterBar ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/30 pt-3">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
                {showGlobalToggle ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <Label
                      htmlFor={globalId}
                      className="cursor-pointer font-(family-name:--ap-font-label) text-xs font-medium text-foreground"
                    >
                      {globalLabel}
                    </Label>
                    <Switch
                      id={globalId}
                      checked={isGlobal}
                      disabled={isBusy || globalDisabled || !onGlobalChange}
                      onCheckedChange={(checked) => onGlobalChange?.(checked)}
                      aria-label={globalLabel}
                    />
                    {globalTooltip ? (
                      <InfoTooltip
                        label={`${globalLabel} info`}
                        content={globalTooltip}
                      />
                    ) : null}
                  </div>
                ) : null}

                <div className="min-w-0 flex-1">
                  {error ? (
                    <p
                      role="alert"
                      className="flex items-center gap-1.5 text-xs text-destructive"
                    >
                      <AlertCircle
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{error}</span>
                    </p>
                  ) : feedback ? (
                    <p
                      role="status"
                      className={cn(
                        "flex items-center gap-1.5 text-xs",
                        feedback.kind === "error"
                          ? "text-destructive"
                          : "text-foreground",
                      )}
                    >
                      {feedback.kind === "error" ? (
                        <AlertCircle
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Check
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span>{feedback.text}</span>
                    </p>
                  ) : helperText ? (
                    <p className="text-xs text-muted-foreground">
                      {helperText}
                    </p>
                  ) : null}
                </div>
              </div>

              {onSave || onReset ? (
                <div className="flex shrink-0 items-center gap-2">
                  {onSave ? (
                    <Button
                      type="button"
                      variant={dirty ? "default" : "outline"}
                      size="sm"
                      loading={saving}
                      disabled={isSaveDisabled}
                      onClick={onSave}
                    >
                      {saveLabel}
                    </Button>
                  ) : null}
                  {onReset ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      aria-label={resetLabel}
                      title={resetLabel}
                      disabled={isResetDisabled}
                      onClick={onReset}
                    >
                      <RotateCcw className="size-4" aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
