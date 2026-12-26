"use client";

import { BottomActionBar } from "@components/globals/bottom-action-bar";
import { ItemCopyAssetEditor } from "@components/globals/ItemCopyAssetEditor";
import { RegistryIcon } from "@components/globals/RegistryIcon";
import { SmartImage } from "@components/globals/SmartImage";
import { ItemLayout, type ItemOption } from "@components/layouts/ItemLayout";
import { SectionItemFrame } from "@components/layouts/SectionItemFrame";
import { Button } from "@components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@components/ui/card";
import { HexColorField } from "@components/ui/hex-color-field";
import { HumanSelect } from "@components/ui/human-select";
import {
  EmptyPanel,
  ErrorPanel,
  LoadingPanel,
} from "@components/ui/panel-states";
import { Switch } from "@components/ui/switch";
import { InfoTooltip } from "@components/ui/tooltip";
import {
  Building,
  ChevronsUpDown,
  Globe,
  Image as ImageIcon,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useEffect, useState } from "react";

const SAMPLE_SHELL_PROPERTIES = [
  { id: "prop-catskills", name: "Catskills" },
  { id: "prop-denver", name: "Denver" },
  { id: "prop-nashville", name: "Nashville" },
] as const;

const INITIAL_SWITCHER_ITEMS: ItemOption[] = [
  {
    id: "suite-1",
    title: "Alpine Bathing Suite",
    subtitle: "King · 2 guests",
    active: true,
  },
  {
    id: "suite-2",
    title: "Creekside Cabin",
    subtitle: "Queen · 2 guests",
    active: true,
  },
  {
    id: "suite-3",
    title: "Lookout Loft",
    subtitle: "King · 4 guests",
    active: false,
  },
];

const SAMPLE_HUMAN_OPTIONS = [
  { value: "6abc9142d98b325b2821ca23", label: "Catskills" },
  { value: "6abc9142d98b325b2821ca24", label: "Denver" },
  { value: "6abc9142d98b325b2821ca25", label: "Nashville" },
] as const;

/** Scaled interactive diagram of the Layer 1 PageShell contract (avoids nested h-screen fixed bars). */
export function PageShellShowcase() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<string>(
    SAMPLE_SHELL_PROPERTIES[0].id,
  );
  const activeProp =
    SAMPLE_SHELL_PROPERTIES.find((p) => p.id === selectedProperty) ??
    SAMPLE_SHELL_PROPERTIES[0];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-1.5">
          <CardTitle>PageShell</CardTitle>
          <InfoTooltip
            label="PageShell"
            content="Layer 1 application shell (`components/layouts/PageShell.tsx`). Provides the collapsible navigation sidebar, tenant switcher, top-right location scope dropdown, user avatar, and AdminPropertyProvider context."
          />
        </div>
        <CardDescription>
          App-wide frame wrapping every admin route. Toggle the sidebar or
          location scope below to preview how the shell manages workspace state.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSidebarCollapsed((c) => !c)}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="size-3.5" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="size-3.5" aria-hidden="true" />
            )}
            <span>{sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}</span>
          </Button>
          <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
            <span>Location scope:</span>
            {SAMPLE_SHELL_PROPERTIES.map((prop) => (
              <Button
                key={prop.id}
                type="button"
                variant={selectedProperty === prop.id ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedProperty(prop.id)}
              >
                {prop.name}
              </Button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-md border border-border/60 bg-background">
          <div
            className={
              sidebarCollapsed
                ? "grid min-h-56 grid-cols-[64px_minmax(0,1fr)] transition-all"
                : "grid min-h-56 grid-cols-[190px_minmax(0,1fr)] transition-all"
            }
          >
            {/* Sidebar zone */}
            <aside className="flex flex-col gap-3 border-r border-border/50 bg-sidebar p-3 text-sidebar-foreground">
              <div className="flex items-center justify-between gap-2">
                {!sidebarCollapsed ? (
                  <span className="truncate text-xs font-semibold">
                    Navigation
                  </span>
                ) : null}
                <span className="grid size-6 shrink-0 place-items-center rounded bg-muted/60 text-muted-foreground">
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="size-3.5" aria-hidden="true" />
                  ) : (
                    <PanelLeftClose className="size-3.5" aria-hidden="true" />
                  )}
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                {["The Collection", "Stay", "Content Studio", "Controls"].map(
                  (group, idx) => (
                    <div
                      key={group}
                      className={
                        idx === 2
                          ? "rounded-md bg-sidebar-primary px-2 py-1.5 text-sidebar-primary-foreground"
                          : "rounded-md px-2 py-1.5 text-muted-foreground"
                      }
                    >
                      {sidebarCollapsed ? group.slice(0, 1) : group}
                    </div>
                  ),
                )}
              </div>
            </aside>

            {/* Top bar + main content slot */}
            <div className="flex min-w-0 flex-col">
              <div className="flex h-12 items-center justify-between gap-3 border-b border-border/50 px-4">
                <div className="inline-flex items-center gap-1.5 rounded-md border border-border/60 px-2.5 py-1 text-xs font-medium text-foreground">
                  <span className="truncate">Tenant Switcher</span>
                  <ChevronsUpDown
                    className="size-3 opacity-60"
                    aria-hidden="true"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 rounded-md border border-border/60 px-2.5 py-1 text-xs font-medium text-foreground">
                    <Building className="size-3 opacity-60" aria-hidden="true" />
                    <span>{activeProp.name}</span>
                    <ChevronsUpDown
                      className="size-3 opacity-60"
                      aria-hidden="true"
                    />
                  </div>
                  <span className="grid size-7 place-items-center rounded-full bg-muted text-[11px] font-medium text-foreground">
                    UC
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center">
                <p className="text-sm font-medium text-foreground">
                  PageLayout content slot
                </p>
                <p className="text-xs text-muted-foreground">
                  Scoped to {activeProp.name} via{" "}
                  <code className="font-mono">useAdminLocation()</code>
                </p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** Live interactive showcase of the canonical Layer 3 ItemLayout component. */
export function ItemLayoutShowcase() {
  const [opts, setOpts] = useState({
    showTabs: true,
    showDropdown: true,
    showActiveToggle: true,
  });
  const [items, setItems] = useState<ItemOption[]>(INITIAL_SWITCHER_ITEMS);
  const [selectedId, setSelectedId] = useState<string>(
    INITIAL_SWITCHER_ITEMS[0].id,
  );
  const [activeTab, setActiveTab] = useState("details");
  const [notice, setNotice] = useState("");

  const activeItem = items.find((item) => item.id === selectedId) ?? items[0];

  const handleNewItem = () => {
    const nextNum = items.length + 1;
    const created: ItemOption = {
      id: `suite-${Date.now()}`,
      title: `New Item ${nextNum}`,
      subtitle: "Draft record",
      active: false,
    };
    setItems((prev) => [...prev, created]);
    setSelectedId(created.id);
    setNotice(`Created ${created.title}`);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-1.5">
          <CardTitle>ItemLayout</CardTitle>
          <InfoTooltip
            label="ItemLayout"
            content="Layer 3 canonical item layout (`components/layouts/ItemLayout.tsx`). Owns the h2 subheadline + tooltip, optional tabs, item switcher dropdown with New item action, and adaptive Active switch (Row 2 when dropdown is ON, Row 1 when dropdown is OFF)."
          />
        </div>
        <CardDescription>
          Replaces the legacy ItemLayoutNav and ItemViewLayout previews. Toggle
          the dropdown off to watch the Active switch move to Row 1.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-border/60 bg-card/40 px-4 py-3 text-xs">
          {(
            [
              ["showTabs", "Tabs"],
              ["showDropdown", "Item switcher dropdown"],
              ["showActiveToggle", "Active toggle"],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="inline-flex cursor-pointer items-center gap-2 font-medium text-foreground"
            >
              <Switch
                checked={opts[key]}
                onCheckedChange={(checked) =>
                  setOpts((prev) => ({ ...prev, [key]: checked }))
                }
                aria-label={`ItemLayout: ${label}`}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div className="rounded-md border border-border/60 p-5">
          <ItemLayout
            title={activeItem.title}
            tooltip="Configure details, visibility, or nested records for the selected item."
            showTabs={opts.showTabs}
            tabs={[
              { value: "details", label: "Details" },
              { value: "media", label: "Media (4)" },
              { value: "visibility", label: "Visibility" },
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            showDropdown={opts.showDropdown}
            items={items}
            selectedItemId={selectedId}
            onSelectItem={(id) => {
              setSelectedId(id);
              setNotice("");
            }}
            dropdownLabel="Switch item"
            dropdownPlaceholder="Select item"
            newItemLabel="New item"
            onNewItem={handleNewItem}
            showActiveToggle={opts.showActiveToggle}
            activeLabel="Active"
            isItemActive={Boolean(activeItem.active)}
            onItemActiveChange={(checked) => {
              setItems((prev) =>
                prev.map((item) =>
                  item.id === activeItem.id
                    ? { ...item, active: checked }
                    : item,
                ),
              );
              setNotice(
                `${activeItem.title}: ${checked ? "Active" : "Inactive"}`,
              );
            }}
          >
            <div className="flex min-h-32 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border p-6 text-center">
              <p className="text-sm font-medium text-foreground">
                Item editor slot — {activeItem.title}
              </p>
              <p className="text-xs text-muted-foreground">
                {opts.showTabs ? `Tab: ${activeTab}` : "Tabs hidden"}
                {notice ? ` · ${notice}` : ""}
              </p>
            </div>
          </ItemLayout>
        </div>
      </CardContent>
    </Card>
  );
}

/** Minimal SectionItemFrame preview. */
export function SectionItemFrameShowcase() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-1.5">
          <CardTitle>SectionItemFrame</CardTitle>
          <InfoTooltip
            label="SectionItemFrame"
            content="Thin wrapper (`components/layouts/SectionItemFrame.tsx`) mounting single-screen domain panels inside ItemLayout with tabs, dropdown, and active toggle disabled."
          />
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border border-border/60 p-5">
          <SectionItemFrame
            title="Policy Language"
            tooltip="Edit standard policy wording shared across bookings."
          >
            <div className="flex min-h-24 items-center justify-center rounded-md border border-dashed border-border p-4 text-xs text-muted-foreground">
              Domain panel mounted inside ItemLayout body slot
            </div>
          </SectionItemFrame>
        </div>
      </CardContent>
    </Card>
  );
}

/** Live interactive showcase of ItemCopyAssetEditor with all optional props. */
export function ItemCopyAssetEditorShowcase() {
  const [opts, setOpts] = useState({
    showIcon: false,
    showHeadline: true,
    showSubheadline: false,
    showBody: true,
    showGlobalToggle: true,
  });
  const [headline, setHeadline] = useState("Check-in & Arrival");
  const [subheadline, setSubheadline] = useState("Plan your stay");
  const [body, setBody] = useState(
    "Check-in begins at 3:00 PM. Early arrival requests are accommodated based on room readiness.",
  );
  const [isGlobal, setIsGlobal] = useState(true);
  const [savedSnapshot, setSavedSnapshot] = useState({
    headline: "Check-in & Arrival",
    subheadline: "Plan your stay",
    body: "Check-in begins at 3:00 PM. Early arrival requests are accommodated based on room readiness.",
    isGlobal: true,
  });
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);
  const [demoIcon, setDemoIcon] = useState<string | null>(null);

  const isDirty =
    headline !== savedSnapshot.headline ||
    subheadline !== savedSnapshot.subheadline ||
    body !== savedSnapshot.body ||
    isGlobal !== savedSnapshot.isGlobal;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-1.5">
          <CardTitle>ItemCopyAssetEditor</CardTitle>
          <InfoTooltip
            label="ItemCopyAssetEditor"
            content="Flexible two-column copy and icon asset editor (`components/globals/ItemCopyAssetEditor.tsx`). Used in Wordsmith and other copy-managed surfaces with independent toggles for icon, headline, subheadline, body, and global scope."
          />
        </div>
        <CardDescription>
          Left column renders Heading (`subgroup`) and Body Description
          (`description`). Toggle fields below to preview every layout variant.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-border/60 bg-card/40 px-4 py-3 text-xs">
          {(
            [
              ["showIcon", "Icon"],
              ["showHeadline", "Headline"],
              ["showSubheadline", "Subheadline"],
              ["showBody", "Body"],
              ["showGlobalToggle", "Global toggle"],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="inline-flex cursor-pointer items-center gap-2 font-medium text-foreground"
            >
              <Switch
                checked={opts[key]}
                onCheckedChange={(checked) =>
                  setOpts((prev) => ({ ...prev, [key]: checked }))
                }
                aria-label={`ItemCopyAssetEditor: ${label}`}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <ItemCopyAssetEditor
          showIcon={opts.showIcon}
          showHeadline={opts.showHeadline}
          showSubheadline={opts.showSubheadline}
          showBody={opts.showBody}
          showGlobalToggle={opts.showGlobalToggle}
          previewHeading="Arrival Instructions"
          previewDescription="Shown to guests inside pre-arrival communications and the room confirmation summary."
          iconSrc={demoIcon}
          iconLabel="Arrival icon"
          onUploadIcon={() =>
            setDemoIcon(
              "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232e4a38' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='9'/><path d='M12 7v5l3 2'/></svg>",
            )
          }
          onSelectIcon={() =>
            setDemoIcon(
              "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238c5a3c' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'><path d='M3 11l9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'/></svg>",
            )
          }
          onRemoveIcon={() => setDemoIcon(null)}
          headline={headline}
          onHeadlineChange={(val) => {
            setHeadline(val);
            setFeedback(null);
          }}
          headlineLabel="Heading"
          headlineMaxLength={75}
          headlineSource={isGlobal ? "global" : "property"}
          subheadline={subheadline}
          onSubheadlineChange={(val) => {
            setSubheadline(val);
            setFeedback(null);
          }}
          subheadlineLabel="Subheadline"
          subheadlineMaxLength={90}
          body={body}
          onBodyChange={(val) => {
            setBody(val);
            setFeedback(null);
          }}
          bodyLabel="Body copy"
          bodyMaxLength={240}
          bodyRows={3}
          bodySource={isGlobal ? "global" : "property"}
          isGlobal={isGlobal}
          onGlobalChange={(checked) => {
            setIsGlobal(checked);
            setFeedback(null);
          }}
          globalLabel="Global"
          dirty={isDirty}
          canReset={isDirty}
          feedback={feedback}
          onReset={() => {
            setHeadline(savedSnapshot.headline);
            setSubheadline(savedSnapshot.subheadline);
            setBody(savedSnapshot.body);
            setIsGlobal(savedSnapshot.isGlobal);
            setFeedback(null);
          }}
          onSave={() => {
            setSavedSnapshot({ headline, subheadline, body, isGlobal });
            setFeedback({ kind: "ok", text: "Copy changes saved (preview)." });
          }}
        />
      </CardContent>
    </Card>
  );
}

/** Showcases for SmartImage, RegistryIcon, BottomActionBar, HexColorField, HumanSelect, and PanelStates. */
export function AdditionalGlobalsShowcase() {
  const [hexValue, setHexValue] = useState("#2E4A38");
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    SAMPLE_HUMAN_OPTIONS[0].value,
  );
  const [barDirty, setBarDirty] = useState(true);
  const [barNotice, setBarNotice] = useState("");
  const [sampleMediaUrl, setSampleMediaUrl] = useState<string | null>(null);
  const [sampleMediaAlt, setSampleMediaAlt] = useState("Sample media preview");
  const [sampleIcon, setSampleIcon] = useState<{
    id: string;
    name: string;
    svgHash?: string | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/media?limit=1")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const first = Array.isArray(data?.items) ? data.items[0] : null;
        if (first?.sourceUrl) {
          setSampleMediaUrl(String(first.sourceUrl));
          if (first.altText || first.filename) {
            setSampleMediaAlt(String(first.altText || first.filename));
          }
        }
      })
      .catch(() => {});

    fetch("/api/admin/icons?status=active")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const first = Array.isArray(data?.items) ? data.items[0] : null;
        if (first?.id) {
          setSampleIcon({
            id: String(first.id),
            name: String(first.name ?? "Sample icon"),
            svgHash: first.svg_hash ? String(first.svg_hash) : null,
          });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-1.5">
            <CardTitle>SmartImage &amp; RegistryIcon</CardTitle>
            <InfoTooltip
              label="SmartImage & RegistryIcon"
              content="SmartImage handles responsive raster transforms and failover across remote URLs. RegistryIcon renders monochrome SVG assets via CSS mask-image so they inherit currentColor cleanly in light and dark mode."
            />
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">SmartImage</p>
            <div className="aspect-[16/9] overflow-hidden rounded-md bg-muted/35">
              {sampleMediaUrl ? (
                <SmartImage
                  src={sampleMediaUrl}
                  alt={sampleMediaAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted-foreground/70">
                  <ImageIcon className="size-8" aria-hidden="true" />
                  <span className="text-xs">Loading sample media…</span>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Used across rooms, highlights, properties, and Media Library cards.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">RegistryIcon</p>
            <div className="flex aspect-[16/9] items-center justify-center gap-8 rounded-md bg-muted/35">
              {sampleIcon ? (
                <>
                  <div className="flex flex-col items-center gap-2 text-foreground">
                    <RegistryIcon
                      iconId={sampleIcon.id}
                      svgHash={sampleIcon.svgHash}
                      adminPreview={true}
                      size={36}
                      label={sampleIcon.name}
                    />
                    <span className="text-[11px] text-muted-foreground">
                      foreground
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-2 text-primary">
                    <RegistryIcon
                      iconId={sampleIcon.id}
                      svgHash={sampleIcon.svgHash}
                      adminPreview={true}
                      size={36}
                      label={sampleIcon.name}
                    />
                    <span className="text-[11px] text-muted-foreground">
                      primary
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <RegistryIcon
                      iconId={sampleIcon.id}
                      svgHash={sampleIcon.svgHash}
                      adminPreview={true}
                      size={36}
                      label={sampleIcon.name}
                    />
                    <span className="text-[11px] text-muted-foreground">
                      muted
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-muted-foreground/70">
                  <Globe className="size-8" aria-hidden="true" />
                  <span className="text-xs">Loading sample icon…</span>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Uses CSS <code className="font-mono">mask-image</code> +{" "}
              <code className="font-mono">currentColor</code> for safe light/dark
              D1 SVG rendering.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-1.5">
            <CardTitle>Specialized Form Controls</CardTitle>
            <InfoTooltip
              label="Specialized Form Controls"
              content="HexColorField (`components/ui/hex-color-field.tsx`) enforces normalized uppercase #RRGGBB values. HumanSelect (`components/ui/human-select.tsx`) guarantees readable primary labels while keeping raw IDs as option values."
            />
          </div>
        </CardHeader>
        <CardContent className="grid max-w-3xl gap-6 md:grid-cols-2">
          <HexColorField
            id="lib-hex-color"
            label="HexColorField"
            value={hexValue}
            onChange={setHexValue}
            helperText={`Normalized value: ${hexValue || "—"}`}
          />

          <div className="space-y-1.5">
            <label
              htmlFor="lib-human-select"
              className="text-sm font-medium text-foreground"
            >
              HumanSelect
            </label>
            <HumanSelect
              id="lib-human-select"
              options={SAMPLE_HUMAN_OPTIONS}
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              helperText={`Underlying ID: ${selectedPropertyId}`}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-1.5">
            <CardTitle>Panel States</CardTitle>
            <InfoTooltip
              label="Panel States"
              content="Shared async states (`components/ui/panel-states.tsx`): LoadingPanel, EmptyPanel, and ErrorPanel."
            />
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <LoadingPanel label="Loading records…" />
          <EmptyPanel message="No records match your filters." />
          <ErrorPanel
            message="Failed to load records."
            onRetry={() => setBarNotice("Retry triggered")}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-1.5">
            <CardTitle>BottomActionBar</CardTitle>
            <InfoTooltip
              label="BottomActionBar"
              content="Persistent bottom workflow bar (`components/globals/bottom-action-bar.tsx`) with status indicator, Discard, Save Draft, and Publish controls."
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="overflow-hidden rounded-md border border-border/60">
            <BottomActionBar
              className="static shadow-none"
              isDirty={barDirty}
              onDiscard={() => {
                setBarDirty(false);
                setBarNotice("Changes discarded");
              }}
              onSave={() => {
                setBarDirty(false);
                setBarNotice("Draft saved");
              }}
              onPublish={() => {
                setBarDirty(false);
                setBarNotice("Published");
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-foreground">
              <Switch
                checked={barDirty}
                onCheckedChange={setBarDirty}
                aria-label="Toggle dirty state"
              />
              <span>Dirty state</span>
            </label>
            {barNotice ? <span role="status">{barNotice}</span> : null}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
