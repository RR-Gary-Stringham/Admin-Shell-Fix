"use client";

import { FolderOpen, ImageIcon, Trash2, Upload } from "lucide-react";
import * as React from "react";
import { cn } from "@lib/utils.ts";
import { Button } from "@components/ui/button.tsx";
import { InfoTooltip } from "@components/ui/tooltip.tsx";
import { DEFAULT_IMAGE_CONFIG, type ImageConfig } from "@lib/image-config";
import { SmartImage, useImageConfig } from "./SmartImage";

export interface IconAssetPreviewProps {
  /** Native registry SVGs bypass image delivery transformations. Raster logos opt in. */
  assetKind?: "svg" | "image";
  /** Resolved tenant settings; defaults to the shared ImageConfigProvider. */
  imageConfig?: ImageConfig;
  iconId?: string | null;
  src?: string | null;
  name?: string;
  className?: string;
}

/**
 * Square icon preview thumbnail rendering either an explicit src URL or a
 * validated registry SVG via /api/icons/{iconId}.svg, with a dashed placeholder fallback.
 */
export function IconAssetPreview({
  assetKind = "svg",
  imageConfig,
  iconId,
  src,
  name = "Icon",
  className = "h-28 w-28",
}: IconAssetPreviewProps) {
  const tenantConfig = useImageConfig();
  const config = imageConfig ?? tenantConfig;
  const deliveryConfig: ImageConfig = config === DEFAULT_IMAGE_CONFIG
    ? { ...config, provider: "none", storageProvider: "none" }
    : config;
  const isRaster = assetKind === "image" && Boolean(src);
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const resolvedSrc =
    src || (iconId ? `/api/icons/${encodeURIComponent(iconId)}.svg` : null);
  const failed = Boolean(resolvedSrc && failedSrc === resolvedSrc);

  if (!resolvedSrc || failed) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-muted/40 text-muted-foreground",
          className,
        )}
      >
        <ImageIcon className="h-4 w-4" />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-border/60 bg-card p-1",
        className,
      )}
    >
      {isRaster ? (
        <SmartImage
          src={resolvedSrc}
          config={deliveryConfig}
          alt={`${name} icon`}
          className="h-full w-full object-contain"
          onError={() => setFailedSrc(resolvedSrc)}
        />
      ) : (
        <img
          src={resolvedSrc}
          alt={`${name} icon`}
          className="h-full w-full object-contain"
          onError={() => setFailedSrc(resolvedSrc)}
        />
      )}
    </span>
  );
}

export interface IconAssetFieldProps {
  /** SVG registry by default; use "image" for raster logos. */
  assetKind?: "svg" | "image";
  /** Resolved tenant settings; defaults to the shared ImageConfigProvider. */
  imageConfig?: ImageConfig;
  /** Top label shown next to the info tooltip. Defaults to "Icon asset". */
  label?: string;
  /** Tooltip text describing how to manage the icon. */
  tooltip?: string;
  /** Registry icon ID (rendered via /api/icons/{id}.svg when src is omitted). */
  iconId?: string | null;
  /** Optional explicit preview image URL (overrides iconId route). */
  src?: string | null;
  /** Accessible subject name used for the icon image alt text. */
  name?: string;
  /** Tailwind size classes for the square preview box. Defaults to "h-28 w-28". */
  previewClassName?: string;
  /** Layout orientation for the Upload / Select / Remove buttons. Defaults to "vertical". */
  actionsOrientation?: "vertical" | "horizontal";
  /** Native SVG upload receives no photo settings; raster upload receives tenant settings for UI routing. */
  onUpload?: (config?: Readonly<ImageConfig>) => void;
  onSelectExisting?: () => void;
  onRemove?: () => void;
  removeDisabled?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Shared IconAssetField composite:
 * label + info tooltip above a square icon preview, paired beside Upload,
 * Select existing, and Remove icon buttons built from shared Button primitives.
 */
export function IconAssetField({
  assetKind = "svg",
  imageConfig,
  label = "Icon asset",
  tooltip = "Upload an SVG or choose an existing icon from the registry.",
  iconId,
  src,
  name = "Icon",
  previewClassName = "h-28 w-28",
  actionsOrientation = "vertical",
  onUpload,
  onSelectExisting,
  onRemove,
  removeDisabled,
  disabled = false,
  className,
}: IconAssetFieldProps) {
  const tenantConfig = useImageConfig();
  const config = imageConfig ?? tenantConfig;
  const resolvedConfig: ImageConfig = config === DEFAULT_IMAGE_CONFIG
    ? { ...config, provider: "none", storageProvider: "none" }
    : config;
  const isRaster = assetKind === "image";
  const uploadUnavailable =
    isRaster &&
    (!resolvedConfig.storageProvider || resolvedConfig.storageProvider === "none");
  const hasIcon = Boolean(src || iconId);
  const isRemoveDisabled = disabled || (removeDisabled ?? !hasIcon);

  return (
    <div
      data-slot="icon-upload-editor"
      className={cn("flex flex-wrap items-end justify-center gap-3", className)}
    >
      {/* Container for Label/Tooltip + Preview Icon */}
      <div className="flex flex-col gap-1.5">
        {/* Row container for label and tooltip, each in its own container */}
        <div className="flex items-center gap-1.5">
          <div>
            <span className="text-sm font-medium text-foreground">{label}</span>
          </div>
          <div className="flex items-center">
            <InfoTooltip label={label} content={tooltip} />
          </div>
        </div>
        <IconAssetPreview
          assetKind={assetKind}
          imageConfig={resolvedConfig}
          iconId={iconId}
          src={src}
          name={name}
          className={previewClassName}
        />
      </div>

      {/* Action buttons container */}
      <div
        className={cn(
          "flex gap-1.5",
          actionsOrientation === "vertical"
            ? "flex-col"
            : "flex-row items-center",
        )}
      >
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Upload icon"
          title={
            uploadUnavailable ? "Image storage provider is not configured" : "Upload icon"
          }
          disabled={disabled || uploadUnavailable || !onUpload}
          onClick={() => onUpload?.(isRaster ? resolvedConfig : undefined)}
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Select existing icon"
          title="Select existing icon"
          disabled={disabled}
          onClick={onSelectExisting}
        >
          <FolderOpen className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Remove icon"
          title="Remove icon"
          disabled={isRemoveDisabled}
          onClick={onRemove}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
