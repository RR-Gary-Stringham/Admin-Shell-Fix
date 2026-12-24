"use client";

import { FolderOpen, Trash2, Upload } from "lucide-react";
import * as React from "react";
import { cn } from "@lib/utils.ts";
import { Button } from "@components/ui/button.tsx";
import { InfoTooltip } from "@components/ui/tooltip.tsx";
import { SmartImage } from "./SmartImage";

export type PhotoAssetReductionStep = 0 | 1 | 2 | 3;

export interface PhotoAssetPreviewProps {
  /** Preview image URL. Renders dashed placeholder when omitted or failed to load. */
  src?: string | null;
  /** Accessible alt text for the preview image. */
  alt?: string;
  /** Centered placeholder text shown when no image is selected. */
  placeholder?: string;
  /** Tailwind sizing/aspect classes for the preview frame. */
  className?: string;
}

/**
 * Dashed rectangular photo preview frame matching the Room photo specification.
 * Falls back to centered placeholder copy whenever src is empty or fails to load.
 */
export function PhotoAssetPreview({
  src,
  alt = "Photo preview",
  placeholder = "Room photo preview",
  className = "aspect-[16/10] w-full",
}: PhotoAssetPreviewProps) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const failed = Boolean(src && failedSrc === src);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-sm border border-dashed border-border bg-transparent px-4 text-center text-sm text-muted-foreground",
          className,
        )}
      >
        <span>{placeholder}</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-sm border border-border/60 bg-card",
        className,
      )}
    >
      <SmartImage
        src={src}
        alt={alt}
        className="h-full w-full object-cover"
        onError={() => setFailedSrc(src)}
      />
    </div>
  );
}

export interface PhotoAssetFieldProps {
  /** Field heading rendered above the preview box. Defaults to "Room photo". */
  label?: string;
  /** Optional tooltip copy displayed beside the heading. */
  tooltip?: string;
  /** Current preview image URL. */
  src?: string | null;
  /** Accessible alt text for the preview image. */
  alt?: string;
  /** Centered placeholder text inside the dashed preview box. */
  placeholder?: string;
  /** Tailwind sizing/aspect classes for the preview box. */
  previewClassName?: string;
  /** Label for the primary upload button. Defaults to "Upload". */
  uploadLabel?: string;
  /** Label for the choose existing button. Defaults to "Choose Existing". */
  chooseExistingLabel?: string;
  /** Label for the remove button. Defaults to "Remove". */
  removeLabel?: string;
  onUpload?: () => void;
  onChooseExisting?: () => void;
  onRemove?: () => void;
  /** Explicitly disable the remove button; defaults to disabling when no src is set. */
  removeDisabled?: boolean;
  /** Disable all actions in the field. */
  disabled?: boolean;
  /** Optional callback fired whenever the responsive action reduction step changes (0-3). */
  onReductionStepChange?: (step: PhotoAssetReductionStep) => void;
  className?: string;
}

/**
 * Shared PhotoAssetField composite:
 * label (with optional InfoTooltip) above a rectangular dashed photo preview,
 * paired with a single bottom action row ([Upload] [Choose Existing] [Remove]).
 *
 * As the container narrows, action labels progressively collapse into icons:
 * - Step 0: [Upload] [Choose Existing] [Remove]
 * - Step 1: [Upload] [Choose Existing] [Trash icon]
 * - Step 2: [Upload] [Folder icon] [Trash icon]
 * - Step 3: [Upload icon] [Folder icon] [Trash icon]
 */
export function PhotoAssetField({
  label = "Room photo",
  tooltip,
  src,
  alt,
  placeholder = "Room photo preview",
  previewClassName = "aspect-[16/10] w-full",
  uploadLabel = "Upload",
  chooseExistingLabel = "Choose Existing",
  removeLabel = "Remove",
  onUpload,
  onChooseExisting,
  onRemove,
  removeDisabled,
  disabled = false,
  onReductionStepChange,
  className,
}: PhotoAssetFieldProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const step0Ref = React.useRef<HTMLDivElement | null>(null);
  const step1Ref = React.useRef<HTMLDivElement | null>(null);
  const step2Ref = React.useRef<HTMLDivElement | null>(null);

  const [reductionStep, setReductionStep] =
    React.useState<PhotoAssetReductionStep>(0);

  const hasPhoto = Boolean(src);
  const isRemoveDisabled = disabled || (removeDisabled ?? !hasPhoto);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure collapse thresholds when button labels change
  React.useLayoutEffect(() => {
    const container = containerRef.current;
    const step0 = step0Ref.current;
    const step1 = step1Ref.current;
    const step2 = step2Ref.current;
    if (!container || !step0 || !step1 || !step2) return;

    const measure = () => {
      const available = container.clientWidth;
      if (available <= 0) return;

      let nextStep: PhotoAssetReductionStep = 3;
      if (step0.scrollWidth <= available + 1) {
        nextStep = 0;
      } else if (step1.scrollWidth <= available + 1) {
        nextStep = 1;
      } else if (step2.scrollWidth <= available + 1) {
        nextStep = 2;
      }

      setReductionStep((prev) => (prev === nextStep ? prev : nextStep));
    };

    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [uploadLabel, chooseExistingLabel, removeLabel]);

  React.useEffect(() => {
    onReductionStepChange?.(reductionStep);
  }, [reductionStep, onReductionStepChange]);

  const showUploadText = reductionStep < 3;
  const showChooseText = reductionStep < 2;
  const showRemoveText = reductionStep < 1;

  return (
    <div
      ref={containerRef}
      data-slot="photo-upload-editor"
      data-reduction-step={reductionStep}
      className={cn("relative flex w-full min-w-0 flex-col gap-2.5", className)}
    >
      {/* Hidden single-row measurement clones for exact progressive collapse thresholds */}
      <div
        aria-hidden="true"
        className="pointer-events-none invisible absolute left-0 top-0 -z-10 flex flex-col gap-1 whitespace-nowrap"
      >
        <div ref={step0Ref} className="flex w-max items-center gap-2">
          <span className="inline-flex h-9 shrink-0 items-center justify-center rounded-(--ap-button-radius) border border-border px-4 py-2 text-sm font-medium">
            {uploadLabel}
          </span>
          <span className="inline-flex h-9 shrink-0 items-center justify-center rounded-(--ap-button-radius) border border-border px-4 py-2 text-sm font-medium">
            {chooseExistingLabel}
          </span>
          <span className="inline-flex h-9 shrink-0 items-center justify-center rounded-(--ap-button-radius) border border-border px-4 py-2 text-sm font-medium">
            {removeLabel}
          </span>
        </div>
        <div ref={step1Ref} className="flex w-max items-center gap-2">
          <span className="inline-flex h-9 shrink-0 items-center justify-center rounded-(--ap-button-radius) border border-border px-4 py-2 text-sm font-medium">
            {uploadLabel}
          </span>
          <span className="inline-flex h-9 shrink-0 items-center justify-center rounded-(--ap-button-radius) border border-border px-4 py-2 text-sm font-medium">
            {chooseExistingLabel}
          </span>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-(--ap-button-radius) border border-border" />
        </div>
        <div ref={step2Ref} className="flex w-max items-center gap-2">
          <span className="inline-flex h-9 shrink-0 items-center justify-center rounded-(--ap-button-radius) border border-border px-4 py-2 text-sm font-medium">
            {uploadLabel}
          </span>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-(--ap-button-radius) border border-border" />
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-(--ap-button-radius) border border-border" />
        </div>
      </div>

      {/* Header label (+ optional tooltip) */}
      <div className="flex items-center gap-1.5">
        <span className="text-sm font-semibold text-foreground">{label}</span>
        {tooltip ? <InfoTooltip label={label} content={tooltip} /> : null}
      </div>

      {/* Rectangular preview frame */}
      <PhotoAssetPreview
        src={src}
        alt={alt ?? `${label} preview`}
        placeholder={placeholder}
        className={previewClassName}
      />

      {/* Bottom action row */}
      <div
        data-slot="photo-asset-actions"
        className="flex w-full min-w-0 items-center gap-2"
      >
        <Button
          type="button"
          variant="outline"
          size={showUploadText ? "default" : "icon"}
          aria-label={uploadLabel}
          title={uploadLabel}
          disabled={disabled}
          onClick={onUpload}
        >
          {showUploadText ? (
            uploadLabel
          ) : (
            <Upload className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          size={showChooseText ? "default" : "icon"}
          aria-label={chooseExistingLabel}
          title={chooseExistingLabel}
          disabled={disabled}
          onClick={onChooseExisting}
        >
          {showChooseText ? (
            chooseExistingLabel
          ) : (
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          size={showRemoveText ? "default" : "icon"}
          aria-label={removeLabel}
          title={removeLabel}
          disabled={isRemoveDisabled}
          onClick={onRemove}
        >
          {showRemoveText ? (
            removeLabel
          ) : (
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </div>
    </div>
  );
}
