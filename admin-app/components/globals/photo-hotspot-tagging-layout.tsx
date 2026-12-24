"use client";

import { Plus, Target } from "lucide-react";
import * as React from "react";
import { cn } from "@lib/utils.ts";
import { Button } from "@components/ui/button.tsx";
import { Input } from "@components/ui/input.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select";
import { SmartImage } from "./SmartImage.tsx";

export interface HotspotPin {
  id: string;
  amenityName: string;
  /** Horizontal position as a percentage (0–100). */
  x: number;
  /** Vertical position as a percentage (0–100). */
  y: number;
}

export interface HotspotPhotoItem {
  id: string;
  label: string;
  altText: string;
  imageUrl?: string | null;
  pins: HotspotPin[];
}

export type PhotoHotspotView = "gallery" | "photo" | "hotspot";

export interface PhotoHotspotTaggingLayoutProps {
  /** Collection of photos managed in the gallery. */
  photos: readonly HotspotPhotoItem[];
  /** Amenity names eligible to be tagged on photos. */
  eligibleAmenities: readonly string[];
  /** Initial view to render. Defaults to "gallery". */
  initialView?: PhotoHotspotView;
  /** Initial photo id opened when initialView is "photo" or "hotspot". */
  initialPhotoId?: string;
  /** Called whenever the user saves edits to a photo's alt text and hotspots. */
  onSavePhoto?: (updated: HotspotPhotoItem) => void;
  /** Called when the user triggers "+ Add photos" from the gallery view. */
  onAddPhoto?: () => void;
  /** Optional status callback for feedback notices. */
  onNotice?: (message: string) => void;
  /** Optional gallery heading & description overrides. */
  galleryTitle?: string;
  galleryDescription?: string;
  className?: string;
}

function clampPct(value: number): number {
  return Math.min(100, Math.max(0, Number(value.toFixed(1))));
}

function clonePhoto(photo: HotspotPhotoItem): HotspotPhotoItem {
  return {
    ...photo,
    pins: photo.pins.map((pin) => ({ ...pin })),
  };
}

function PhotoSurface({
  photo,
  children,
  className,
  onClick,
  onKeyDown,
  tabIndex,
  ariaLabel,
}: {
  photo: HotspotPhotoItem;
  children?: React.ReactNode;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
  tabIndex?: number;
  ariaLabel?: string;
}) {
  const baseClassName = cn(
    "relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden border border-dashed border-border bg-muted/20 text-sm text-muted-foreground select-none",
    tabIndex !== undefined &&
      "cursor-crosshair focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    className,
  );
  const content = (
    <>
      {photo.imageUrl ? (
        <SmartImage
          src={photo.imageUrl}
          alt={photo.altText || photo.label}
          className="pointer-events-none h-full w-full object-cover"
          draggable={false}
        />
      ) : (
        <span className="pointer-events-none text-foreground/80">
          {photo.label}
        </span>
      )}
      {children}
    </>
  );

  if (tabIndex !== undefined) {
    return (
      <div
        data-slot="photo-hotspot-canvas"
        role="application"
        tabIndex={tabIndex}
        aria-label={ariaLabel}
        onClick={onClick}
        onKeyDown={onKeyDown}
        className={baseClassName}
      >
        {content}
      </div>
    );
  }

  return (
    <div data-slot="photo-hotspot-canvas" className={baseClassName}>
      {content}
    </div>
  );
}

/**
 * Reusable blueprint photo hotspot tagging layout mirroring
 * Stay / Rooms / Room Types / The Chalet -> Photos tab:
 *   1. Gallery view ("Room photos")
 *   2. Edit photo view ("Edit photo" with alt text, pin preview, hotspot rows)
 *   3. Hotspot placement view ("Add a hotspot" / "Edit hotspot" with click or arrow-key placement)
 */
export function PhotoHotspotTaggingLayout({
  photos,
  eligibleAmenities,
  initialView = "gallery",
  initialPhotoId,
  onSavePhoto,
  onAddPhoto,
  onNotice,
  galleryTitle = "Room photos",
  galleryDescription = "Manage images and their visual features.",
  className,
}: PhotoHotspotTaggingLayoutProps) {
  const resolveInitialPhoto = (): HotspotPhotoItem | null => {
    if (initialPhotoId) {
      return photos.find((p) => p.id === initialPhotoId) ?? photos[0] ?? null;
    }
    return photos[0] ?? null;
  };

  const [view, setView] = React.useState<PhotoHotspotView>(() => {
    if (initialView !== "gallery" && photos.length === 0) return "gallery";
    return initialView;
  });
  const [photoDraft, setPhotoDraft] = React.useState<HotspotPhotoItem | null>(
    () => {
      if (initialView === "gallery") return null;
      const found = resolveInitialPhoto();
      return found ? clonePhoto(found) : null;
    },
  );
  const [editingPinIndex, setEditingPinIndex] = React.useState<number>(-1);
  const [pinAmenity, setPinAmenity] = React.useState("");
  const [pinCoords, setPinCoords] = React.useState<{
    x: number;
    y: number;
  } | null>(null);

  const openPhoto = (photo: HotspotPhotoItem) => {
    setPhotoDraft(clonePhoto(photo));
    setEditingPinIndex(-1);
    setPinAmenity("");
    setPinCoords(null);
    setView("photo");
  };

  const startAddPin = () => {
    setEditingPinIndex(-1);
    setPinAmenity("");
    setPinCoords(null);
    setView("hotspot");
  };

  const startEditPin = (index: number) => {
    if (!photoDraft) return;
    const pin = photoDraft.pins[index];
    if (!pin) return;
    setEditingPinIndex(index);
    setPinAmenity(pin.amenityName);
    setPinCoords({ x: pin.x, y: pin.y });
    setView("hotspot");
  };

  const removePin = (index: number) => {
    setPhotoDraft((prev) => {
      if (!prev) return prev;
      const removed = prev.pins[index];
      if (removed) {
        onNotice?.(`Removed hotspot: ${removed.amenityName}`);
      }
      return {
        ...prev,
        pins: prev.pins.filter((_, i) => i !== index),
      };
    });
  };

  const handleCancelPhoto = () => {
    setPhotoDraft(null);
    setView("gallery");
  };

  const handleSavePhoto = () => {
    if (!photoDraft) return;
    const saved = clonePhoto(photoDraft);
    onSavePhoto?.(saved);
    onNotice?.(`Saved photo draft (${saved.pins.length} hotspots)`);
    setPhotoDraft(null);
    setView("gallery");
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = clampPct(((event.clientX - rect.left) / rect.width) * 100);
    const y = clampPct(((event.clientY - rect.top) / rect.height) * 100);
    setPinCoords({ x, y });
  };

  const handleCanvasKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Enter",
        " ",
      ].includes(event.key)
    ) {
      return;
    }
    event.preventDefault();
    const step = event.shiftKey ? 5 : 1;
    setPinCoords((prev) => {
      const current = prev ?? { x: 50, y: 50 };
      if (event.key === "ArrowLeft") {
        return { x: clampPct(current.x - step), y: current.y };
      }
      if (event.key === "ArrowRight") {
        return { x: clampPct(current.x + step), y: current.y };
      }
      if (event.key === "ArrowUp") {
        return { x: current.x, y: clampPct(current.y - step) };
      }
      if (event.key === "ArrowDown") {
        return { x: current.x, y: clampPct(current.y + step) };
      }
      return current;
    });
  };

  const handleConfirmPin = () => {
    if (!photoDraft || !pinCoords || !pinAmenity.trim()) return;
    const nextAmenity = pinAmenity.trim();
    setPhotoDraft((prev) => {
      if (!prev) return prev;
      if (editingPinIndex < 0) {
        return {
          ...prev,
          pins: [
            ...prev.pins,
            {
              id: `pin-${Date.now()}-${prev.pins.length + 1}`,
              amenityName: nextAmenity,
              x: pinCoords.x,
              y: pinCoords.y,
            },
          ],
        };
      }
      return {
        ...prev,
        pins: prev.pins.map((pin, idx) =>
          idx === editingPinIndex
            ? {
                ...pin,
                amenityName: nextAmenity,
                x: pinCoords.x,
                y: pinCoords.y,
              }
            : pin,
        ),
      };
    });
    onNotice?.(
      editingPinIndex < 0
        ? `Added hotspot: ${nextAmenity}`
        : `Updated hotspot: ${nextAmenity}`,
    );
    setView("photo");
  };

  const amenityOptions = React.useMemo(() => {
    const names = new Set<string>();
    for (const name of eligibleAmenities) {
      if (name.trim()) names.add(name.trim());
    }
    if (photoDraft) {
      for (const pin of photoDraft.pins) {
        if (pin.amenityName.trim()) names.add(pin.amenityName.trim());
      }
    }
    return [...names];
  }, [eligibleAmenities, photoDraft]);

  if (view === "gallery" || !photoDraft) {
    return (
      <section
        data-slot="photo-hotspot-tagging-layout"
        data-view="gallery"
        className={cn(
          "flex min-w-0 flex-col gap-5 rounded-lg border border-dashed border-border/80 bg-card p-6",
          className,
        )}
      >
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <h3 className="font-(family-name:--ap-font-headline) text-xl font-semibold tracking-tight text-foreground">
              {galleryTitle}
            </h3>
            <p className="text-sm text-muted-foreground">
              {galleryDescription}
            </p>
          </div>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onAddPhoto}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add photos
          </Button>
        </header>

        <p className="rounded-md bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          Select a photo to view and manage its amenity hotspots.
        </p>

        {photos.length === 0 ? (
          <div className="rounded-md border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            No photos added yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo) => {
              const tagCount = photo.pins.length;
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => openPhoto(photo)}
                  className="group flex cursor-pointer flex-col gap-2.5 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-foreground/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <PhotoSurface photo={photo} className="rounded-md" />
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <Target className="h-3.5 w-3.5" aria-hidden="true" />
                      {tagCount === 0
                        ? "No tags"
                        : `${tagCount} ${tagCount === 1 ? "tag" : "tags"}`}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {photo.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  if (view === "hotspot") {
    const isEditing = editingPinIndex >= 0;
    const canSubmit = Boolean(pinCoords) && Boolean(pinAmenity.trim());

    return (
      <section
        data-slot="photo-hotspot-tagging-layout"
        data-view="hotspot"
        className={cn(
          "flex min-w-0 flex-col gap-6 rounded-lg border border-dashed border-border/80 bg-card p-6",
          className,
        )}
      >
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <h3 className="font-(family-name:--ap-font-headline) text-xl font-semibold tracking-tight text-foreground">
              {isEditing ? "Edit hotspot" : "Add a hotspot"}
            </h3>
            <p className="text-sm text-muted-foreground">
              Choose an amenity, then place its marker on the image.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setView("photo")}
          >
            Cancel
          </Button>
        </header>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(260px,1fr)]">
          <div className="flex min-w-0 flex-col gap-3">
            <p className="rounded-md bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              Click a position on the photo (or use arrow keys to nudge).
            </p>
            <PhotoSurface
              photo={photoDraft}
              tabIndex={0}
              ariaLabel="Photo canvas; click or use arrow keys to position marker"
              onClick={handleCanvasClick}
              onKeyDown={handleCanvasKeyDown}
            >
              {pinCoords ? (
                <span
                  aria-hidden="true"
                  style={{
                    left: `${pinCoords.x}%`,
                    top: `${pinCoords.y}%`,
                  }}
                  className="pointer-events-none absolute inline-flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-foreground bg-background text-xs font-semibold text-foreground shadow-sm"
                >
                  {isEditing ? editingPinIndex + 1 : photoDraft.pins.length + 1}
                </span>
              ) : null}
            </PhotoSurface>
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <label className="flex flex-col gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Amenity
              </span>
<Select
  value={pinAmenity}
  onValueChange={(value) => {
    setPinAmenity(value ?? "");
  }}
>
  <SelectTrigger aria-label="Amenity" className="w-full">
    <SelectValue placeholder="Choose an amenity" />
  </SelectTrigger>

  <SelectContent>
    {amenityOptions.map((amenity) => (
      <SelectItem key={amenity} value={amenity}>
        {amenity}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
</label>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Marker position
              </span>
              <p className="text-sm tabular-nums text-foreground">
                {pinCoords
                  ? `X ${pinCoords.x.toFixed(1)}% · Y ${pinCoords.y.toFixed(1)}%`
                  : "Choose a location on the image"}
              </p>
            </div>

            <div className="pt-1">
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={!canSubmit}
                onClick={handleConfirmPin}
              >
                {isEditing ? "Save hotspot" : "Add hotspot"}
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      data-slot="photo-hotspot-tagging-layout"
      data-view="photo"
      className={cn(
        "flex min-w-0 flex-col gap-6 rounded-lg border border-dashed border-border/80 bg-card p-6",
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h3 className="font-(family-name:--ap-font-headline) text-xl font-semibold tracking-tight text-foreground">
            Edit photo
          </h3>
          <p className="text-sm text-muted-foreground">
            Review the features tagged in this image.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleCancelPhoto}
        >
          Close
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(260px,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <PhotoSurface photo={photoDraft}>
            {photoDraft.pins.map((pin, idx) => (
              <button
                key={pin.id}
                type="button"
                aria-label={`Edit hotspot ${idx + 1}: ${pin.amenityName}`}
                title={pin.amenityName}
                onClick={() => startEditPin(idx)}
                style={{
                  left: `${pin.x}%`,
                  top: `${pin.y}%`,
                }}
                className="absolute inline-flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-foreground/70 bg-background text-xs font-medium text-foreground shadow-xs transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {idx + 1}
              </button>
            ))}
          </PhotoSurface>

          <label className="flex flex-col gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Alt text
            </span>
            <Input
              aria-label="Alt text"
              value={photoDraft.altText}
              onChange={(e) =>
                setPhotoDraft((prev) =>
                  prev ? { ...prev, altText: e.target.value } : prev,
                )
              }
            />
          </label>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="space-y-1">
            <h4 className="font-(family-name:--ap-font-headline) text-lg font-semibold tracking-tight text-foreground">
              Hotspots ({photoDraft.pins.length})
            </h4>
            <p className="text-sm text-muted-foreground">
              Select a tag to edit it.
            </p>
          </div>

          <div className="divide-y divide-border border-b border-border">
            {photoDraft.pins.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                No hotspots tagged yet.
              </p>
            ) : (
              photoDraft.pins.map((pin, idx) => (
                <div key={pin.id} className="flex items-center gap-3 py-3">
                  <span className="w-4 shrink-0 text-sm tabular-nums text-muted-foreground">
                    {idx + 1}
                  </span>
                  <span className="min-w-0 flex-1 break-words text-sm leading-snug text-foreground">
                    {pin.amenityName}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Edit ${pin.amenityName}`}
                      onClick={() => startEditPin(idx)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      aria-label={`Remove ${pin.amenityName}`}
                      onClick={() => removePin(idx)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-1">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={startAddPin}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add hotspot
            </Button>
          </div>
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCancelPhoto}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="default"
          size="sm"
          onClick={handleSavePhoto}
        >
          Save changes
        </Button>
      </footer>
    </section>
  );
}
