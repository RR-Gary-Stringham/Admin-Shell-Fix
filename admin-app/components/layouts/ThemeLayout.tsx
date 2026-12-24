"use client";

import {
  ActionsButtonGroup,
  ActionsRowButtonGroup,
} from "@components/globals/actions-button-group.tsx";
import {
  type AttachedItem,
  AttachedItemsLayout,
} from "@components/globals/attached-items-layout.tsx";
import { Button } from "@components/ui/button.tsx";
import { ButtonGroup, ButtonGroupItem } from "@components/ui/button-group.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@components/ui/card.tsx";
import { IconAssetField } from "@components/globals/icon-upload-editor.tsx";
import { Input } from "@components/ui/input.tsx";
import { ItemLayoutNav } from "@components/layouts/item-layout-nav.tsx";
import {
  ItemViewLayout,
  type ItemViewListItem,
} from "@components/layouts/item_view_layout.tsx";
import {
  type MultiPropertyOption,
  MultiPropertySelect,
} from "@components/globals/multi-property-select.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select";
import { NumberStepper } from "@components/ui/number-stepper.tsx";
import { PageLayout } from "@components/layouts/PageLayout.tsx";
import {
  PhotoAssetField,
  type PhotoAssetReductionStep,
} from "@components/globals/photo-upload-editor.tsx";
import {
  type HotspotPhotoItem,
  PhotoHotspotTaggingLayout,
  type PhotoHotspotView,
} from "@components/globals/photo-hotspot-tagging-layout.tsx";
import { SchemaHelpTooltip } from "@components/globals/schema-help.tsx";
import { StatusBadge } from "@components/globals/status-badge.tsx";
import { Switch } from "@components/ui/switch.tsx";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@components/ui/tabs.tsx";
import { Textarea } from "@components/ui/textarea.tsx";
import { InfoTooltip } from "@components/ui/tooltip.tsx";
import { Globe, Lock, LockOpen, Pencil, Plus } from "lucide-react";
import React, { useState, useSyncExternalStore } from "react";
import type { ThemeTokenMapDocument } from "@lib/theme-token-map.ts";
import { ThemeTokenMapPanel } from "@components/pages/themes/ThemeTokenMapPanel.tsx";
import { ThemeTokensPanel } from "@components/pages/themes/ThemeTokensPanel.tsx";

const WEEK_DAYS = [
  { key: "sun", label: "S", name: "Sunday" },
  { key: "mon", label: "M", name: "Monday" },
  { key: "tue", label: "T", name: "Tuesday" },
  { key: "wed", label: "W", name: "Wednesday" },
  { key: "thu", label: "T", name: "Thursday" },
  { key: "fri", label: "F", name: "Friday" },
  { key: "sat", label: "S", name: "Saturday" },
] as const;

const SAMPLE_PROPERTIES_4: readonly MultiPropertyOption[] = [
  { id: "prop-1", label: "Property 1" },
  { id: "prop-2", label: "Property 2" },
  { id: "prop-3", label: "Property 3" },
  { id: "prop-4", label: "Property 4" },
];

const SAMPLE_PROPERTIES_15: readonly MultiPropertyOption[] = Array.from(
  { length: 15 },
  (_, index) => ({
    id: `prop-${index + 1}`,
    label: `Property ${index + 1}`,
  }),
);

const SAMPLE_ATTACHED_ITEMS: AttachedItem[] = [
  { id: "att-1", title: "King Bed", subtitle: "Sleeping", isGlobal: true },
  { id: "att-2", title: "Soaking Tub", subtitle: "Bath" },
  { id: "att-3", title: "Wood Stove", subtitle: "Comfort" },
  { id: "att-4", title: "Private Deck", subtitle: "Outdoor" },
  { id: "att-5", title: "Wi-Fi Access", subtitle: "Tech", isGlobal: true },
  { id: "att-6", title: "Vinyl Player", subtitle: "Audio" },
];

const SAMPLE_AVAILABLE_ITEMS: AttachedItem[] = [
  { id: "avail-1", title: "Espresso Machine", subtitle: "Kitchen" },
  { id: "avail-2", title: "Mini Bar", subtitle: "Dining" },
  { id: "avail-3", title: "Outdoor Shower", subtitle: "Bath" },
  { id: "avail-4", title: "Fire Pit", subtitle: "Outdoor" },
  {
    id: "avail-5",
    title: "Robes & Slippers",
    subtitle: "Comfort",
    isGlobal: true,
  },
  { id: "avail-6", title: "Writing Desk", subtitle: "Workspace" },
];

const ACTION_ROW_PRESETS = [
  {
    key: "existing-clean",
    label: "Existing · clean",
    description: "Existing item with no changes.",
    isNew: false,
    hasDraft: false,
    isDirty: false,
  },
  {
    key: "existing-dirty",
    label: "Existing · changed",
    description: "Existing item with unsaved changes.",
    isNew: false,
    hasDraft: false,
    isDirty: true,
  },
  {
    key: "new-item",
    label: "New item",
    description: "New item being added that does not exist yet.",
    isNew: true,
    hasDraft: false,
    isDirty: false,
  },
  {
    key: "draft-clean",
    label: "Draft · clean",
    description: "Saved draft with no new changes.",
    isNew: false,
    hasDraft: true,
    isDirty: false,
  },
  {
    key: "draft-dirty",
    label: "Draft · changed",
    description: "Saved draft with new changes made.",
    isNew: false,
    hasDraft: true,
    isDirty: true,
  },
] as const;

const ITEM_LIST_OPTIONS = [
  { value: "Item 1", label: "Item 1" },
  { value: "Item 2", label: "Item 2" },
  { value: "Item 3", label: "Item 3" },
  { value: "Item 4", label: "Item 4" },
] as const;

const ITEM_VIEW_TABS = [
  { value: "Tab 1", label: "Tab 1" },
  { value: "Tab 2", label: "Tab 2" },
  { value: "Tab 3", label: "Tab 3" },
] as const;

const ITEM_VIEW_DETAILS: Record<string, ItemViewListItem[]> = {
  "Item 1": [
    {
      id: "ben-1",
      title: "Headline",
      subtitle: "Body Text",
      meta: "meta item",
    },
    {
      id: "ben-2",
      title: "Headline",
      subtitle: "Body Text",
      meta: "meta item",
    },
    {
      id: "ben-3",
      title: "Headline",
      subtitle: "Body Text",
      meta: "meta item",
    },
    {
      id: "ben-4",
      title: "Headline",
      subtitle: "Body Text",
      meta: "meta item",
    },
  ],
  "Item 2": [
    {
      id: "ben-k1",
      title: "Headline",
      subtitle: "Body Text",
      meta: "meta item",
    },
    {
      id: "ben-k2",
      title: "Headline",
      subtitle: "Body Text",
      meta: "meta item",
    },
  ],
  "Item 3": [
    {
      id: "ben-t1",
      title: "Headline",
      subtitle: "Body Text",
      meta: "meta item",
    },
  ],
  "Item 4": [],
};

const SAMPLE_HOTSPOT_AMENITIES: readonly string[] = [
  "Mountain views",
  "Private Outdoor Deck & Porch",
  "Chalet living room",
  "Full kitchen",
  "Wood-burning fireplace",
  "Soaking tub",
];

const SAMPLE_HOTSPOT_PHOTOS: HotspotPhotoItem[] = [
  {
    id: "photo-1",
    label: "Photo 1",
    altText: "Chalet living room with mountain views",
    pins: [
      { id: "p1-1", amenityName: "Mountain views", x: 74, y: 32 },
      { id: "p1-2", amenityName: "Chalet living room", x: 35, y: 64 },
      { id: "p1-3", amenityName: "Full kitchen", x: 62, y: 72 },
    ],
  },
  {
    id: "photo-2",
    label: "Photo 2",
    altText: "Chalet exterior",
    pins: [
      { id: "p2-1", amenityName: "Mountain views", x: 70, y: 36 },
      { id: "p2-2", amenityName: "Private Outdoor Deck & Porch", x: 40, y: 68 },
    ],
  },
  {
    id: "photo-3",
    label: "Photo 3",
    altText: "Chalet loft bedroom",
    pins: [],
  },
];

const REGISTRY_ROWS = [
  [
    "page-layout-nav",
    "PageLayoutNav",
    "Top-level menu page layout: single | breadcrumb trail (2–3+ levels), full-size heading & description, opt-in tabs/search/filters/Cards-List/primary action",
    "--ap-font-eyebrow, --ap-font-headline, --ap-font-body, --ap-font-button",
  ],
  [
    "item-layout-nav",
    "ItemLayoutNav",
    "Item / nested-collection layout: NO breadcrumbs, reduced heading & description, opt-in inline Active toggle (distinct from Published), tabs with optional borderless Dropdown Upper (centers Active toggle when both are enabled), search/Dropdown Lower/Cards-List/primary action",
    "--ap-font-headline, --ap-font-body, --ap-font-label, --ap-font-button",
  ],
  [
    "item-view-layout",
    "ItemViewLayout",
    "Master-detail item view layout (e.g. room menu item): Col 1 25% (260px floor) pinned rail with [00] count, + New Item, search & mobile dropdown collapse; Col 2 starts with ItemLayoutNav (heading + Active toggle only) above the form slot",
    "--ap-control-height, --ap-card-radius, --ap-card-padding, --ap-card-padding-compact, --ap-form-column-gap, --border, --primary, --secondary",
  ],
  [
    "attached-items-layout",
    "AttachedItemsLayout",
    "Reusable assignment layout mirroring the blueprint Room assignments tab: sortable tile grid (drag-and-drop and arrow controls) with remove action, searchable Available items list below to attach additional items, optional rules aside, and footer action bar slot",
    "--ap-card-radius, --border, --card, --muted, --primary, --accent",
  ],
  [
    "photo-hotspot-tagging-layout",
    "PhotoHotspotTaggingLayout",
    "Blueprint photo hotspot tagging layout (Gallery, Edit photo, Add/Edit hotspot): dashed image surface with circular numbered pins, alt text input, hotspot rows with Edit/Remove, and click or arrow-key coordinate placement",
    "--border, --muted, --card, --primary, --destructive, --ring",
  ],
  [
    "actions-button-group",
    "ActionsButtonGroup",
    "Card-level action pair: [ X ] [ Save ]",
    "--border, --primary, --primary-foreground",
  ],
  [
    "actions-row-button-group",
    "ActionsRowButtonGroup",
    "Dynamic 5-state item lifecycle action row (new, existing, dirty, saved draft)",
    "--primary, --secondary, --destructive, --border",
  ],
  [
    "status-badge",
    "StatusBadge",
    "Halo-dot lamp indicator + label only (published, draft, unpublished, inactive)",
    "--lake-forest-*, --copper-*, --bandana-red-*, --smoke-*",
  ],
  [
    "number-stepper",
    "NumberStepper (Input + Button)",
    "Shared composite; circular increment/decrement; leading zeros; independent hover",
    "--primary, --border, --ap-font-number",
  ],
  [
    "button-group",
    "ButtonGroup + ButtonGroupItem",
    "Connected single or multi-select segmented group; shared single borders; Photo/Card layout, Repeat on",
    "--primary, --border, --ap-font-button",
  ],
  [
    "multi-property-select",
    "MultiPropertySelect",
    "Global switch + connected multi-select ButtonGroup that automatically reverts to a multi-select dropdown on width overflow or >10 properties (with top search filter)",
    "--primary, --border, --popover, --ap-button-radius, --ap-control-height",
  ],
  [
    "icon-upload-editor",
    "IconAssetField + IconAssetPreview",
    "Label + InfoTooltip above a square icon preview, paired beside Upload, Select existing, and Remove icon buttons (vertical or horizontal)",
    "--border, --muted, --card, --primary, --ap-button-radius",
  ],
  [
    "photo-upload-editor",
    "PhotoAssetField + PhotoAssetPreview",
    "Label (+ optional InfoTooltip) above a dashed rectangular photo preview, with a single bottom row ([Upload] [Choose Existing] [Remove]) that progressively collapses Remove → Trash icon, Choose Existing → Folder icon, and Upload → Upload icon as width shrinks",
    "--border, --muted, --card, --primary, --ap-button-radius",
  ],
  [
    "button",
    "Button",
    "default, secondary, outline (no fill), ghost, destructive, link (no underline); small, medium, large; icon sizes; states (default, active, disabled, loading)",
    "--primary, --primary-foreground, --secondary, --radius",
  ],
  [
    "card",
    "Card",
    "CardHeader, CardTitle, CardDescription, CardContent, CardFooter",
    "--card, --card-foreground, --border, --radius",
  ],
  [
    "input",
    "Input",
    "text, email, password, search; disabled; invalid",
    "--input, --ring, --radius",
  ],
  [
    "calendar",
    "Calendar",
    "Single date selection; month navigation; keyboard navigation",
    "--accent, --primary, --radius",
  ],
  [
    "date-picker",
    "Popover + Calendar + Button",
    "Date selection; min/max; clear; accessible trigger",
    "--input, --popover, --radius",
  ],
  [
    "select",
    "Select",
    "SelectTrigger, SelectValue, SelectContent, SelectItem",
    "--input, --popover, --popover-foreground, --radius",
  ],
  [
    "tabs",
    "Tabs",
    "TabsList, TabsTrigger, TabsContent; underline active treatment",
    "--primary, --muted-foreground, typography tokens",
  ],
  [
    "toggle-group",
    "ToggleGroup",
    "single selection; Cards/List; Active/Inactive",
    "--accent, --accent-foreground, --radius",
  ],
  [
    "switch",
    "Switch",
    "checked, unchecked, disabled",
    "--primary, --input, --ring",
  ],
  [
    "checkbox",
    "Checkbox",
    "checked, unchecked, indeterminate, disabled",
    "--primary, --ring",
  ],
  [
    "tooltip",
    "Tooltip",
    "TooltipProvider, TooltipTrigger, TooltipContent",
    "--popover, --popover-foreground, --radius",
  ],
  [
    "dialog",
    "Dialog",
    "DialogTrigger, DialogContent, DialogHeader, DialogFooter",
    "--overlay, --background, --radius",
  ],
  [
    "avatar",
    "Avatar",
    "AvatarImage, AvatarFallback",
    "--muted, --muted-foreground",
  ],
  [
    "badge",
    "Badge",
    "default, secondary, outline, destructive; domain status variants",
    "--primary, --secondary, --muted",
  ],
  [
    "sidebar",
    "Sidebar",
    "Provider, Inset, Header, Content, Group, Menu, Footer",
    "--sidebar, --sidebar-foreground, --sidebar-accent, --radius",
  ],
  [
    "table",
    "Table",
    "TableHeader, TableBody, TableRow, TableHead, TableCell",
    "--border, typography and spacing tokens",
  ],
  [
    "label",
    "Label",
    "associated form control; required and description states",
    "typography and --foreground",
  ],
  [
    "skeleton",
    "Skeleton",
    "loading placeholders for cards, rows and forms",
    "--muted, --radius",
  ],
] as const;

const CONTRACT_JSON = JSON.stringify(
  {
    version: 1,
    sourceOfTruth: "application-installed-shadcn-and-theme",
    blueprintRole: "design-and-interaction-specification",
    implementationRules: [
      "inspect-installed-components",
      "reuse-shadcn-first",
      "theme-tokens-only",
      "extend-shared-variants",
      "compose-registered-components",
      "preserve-accessibility",
      "ignore-blueprint-guide-borders",
      "update-registry-before-reuse",
    ],
    components: REGISTRY_ROWS.map(([id, shadcn]) => ({ id, shadcn })),
  },
  null,
  2,
);

const STATUS_BADGES = [
  "Published",
  "Draft pending",
  "Unpublished",
  "Inactive",
  "Published, Draft Pending",
  "Unpublished, Draft Pending",
] as const;

const VALID_TABS = new Set([
  "components",
  "layouts",
  "tokens",
  "token-map",
  "registry",
  "contract",
  "compliance",
]);

export interface ThemeLayoutProps {
  tokenMap?: ThemeTokenMapDocument | null;
}

export function ThemeLayout({
  tokenMap = null,
}: ThemeLayoutProps) {
  const [activeTabOverride, setActiveTabOverride] = useState<string | null>(
    null,
  );
  const urlTab = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("tab"),
    () => null,
  );
  const activeTab =
    activeTabOverride ??
    (urlTab && VALID_TABS.has(urlTab) ? urlTab : "components");
  const [sampleName, setSampleName] = useState("Example User");
  const [sampleEmail, setSampleEmail] = useState("example@example.com");
  const [sampleRole, setSampleRole] = useState("admin");
  const [statusOn, setStatusOn] = useState(true);
  const [isGlobalOn, setIsGlobalOn] = useState(true);
  const [stepperValue, setStepperValue] = useState(1);
  const [layoutMode, setLayoutMode] = useState<"photo" | "card">("photo");
  const [repeatDays, setRepeatDays] = useState<string[]>([]);
  const [mpsGlobal, setMpsGlobal] = useState(true);
  const [mpsSelectedIds, setMpsSelectedIds] = useState<string[]>(["prop-1"]);
  const [mpsCompactPreview, setMpsCompactPreview] = useState(false);
  const [mpsManyGlobal, setMpsManyGlobal] = useState(false);
  const [mpsManySelectedIds, setMpsManySelectedIds] = useState<string[]>([
    "prop-1",
    "prop-3",
    "prop-7",
  ]);
  const [demoIconSrc, setDemoIconSrc] = useState<string | null>(null);
  const [demoIconNotice, setDemoIconNotice] = useState<string>("");
  const [demoPhotoSrc, setDemoPhotoSrc] = useState<string | null>(null);
  const [demoPhotoNotice, setDemoPhotoNotice] = useState<string>("");
  const [demoPhotoWidth, setDemoPhotoWidth] = useState<
    "full" | "step1" | "step2" | "step3"
  >("full");
  const [demoPhotoStep, setDemoPhotoStep] =
    useState<PhotoAssetReductionStep>(0);
  const [itemNavTab, setItemNavTab] = useState("tab1");
  const [itemNavSearch, setItemNavSearch] = useState("");
  const [itemNavFilter1, setItemNavFilter1] = useState("all");
  const [itemNavFilter2, setItemNavFilter2] = useState("all");
  const [itemNavUpperFilter, setItemNavUpperFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [pageNavOpts, setPageNavOpts] = useState({
    tabs: true,
    search: true,
    filters: true,
    viewToggle: true,
    primaryAction: true,
  });
  const [itemNavOpts, setItemNavOpts] = useState({
    activeToggle: true,
    tabs: true,
    upperDropdown: true,
    search: true,
    filters: true,
    viewToggle: true,
    primaryAction: true,
  });
  const [itemDemoActive, setItemDemoActive] = useState(true);
  const [roomActive, setRoomActive] = useState(false);
  const [roomTab, setRoomTab] = useState("details");
  const [locationActive, setLocationActive] = useState(true);
  const [locationTab, setLocationTab] = useState("overview");
  const [listItem] = useState("Item 1");
  const [itemSearch, setitemSearch] = useState("");
  const [detailByItem, setdetailByItem] =
    useState<Record<string, ItemViewListItem[]>>(ITEM_VIEW_DETAILS);
  const [selectedItemId, setselectedItemId] = useState<string | null>("ben-1");
  const [activeByItem, setActiveByItem] = useState<Record<string, boolean>>({});
  const [attachedItems, setAttachedItems] = useState<AttachedItem[]>(
    SAMPLE_ATTACHED_ITEMS,
  );
  const [availableItems, setAvailableItems] = useState<AttachedItem[]>(
    SAMPLE_AVAILABLE_ITEMS,
  );
  const [restrictedItemIds, setRestrictedItemIds] = useState<string[]>([
    "att-2",
  ]);
  const [hotspotPhotos, setHotspotPhotos] = useState<HotspotPhotoItem[]>(
    SAMPLE_HOTSPOT_PHOTOS,
  );
  const [hotspotDemoView, setHotspotDemoView] =
    useState<PhotoHotspotView>("photo");
  const [hotspotDemoKey, setHotspotDemoKey] = useState(0);
  const [actionPresetKey, setActionPresetKey] =
    useState<(typeof ACTION_ROW_PRESETS)[number]["key"]>("existing-clean");
  const [actionNotice, setActionNotice] = useState<string>("");
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [auditReport, setAuditReport] = useState<string>("");

  const activePreset =
    ACTION_ROW_PRESETS.find((preset) => preset.key === actionPresetKey) ??
    ACTION_ROW_PRESETS[0];

  const currentListItems = detailByItem[listItem] ?? [];

  function handleNewItem() {
    const nextCount = currentListItems.length + 1;
    const created: ItemViewListItem = {
      id: `ben-${Date.now()}`,
      title: `New Item ${nextCount}`,
      subtitle: "Draft guest perk awaiting configuration",
      meta: "Draft",
    };
    setdetailByItem((prev) => ({
      ...prev,
      [listItem]: [created, ...(prev[listItem] ?? [])],
    }));
    setitemSearch("");
    setselectedItemId(created.id);
    setActionNotice(`Created ${created.title}`);
  }

  const allDaysSelected = repeatDays.length === WEEK_DAYS.length;

  function toggleRepeatDay(dayKey: string) {
    setRepeatDays((prev) =>
      prev.includes(dayKey)
        ? prev.filter((d) => d !== dayKey)
        : [...prev, dayKey],
    );
  }

  function toggleEveryday() {
    setRepeatDays((prev) =>
      prev.length === WEEK_DAYS.length ? [] : WEEK_DAYS.map((d) => d.key),
    );
  }

  function runComplianceAudit() {
    const main = document.querySelector("main") ?? document.body;
    const buttons = main.querySelectorAll("button").length;
    const inputs = main.querySelectorAll("input, select, textarea").length;
    const unlabeledControls = [
      ...main.querySelectorAll("input, select, textarea"),
    ].filter(
      (el) => !el.getAttribute("aria-label") && !el.closest("label") && !el.id,
    ).length;
    const style = getComputedStyle(document.documentElement);
    const missingTokens = [
      "--background",
      "--foreground",
      "--primary",
      "--secondary",
      "--muted",
      "--border",
      "--radius",
      "--spacing",
      "--sidebar",
    ].filter((t) => !style.getPropertyValue(t).trim());

    const report = {
      checkedAt: new Date().toISOString(),
      scope: "rendered-workspace",
      buttons,
      formControls: inputs,
      unlabeledControls,
      missingCoreTokens: missingTokens,
      status:
        unlabeledControls === 0 && missingTokens.length === 0
          ? "pass"
          : "review",
    };
    setAuditReport(JSON.stringify(report, null, 2));
  }

  function exportComplianceReport() {
    if (!auditReport) return;
    const blob = new Blob([auditReport], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "design-system-compliance-report.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleTabChange(nextTab: string) {
    if (!VALID_TABS.has(nextTab)) return;
    setActiveTabOverride(nextTab);
    const url = new URL(window.location.href);
    if (nextTab === "components") {
      url.searchParams.delete("tab");
    } else {
      url.searchParams.set("tab", nextTab);
    }
    window.history.replaceState(null, "", url.toString());
  }

  return (
    <Tabs
      value={activeTab}
      onValueChange={handleTabChange}
      className="flex flex-col gap-6"
    >
      <TabsList>
        {[
          ["components", "Component Library"],
          ["layouts", "Layouts"],
          ["tokens", "Theme & Tokens"],
          ["token-map", "Token Map"],
          ["registry", "Component Registry"],
          ["contract", "Implementation Contract"],
          ["compliance", "Compliance"],
        ].map(([value, label]) => (
          <TabsTrigger key={value} value={value}>
            {label}
          </TabsTrigger>
        ))}
      </TabsList>

      {/* Tab 1: Component Library */}
      <TabsContent value="components" className="grid gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Typography</CardTitle>
              <InfoTooltip
                label="Typography"
                content="Breadcrumb, heading, description and field labels · shared page-head and field styles."
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Stay / Rooms
            </p>
            <h3 className="text-2xl font-semibold tracking-tight">Rooms</h3>
            <p className="text-sm text-muted-foreground">
              Room inventory, visual galleries, max occupancy, bed configs, and
              room type specifications.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Buttons</CardTitle>
              <InfoTooltip
                label="Buttons"
                content="Button · primary, secondary, destructive, outline, ghost, link, icon sizes, button sizes, and interactive states."
              />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="default">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="link">Link</Button>
            </div>

            <div className="flex flex-col gap-2.5">
              <h4 className="font-(family-name:--ap-font-subheading) text-sm font-semibold text-foreground">
                Icon sizes
              </h4>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Edit (small)"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Edit (medium)"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="icon-lg"
                  aria-label="Edit (large)"
                >
                  <Pencil className="h-5 w-5" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <h4 className="font-(family-name:--ap-font-subheading) text-sm font-semibold text-foreground">
                Button sizes
              </h4>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" size="sm">
                  Small
                </Button>
                <Button variant="outline" size="default">
                  Medium
                </Button>
                <Button variant="outline" size="lg">
                  Large
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-border/60 pt-5">
              <h4 className="font-(family-name:--ap-font-subheading) text-sm font-semibold text-foreground">
                Interactive button states
              </h4>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="default">Default</Button>
                <Button
                  variant="default"
                  aria-pressed="true"
                  className="bg-primary/85 ring-2 ring-foreground/30"
                >
                  Active
                </Button>
                <Button variant="default" disabled>
                  Disabled
                </Button>
                <Button variant="default" loading>
                  Loading
                </Button>
              </div>
              <p className="font-(family-name:--ap-font-body) text-xs text-muted-foreground">
                Hover with a pointer, use Tab for focus, and activate to see
                pressed feedback. Loading and disabled states prevent repeat
                interaction.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Form controls</CardTitle>
              <InfoTooltip
                label="Form controls"
                content="Input, Select, Switch toggles, Textarea, and Number stepper with database schema tooltips."
              />
            </div>
          </CardHeader>
          <CardContent className="grid max-w-3xl gap-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="grid gap-1.5 text-sm">
                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="lib-display-name"
                    className="font-medium text-foreground"
                  >
                    Display name
                  </label>
                  <SchemaHelpTooltip
                    tableName="users"
                    column="display_name"
                    label="Display name"
                  />
                </div>
                <Input
                  id="lib-display-name"
                  value={sampleName}
                  onChange={(e) => setSampleName(e.target.value)}
                  placeholder="Enter display name"
                />
              </div>

              <div className="grid gap-1.5 text-sm">
                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="lib-email"
                    className="font-medium text-foreground"
                  >
                    Email
                  </label>
                  <SchemaHelpTooltip
                    tableName="users"
                    column="email"
                    label="Email"
                  />
                </div>
                <Input
                  id="lib-email"
                  type="email"
                  value={sampleEmail}
                  onChange={(e) => setSampleEmail(e.target.value)}
                  placeholder="example@example.com"
                />
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="grid gap-1.5 text-sm">
                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="lib-role"
                    className="font-medium text-foreground"
                  >
                    Role
                  </label>
                  <SchemaHelpTooltip
                    tableName="users"
                    column="role"
                    label="Role"
                  />
                </div>
<Select
  value={sampleRole}
  onValueChange={(value) => {
    if (value == null) return;
    setSampleRole(value);
  }}
>
  <SelectTrigger id="lib-role">
    <SelectValue placeholder="Select role" />
  </SelectTrigger>

  <SelectContent>
    <SelectItem value="admin">Admin</SelectItem>
    <SelectItem value="editor">Editor</SelectItem>
    <SelectItem value="viewer">Viewer</SelectItem>
  </SelectContent>
</Select>
              </div>

              <div className="grid gap-1.5 text-sm">
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-foreground">Status</span>
                  <SchemaHelpTooltip
                    tableName="users"
                    column="status"
                    label="Status"
                  />
                </div>
                <div className="flex h-9 items-center gap-2.5">
                  <Switch
                    checked={statusOn}
                    onCheckedChange={setStatusOn}
                    aria-label="Status"
                  />
                  <span className="text-sm text-foreground">
                    {statusOn ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>

              <div className="grid gap-1.5 text-sm">
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-foreground">Is global</span>
                  <SchemaHelpTooltip
                    tableName="users"
                    column="is_global"
                    label="Is global"
                  />
                </div>
                <div className="flex h-9 items-center gap-2.5">
                  <Switch
                    checked={isGlobalOn}
                    onCheckedChange={setIsGlobalOn}
                    aria-label="Is global"
                  />
                  <span className="text-sm text-foreground">
                    {isGlobalOn ? "Enabled" : "Property scoped"}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid gap-1.5 text-sm">
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="lib-description"
                  className="font-medium text-foreground"
                >
                  Description
                </label>
                <SchemaHelpTooltip
                  tableName="outlets"
                  column="short_description"
                  label="Description"
                />
              </div>
              <Textarea
                id="lib-description"
                rows={3}
                defaultValue="Boutique hospitality collection rooted in Catskills, Denver, and Nashville."
              />
            </div>

            <div className="grid gap-1.5 text-sm">
              <span
                id="lib-stepper-label"
                className="font-medium text-foreground"
              >
                Number stepper
              </span>
              <NumberStepper
                value={stepperValue}
                onChange={setStepperValue}
                min={0}
                max={20}
                padLength={2}
                aria-labelledby="lib-stepper-label"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Button group</CardTitle>
              <InfoTooltip
                label="Button group"
                content="Connected segmented controls for two-option layout toggles and multi-select day schedules."
              />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <div className="grid gap-2 text-sm">
              <span className="font-medium text-foreground">Layout mode</span>
              <ButtonGroup aria-label="Layout mode">
                <ButtonGroupItem
                  active={layoutMode === "photo"}
                  onClick={() => setLayoutMode("photo")}
                >
                  Photo Layout
                </ButtonGroupItem>
                <ButtonGroupItem
                  active={layoutMode === "card"}
                  onClick={() => setLayoutMode("card")}
                >
                  Card Layout
                </ButtonGroupItem>
              </ButtonGroup>
            </div>

            <div className="grid gap-2 text-sm">
              <span className="font-medium text-foreground">Repeat on</span>
              <ButtonGroup aria-label="Repeat on">
                {WEEK_DAYS.map((day) => (
                  <ButtonGroupItem
                    key={day.key}
                    active={repeatDays.includes(day.key)}
                    aria-label={day.name}
                    onClick={() => toggleRepeatDay(day.key)}
                    className="min-w-10 px-3"
                  >
                    {day.label}
                  </ButtonGroupItem>
                ))}
                <ButtonGroupItem
                  active={allDaysSelected}
                  onClick={toggleEveryday}
                  className="px-4"
                >
                  Everyday
                </ButtonGroupItem>
              </ButtonGroup>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>MultiPropertySelect</CardTitle>
              <InfoTooltip
                label="MultiPropertySelect"
                content="Global toggle paired with a connected multi-select ButtonGroup. Mutes properties when Global is on, falls back to a multi-select dropdown when properties exceed row width, and adds a search filter when more than 10 properties are present."
              />
            </div>
            <CardDescription>
              Toggle Global off to select one or more properties. Switch the
              container width or test the 15-property dataset to inspect
              automatic dropdown fallback.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <div className="grid gap-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-foreground">
                  4 properties (auto-switches on overflow)
                </span>
                <ButtonGroup aria-label="Container width preview">
                  <ButtonGroupItem
                    active={!mpsCompactPreview}
                    onClick={() => setMpsCompactPreview(false)}
                  >
                    Full width
                  </ButtonGroupItem>
                  <ButtonGroupItem
                    active={mpsCompactPreview}
                    onClick={() => setMpsCompactPreview(true)}
                  >
                    Narrow (320px)
                  </ButtonGroupItem>
                </ButtonGroup>
              </div>
              <div
                className={
                  mpsCompactPreview
                    ? "w-full max-w-[320px] rounded-md border border-dashed border-border p-3"
                    : "w-full rounded-md border border-dashed border-border p-3"
                }
              >
                <MultiPropertySelect
                  options={SAMPLE_PROPERTIES_4}
                  isGlobal={mpsGlobal}
                  onGlobalChange={setMpsGlobal}
                  selectedIds={mpsSelectedIds}
                  onSelectedIdsChange={setMpsSelectedIds}
                  aria-label="4 properties selector"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                State:{" "}
                {mpsGlobal
                  ? "Global (all properties muted)"
                  : mpsSelectedIds.length > 0
                    ? `Selected: ${mpsSelectedIds
                        .map(
                          (id) =>
                            SAMPLE_PROPERTIES_4.find((p) => p.id === id)
                              ?.label ?? id,
                        )
                        .join(", ")}`
                    : "None selected"}
              </p>
            </div>

            <div className="grid gap-3 border-t border-border/40 pt-5 text-sm">
              <span className="font-medium text-foreground">
                15 properties (dropdown with search filter)
              </span>
              <div className="w-full rounded-md border border-dashed border-border p-3">
                <MultiPropertySelect
                  options={SAMPLE_PROPERTIES_15}
                  isGlobal={mpsManyGlobal}
                  onGlobalChange={setMpsManyGlobal}
                  selectedIds={mpsManySelectedIds}
                  onSelectedIdsChange={setMpsManySelectedIds}
                  aria-label="15 properties selector"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                State:{" "}
                {mpsManyGlobal
                  ? "Global (dropdown disabled)"
                  : `${mpsManySelectedIds.length} of ${SAMPLE_PROPERTIES_15.length} selected`}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>IconAssetField</CardTitle>
              <InfoTooltip
                label="IconAssetField"
                content="Global icon preview and action control: label + tooltip above a square preview box, paired beside vertically (or horizontally) stacked Upload, Select existing, and Remove icon buttons."
              />
            </div>
            <CardDescription>
              Reusable across Highlights, Amenities, Socials, and Buildings.
              Click the action buttons below to preview placeholder states.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <IconAssetField
              label="Icon asset"
              src={demoIconSrc}
              name="Sample icon"
              onUpload={() => {
                setDemoIconSrc(
                  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232e4a38' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='9'/><path d='M12 8v8M8 12h8'/></svg>",
                );
                setDemoIconNotice("Uploaded sample SVG preview.");
              }}
              onSelectExisting={() => {
                setDemoIconSrc(
                  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238c5a3c' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'><path d='M12 2l3 7h7l-5.5 4.5L18.5 21 12 16.5 5.5 21l2-7.5L2 9h7z'/></svg>",
                );
                setDemoIconNotice("Selected existing sample icon.");
              }}
              onRemove={() => {
                setDemoIconSrc(null);
                setDemoIconNotice("Icon removed.");
              }}
            />
            <p className="text-xs text-muted-foreground" role="status">
              {demoIconNotice || "No icon selected."}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>PhotoAssetField</CardTitle>
              <InfoTooltip
                label="PhotoAssetField"
                content="Global photo preview and responsive action bar: dashed rectangular preview above Upload, Choose Existing, and Remove buttons. Progressively collapses Remove → Trash icon, Choose Existing → Folder icon, and Upload → Upload icon based on available container width."
              />
            </div>
            <CardDescription>
              Switch container widths below or resize your browser to inspect
              each automatic reduction step: Full row → Trash icon → Folder icon
              → All icons.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium text-foreground">
                Container width preview
              </span>
              <ButtonGroup aria-label="PhotoAssetField container width preview">
                <ButtonGroupItem
                  active={demoPhotoWidth === "full"}
                  onClick={() => setDemoPhotoWidth("full")}
                >
                  Full width
                </ButtonGroupItem>
                <ButtonGroupItem
                  active={demoPhotoWidth === "step1"}
                  onClick={() => setDemoPhotoWidth("step1")}
                >
                  Step 1 (330px)
                </ButtonGroupItem>
                <ButtonGroupItem
                  active={demoPhotoWidth === "step2"}
                  onClick={() => setDemoPhotoWidth("step2")}
                >
                  Step 2 (220px)
                </ButtonGroupItem>
                <ButtonGroupItem
                  active={demoPhotoWidth === "step3"}
                  onClick={() => setDemoPhotoWidth("step3")}
                >
                  Step 3 (160px)
                </ButtonGroupItem>
              </ButtonGroup>
            </div>

            <div className="flex w-full justify-center">
              <div
                className={
                  demoPhotoWidth === "step1"
                    ? "w-full max-w-[330px] rounded-md border border-dashed border-border p-4"
                    : demoPhotoWidth === "step2"
                      ? "w-full max-w-[220px] rounded-md border border-dashed border-border p-4"
                      : demoPhotoWidth === "step3"
                        ? "w-full max-w-[160px] rounded-md border border-dashed border-border p-4"
                        : "w-full max-w-md rounded-md border border-dashed border-border p-4"
                }
              >
                <PhotoAssetField
                  label="Room photo"
                  placeholder="Room photo preview"
                  src={demoPhotoSrc}
                  onReductionStepChange={setDemoPhotoStep}
                  onUpload={() => {
                    setDemoPhotoSrc(
                      "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 500'><rect width='800' height='500' fill='%23ede8df'/><rect x='40' y='40' width='720' height='420' rx='8' fill='%23dcd3c4'/><circle cx='220' cy='190' r='55' fill='%23b58e67'/><path d='M80 420 L310 230 L470 350 L580 270 L720 420 Z' fill='%23596654'/></svg>",
                    );
                    setDemoPhotoNotice("Uploaded sample room photo preview.");
                  }}
                  onChooseExisting={() => {
                    setDemoPhotoSrc(
                      "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 500'><rect width='800' height='500' fill='%23e8ecea'/><rect x='40' y='40' width='720' height='420' rx='8' fill='%23ced7d2'/><circle cx='560' cy='175' r='48' fill='%23c49b6c'/><path d='M80 420 L250 250 L410 360 L540 240 L720 420 Z' fill='%233d5146'/></svg>",
                    );
                    setDemoPhotoNotice("Selected existing sample room photo.");
                  }}
                  onRemove={() => {
                    setDemoPhotoSrc(null);
                    setDemoPhotoNotice("Room photo removed.");
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <p role="status">{demoPhotoNotice || "No photo selected."}</p>
              <p>
                Active step:{" "}
                {demoPhotoStep === 0
                  ? "Full ([Upload] [Choose Existing] [Remove])"
                  : demoPhotoStep === 1
                    ? "Reduced Step 1 ([Upload] [Choose Existing] [Trash])"
                    : demoPhotoStep === 2
                      ? "Reduced Step 2 ([Upload] [Folder] [Trash])"
                      : "Reduced Step 3 ([Upload icon] [Folder] [Trash])"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Item Layout Nav</CardTitle>
              <InfoTooltip
                label="Item Layout Nav"
                content="Shared ItemLayoutNav component: no breadcrumbs, reduced heading, description moved into hover tooltip beside heading, optional inline Active toggle (distinct from Published), underline tabs, and unlabeled toolbar row."
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border border-border/60 p-5">
              <ItemLayoutNav
                title="Item Heading"
                description="Reduced-scale item description. No breadcrumbs here — the parent PageLayoutNav owns the breadcrumb trail."
                showActiveToggle
                isActive={itemDemoActive}
                onActiveChange={setItemDemoActive}
                activeLabel="Active"
                tabs={[
                  { value: "tab1", label: "Tab 1" },
                  { value: "tab2", label: "Tab 2" },
                ]}
                activeTab={itemNavTab}
                onTabChange={setItemNavTab}
                searchValue={itemNavSearch}
                onSearchChange={setItemNavSearch}
                searchPlaceholder="Search items..."
                filters={[
                  {
                    id: "item-nav-filter-1",
                    ariaLabel: "Filter 1",
                    value: itemNavFilter1,
                    onChange: setItemNavFilter1,
                    options: [
                      { value: "all", label: "Dropdown 1" },
                      { value: "opt-a", label: "Option A" },
                      { value: "opt-b", label: "Option B" },
                    ],
                  },
                  {
                    id: "item-nav-filter-2",
                    ariaLabel: "Filter 2",
                    value: itemNavFilter2,
                    onChange: setItemNavFilter2,
                    options: [
                      { value: "all", label: "Dropdown 2" },
                      { value: "opt-a", label: "Option A" },
                      { value: "opt-b", label: "Option B" },
                    ],
                  },
                ]}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                primaryActionLabel="New Item"
                onPrimaryAction={() => setActionNotice("New Item clicked")}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>
                Actions Button Group &amp; Actions Row Button Group
              </CardTitle>
              <InfoTooltip
                label="Actions Button Group & Actions Row Button Group"
                content="Card-level ActionsButtonGroup ([ X ] [ Save ]) and dynamic 5-state item lifecycle ActionsRowButtonGroup."
              />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <div className="flex flex-col gap-2.5">
              <h4 className="font-(family-name:--ap-font-subheading) text-sm font-semibold text-foreground">
                Actions Button Group (card level)
              </h4>
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border/60 p-4">
                <span className="text-sm text-muted-foreground">
                  Inline card edits show cancel and save side by side.
                </span>
                <ActionsButtonGroup
                  onCancel={() => setActionNotice("Card edit cancelled")}
                  onSave={() => setActionNotice("Card saved")}
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-border/60 pt-5">
              <h4 className="font-(family-name:--ap-font-subheading) text-sm font-semibold text-foreground">
                Actions Row Button Group (dynamic item lifecycle)
              </h4>
              <ButtonGroup
                aria-label="Actions row lifecycle state"
                className="max-w-full flex-wrap"
              >
                {ACTION_ROW_PRESETS.map((preset) => (
                  <ButtonGroupItem
                    key={preset.key}
                    active={actionPresetKey === preset.key}
                    onClick={() => {
                      setActionPresetKey(preset.key);
                      setActionNotice("");
                    }}
                  >
                    {preset.label}
                  </ButtonGroupItem>
                ))}
              </ButtonGroup>

              <div className="flex flex-col gap-3 rounded-md border border-border/60 p-4">
                <p className="font-(family-name:--ap-font-body) text-xs text-muted-foreground">
                  {activePreset.description}
                </p>
                <ActionsRowButtonGroup
                  isNew={activePreset.isNew}
                  hasDraft={activePreset.hasDraft}
                  isDirty={activePreset.isDirty}
                  onDelete={() => setActionNotice("Delete triggered")}
                  onPreview={() => setActionNotice("Preview opened")}
                  onCancel={() => setActionNotice("Changes cancelled")}
                  onCancelDraft={() => setActionNotice("Draft cancelled")}
                  onSaveDraft={() => setActionNotice("Draft saved")}
                  onEditDraft={() => setActionNotice("Draft updated")}
                  onPublish={() =>
                    setActionNotice(
                      activePreset.hasDraft
                        ? "Changes published"
                        : "Published live",
                    )
                  }
                />
              </div>

              {actionNotice ? (
                <p role="status" className="text-xs text-muted-foreground">
                  Last action: {actionNotice}
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Cards</CardTitle>
              <InfoTooltip
                label="Cards"
                content="User summary card and collection home card grid."
              />
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">The Collection</CardTitle>
                <CardDescription>
                  Manage properties, locations and accommodation details.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Commercial Engine</CardTitle>
                <CardDescription>
                  Manage rates, offers and booking configuration.
                </CardDescription>
              </CardHeader>
            </Card>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Lists</CardTitle>
              <InfoTooltip
                label="Lists"
                content="Table · shared collection-table layout with borders, 20px vertical row padding, row hover shading, and isolated outline row actions that darken on direct hover."
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-border/60 transition-colors hover:bg-foreground/[0.06]">
                    <td className="px-4 py-5 text-foreground">Example room</td>
                    <td className="px-4 py-5">Published</td>
                    <td className="px-4 py-5 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="bg-card hover:bg-foreground/[0.16] hover:text-foreground"
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                  <tr className="transition-colors hover:bg-foreground/[0.06]">
                    <td className="px-4 py-5 text-foreground">Example suite</td>
                    <td className="px-4 py-5">Draft</td>
                    <td className="px-4 py-5 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="bg-card hover:bg-foreground/[0.16] hover:text-foreground"
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Feedback</CardTitle>
              <InfoTooltip
                label="Feedback"
                content="Publication status badges and save / error feedback previews."
              />
            </div>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              {STATUS_BADGES.map((label) => (
                <StatusBadge key={label} label={label} />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setFeedback({ kind: "success", text: "Example saved." })
                }
              >
                Preview save
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setFeedback({
                    kind: "error",
                    text: "Example error — no records changed.",
                  })
                }
              >
                Preview error
              </Button>
            </div>
            {feedback && (
              <div
                role={feedback.kind === "error" ? "alert" : "status"}
                className={`rounded-md border px-4 py-2.5 text-sm ${
                  feedback.kind === "error"
                    ? "border-destructive/50 text-destructive"
                    : "border-border bg-muted/40"
                }`}
              >
                {feedback.text}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Tab 2: Layouts */}
      <TabsContent value="layouts" className="grid gap-6">
        {/* 1. Page Layout / Nav */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Page Layout / Nav</CardTitle>
              <InfoTooltip
                label="Page Layout / Nav"
                content="PageLayoutNav · Use only on the first/top page of a menu collection. Owns the single | breadcrumb trail (2–3+ levels) plus optional tabs, search, filters, Cards/List toggle, and primary action."
              />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-border/60 bg-card/40 px-4 py-3 text-xs">
              {(
                [
                  ["tabs", "Tabs"],
                  ["search", "Search bar"],
                  ["filters", "Dropdown filters"],
                  ["viewToggle", "Cards / List"],
                  ["primaryAction", "New item"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="inline-flex cursor-pointer items-center gap-2 font-medium text-foreground"
                >
                  <Switch
                    checked={pageNavOpts[key]}
                    onCheckedChange={(checked) =>
                      setPageNavOpts((prev) => ({ ...prev, [key]: checked }))
                    }
                    aria-label={`Page layout: ${label}`}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="rounded-md border border-border/60 p-5">
              <PageLayout
                breadcrumb={[{ label: "Stay" }, { label: "Rooms" }]}
                title="Rooms"
                description="Room inventory, visual galleries, max occupancy, bed configs, and room type specifications."
                showTabs={pageNavOpts.tabs}
                tabs={[
                  { value: "all", label: "All Rooms" },
                  { value: "drafts", label: "Drafts" },
                ]}
                showSearch={pageNavOpts.search}
                searchValue={itemNavSearch}
                onSearchChange={setItemNavSearch}
                searchPlaceholder="Search rooms..."
                showFilters={pageNavOpts.filters}
                filters={[
                  {
                    id: "page-nav-status",
                    ariaLabel: "Status filter",
                    value: itemNavFilter1,
                    onChange: setItemNavFilter1,
                    options: [
                      { value: "all", label: "All statuses" },
                      { value: "published", label: "Published" },
                      { value: "draft", label: "Draft pending" },
                    ],
                  },
                  {
                    id: "page-nav-scope",
                    ariaLabel: "Scope filter",
                    value: itemNavFilter2,
                    onChange: setItemNavFilter2,
                    options: [
                      { value: "all", label: "All properties" },
                      { value: "global", label: "Global" },
                    ],
                  },
                ]}
                showViewToggle={pageNavOpts.viewToggle}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                showPrimaryAction={pageNavOpts.primaryAction}
                primaryActionLabel="New Room"
                onPrimaryAction={() => setActionNotice("New Room clicked")}
              />
            </div>
          </CardContent>
        </Card>

        {/* 2. Item Layout Nav */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Item Layout Nav</CardTitle>
              <InfoTooltip
                label="Item Layout Nav"
                content="ItemLayoutNav · Used for an item or nested item-collection inside a menu. Never renders breadcrumbs, uses reduced heading size with tooltip description beside the heading, and includes an optional inline Active toggle (distinct from Published)."
              />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-border/60 bg-card/40 px-4 py-3 text-xs">
              {(
                [
                  ["activeToggle", "Active toggle"],
                  ["tabs", "Tabs"],
                  ["upperDropdown", "Dropdown Upper"],
                  ["search", "Search bar"],
                  ["filters", "Dropdown Lower"],
                  ["viewToggle", "Cards / List"],
                  ["primaryAction", "New item"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="inline-flex cursor-pointer items-center gap-2 font-medium text-foreground"
                >
                  <Switch
                    checked={itemNavOpts[key]}
                    onCheckedChange={(checked) =>
                      setItemNavOpts((prev) => ({ ...prev, [key]: checked }))
                    }
                    aria-label={`Item layout: ${label}`}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="rounded-md border border-border/60 p-5">
              <ItemLayoutNav
                title="Alpine Bathing Suite"
                description="Manage room types, accommodation details, photography and selling points. Give guests the information they need to find the right space and book with confidence."
                showActiveToggle={itemNavOpts.activeToggle}
                isActive={itemDemoActive}
                onActiveChange={setItemDemoActive}
                activeLabel="Active"
                showTabs={itemNavOpts.tabs}
                tabs={[
                  { value: "details", label: "Details" },
                  { value: "photos", label: "Photos (7)" },
                  { value: "amenities", label: "Amenities (14)" },
                ]}
                showUpperDropdown={itemNavOpts.upperDropdown}
                upperDropdown={{
                  id: "item-nav-upper-dropdown",
                  ariaLabel: "Dropdown Upper",
                  value: itemNavUpperFilter,
                  onChange: setItemNavUpperFilter,
                  options: [
                    { value: "all", label: "All categories" },
                    { value: "featured", label: "Featured" },
                    { value: "standard", label: "Standard" },
                  ],
                }}
                showSearch={itemNavOpts.search}
                searchValue={itemNavSearch}
                onSearchChange={setItemNavSearch}
                searchPlaceholder="Search nested items..."
                showFilters={itemNavOpts.filters}
                filters={[
                  {
                    id: "item-nav-filter-a",
                    ariaLabel: "Status filter",
                    value: itemNavFilter1,
                    onChange: setItemNavFilter1,
                    options: [
                      { value: "all", label: "All statuses" },
                      { value: "active", label: "Active" },
                      { value: "inactive", label: "Inactive" },
                    ],
                  },
                ]}
                showViewToggle={itemNavOpts.viewToggle}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                showPrimaryAction={itemNavOpts.primaryAction}
                primaryActionLabel="New Item"
                onPrimaryAction={() =>
                  setActionNotice("New nested item clicked")
                }
              />
            </div>
          </CardContent>
        </Card>

        {/* 3. Item View Layout (Item List) */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Item View Layout</CardTitle>
              <InfoTooltip
                label="Item View Layout"
                content="ItemViewLayout · Reusable master-detail layout (e.g. room menu item). Column 1 keeps the selectable item list on the left (25% width, 260px floor, dropdown on mobile); Column 2 starts with ItemLayoutNav on top (heading and Active toggle only) above the form slot."
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border border-border/60 p-5">
              <ItemViewLayout
                itemLabel="Item List"
                newItemLabel="New Item"
                onNewItem={handleNewItem}
                items={currentListItems}
                selectedItemId={selectedItemId}
                onSelectItem={setselectedItemId}
                searchQuery={itemSearch}
                onSearchChange={setitemSearch}
                searchPlaceholder="Filter items..."
                showItemHeader
                showActiveToggle
                isItemActive={
                  selectedItemId ? (activeByItem[selectedItemId] ?? true) : true
                }
                onItemActiveChange={(checked, item) => {
                  setActiveByItem((prev) => ({ ...prev, [item.id]: checked }));
                  setActionNotice(
                    `${item.title}: ${checked ? "Active" : "Inactive"}`,
                  );
                }}
                renderForm={({ selectedItem }) => (
                  <div
                    data-slot="item-view-empty-form-slot"
                    className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-(--ap-input-radius,var(--radius)) border border-dashed border-border p-8 text-center"
                  >
                    <p className="text-sm font-medium text-foreground">
                      Form component slot
                      {selectedItem ? ` — ${selectedItem.title}` : ""}
                    </p>
                  </div>
                )}
              />
            </div>
          </CardContent>
        </Card>

        {/* 4. Attached Items Layout (Assignments View) */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Attached Items Layout</CardTitle>
              <InfoTooltip
                label="Attached Items Layout"
                content="AttachedItemsLayout · Reusable blueprint assignment layout. Shows currently attached items in a sortable tile grid (drag-and-drop or ← → arrows) with remove controls, plus a searchable Available list below to attach additional items, an optional aside card for rules/summary, and a footer action slot."
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border border-border/60 p-5">
              <AttachedItemsLayout
                title="Selected amenity highlights"
                description="Reorder attached items, toggle optional visibility rules, and remove items that don't belong."
                items={attachedItems}
                availableItems={availableItems}
                onReorder={(nextItems) => {
                  setAttachedItems(nextItems);
                  setActionNotice("Updated attached item display order");
                }}
                onAttach={(id) => {
                  const target = availableItems.find((item) => item.id === id);
                  if (!target) return;
                  setAvailableItems((prev) =>
                    prev.filter((item) => item.id !== id),
                  );
                  setAttachedItems((prev) => [...prev, target]);
                  setActionNotice(`Attached ${target.title}`);
                }}
                onRemove={(id) => {
                  const target = attachedItems.find((item) => item.id === id);
                  if (!target) return;
                  setAttachedItems((prev) =>
                    prev.filter((item) => item.id !== id),
                  );
                  setAvailableItems((prev) => [target, ...prev]);
                  setRestrictedItemIds((prev) =>
                    prev.filter((itemId) => itemId !== id),
                  );
                  setActionNotice(`Removed ${target.title}`);
                }}
                headerActions={
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const nextId = `custom-${Date.now()}`;
                        const created: AttachedItem = {
                          id: nextId,
                          title: `Custom Item ${attachedItems.length + 1}`,
                          subtitle: "Custom",
                          meta: "Draft",
                        };
                        setAttachedItems((prev) => [...prev, created]);
                        setActionNotice(
                          `Created and attached ${created.title}`,
                        );
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Create item
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={availableItems.length === 0}
                      onClick={() => {
                        const nextItem = availableItems[0];
                        if (!nextItem) return;
                        setAvailableItems((prev) =>
                          prev.filter((item) => item.id !== nextItem.id),
                        );
                        setAttachedItems((prev) => [...prev, nextItem]);
                        setActionNotice(
                          `Assigned existing item ${nextItem.title}`,
                        );
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Assign Existing Item
                    </Button>
                  </>
                }
                renderItemBadge={(item) =>
                  restrictedItemIds.includes(item.id) ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      Photo-only
                    </span>
                  ) : null
                }
                renderItemExtra={(item) => {
                  const isRestricted = restrictedItemIds.includes(item.id);
                  return (
                    <Button
                      type="button"
                      variant={isRestricted ? "secondary" : "ghost"}
                      size="icon-sm"
                      aria-label={
                        isRestricted
                          ? `Allow ${item.title} in default list`
                          : `Restrict ${item.title} to photo hotspots`
                      }
                      title={
                        isRestricted
                          ? "Photo-only (click to show in list)"
                          : "Restrict to photo hotspots"
                      }
                      onClick={() => {
                        setRestrictedItemIds((prev) =>
                          isRestricted
                            ? prev.filter((itemId) => itemId !== item.id)
                            : [...prev, item.id],
                        );
                        setActionNotice(
                          `${item.title}: ${isRestricted ? "Visible by default" : "Photo-only"}`,
                        );
                      }}
                    >
                      {isRestricted ? (
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <LockOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </Button>
                  );
                }}
                availableTitle="Available items"
                availableDescription="Attach an item from the catalog to make it eligible for this record. New selections append to the end of the display order."
                searchPlaceholder="Search items by name…"
                auxHint={
                  <>
                    <span>↕ Drag cards to reorder</span>
                    <span aria-hidden="true">·</span>
                    <span>← → Adjust order</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Globe
                        className="h-3.5 w-3.5 text-primary/80"
                        aria-hidden="true"
                      />
                      Global item
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Restrict to photo hotspots
                    </span>
                  </>
                }
                aside={
                  <Card className="h-full">
                    <CardHeader className="gap-1">
                      <CardTitle className="text-base">
                        Visibility rules
                      </CardTitle>
                      <CardDescription>
                        Optional side panel slot for contextual rules or live
                        summary counts.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3 text-sm">
                      <div className="flex items-start gap-3 rounded-md border border-border/60 bg-muted/20 p-3">
                        <LockOpen
                          className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 font-medium text-foreground">
                            <span>Visible by default</span>
                            <span className="rounded-full border border-border bg-card px-2 py-0.5 text-xs tabular-nums">
                              {attachedItems.length -
                                restrictedItemIds.filter((id) =>
                                  attachedItems.some((i) => i.id === id),
                                ).length}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Shown in the primary list and eligible for photo
                            hotspots.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 rounded-md border border-border/60 bg-muted/20 p-3">
                        <Lock
                          className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 font-medium text-foreground">
                            <span>Photo-only</span>
                            <span className="rounded-full border border-border bg-card px-2 py-0.5 text-xs tabular-nums">
                              {
                                restrictedItemIds.filter((id) =>
                                  attachedItems.some((i) => i.id === id),
                                ).length
                              }
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Hidden from the general list unless tagged on a
                            photo.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                }
                footer={
                  <>
                    <StatusBadge label="Draft pending" />
                    <ActionsRowButtonGroup
                      isNew={false}
                      hasDraft
                      isDirty
                      onPreview={() =>
                        setActionNotice("Attached items: Guest preview")
                      }
                      onSaveDraft={() =>
                        setActionNotice("Attached items: Draft saved")
                      }
                      onPublish={() =>
                        setActionNotice("Attached items: Published")
                      }
                    />
                  </>
                }
              />
            </div>
          </CardContent>
        </Card>

        {/* 4b. Image Hotspot Tagging Layout (Photos Tab) */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <CardTitle>Image Hotspot Tagging Layout</CardTitle>
                <InfoTooltip
                  label="Image Hotspot Tagging Layout"
                  content="PhotoHotspotTaggingLayout · Mirrors Stay / Rooms / Room Types / The Chalet > Photos tab. Supports Gallery view, Edit photo view (dashed image canvas with circular numbered pins, alt text input, hotspot rows with Edit/Remove, Cancel/Save changes), and Add/Edit hotspot placement (click or arrow keys to position coordinates)."
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["gallery", "Gallery"],
                    ["photo", "Edit photo"],
                    ["hotspot", "Add hotspot"],
                  ] as const
                ).map(([mode, label]) => (
                  <Button
                    key={mode}
                    type="button"
                    size="sm"
                    variant={hotspotDemoView === mode ? "default" : "outline"}
                    onClick={() => {
                      setHotspotDemoView(mode);
                      setHotspotDemoKey((k) => k + 1);
                    }}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <PhotoHotspotTaggingLayout
              key={hotspotDemoKey}
              photos={hotspotPhotos}
              eligibleAmenities={SAMPLE_HOTSPOT_AMENITIES}
              initialView={hotspotDemoView}
              initialPhotoId="photo-2"
              onSavePhoto={(updated) => {
                setHotspotPhotos((prev) =>
                  prev.map((photo) =>
                    photo.id === updated.id ? updated : photo,
                  ),
                );
              }}
              onAddPhoto={() => {
                const nextNum = hotspotPhotos.length + 1;
                setHotspotPhotos((prev) => [
                  ...prev,
                  {
                    id: `photo-${Date.now()}`,
                    label: `Photo ${nextNum}`,
                    altText: `Chalet photo ${nextNum}`,
                    pins: [],
                  },
                ]);
                setActionNotice(`Added Photo ${nextNum}`);
              }}
              onNotice={setActionNotice}
            />
          </CardContent>
        </Card>

        {/* 5. Canonical Nested Example A: Stay | Rooms | Alpine Bathing Suite */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Example: Rooms → Alpine Bathing Suite</CardTitle>
              <InfoTooltip
                label="Example: Rooms → Alpine Bathing Suite"
                content="Upper PageLayoutNav owns the 3-level breadcrumb (Stay | Rooms | Alpine Bathing Suite). Lower ItemLayoutNav omits breadcrumbs, moves the description into a tooltip beside the heading, places the Active toggle inline on the right (stacks on mobile), and renders clean underline tabs."
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-6 rounded-md border border-border/60 p-5">
              <PageLayout
                breadcrumb={[
                  { label: "Stay" },
                  { label: "Rooms", href: "/rooms" },
                  { label: "Alpine Bathing Suite" },
                ]}
                title="Rooms"
                description="Room inventory, visual galleries, max occupancy, bed configs, and room type specifications."
                showTabs={false}
                showSearch={false}
                showFilters={false}
                showViewToggle={false}
                showPrimaryAction={false}
              />

              <div className="border-t border-border/40 pt-5">
                <ItemLayoutNav
                  title="Alpine Bathing Suite"
                  description="Configure room content, inventory, amenities and guest-facing behavior."
                  showActiveToggle
                  isActive={roomActive}
                  onActiveChange={setRoomActive}
                  activeLabel="Active"
                  tabs={[
                    { value: "details", label: "Details" },
                    { value: "photos", label: "Photos (7)" },
                    { value: "amenities", label: "Amenities (14)" },
                    { value: "policies", label: "Policies (0)" },
                    { value: "reviews", label: "Reviews (1)" },
                    { value: "matching", label: "Matching" },
                  ]}
                  activeTab={roomTab}
                  onTabChange={setRoomTab}
                  showSearch={false}
                  showFilters={false}
                  showViewToggle={false}
                  showPrimaryAction={false}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 5. Canonical Nested Example B: Locations | Catskills */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Example: Locations → Catskills</CardTitle>
              <InfoTooltip
                label="Example: Locations → Catskills"
                content="Canonical fix for Locations detail pages: top PageLayoutNav owns the Locations heading and Locations | Catskills breadcrumb; ItemLayoutNav renders Catskills without duplicate breadcrumbs; footer uses the shared ActionsRowButtonGroup instead of a custom bottom bar."
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-6 rounded-md border border-border/60 p-5">
              <PageLayout
                breadcrumb={[
                  { label: "Locations", href: "/properties" },
                  { label: "Catskills" },
                ]}
                title="Locations"
                description="Manage property identities, contact details, booking settings, and regional policies."
                showTabs={false}
                showSearch={false}
                showFilters={false}
                showViewToggle={false}
                showPrimaryAction={false}
              />

              <div className="border-t border-border/40 pt-5">
                <ItemLayoutNav
                  title="Catskills"
                  description="Manage the identity and configuration of this property."
                  showActiveToggle
                  isActive={locationActive}
                  onActiveChange={setLocationActive}
                  activeLabel="Active"
                  tabs={[
                    { value: "overview", label: "Overview" },
                    { value: "contact", label: "Contact & Address" },
                    { value: "booking", label: "Booking Settings" },
                    { value: "content", label: "Content" },
                    { value: "policies", label: "Policies" },
                  ]}
                  activeTab={locationTab}
                  onTabChange={setLocationTab}
                  showSearch={false}
                  showFilters={false}
                  showViewToggle={false}
                  showPrimaryAction={false}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/40 pt-4">
                <StatusBadge label="Published" />
                <ActionsRowButtonGroup
                  isNew={false}
                  hasDraft={false}
                  isDirty={false}
                  onDelete={() => setActionNotice("Catskills: Delete")}
                  onPreview={() => setActionNotice("Catskills: Preview")}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 6. Card View Layout */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Card View Layout</CardTitle>
              <InfoTooltip
                label="Card View Layout"
                content="Responsive card grid using shared Card, StatusBadge, and optional card-level ActionsButtonGroup."
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[
                {
                  title: "Example Room",
                  status: "Published",
                  meta: "Catskills · 2 guests",
                },
                {
                  title: "Example Suite",
                  status: "Draft pending",
                  meta: "Denver · 4 guests",
                },
                {
                  title: "Example Cabin",
                  status: "Inactive",
                  meta: "Nashville · 2 guests",
                },
              ].map((item) => (
                <Card
                  key={item.title}
                  className="flex flex-col justify-between"
                >
                  <CardHeader className="gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base">{item.title}</CardTitle>
                      <StatusBadge label={item.status} />
                    </div>
                    <CardDescription>{item.meta}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center justify-end pt-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="bg-card hover:bg-foreground/[0.16] hover:text-foreground"
                    >
                      Edit
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 7. List View Layout */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>List View Layout</CardTitle>
              <InfoTooltip
                label="List View Layout"
                content="Default collection table · borders preserved, 20px vertical row padding, StatusBadge lamp indicators, row hover tint, and isolated outline row actions."
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Updated</th>
                    <th className="px-4 py-3 text-right">
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    {
                      name: "Example Room",
                      status: "Published",
                      updated: "2h ago",
                    },
                    {
                      name: "Example Suite",
                      status: "Published, Draft Pending",
                      updated: "15m ago",
                    },
                    {
                      name: "Example Cabin",
                      status: "Unpublished",
                      updated: "3d ago",
                    },
                  ].map((row, idx, arr) => (
                    <tr
                      key={row.name}
                      className={`transition-colors hover:bg-foreground/[0.06] ${
                        idx < arr.length - 1 ? "border-b border-border/60" : ""
                      }`}
                    >
                      <td className="px-4 py-5 font-medium text-foreground">
                        {row.name}
                      </td>
                      <td className="px-4 py-5">
                        <StatusBadge label={row.status} />
                      </td>
                      <td className="px-4 py-5 text-muted-foreground">
                        {row.updated}
                      </td>
                      <td className="px-4 py-5 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="bg-card hover:bg-foreground/[0.16] hover:text-foreground"
                        >
                          Edit
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* 8. Actions Button Group */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Actions Button Group</CardTitle>
              <InfoTooltip
                label="Actions Button Group"
                content="ActionsButtonGroup · card-level inline edit controls rendered right-aligned inside a card: [ X ] [ Save ]."
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border/60 p-4">
              <span className="text-sm text-muted-foreground">
                Card section title or unsaved note
              </span>
              <ActionsButtonGroup
                onCancel={() => setActionNotice("Layout card edit cancelled")}
                onSave={() => setActionNotice("Layout card saved")}
              />
            </div>
          </CardContent>
        </Card>

        {/* 9. Actions Row Button Group */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Actions Row Button Group</CardTitle>
              <InfoTooltip
                label="Actions Row Button Group"
                content="ActionsRowButtonGroup · canonical 5-state lifecycle matrix required across item editors and collections."
              />
            </div>
          </CardHeader>
          <CardContent className="grid gap-4">
            {ACTION_ROW_PRESETS.map((preset) => (
              <div
                key={preset.key}
                className="flex flex-col gap-3 rounded-md border border-border/60 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">
                    {preset.label}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {preset.description}
                  </p>
                </div>
                <ActionsRowButtonGroup
                  isNew={preset.isNew}
                  hasDraft={preset.hasDraft}
                  isDirty={preset.isDirty}
                  onDelete={() => setActionNotice(`${preset.label}: Delete`)}
                  onPreview={() => setActionNotice(`${preset.label}: Preview`)}
                  onCancel={() => setActionNotice(`${preset.label}: Cancel`)}
                  onCancelDraft={() =>
                    setActionNotice(`${preset.label}: Cancel Draft`)
                  }
                  onSaveDraft={() =>
                    setActionNotice(`${preset.label}: Save Draft`)
                  }
                  onEditDraft={() =>
                    setActionNotice(`${preset.label}: Edit Draft`)
                  }
                  onPublish={() => setActionNotice(`${preset.label}: Publish`)}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Tab 3: Theme & Tokens */}
      <TabsContent value="tokens">
        <ThemeTokensPanel />
      </TabsContent>

      {/* Tab 4: Token Map (docs/APP-THEME-TOKEN-MAP.md) */}
      <TabsContent value="token-map">
        <ThemeTokenMapPanel doc={tokenMap} />
      </TabsContent>

      {/* Tab 4: Component Registry */}
      <TabsContent value="registry" className="grid gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Component Registry</CardTitle>
              <InfoTooltip
                label="Component Registry"
                content="Registry IDs are stable blueprint contracts mapping to installed shadcn/ui components and theme tokens."
              />
            </div>
          </CardHeader>
          <CardContent className="grid gap-6">
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[760px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    <th className="px-4 py-3">Blueprint ID</th>
                    <th className="px-4 py-3">Required shadcn component</th>
                    <th className="px-4 py-3">Variants / composition</th>
                    <th className="px-4 py-3">Theme ownership</th>
                  </tr>
                </thead>
                <tbody>
                  {REGISTRY_ROWS.map(([id, comp, variants, tokens]) => (
                    <tr
                      key={id}
                      className="border-b border-border/60 last:border-b-0"
                    >
                      <td className="px-4 py-3 font-mono text-xs">{id}</td>
                      <td className="px-4 py-3 font-semibold">{comp}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {variants}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{tokens}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-2 text-sm">
              <h4 className="font-semibold">Composition rules</h4>
              <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
                <li>
                  Collection toolbar is composed from Input, Select, ToggleGroup
                  and Button.
                </li>
                <li>
                  Record forms use Label, Input, Select, Switch and ToggleGroup
                  inside the responsive grid.
                </li>
                <li>
                  Confirmation feedback uses Dialog; status indicators use
                  Badge.
                </li>
                <li>
                  Cards and page layouts compose registered components; avoid ad
                  hoc HTML controls.
                </li>
                <li>
                  Use Lucide icons through the application&apos;s established
                  icon naming convention.
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Tab 5: Implementation Contract */}
      <TabsContent value="contract" className="grid gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Implementation Contract</CardTitle>
              <InfoTooltip
                label="Implementation Contract"
                content="Mandatory implementation and review rules for building admin screens."
              />
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 text-sm">
            <div className="rounded-lg border-l-4 border-primary bg-muted/40 p-4">
              <strong>Binding rule</strong>
              <p className="mt-1 text-muted-foreground">
                The HTML blueprint communicates design intent and interaction
                requirements. It is not production component source. Production
                UI must be composed from the installed shadcn components and the
                active theme.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold">Mandatory agent rules</h4>
              <ol className="list-decimal space-y-2 pl-5 text-muted-foreground">
                <li>
                  <strong className="text-foreground">
                    Inspect before implementing.
                  </strong>{" "}
                  Confirm installed components, aliases, and theme files.
                </li>
                <li>
                  <strong className="text-foreground">Reuse first.</strong> Use
                  registered shadcn components and shared wrappers rather than
                  bespoke HTML/CSS.
                </li>
                <li>
                  <strong className="text-foreground">
                    Theme owns appearance.
                  </strong>{" "}
                  Use semantic CSS variables and theme tokens instead of
                  hardcoded colors, radii, or dimensions.
                </li>
                <li>
                  <strong className="text-foreground">
                    Extend deliberately.
                  </strong>{" "}
                  Add documented variants to shared components rather than
                  page-local substitutes.
                </li>
                <li>
                  <strong className="text-foreground">
                    Compose, do not duplicate.
                  </strong>{" "}
                  Build layouts from registered components.
                </li>
                <li>
                  <strong className="text-foreground">
                    Preserve behavior and accessibility.
                  </strong>{" "}
                  Keep keyboard access, labels, focus states, disabled states,
                  and responsive behavior.
                </li>
                <li>
                  <strong className="text-foreground">
                    Respect border intent.
                  </strong>{" "}
                  Guide borders are blueprint-only and never belong in
                  production.
                </li>
                <li>
                  <strong className="text-foreground">
                    Update the registry.
                  </strong>{" "}
                  Document new shared components or variants before reuse.
                </li>
              </ol>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold">Required implementation review</h4>
              <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
                <li>Confirm imports resolve to installed shadcn components.</li>
                <li>
                  Check changed page code for native controls bypassing shared
                  components.
                </li>
                <li>
                  Search for hardcoded color, radius, and shadow values outside
                  approved token definitions.
                </li>
                <li>
                  Check that no duplicate page-local primitive components were
                  introduced.
                </li>
                <li>
                  Verify theme changes propagate across previews and production
                  usage.
                </li>
                <li>
                  Test responsive layout, keyboard access, focus visibility, and
                  interactive states.
                </li>
              </ul>
            </div>

            <details className="rounded-lg border border-dashed border-border p-4">
              <summary className="cursor-pointer font-medium">
                Machine-readable registry contract
              </summary>
              <pre className="mt-3 max-h-96 overflow-auto rounded-md bg-muted/40 p-3 font-mono text-xs">
                {CONTRACT_JSON}
              </pre>
            </details>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Tab 6: Compliance */}
      <TabsContent value="compliance" className="grid gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>Design System Compliance</CardTitle>
              <InfoTooltip
                label="Design System Compliance"
                content="Run a live check of the currently rendered workspace."
              />
            </div>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={runComplianceAudit}
              >
                Run compliance audit
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!auditReport}
                onClick={exportComplianceReport}
              >
                Export report
              </Button>
            </div>
            {auditReport && (
              <pre className="overflow-auto rounded-lg border border-border bg-muted/40 p-4 font-mono text-xs">
                {auditReport}
              </pre>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
