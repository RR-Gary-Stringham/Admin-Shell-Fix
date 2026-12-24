"use client";

import { IconRegistryPanel } from "@components/pages/content/IconRegistryPanel";
import { createAdminApi } from "@lib/api";
import { useAdminLocation } from "@lib/property-context";
import { useMemo } from "react";

/** Client wrapper that mounts IconRegistryPanel with the property-scoped admin API. */
export function IconLibrarySection() {
  const { currentProperty } = useAdminLocation();
  const locationId = currentProperty?.isPortfolio
    ? undefined
    : currentProperty?.id;
  const api = useMemo(() => createAdminApi({ locationId }), [locationId]);

  return <IconRegistryPanel api={api} />;
}
