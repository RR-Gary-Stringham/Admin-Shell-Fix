"use client";

import type { AdminApi } from "@lib/api.ts";
import {
  EmptyPanel,
  ErrorPanel,
  LoadingPanel,
} from "@components/ui/panel-states.tsx";
import { useAdminResource } from "@lib/use-admin-resource.ts";
import React, { useCallback } from "react";

interface EventItem {
  id: string;
  name?: string;
  title?: string;
  startsAt?: string;
  starts_at?: string;
  locationId?: string;
}

export function EventsCalendarPanel({ api }: { api: AdminApi }) {
  const load = useCallback(async () => {
    const res = await api.get<{ items?: EventItem[] } | EventItem[]>(
      "/api/admin/events",
    );
    return Array.isArray(res) ? res : (res?.items ?? []);
  }, [api]);
  const { data, loading, error, reload } = useAdminResource(load);

  if (loading) return <LoadingPanel label="Loading events calendar" />;
  if (error) return <ErrorPanel message={error} onRetry={reload} />;

  return (
    <section className="rounded-xl border border-border bg-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">
          Events Calendar
        </h2>
        <span className="text-xs text-muted-foreground">
          {data?.length ?? 0} scheduled
        </span>
      </div>
      {!data?.length ? (
        <EmptyPanel message="No events scheduled yet." />
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {data.map((event) => (
            <li
              key={event.id}
              className="flex items-center justify-between gap-3 p-3 text-sm"
            >
              <span className="font-medium text-foreground">
                {event.name ?? event.title ?? event.id}
              </span>
              <span className="text-xs text-muted-foreground">
                {event.startsAt ?? event.starts_at ?? "TBD"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
