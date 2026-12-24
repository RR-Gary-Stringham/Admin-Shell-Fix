"use client";

import { RoomHotspotsPanel } from "@components/pages/rooms/RoomTypeHotspotsPanel";
import { createAdminApi } from "@lib/api";
import { useAdminLocation } from "@lib/property-context";
import { useMemo } from "react";

/** Client wrapper that mounts RoomHotspotsPanel with the property-scoped admin API. */
export function VisualFeaturesPanel() {
  const { currentProperty } = useAdminLocation();
  const locationId = currentProperty?.isPortfolio
    ? undefined
    : currentProperty?.id;
  const api = useMemo(() => createAdminApi({ locationId }), [locationId]);

  return <RoomHotspotsPanel api={api} />;
}
