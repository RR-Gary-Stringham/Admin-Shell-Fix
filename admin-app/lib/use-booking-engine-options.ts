"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ADMIN_PAGES } from "@lib/navigation";
import {
  CONFIGURABLE_RATE_CARDS_KEY,
  BOOKING_ENGINE_OPTIONS_CHANGE_EVENT,
} from "@lib/booking-engine-options";

export type bookingEngineOptionSource = "system" | "tenant" | "property";

export interface bookingEngineOptionValueState {
  value: boolean | string;
  source: bookingEngineOptionSource;
  configured: boolean;
  enabled: boolean;
}

export interface bookingEngineOptionEntry {
  settingKey: string;
  groupName: string;
  portalName: string;
  description: string;
  valueType: "boolean" | "string";
  defaultValue: boolean | string;
  isGlobal: boolean;
  tenant: bookingEngineOptionValueState;
  properties: Record<string, bookingEngineOptionValueState>;
}

export interface bookingEngineOptionLocation {
  id: string;
  slug: string;
  name: string;
}

export interface bookingEngineOptionsPayload {
  definitions: bookingEngineOptionEntry[];
  locations: bookingEngineOptionLocation[];
  rateCardsEnabled: boolean;
}

export interface useBookingEngineOptionsResult {
  data: bookingEngineOptionsPayload | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/** Safe failure state: nothing enabled, flag off. */
const FALLBACK: bookingEngineOptionsPayload = {
  definitions: [],
  locations: [],
  rateCardsEnabled: false,
};

function normalizeValueState(raw: unknown): bookingEngineOptionValueState {
  const record =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const value = record.value;
  return {
    value:
      typeof value === "boolean" || typeof value === "string" ? value : false,
    source:
      record.source === "tenant" || record.source === "property"
        ? record.source
        : "system",
    configured: record.configured === true,
    enabled: record.enabled !== false,
  };
}

function normalizeLocationStates(
  raw: unknown,
): Record<string, bookingEngineOptionValueState> {
  if (!raw || typeof raw !== "object") return {};
  const properties: Record<string, bookingEngineOptionValueState> = {};
  for (const [locationId, state] of Object.entries(
    raw as Record<string, unknown>,
  )) {
    properties[locationId] = normalizeValueState(state);
  }
  return properties;
}

function normalizePayload(raw: unknown): bookingEngineOptionsPayload {
  if (!raw || typeof raw !== "object")
    throw new Error("Unexpected booking-engine-options response");
  const record = raw as Record<string, unknown>;

  const definitions: bookingEngineOptionEntry[] = [];
  for (const item of Array.isArray(record.definitions)
    ? record.definitions
    : []) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;
    if (typeof entry.settingKey !== "string" || !entry.settingKey) continue;
    const valueType = entry.valueType === "string" ? "string" : "boolean";
    const defaultValue =
      typeof entry.defaultValue === "boolean" ||
      typeof entry.defaultValue === "string"
        ? entry.defaultValue
        : valueType === "boolean"
          ? false
          : "card";
    definitions.push({
      settingKey: entry.settingKey,
      groupName: typeof entry.groupName === "string" ? entry.groupName : "",
      portalName:
        typeof entry.portalName === "string"
          ? entry.portalName
          : entry.settingKey,
      description:
        typeof entry.description === "string" ? entry.description : "",
      valueType,
      defaultValue,
      isGlobal: entry.isGlobal !== false,
      tenant: normalizeValueState(entry.tenant),
      properties: normalizeLocationStates(entry.properties),
    });
  }

  const locations: bookingEngineOptionLocation[] = [];
  for (const item of Array.isArray(record.locations) ? record.locations : []) {
    if (!item || typeof item !== "object") continue;
    const location = item as Record<string, unknown>;
    if (typeof location.id !== "string" || !location.id) continue;
    locations.push({
      id: location.id,
      slug: typeof location.slug === "string" ? location.slug : location.id,
      name: typeof location.name === "string" ? location.name : location.id,
    });
  }

  // An explicit flag from the Worker wins; otherwise derive it from the
  // configured tenant value of the rate-cards setting.
  const rateCardsEntry = definitions.find(
    (entry) => entry.settingKey === CONFIGURABLE_RATE_CARDS_KEY,
  );
  const rateCardsEnabled =
    typeof record.rateCardsEnabled === "boolean"
      ? record.rateCardsEnabled
      : Boolean(
          rateCardsEntry?.tenant.configured &&
            rateCardsEntry.tenant.value === true,
        );

  return { definitions, locations, rateCardsEnabled };
}

export function useBookingEngineOptions(): useBookingEngineOptionsResult {
  const [data, setData] = useState<bookingEngineOptionsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Stale responses are ignored: only the newest request may update state.
  const requestId = useRef(0);

  const fetchAndApply = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const response = await fetch("/api/admin/engine-options", {
        headers: { accept: "application/json" },
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok)
        throw new Error(`Request failed with ${response.status}`);
      const payload = normalizePayload(await response.json());
      if (id === requestId.current) {
        setData(payload);
        setError(null);
      }
    } catch (cause) {
      if (id === requestId.current) {
        setData(FALLBACK);
        setError(cause instanceof Error ? cause.message : String(cause));
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = ++requestId.current;
    const run = async () => {
      try {
        const response = await fetch("/api/admin/engine-options", {
          headers: { accept: "application/json" },
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!response.ok)
          throw new Error(`Request failed with ${response.status}`);
        const payload = normalizePayload(await response.json());
        if (id === requestId.current) {
          setData(payload);
          setError(null);
        }
      } catch (cause) {
        if (id === requestId.current) {
          setData(FALLBACK);
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    };
    void run();
    // the admin panel is the only full resolver consumer, but
    // it must still refresh when a panel elsewhere saves an override.
    const handleBookingEngineOptionsChanged = () => {
      setLoading(true);
      setError(null);
      void fetchAndApply();
    };
    window.addEventListener(
      BOOKING_ENGINE_OPTIONS_CHANGE_EVENT,
      handleBookingEngineOptionsChanged,
    );
    return () => {
      window.removeEventListener(
        BOOKING_ENGINE_OPTIONS_CHANGE_EVENT,
        handleBookingEngineOptionsChanged,
      );
      requestId.current += 1;
    };
  }, [fetchAndApply]);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    void fetchAndApply();
  }, [fetchAndApply]);

  return { data, loading, error, reload };
}

export interface UseRateCardsFlagResult {
  rateCardsEnabled: boolean;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Viewer-safe read of the public GET /api/engine-options/flags endpoint,
 * which needs no admin permission. Same contract as useBookingEngineOptions: never
 * caches (no-store), never throws on non-OK responses, ignores stale
 * responses, degrades to the { rateCardsEnabled: false } fallback, and
 * reloads on BOOKING_ENGINE_OPTIONS_CHANGE_EVENT. Navigation, the landing count, and
 * direct route guards use this; the full admin resolver stays in
 * useBookingEngineOptions().
 */
export function useRateCardsFlag(): UseRateCardsFlagResult {
  const [rateCardsEnabled, setRateCardsEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Stale responses are ignored: only the newest request may update state.
  const requestId = useRef(0);

  const fetchAndApply = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const response = await fetch("/api/engine-options/flags", {
        headers: { accept: "application/json" },
        credentials: "same-origin",
        cache: "no-store",
      });
      if (id !== requestId.current) return;
      if (!response.ok) {
        setRateCardsEnabled(false);
        setError(`Request failed with ${response.status}`);
        return;
      }
      const payload: unknown = await response.json();
      const record =
        payload && typeof payload === "object"
          ? (payload as Record<string, unknown>)
          : {};
      setRateCardsEnabled(record.rateCardsEnabled === true);
      setError(null);
    } catch (cause) {
      if (id !== requestId.current) return;
      setRateCardsEnabled(false);
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = ++requestId.current;
    const run = async () => {
      try {
        const response = await fetch("/api/engine-options/flags", {
          headers: { accept: "application/json" },
          credentials: "same-origin",
          cache: "no-store",
        });
        if (id !== requestId.current) return;
        if (!response.ok) {
          setRateCardsEnabled(false);
          setError(`Request failed with ${response.status}`);
          return;
        }
        const payload: unknown = await response.json();
        const record =
          payload && typeof payload === "object"
            ? (payload as Record<string, unknown>)
            : {};
        setRateCardsEnabled(record.rateCardsEnabled === true);
        setError(null);
      } catch (cause) {
        if (id !== requestId.current) return;
        setRateCardsEnabled(false);
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    };
    void run();
    const handleBookingEngineOptionsChanged = () => {
      setLoading(true);
      setError(null);
      void fetchAndApply();
    };
    window.addEventListener(
      BOOKING_ENGINE_OPTIONS_CHANGE_EVENT,
      handleBookingEngineOptionsChanged,
    );
    return () => {
      window.removeEventListener(
        BOOKING_ENGINE_OPTIONS_CHANGE_EVENT,
        handleBookingEngineOptionsChanged,
      );
      requestId.current += 1;
    };
  }, [fetchAndApply]);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    void fetchAndApply();
  }, [fetchAndApply]);

  return { rateCardsEnabled, loading, error, reload };
}

/**
 * Landing-page helper (client component rendered inside the server page):
 * count of implemented admin panels, excluding any delivered page gated
 * behind the configurable-rate-cards flag while the flag is off. It reads the
 * viewer-safe flags endpoint (no admin permission needed) and lives in this
 * client file because app/(admin)/page.tsx must stay a server component
 * (it imports the server-only runtime config).
 */
export function DeliveredActiveCount(): number {
  const { rateCardsEnabled } = useRateCardsFlag();
  return ADMIN_PAGES.filter(
    (page) =>
      page.isDelivered &&
      (rateCardsEnabled || page.featureFlag !== "configurable-rate-cards"),
  ).length;
}
