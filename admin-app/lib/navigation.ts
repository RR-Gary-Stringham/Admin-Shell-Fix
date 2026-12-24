/**
 * Canonical Admin Portal navigation and route metadata.
 * Tenant/location records, role grants and feature settings are supplied by
 * their existing session, authorization and settings layers.
 */

const ADMIN_ROUTE_GROUPS = {
  "rooms": "content",
  "hotspots": "content",
  "amenities": "content",
  "icons": "content",
  "media": "content",
  "wordsmith": "content",
  "themes": "content",
  "rates": "commercial",
  "policies": "commercial",
  "add-ons": "commercial",
  "upgrades": "commercial",
  "events": "operations",
  "recovery": "operations",
  "analytics": "operations",
  "settings": "admin",
} as const;

export type AdminRouteId = keyof typeof ADMIN_ROUTE_GROUPS;
export type AdminNavGroupId = (typeof ADMIN_ROUTE_GROUPS)[AdminRouteId];

export interface AdminNavItem {
  readonly id: AdminRouteId;
  readonly label: string;
  readonly description: string;
  readonly group: AdminNavGroupId;
}

export interface AdminNavGroups {
  readonly id: AdminNavGroupId;
  readonly label: string;
}

export const ADMIN_NAV_GROUPS: readonly AdminNavGroups[] = [
  { id: "content", label: "Content" },
  { id: "commercial", label: "Commercial" },
  { id: "operations", label: "Operations" },
  { id: "admin", label: "Admin" },
];

export type AdminClassification =
  | "editable"
  | "read-only"
  | "inherited"
  | "system"
  | "backend-only";

export type AdminNavGroupTitle =
  | "The Collection"
  | "Stay"
  | "Eat & Drink"
  | "Experiences"
  | "Commercial Engine"
  | "Content Studio"
  | "Signals"
  | "Controls"
  | "System Admin";

export interface AdminPage {
  readonly name: string;
  readonly label: string;
  readonly slug: string;
  readonly path: string;
  readonly group: AdminNavGroupTitle;
  readonly subgroup?: string;
  readonly classification: AdminClassification;
  readonly iconName: string;
  readonly description: string;
  readonly isDelivered: boolean;
  readonly filterCategories?: readonly string[];
  readonly featureFlag?: string;
}

export interface AdminNavGroupDefinition {
  readonly id: string;
  readonly title: AdminNavGroupTitle;
  readonly iconName: string;
  readonly description: string;
  readonly pages: readonly AdminPage[];
  readonly subgroups?: readonly {
    readonly title: string;
    readonly iconName: string;
    readonly pages: readonly AdminPage[];
  }[];
}

const PAGE_DEFINITIONS = [
  // The Collection
  {
    name: "Locations",
    label: "Locations",
    slug: "locations",
    path: "/locations",
    group: "The Collection",
    classification: "editable",
    iconName: "MapPin",
    description:
      "Location profiles, public contact details, legal links, editorial content, and canonical media placements.",
    isDelivered: true,
  },
  {
    name: "Buildings",
    label: "Buildings",
    slug: "buildings",
    path: "/buildings",
    group: "The Collection",
    classification: "editable",
    iconName: "Building2",
    description:
      "Location-scoped building names, editorial descriptions, display order, and media placements.",
    isDelivered: true,
  },
  {
    name: "Highlights",
    label: "Highlights",
    slug: "highlights",
    path: "/highlights",
    group: "The Collection",
    classification: "editable",
    iconName: "Sparkles",
    description:
      "Location-level feature highlights, grounds attractions, and signature estate amenities.",
    isDelivered: true,
    filterCategories: ["Location"],
  },

  // Stay
  {
    name: "Rooms",
    label: "Rooms",
    slug: "rooms",
    path: "/rooms",
    group: "Stay",
    classification: "editable",
    iconName: "BedDouble",
    description:
      "Room inventory, visual galleries, max occupancy, bed configs, and room type specifications.",
    isDelivered: true,
  },
  {
    name: "Hotspots",
    label: "Visual Features",
    slug: "hotspots",
    path: "/hotspots",
    group: "Stay",
    classification: "editable",
    iconName: "Focus",
    description:
      "Interactive visual photo hotspots, amenity coordinates, and desktop/mobile medallion tags.",
    isDelivered: true,
  },
  {
    name: "Amenities",
    label: "The Benefits",
    slug: "amenities",
    path: "/amenities",
    group: "Stay",
    classification: "editable",
    iconName: "CheckCircle2",
    description:
      "Room and location amenities, category groupings, and icon registry links.",
    isDelivered: true,
    filterCategories: ["Rooms"],
  },

  // Eat & Drink
  {
    name: "Outlets",
    label: "Outlets",
    slug: "outlets",
    path: "/outlets",
    group: "Eat & Drink",
    classification: "backend-only",
    iconName: "UtensilsCrossed",
    description:
      "Dining spaces, cocktail lounges, dining bars, and operating hour schedules.",
    isDelivered: false,
  },
  {
    name: "Menu Builder",
    label: "Menu Builder",
    slug: "menu-builder",
    path: "/menu-builder",
    group: "Eat & Drink",
    classification: "backend-only",
    iconName: "BookOpen",
    description:
      "Food and drink menus, dietary tags, seasonal provisions, and bar specials.",
    isDelivered: false,
  },

  // Experiences
  {
    name: "Events",
    label: "Events",
    slug: "events",
    path: "/events",
    group: "Experiences",
    classification: "editable",
    iconName: "CalendarDays",
    description: "Live music sessions, communal dinners, seasonal gatherings, and residency programming.",
    isDelivered: true,
  },
  {
    name: "Local Insights",
    label: "Local Insights",
    slug: "local-insights",
    path: "/local-insights",
    group: "Experiences",
    classification: "backend-only",
    iconName: "Compass",
    description: "Neighborhood guides, swimming holes, trailheads, and hidden local recommendations.",
    isDelivered: false,
  },

  // Commercial Engine
  {
    name: "Rates",
    label: "Rates + Offers",
    slug: "rates",
    path: "/rates",
    group: "Commercial Engine",
    classification: "read-only",
    iconName: "DollarSign",
    description: "Direct rate plans, seasonal promotions, minimum night restrictions, and member packaging.",
    isDelivered: true,
  },
  {
    name: "Add-ons",
    label: "Extras",
    slug: "add-ons",
    path: "/add-ons",
    group: "Commercial Engine",
    classification: "read-only",
    iconName: "PlusCircle",
    description:
      "In-room provisions, welcome beverage packages, firewood bundles, and experiential additions.",
    isDelivered: true,
  },
  {
    name: "Upgrades",
    label: "Upgrades",
    slug: "upgrades",
    path: "/upgrades",
    group: "Commercial Engine",
    classification: "read-only",
    iconName: "ArrowUpRight",
    description: "Post-booking room type upgrade offers, premium suites, and guest upsell journeys.",
    isDelivered: true,
  },
  {
    name: "Policies",
    label: "Policies",
    slug: "policies",
    path: "/policies",
    group: "Commercial Engine",
    classification: "read-only",
    iconName: "ShieldAlert",
    description: "Cancellation terms, deposit schedules, pet policies, age requirements, and check-in windows.",
    isDelivered: true,
  },
  {
    name: "Targeting",
    label: "Targeting",
    slug: "targeting",
    path: "/targeting",
    group: "Commercial Engine",
    classification: "backend-only",
    iconName: "Target",
    description:
      "Guest segmentation, geographic targeting, returning guest parameters, and loyalty rules.",
    isDelivered: false,
  },
  {
    name: "Booking Recovery",
    label: "Booking Recovery",
    slug: "recovery",
    path: "/recovery",
    group: "Commercial Engine",
    classification: "read-only",
    iconName: "RotateCcw",
    description:
      "Abandoned checkout sessions, recovery notification queues, and reservation salvage flows.",
    isDelivered: true,
  },

  // Content Studio
  {
    name: "Media",
    label: "Media Library",
    slug: "media",
    path: "/media",
    group: "Content Studio",
    classification: "read-only",
    iconName: "Image",
    description:
      "Image and media asset library, focal crop points, and architectural photography.",
    isDelivered: true,
  },
  {
    name: "Icon Library",
    label: "Icon Library",
    slug: "icons",
    path: "/icons",
    group: "Content Studio",
    classification: "editable",
    iconName: "Shapes",
    description:
      "Validated SVG icon registry, symbol keys, and amenity badge associations.",
    isDelivered: true,
  },
  {
    name: "Wordsmith",
    label: "Wordsmith",
    slug: "wordsmith",
    path: "/wordsmith",
    group: "Content Studio",
    classification: "editable",
    iconName: "FileText",
    description:
      "System copy definitions with inherited tenant and location overrides.",
    isDelivered: true,
  },
  {
    name: "Social Feed",
    label: "Social Feed",
    slug: "social-feed",
    path: "/social-feed",
    group: "Content Studio",
    classification: "editable",
    iconName: "Share2",
    description:
      "Location-scoped Instagram post curation with classification, captions, media and publication.",
    isDelivered: true,
  },
  {
    name: "Messaging",
    label: "Messaging",
    slug: "messaging",
    path: "/messaging",
    group: "Content Studio",
    classification: "backend-only",
    iconName: "Mail",
    description:
      "Pre-arrival SMS sequences, email confirmation templates, and departure dispatches.",
    isDelivered: false,
  },
  {
    name: "Design + Layout",
    label: "Design + Layout",
    slug: "design-layout",
    path: "/design-layout",
    group: "Content Studio",
    classification: "inherited",
    iconName: "Palette",
    description:
      "Layout templates, rate card visual treatments, typography, and hospitality design tokens.",
    isDelivered: false,
  },
  {
    name: "Rate Cards",
    label: "Rate Cards",
    slug: "rate-cards",
    path: "/rate-cards",
    group: "Content Studio",
    subgroup: "Design + Layout",
    classification: "backend-only",
    iconName: "LayoutGrid",
    description:
      "Rate card presentation templates, badge arrangements, and price breakdown styles.",
    isDelivered: false,
    featureFlag: "configurable-rate-cards",
  },
  {
    name: "Themes",
    label: "Themes",
    slug: "themes",
    path: "/themes",
    group: "Content Studio",
    subgroup: "Design + Layout",
    classification: "editable",
    iconName: "Layers",
    description:
      "Location color themes, dark/light contrast pairs, and typographic scale.",
    isDelivered: true,
    featureFlag: "configurable-rate-cards",
  },

  // Signals
  {
    name: "Performance Insights",
    label: "Performance Insights",
    slug: "analytics",
    path: "/analytics",
    group: "Signals",
    classification: "read-only",
    iconName: "BarChart3",
    description:
      "Conversion funnels, lookup velocity, direct booking yield, and ADR tracking.",
    isDelivered: true,
  },
  {
    name: "Guest Behavior",
    label: "Guest Behavior",
    slug: "guest-behavior",
    path: "/guest-behavior",
    group: "Signals",
    classification: "backend-only",
    iconName: "LineChart",
    description:
      "Room viewer heatmaps, photo hotspot dwell analytics, and booking path milestones.",
    isDelivered: false,
  },

  // Controls
  {
    name: "Engine Options",
    label: "Engine Options",
    slug: "settings",
    path: "/settings",
    group: "Controls",
    classification: "editable",
    iconName: "Settings",
    description:
      "Global booking engine parameters, deposit requirements, currency, and debug flags.",
    isDelivered: true,
  },
  {
    name: "Users & Access",
    label: "Users & Access",
    slug: "users-access",
    path: "/users-access",
    group: "Controls",
    classification: "editable",
    iconName: "Users",
    description:
      "Cloudflare Access session roles, team permission tiers, and invited editor accounts.",
    isDelivered: true,
  },
  {
    name: "Data Sync",
    label: "Data Sync",
    slug: "data-sync",
    path: "/data-sync",
    group: "Controls",
    classification: "backend-only",
    iconName: "RefreshCw",
    description:
      "PMS sync health, D1 migration states, Webflow CMS webhooks, and cache invalidation.",
    isDelivered: true,
  },
  {
    name: "Audit Log",
    label: "Audit Log",
    slug: "audit-log",
    path: "/audit-log",
    group: "Controls",
    classification: "system",
    iconName: "History",
    description:
      "Immutable administrative ledger, policy alterations, user sessions, and D1 write logs.",
    isDelivered: true,
  },
    {
    name: "System Admin",
    label: "System Admin",
    slug: "system-admin",
    path: "/system-admin",
    group: "Controls",
    classification: "backend-only",
    iconName: "History",
    description:
      "System Admin Functions",
    isDelivered: true,
  },
] as const satisfies readonly AdminPage[];

export type AdminSlug = (typeof PAGE_DEFINITIONS)[number]["slug"];

// Widen the exported view so consumers can read optional metadata uniformly.
export const ADMIN_PAGES: readonly AdminPage[] = PAGE_DEFINITIONS;

export function isAdminRoute(value: string): value is AdminRouteId {
  return Object.prototype.hasOwnProperty.call(ADMIN_ROUTE_GROUPS, value);
}

// The admin dispatcher uses its original route IDs and order. Labels and
// descriptions are sourced from the same page registry used by the sidebar.
export const ADMIN_NAV: readonly AdminNavItem[] = Object.keys(ADMIN_ROUTE_GROUPS)
  .filter(isAdminRoute)
  .map((id) => {
    const page = ADMIN_PAGES.find((entry) => entry.slug === id);
    if (!page) throw new Error(`Missing navigation page for route: ${id}`);
    return {
      id,
      label: page.label,
      description: page.description,
      group: ADMIN_ROUTE_GROUPS[id],
    };
  });

export const ADMIN_PAGE_GROUPS: readonly AdminNavGroupDefinition[] = [
  {
    id: "the-collection",
    title: "The Collection",
    iconName: "Building2",
    description:
      "Estate locations, grounds, buildings, and flagship attractions.",
    pages: ADMIN_PAGES.filter(
      (p) => p.group === "The Collection" && !p.subgroup,
    ),
  },
  {
    id: "stay",
    title: "Stay",
    iconName: "BedDouble",
    description: "Guest rooms, suites, hotspots, and room amenity definitions.",
    pages: ADMIN_PAGES.filter((p) => p.group === "Stay" && !p.subgroup),
  },
  {
    id: "eat-and-drink",
    title: "Eat & Drink",
    iconName: "UtensilsCrossed",
    description: "Outlets, cocktail bars, lounges, and seasonal dining menus.",
    pages: ADMIN_PAGES.filter(
      (p) => p.group === "Eat & Drink" && !p.subgroup,
    ),
  },
  {
    id: "experiences",
    title: "Experiences",
    iconName: "CalendarDays",
    description: "Live events, residencies, and neighborhood recommendations.",
    pages: ADMIN_PAGES.filter(
      (p) => p.group === "Experiences" && !p.subgroup,
    ),
  },
  {
    id: "commercial-engine",
    title: "Commercial Engine",
    iconName: "DollarSign",
    description:
      "Rate packages, policies, add-ons, upgrades, and recovery flows.",
    pages: ADMIN_PAGES.filter(
      (p) => p.group === "Commercial Engine" && !p.subgroup,
    ),
  },
  {
    id: "content-studio",
    title: "Content Studio",
    iconName: "Palette",
    description: "Media assets, SVG icons, brand language, and design layouts.",
    pages: ADMIN_PAGES.filter(
      (p) => p.group === "Content Studio" && !p.subgroup,
    ),
    subgroups: [
      {
        title: "Design + Layout",
        iconName: "Layers",
        pages: ADMIN_PAGES.filter(
          (p) =>
            p.group === "Content Studio" && p.subgroup === "Design + Layout",
        ),
      },
    ],
  },
  {
    id: "signals",
    title: "Signals",
    iconName: "BarChart3",
    description:
      "Commercial performance metrics, conversion signals, and dwell telemetry.",
    pages: ADMIN_PAGES.filter((p) => p.group === "Signals" && !p.subgroup),
  },
  {
    id: "controls",
    title: "Controls",
    iconName: "Settings",
    description:
      "Engine options, user access controls, PMS sync, and audit ledger.",
    pages: ADMIN_PAGES.filter((p) => p.group === "Controls" && !p.subgroup),
  },
];

export function getAdminPageBySlug(
  slug: string,
): AdminPage | undefined {
  return ADMIN_PAGES.find((p) => p.slug === slug);
}

export function getAdminPageByName(
  name: string,
): AdminPage | undefined {
  return ADMIN_PAGES.find((p) => p.name === name);
}

export function isAdminSlug(slug: string): slug is AdminSlug {
  return ADMIN_PAGES.some((p) => p.slug === slug);
}


/**
 * Location selector contract. Actual locations come from the authorized
 * session in production or the D1 preview loader in local development.
 */

export interface LocationScope {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly location: string;
  readonly isPortfolio?: boolean;
}

export const LOCATION_SCOPE: LocationScope = Object.freeze({
  id: "all",
  name: "All Locations",
  shortName: "All Locations",
  location: "Portfolio-wide",
  isPortfolio: true,
});

