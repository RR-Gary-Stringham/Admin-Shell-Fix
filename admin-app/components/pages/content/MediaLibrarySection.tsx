"use client";

import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { MediaLibraryPanel } from "@components/pages/content/MediaLibraryPanel";
import { createAdminApi } from "@lib/api";
import { useAdminLocation } from "@lib/property-context";
import { useMemo } from "react";

/** Client wrapper that mounts MediaLibraryPanel with the property-scoped admin API. */
export function MediaLibrarySection({
  pageMeta,
  initialItemId,
}: {
  pageMeta?: SectionPageMeta;
  initialItemId?: string | null;
}) {
  const { currentProperty } = useAdminLocation();
  const locationId = currentProperty?.isPortfolio
    ? undefined
    : currentProperty?.id;
  const api = useMemo(() => createAdminApi({ locationId }), [locationId]);

  return (
    <MediaLibraryPanel
      api={api}
      pageMeta={pageMeta}
      initialItemId={initialItemId}
    />
  );
}
