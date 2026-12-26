"use client";

import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { WordsmithPanel } from "@components/pages/content/WordsmithPanel";
import { createAdminApi } from "@lib/api";
import { useAdminLocation } from "@lib/property-context";
import { useMemo } from "react";

/** Client wrapper that mounts WordsmithPanel with the property-scoped admin API. */
export function WordsmithSection({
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
    <WordsmithPanel
      api={api}
      pageMeta={pageMeta}
      initialItemId={initialItemId}
      expectedLocationId={locationId ?? null}
    />
  );
}
