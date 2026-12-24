"use client";

import * as React from "react";
import type { LocationScope } from "@lib/auth";

export interface AdminPropertyContextValue {
  /** Currently selected portfolio property scope */
  readonly currentProperty: LocationScope;
  readonly properties: readonly LocationScope[];
  readonly tenantId: string | null;
  readonly canEdit: boolean;
  /** Selected property ID or the portfolio selector ID */
  readonly currentPropertyId: string;
  /** Update the active property scope */
  readonly setPropertyId: (id: string) => void;
  /** Authorized property scope for the session, or null if portfolio-wide */
  readonly authorizedPropertyId: string | null;
  /**
   * Whether multi-property tenant switching is actively authorized and
   * available. If false, switching is locked
   * to the authorized tenant context.
   */
  readonly isSwitchingDelivered: boolean;
}

const AdminPropertyContext =
  React.createContext<AdminPropertyContextValue | null>(null);

export interface AdminPropertyProviderProps {
  readonly children: React.ReactNode;
  readonly properties?: readonly LocationScope[];
  readonly tenantId?: string;
  readonly canEdit?: boolean;
  readonly initialPropertyId?: string;
  readonly authorizedPropertyId?: string | null;
  readonly isSwitchingDelivered?: boolean;
  readonly onPropertyChange?: (property: LocationScope) => void;
}

const UNAVAILABLE: LocationScope = {
  id: "",
  name: "Property access unavailable",
  shortName: "Unavailable",
  location: "",
};

export function AdminPropertyProvider({
  children,
  initialPropertyId = "",
  authorizedPropertyId = null,
  properties = [],
  tenantId,
  canEdit = false,
  isSwitchingDelivered = false,
  onPropertyChange,
}: AdminPropertyProviderProps) {
  const allowed = React.useMemo(
    () =>
      properties.filter(
        (p) => !authorizedPropertyId || p.id === authorizedPropertyId,
      ),
    [properties, authorizedPropertyId],
  );
  const [selectedId, setSelectedId] = React.useState(initialPropertyId);
  // Derive the effective selection during render, never expose a stale grant even for one render.
  const currentProperty =
    allowed.find((p) => p.id === selectedId) ?? allowed[0] ?? UNAVAILABLE;
  const currentPropertyId = currentProperty.id;
  const switching = isSwitchingDelivered && allowed.length > 1;
  const setPropertyId = React.useCallback(
    (id: string) => {
      if (!switching) return;
      const target = allowed.find((p) => p.id === id);
      if (!target) return;
      setSelectedId(target.id);
      onPropertyChange?.(target);
    },
    [allowed, switching, onPropertyChange],
  );
  const value: AdminPropertyContextValue = {
    currentProperty,
    currentPropertyId,
    properties: allowed,
    tenantId: tenantId ?? null,
    canEdit,
    setPropertyId,
    authorizedPropertyId,
    isSwitchingDelivered: switching,
  };
  return (
    <AdminPropertyContext.Provider value={value}>
      {children}
    </AdminPropertyContext.Provider>
  );
}

export function useAdminLocation(): AdminPropertyContextValue {
  return (
    React.useContext(AdminPropertyContext) ?? {
      currentProperty: UNAVAILABLE,
      currentPropertyId: "",
      properties: [],
      tenantId: null,
      canEdit: false,
      setPropertyId: () => {},
      authorizedPropertyId: null,
      isSwitchingDelivered: false,
    }
  );
}
