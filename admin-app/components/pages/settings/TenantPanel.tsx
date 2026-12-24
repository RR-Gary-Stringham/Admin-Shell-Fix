"use client";

import { Button } from "@components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@components/ui/card.tsx";
import { Input } from "@components/ui/input.tsx";
import { LayoutGrid, List, Plus } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createAdminApi } from "@lib/api.ts";

interface TenantRow {
  id: string;
  slug: string;
  name: string;
  created_at?: string | null;
}

const EMPTY_FORM = { id: "", slug: "", name: "" };

export function TenantsPanel() {
  const api = useMemo(() => createAdminApi(), []);
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [view, setView] = useState<"list" | "cards">("list");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<TenantRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get<{ items: TenantRow[] }>(
        "/api/admin/system-tenants",
      );
      setTenants(Array.isArray(res.items) ? res.items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const res = await api.get<{ items: TenantRow[] }>(
          "/api/admin/system-tenants",
        );
        if (!cancelled) {
          setTenants(Array.isArray(res.items) ? res.items : []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [api]);

  function openEditor(tenant: TenantRow | null) {
    setError("");
    setNotice("");
    setEditing(tenant);
    setCreating(!tenant);
    setForm(
      tenant
        ? { id: tenant.id, slug: tenant.slug, name: tenant.name }
        : { ...EMPTY_FORM },
    );
  }

  function closeEditor() {
    setEditing(null);
    setCreating(false);
    setError("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (creating) {
        const created = await api.post<TenantRow>("/api/admin/system-tenants", {
          id: form.id.trim() || undefined,
          slug: form.slug.trim() || undefined,
          name: form.name.trim(),
        });
        setNotice(`Tenant "${created.name || form.name}" created.`);
        closeEditor();
      } else if (editing) {
        await api.patch(
          `/api/admin/system-tenants/${encodeURIComponent(editing.id)}`,
          {
            slug: form.slug.trim(),
            name: form.name.trim(),
          },
        );
        setNotice(`Tenant "${form.name.trim()}" saved.`);
        closeEditor();
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  const query = search.trim().toLowerCase();
  const visible = query
    ? tenants.filter((t) =>
        `${t.id} ${t.slug} ${t.name}`.toLowerCase().includes(query),
      )
    : tenants;

  if (creating || editing) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-tight">
            {creating ? "Add tenant" : editing?.name}
          </h2>
          <Button variant="outline" disabled={busy} onClick={closeEditor}>
            Back to list
          </Button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tenant identity</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void save(e)} className="grid gap-6">
              <div className="grid gap-6 md:grid-cols-2">
                <label className="grid gap-2 text-sm">
                  <span className="font-medium">Name</span>
                  <Input
                    required
                    disabled={busy}
                    value={form.name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name: nextName,
                        ...(creating && !prev.slug
                          ? {
                              slug: nextName
                                .toLowerCase()
                                .trim()
                                .replace(/[^a-z0-9]+/g, "-")
                                .replace(/^-+|-+$/g, ""),
                            }
                          : {}),
                      }));
                    }}
                    placeholder="Urban Cowboy"
                  />
                </label>

                <label className="grid gap-2 text-sm">
                  <span className="font-medium">Slug</span>
                  <Input
                    required
                    disabled={busy}
                    value={form.slug}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, slug: e.target.value }))
                    }
                    placeholder="urban-cowboy"
                  />
                </label>

                <label className="grid gap-2 text-sm">
                  <span className="font-medium">ID</span>
                  <Input
                    required={creating}
                    disabled={!creating || busy}
                    value={form.id}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, id: e.target.value }))
                    }
                    placeholder="urban-cowboy"
                    className="font-mono"
                  />
                  {!creating && (
                    <span className="text-xs text-muted-foreground">
                      Immutable primary key.
                    </span>
                  )}
                </label>

                {!creating && editing?.created_at && (
                  <label className="grid gap-2 text-sm">
                    <span className="font-medium">Created at</span>
                    <Input
                      disabled
                      value={editing.created_at}
                      className="font-mono"
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-border/60 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={closeEditor}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  {creating ? "Create tenant" : "Save changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-md border border-border bg-card px-4 py-3 text-sm"
        >
          {notice}
        </div>
      )}

      {/* Blueprint collection toolbar: Search, Cards/List toggle, Add button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input
          className="max-w-sm"
          placeholder="Search tenants"
          aria-label="Search tenants"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex items-center gap-2">
          <fieldset
            aria-label="View mode"
            className="m-0 border-0 inline-flex items-center rounded-md border border-border bg-background p-0.5"
          >
            <Button
              type="button"
              size="sm"
              variant={view === "cards" ? "secondary" : "ghost"}
              aria-pressed={view === "cards"}
              onClick={() => setView("cards")}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              Cards
            </Button>
            <Button
              type="button"
              size="sm"
              variant={view === "list" ? "secondary" : "ghost"}
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
            >
              <List className="h-4 w-4" aria-hidden="true" />
              List
            </Button>
          </fieldset>
          <Button type="button" onClick={() => openEditor(null)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add tenant
          </Button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading tenants…</p>
      ) : visible.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No records available. Add a tenant to get started.
          </CardContent>
        </Card>
      ) : view === "cards" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((tenant) => (
            <button
              key={tenant.id}
              type="button"
              onClick={() => openEditor(tenant)}
              className="flex flex-col gap-1.5 rounded-(--ap-card-radius,var(--radius)) border-[length:var(--ap-card-border-width,1px)] border-border bg-card p-(--ap-card-padding,1.5rem) text-left text-card-foreground transition-colors hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <strong className="text-base font-semibold">{tenant.name}</strong>
              <span className="font-mono text-xs text-muted-foreground">
                {tenant.slug}
              </span>
              <span className="mt-2 text-xs text-muted-foreground">
                ID: <span className="font-mono">{tenant.id}</span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((tenant) => (
                <tr
                  key={tenant.id}
                  className="border-b border-border/60 last:border-b-0 transition-colors hover:bg-muted/40"
                >
                  <td className="px-4 py-4 font-mono text-xs">{tenant.id}</td>
                  <td className="px-4 py-4 font-mono text-xs text-muted-foreground">
                    {tenant.slug}
                  </td>
                  <td className="px-4 py-4 font-medium">{tenant.name}</td>
                  <td className="px-4 py-4 text-xs text-muted-foreground">
                    {tenant.created_at ?? "—"}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEditor(tenant)}
                    >
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
