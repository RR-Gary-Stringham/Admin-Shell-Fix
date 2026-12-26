"use client";

import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { IconRegistryPanel } from "@components/pages/content/IconRegistryPanel";
import { createAdminApi } from "@lib/api";
import { useAdminLocation } from "@lib/property-context";
import { useMemo } from "react";

/** Client wrapper that mounts IconRegistryPanel with the property-scoped admin API. */
export function IconLibrarySection({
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
    <IconRegistryPanel
      api={api}
      pageMeta={pageMeta}
      initialItemId={initialItemId}
      locationId={locationId ?? null}
    />
  );
}
