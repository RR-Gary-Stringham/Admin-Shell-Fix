import { getD1PreviewLocations, type PreviewLocation } from "./d1-preview.ts";
import {
  CONFIGURABLE_RATE_CARDS_KEY,
  BOOKING_ENGINE_OPTION_DEFINITIONS,
  type boookingEngineOptionValue,
} from "@lib/booking-engine-options.ts";
import { validateAppCopyText } from "@_types/app-copy.ts";

const TENANT_ID = process.env.TENANT_ID?.trim() || "urban-cowboy";

const FALLBACK_PREVIEW_LOCATIONS: PreviewLocation[] = [
  {
    id: "catskills",
    name: "Urban Cowboy Lodge Catskills",
    short_name: "Catskills",
    slug: "catskills",
    code: "CATSKILLS",
    city: "Big Indian",
    state: "NY",
    tenant_id: TENANT_ID,
    active: 1,
  },
  {
    id: "nashville",
    name: "Urban Cowboy Nashville",
    short_name: "Nashville",
    slug: "nashville",
    code: "NASHVILLE",
    city: "Nashville",
    state: "TN",
    tenant_id: TENANT_ID,
    active: 1,
  },
  {
    id: "dive-motel",
    name: "The Dive Motel",
    short_name: "Dive Motel",
    slug: "dive-motel",
    code: "DIVE_MOTEL",
    city: "Nashville",
    state: "TN",
    tenant_id: TENANT_ID,
    active: 1,
  },
];
const PUBLIC_API_ORIGIN = "https://book.urbancowboy.revrebel.io";
const CACHE_TTL_MS = 60_000;

interface LiveLocationPayload {
  id: string;
  fullLocationName?: string;
  productionLayout?: string;
  demoLayout?: string;
  enableDemoEngine?: boolean;
  enableEventDatesQuickSelection?: boolean;
  featureSectionEnabled?: boolean;
  features?: Array<{ iconUrl?: string; headline?: string; paragraph?: string }>;
  heroImageUrl?: string;
  city?: string;
  state?: string;
  privacyPolicyUrl?: string | null;
  termsConditionsUrl?: string | null;
  accessibilityUrl?: string | null;
}

interface LiveAddOn {
  id: string;
  name: string;
  itemName?: string;
  shortDescription?: string | null;
  longDescription?: string | null;
  mewsProductId?: string | null;
  imageUrl?: string | null;
}

let liveCache: {
  fetchedAt: number;
  hotel: LiveLocationPayload | null;
  addOns: LiveAddOn[];
} = {
  fetchedAt: 0,
  hotel: null,
  addOns: [],
};

const FALLBACK_HERO_URL =
  "https://cdn.prod.website-files.com/6abc810fd801e90511049adb/6ad5de2723ffa72d58a545d7_6acf194a8b69a9532adef81f_6abd3979f2574f2ecaac3384_Alpine%25252BBathing%25252BSuite%25252B-%25252Btub%25252Bshot.jpeg";

async function loadPublicLiveData() {
  const now = Date.now();
  if (
    now - liveCache.fetchedAt < CACHE_TTL_MS &&
    (liveCache.hotel || liveCache.addOns.length)
  ) {
    return liveCache;
  }

  let hotel = liveCache.hotel;
  let addOns = liveCache.addOns;

  try {
    const [locRes, addOnRes] = await Promise.allSettled([
      fetch(`${PUBLIC_API_ORIGIN}/api/content/locations`, {
        signal: AbortSignal.timeout(4000),
      }),
      fetch(`${PUBLIC_API_ORIGIN}/api/content/add-ons`, {
        signal: AbortSignal.timeout(4000),
      }),
    ]);

    if (locRes.status === "fulfilled" && locRes.value.ok) {
      const data = (await locRes.value.json()) as {
        locations?: Record<string, LiveLocationPayload>;
      };
      if (data.locations?.hotel) hotel = data.locations.hotel;
    }

    if (addOnRes.status === "fulfilled" && addOnRes.value.ok) {
      const data = (await addOnRes.value.json()) as { addOns?: LiveAddOn[] };
      if (Array.isArray(data.addOns) && data.addOns.length)
        addOns = data.addOns;
    }
  } catch {
    // Keep cached/fallback records if remote public API is momentarily unavailable
  }

  liveCache = { fetchedAt: now, hotel, addOns };
  return liveCache;
}

const BUILDINGS = [
  {
    id: "bld-main-lodge",
    location_id: "catskills",
    locationId: "catskills",
    name: "Main Lodge",
    slug: "main-lodge",
    code: "MAIN_LODGE",
    subheadline: "The historic 1898 lodge house",
    shortDescription:
      "Timber-framed lodge suites overlooking the Catskill creek and fire pit.",
    longDescription:
      "Our flagship Adirondack lodge blends antique textiles, cast-iron soaking tubs, and cedar-paneled hallways centered around the Parlor Bar.",
    featureBenefits:
      "Steps from dining room\nDirect trailhead access\nFireside lounge",
    sortOrder: 1,
    sort_order: 1,
  },
  {
    id: "bld-cabins",
    location_id: "catskills",
    locationId: "catskills",
    name: "The Cabins",
    slug: "the-cabins",
    code: "CABINS",
    subheadline: "Private woodland retreats",
    shortDescription:
      "Standalone cedar cabins nestled deep in the pines with wood-burning stoves.",
    longDescription:
      "Designed for total quiet, each standalone cabin features a private deck, outdoor soaking tub, and curated vinyl library.",
    featureBenefits: "Private deck\nWood-burning stove\nPet friendly",
    sortOrder: 2,
    sort_order: 2,
  },
  {
    id: "bld-east-nash",
    location_id: "nashville",
    locationId: "nashville",
    name: "The Victorian Mansion",
    slug: "victorian-mansion",
    code: "VICTORIAN",
    subheadline: "East Nashville flagship",
    shortDescription:
      "Eight restored parlors and suites in a historic East Nashville mansion.",
    longDescription:
      "Original hardwoods, clawfoot tubs, and Roberta's wood-fired pizza right in the backyard.",
    featureBenefits: "Walkable East Nashville\nClawfoot tubs\nBackyard bar",
    sortOrder: 1,
    sort_order: 1,
  },
  {
    id: "bld-dive-pool",
    location_id: "dive-motel",
    locationId: "dive-motel",
    name: "Poolside Wing",
    slug: "poolside-wing",
    code: "POOLSIDE",
    subheadline: "Retro swim-club rooms",
    shortDescription:
      "Sound-insulated rooms facing the heated saltwater pool and hot tub.",
    longDescription:
      "Every room features the signature Party Switch, curated vintage decor, and direct swim-club access.",
    featureBenefits: "Poolside access\nParty Switch\nLate-night lounge",
    sortOrder: 1,
    sort_order: 1,
  },
];

const ROOM_CLASSES = [
  { id: "rc-suite", code: "SUITE", name: "Suite", sort_order: 10 },
  { id: "rc-cabin", code: "CABIN", name: "Cabin", sort_order: 20 },
  { id: "rc-lodge", code: "LODGE", name: "Lodge Room", sort_order: 30 },
];

const BED_TYPES = [
  {
    id: "bt-king",
    code: "KING",
    name: "King",
    description: "One plush King bed",
    sort_order: 10,
  },
  {
    id: "bt-queen",
    code: "QUEEN",
    name: "Queen",
    description: "One Queen bed",
    sort_order: 20,
  },
  {
    id: "bt-twin-bunk",
    code: "BUNK",
    name: "King + Bunk",
    description: "King bed with custom bunk",
    sort_order: 30,
  },
];

const ROOM_GROUPS = [
  {
    id: "rg-soak",
    location_id: "catskills",
    code: "SOAK_SUITES",
    name: "Soaking Tub Suites",
    description: "Rooms featuring deep cast-iron or outdoor soaking tubs.",
  },
  {
    id: "rg-woodland",
    location_id: "catskills",
    code: "WOODLAND",
    name: "Woodland Cabins",
    description: "Standalone pine-forest cabins.",
  },
  {
    id: "rg-nash",
    location_id: "nashville",
    code: "MANSION",
    name: "Mansion Suites",
    description: "Historic suites in East Nashville.",
  },
];

const optionValues = new Map<string, boookingEngineOptionValue>(
  BOOKING_ENGINE_OPTION_DEFINITIONS.map((def) => [def.settingKey, def.defaultValue]),
);

const amenitiesStore: Array<{
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  category: string;
  typeId: string;
  description: string | null;
  icon_name: string | null;
  isGlobal: boolean;
}> = [
  {
    id: "am-soaking-tub",
    name: "Deep Soaking Tub",
    slug: "deep-soaking-tub",
    categoryId: "rooms",
    category: "Rooms",
    typeId: "feature",
    description: "Cast-iron or cedar soaking tub with custom bath salts.",
    icon_name: "bath",
    isGlobal: true,
  },
  {
    id: "am-pendleton",
    name: "Pendleton Blanket",
    slug: "pendleton-blanket",
    categoryId: "rooms",
    category: "Rooms",
    typeId: "amenity",
    description: "Signature Thunderbird wool blanket on every bed.",
    icon_name: "blanket",
    isGlobal: true,
  },
  {
    id: "am-stove",
    name: "Wood-Burning Stove",
    slug: "wood-burning-stove",
    categoryId: "rooms",
    category: "Rooms",
    typeId: "feature",
    description: "Locally split Catskills firewood stocked daily.",
    icon_name: "fireplace",
    isGlobal: false,
  },
  {
    id: "am-heated-floors",
    name: "Heated Bathroom Floors",
    slug: "heated-floors",
    categoryId: "rooms",
    category: "Rooms",
    typeId: "amenity",
    description: "Radiant slate floors for winter mornings.",
    icon_name: "sun",
    isGlobal: false,
  },
  {
    id: "am-deck",
    name: "Private Deck",
    slug: "private-deck",
    categoryId: "rooms",
    category: "Rooms",
    typeId: "feature",
    description: "Shaded outdoor seating facing the creek or pines.",
    icon_name: "deck",
    isGlobal: false,
  },
  {
    id: "hl-sauna",
    name: "Estonian Sauna",
    slug: "estonian-sauna",
    categoryId: "property",
    category: "Property",
    typeId: "feature",
    description: "Barrel sauna and cold plunge beside the river.",
    icon_name: "estonian_sauna",
    isGlobal: false,
  },
  {
    id: "hl-campfire",
    name: "Communal Campfire",
    slug: "communal-campfire",
    categoryId: "property",
    category: "Property",
    typeId: "feature",
    description: "Nightly fireside gathering under the stars.",
    icon_name: "campfire",
    isGlobal: true,
  },
  {
    id: "hl-hammock",
    name: "Hammock Grove",
    slug: "hammock-grove",
    categoryId: "location",
    category: "Location",
    typeId: "feature",
    description: "Quiet riverside hammocks tucked in the pines.",
    icon_name: "hammock",
    isGlobal: false,
  },
  {
    id: "hl-parlor",
    name: "Parlor Bar",
    slug: "parlor-bar",
    categoryId: "outlet",
    category: "Outlet",
    typeId: "feature",
    description: "Craft cocktails, natural wine, and vinyl nights.",
    icon_name: "cocktail",
    isGlobal: true,
  },
];

const roomsStore: Array<Record<string, any>> = [
  {
    id: "room-alpine-bathing-suite",
    location_id: "catskills",
    name: "Alpine Bathing Suite",
    full_name: "Alpine Bathing Suite",
    short_name: "Alpine Suite",
    name_split_2: "Bathing Suite",
    slug: "alpine-bathing-suite",
    active: 1,
    square_feet: 520,
    number_of_beds: 1,
    number_of_bedrooms: 1,
    building_id: "bld-main-lodge",
    building_name: "Main Lodge",
    room_class_id: "rc-suite",
    room_class_name: "Suite",
    bed_type_id: "bt-king",
    bed_type_name: "King",
    group_id: "rg-soak",
    group_name: "Soaking Tub Suites",
    mews_room_category_id: "mews-cat-alpine-01",
    publication_state: "published",
    published_at: "2026-11-18T15:00:00Z",
    unit_count: 4,
    photo_count: 4,
    short_description:
      "Corner lodge suite anchored by a window-side cast-iron soaking tub.",
    long_description:
      "Wake up to Esopus Creek rushing below floor-to-ceiling woodland views, sink into a deep soaking tub, and end the night beside the wood stove.",
    benefit_statement:
      "Best for couples looking for our signature Catskills soak.",
    is_suite: true,
    is_room: true,
    component_room: false,
  },
  {
    id: "room-creekside-cabin",
    location_id: "catskills",
    name: "Creekside Cabin",
    full_name: "Creekside Woodland Cabin",
    short_name: "Creekside Cabin",
    name_split_2: "Cabin",
    slug: "creekside-cabin",
    active: 1,
    square_feet: 640,
    number_of_beds: 1,
    number_of_bedrooms: 1,
    building_id: "bld-cabins",
    building_name: "The Cabins",
    room_class_id: "rc-cabin",
    room_class_name: "Cabin",
    bed_type_id: "bt-king",
    bed_type_name: "King",
    group_id: "rg-woodland",
    group_name: "Woodland Cabins",
    mews_room_category_id: "mews-cat-cabin-02",
    publication_state: "published",
    published_at: "2026-11-20T12:00:00Z",
    unit_count: 3,
    photo_count: 3,
    short_description:
      "Standalone timber cabin with private cedar deck and wood-burning stove.",
    long_description:
      "Set apart from the main house along the creek bend, complete with an outdoor soaking tub and dog-friendly porch.",
    benefit_statement:
      "Total privacy with the lodge bar a two-minute walk away.",
    is_suite: true,
    is_room: true,
    component_room: false,
  },
  {
    id: "room-mountain-king",
    location_id: "catskills",
    name: "Mountain King",
    full_name: "Mountain King Lodge Room",
    short_name: "Mountain King",
    name_split_2: "King",
    slug: "mountain-king",
    active: 1,
    square_feet: 360,
    number_of_beds: 1,
    number_of_bedrooms: 1,
    building_id: "bld-main-lodge",
    building_name: "Main Lodge",
    room_class_id: "rc-lodge",
    room_class_name: "Lodge Room",
    bed_type_id: "bt-king",
    bed_type_name: "King",
    group_id: "rg-soak",
    group_name: "Soaking Tub Suites",
    mews_room_category_id: "mews-cat-mking-03",
    publication_state: "published",
    published_at: "2026-11-22T10:30:00Z",
    unit_count: 8,
    photo_count: 2,
    short_description:
      "Cozy cedar-lined king room overlooking the Big Indian ridge.",
    long_description:
      "A crisp mountain sanctuary outfitted with Pendleton blankets, custom leather headboard, and heated slate bath.",
    benefit_statement: "Effortless home base for hikers and weekenders.",
    is_suite: false,
    is_room: true,
    component_room: false,
  },
  {
    id: "room-nash-parlor-suite",
    location_id: "nashville",
    name: "Eastside Parlor Suite",
    full_name: "Eastside Parlor Suite",
    short_name: "Parlor Suite",
    name_split_2: "Suite",
    slug: "eastside-parlor-suite",
    active: 1,
    square_feet: 580,
    number_of_beds: 1,
    number_of_bedrooms: 1,
    building_id: "bld-east-nash",
    building_name: "The Victorian Mansion",
    room_class_id: "rc-suite",
    room_class_name: "Suite",
    bed_type_id: "bt-king",
    bed_type_name: "King",
    group_id: "rg-nash",
    group_name: "Mansion Suites",
    mews_room_category_id: "mews-cat-nash-01",
    publication_state: "draft",
    published_at: null,
    unit_count: 2,
    photo_count: 3,
    short_description:
      "Second-floor Victorian suite with brass clawfoot tub and separate sitting room.",
    long_description:
      "Vintage Western textiles meet towering historic ceilings in the heart of East Nashville.",
    benefit_statement: "Ideal for longer city stays and celebrations.",
    is_suite: true,
    is_room: true,
    component_room: false,
  },
];

const appSettingsStore: Array<Record<string, unknown> & { id: string }> = [
  {
    id: "as-deposit-pct",
    settingKey: "booking.default_deposit_percent",
    label: "Default Deposit Percentage",
    value: "50",
    scope: "tenant",
    locationId: null,
  },
  {
    id: "as-currency",
    settingKey: "booking.currency",
    label: "Currency",
    value: "USD",
    scope: "tenant",
    locationId: null,
  },
];

let siteSettingsWorking = {
  productionLayout: "photo" as const,
  demoLayout: "photo" as const,
  enableDemoEngine: true,
  enableEventDatesQuickSelection: false,
  enableFeatureSection: true,
  multiRoomLayout: "list" as const,
};

let siteSettingsRevision = 1;
const wordsmithPropertyOverrides = new Map<
  string,
  { text: string | null; iconId: string | null }
>();

const POLICY_LANGUAGE_DESCRIPTION =
  "Cancellation milestone and deposit payment labels displayed to guests during checkout.";
const FEATURE_SECTION_DESCRIPTION =
  "Editorial arrival stories and headlines displayed on the property feature showcase.";

const wordsmithGroups: Array<{
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
}> = [
  {
    id: "feature-section",
    name: "Feature Section",
    description: FEATURE_SECTION_DESCRIPTION,
    sort_order: 10,
  },
  {
    id: "policy-language",
    name: "Policy Language",
    description: POLICY_LANGUAGE_DESCRIPTION,
    sort_order: 20,
  },
  {
    id: "general",
    name: "General",
    description: "General application copy.",
    sort_order: 100,
  },
];

// Exact defaults aligned with sys_app_copy_groups & sys_app_copy schema
const wordsmithStore: Array<{
  id: string;
  key: string;
  copy_key: string;
  group_id: string;
  group_name: string;
  subgroup: string;
  subgroup_description: string | null;
  portal_name: string;
  description: string | null;
  content_slot: "headline" | "subheadline" | "body" | "icon";
  value_type: "text" | "icon";
  max_characters: number | null;
  is_global: boolean;
  sort_order: number;
  scope: string;
  default_text: string;
  default_icon_path: string | null;
  custom_text: string | null;
  icon_id: string | null;
  value: string;
}> = [
  {
    id: "ws-ms-refundable-title",
    key: "policy_language.refundable_language",
    copy_key: "policy_language.refundable_language",
    group_id: "policy-language",
    group_name: "Policy Language",
    subgroup: "Refundable",
    subgroup_description: "Displayed when a reservation can be cancelled for a full refund.",
    portal_name: "Refundable Language",
    description: POLICY_LANGUAGE_DESCRIPTION,
    content_slot: "headline",
    value_type: "text",
    max_characters: 75,
    is_global: false,
    sort_order: 1,
    scope: "tenant",
    default_text: "Full refund",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Full refund",
  },
  {
    id: "ws-ms-refundable-sub",
    key: "policy_language.refundable_language_subtitle",
    copy_key: "policy_language.refundable_language_subtitle",
    group_id: "policy-language",
    group_name: "Policy Language",
    subgroup: "Refundable",
    subgroup_description: "Displayed when a reservation can be cancelled for a full refund.",
    portal_name: "Refundable Language Subtitle",
    description: POLICY_LANGUAGE_DESCRIPTION,
    content_slot: "subheadline",
    value_type: "text",
    max_characters: 75,
    is_global: false,
    sort_order: 2,
    scope: "tenant",
    default_text: "Cancel and get your deposit back",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Cancel and get your deposit back",
  },
  {
    id: "ws-ms-partial-title",
    key: "policy_language.partially_refundable_language",
    copy_key: "policy_language.partially_refundable_language",
    group_id: "policy-language",
    group_name: "Policy Language",
    subgroup: "Partially Refundable",
    subgroup_description: "Displayed when a cancellation fee or kept deposit applies.",
    portal_name: "Partially Refundable Language",
    description: POLICY_LANGUAGE_DESCRIPTION,
    content_slot: "headline",
    value_type: "text",
    max_characters: 75,
    is_global: false,
    sort_order: 3,
    scope: "tenant",
    default_text: "Deposit kept",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Deposit kept",
  },
  {
    id: "ws-ms-partial-sub",
    key: "policy_language.partially_refundable_language_subtitle",
    copy_key: "policy_language.partially_refundable_language_subtitle",
    group_id: "policy-language",
    group_name: "Policy Language",
    subgroup: "Partially Refundable",
    subgroup_description: "Displayed when a cancellation fee or kept deposit applies.",
    portal_name: "Partially Refundable Language Subtitle",
    description: POLICY_LANGUAGE_DESCRIPTION,
    content_slot: "subheadline",
    value_type: "text",
    max_characters: 75,
    is_global: false,
    sort_order: 4,
    scope: "tenant",
    default_text: "Cancellation fee applies",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Cancellation fee applies",
  },
  {
    id: "ws-ms-nonref-title",
    key: "policy_language.non_refundable_language",
    copy_key: "policy_language.non_refundable_language",
    group_id: "policy-language",
    group_name: "Policy Language",
    subgroup: "Non-Refundable",
    subgroup_description: "Displayed once a stay is fully paid and non-refundable.",
    portal_name: "Non-Refundable Language",
    description: POLICY_LANGUAGE_DESCRIPTION,
    content_slot: "headline",
    value_type: "text",
    max_characters: 75,
    is_global: false,
    sort_order: 5,
    scope: "tenant",
    default_text: "Nothing back",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Nothing back",
  },
  {
    id: "ws-ms-nonref-sub",
    key: "policy_language.non_refundable_language_subtitle",
    copy_key: "policy_language.non_refundable_language_subtitle",
    group_id: "policy-language",
    group_name: "Policy Language",
    subgroup: "Non-Refundable",
    subgroup_description: "Displayed once a stay is fully paid and non-refundable.",
    portal_name: "Non-Refundable Language Subtitle",
    description: POLICY_LANGUAGE_DESCRIPTION,
    content_slot: "subheadline",
    value_type: "text",
    max_characters: 75,
    is_global: false,
    sort_order: 6,
    scope: "tenant",
    default_text: "Stay is fully paid and locked",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Stay is fully paid and locked",
  },
  {
    id: "ws-deposit-booking-title",
    key: "policy_language.at_time_of_booking",
    copy_key: "policy_language.at_time_of_booking",
    group_id: "policy-language",
    group_name: "Policy Language",
    subgroup: "At Time of Booking",
    subgroup_description: "Deposit label charged when the guest confirms their stay.",
    portal_name: "At Time of Booking",
    description: POLICY_LANGUAGE_DESCRIPTION,
    content_slot: "headline",
    value_type: "text",
    max_characters: 75,
    is_global: false,
    sort_order: 7,
    scope: "tenant",
    default_text: "Due today",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Due today",
  },
  {
    id: "ws-deposit-booking-sub",
    key: "policy_language.at_time_of_booking_subtitle",
    copy_key: "policy_language.at_time_of_booking_subtitle",
    group_id: "policy-language",
    group_name: "Policy Language",
    subgroup: "At Time of Booking",
    subgroup_description: "Deposit label charged when the guest confirms their stay.",
    portal_name: "At Time of Booking Subtitle",
    description: POLICY_LANGUAGE_DESCRIPTION,
    content_slot: "subheadline",
    value_type: "text",
    max_characters: 75,
    is_global: false,
    sort_order: 8,
    scope: "tenant",
    default_text: "Amount charged once confirmed",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Amount charged once confirmed",
  },
  {
    id: "ws-deposit-next-title",
    key: "policy_language.next_due_date",
    copy_key: "policy_language.next_due_date",
    group_id: "policy-language",
    group_name: "Policy Language",
    subgroup: "Next Due Date",
    subgroup_description: "Remaining balance label shown when a second payment applies.",
    portal_name: "Next Due Date",
    description: POLICY_LANGUAGE_DESCRIPTION,
    content_slot: "headline",
    value_type: "text",
    max_characters: 75,
    is_global: false,
    sort_order: 9,
    scope: "tenant",
    default_text: "Final payment",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Final payment",
  },
  {
    id: "ws-deposit-next-sub",
    key: "policy_language.next_due_date_subtitle",
    copy_key: "policy_language.next_due_date_subtitle",
    group_id: "policy-language",
    group_name: "Policy Language",
    subgroup: "Next Due Date",
    subgroup_description: "Remaining balance label shown when a second payment applies.",
    portal_name: "Next Due Date Subtitle",
    description: POLICY_LANGUAGE_DESCRIPTION,
    content_slot: "subheadline",
    value_type: "text",
    max_characters: 75,
    is_global: false,
    sort_order: 10,
    scope: "tenant",
    default_text: "Remaining amount due",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Remaining amount due",
  },
  {
    id: "ws-feat-1-h",
    key: "feature_section.headline_1",
    copy_key: "feature_section.headline_1",
    group_id: "feature-section",
    group_name: "Feature Section",
    subgroup: "Feature Section 1",
    subgroup_description: "First arrival story card on the property feature showcase.",
    portal_name: "Feature Headline 1",
    description: FEATURE_SECTION_DESCRIPTION,
    content_slot: "headline",
    value_type: "text",
    max_characters: null,
    is_global: false,
    sort_order: 11,
    scope: "tenant",
    default_text: "Disappear for a While",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Disappear for a While",
  },
  {
    id: "ws-feat-1-p",
    key: "feature_section.paragraph_1",
    copy_key: "feature_section.paragraph_1",
    group_id: "feature-section",
    group_name: "Feature Section",
    subgroup: "Feature Section 1",
    subgroup_description: "First arrival story card on the property feature showcase.",
    portal_name: "Feature Paragraph 1",
    description: FEATURE_SECTION_DESCRIPTION,
    content_slot: "body",
    value_type: "text",
    max_characters: null,
    is_global: false,
    sort_order: 12,
    scope: "tenant",
    default_text:
      "Trade pavement for mountain air and the kind of quiet that makes you forget what day it is.",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value:
      "Trade pavement for mountain air and the kind of quiet that makes you forget what day it is.",
  },
  {
    id: "ws-feat-1-i",
    key: "feature_section.icon_1",
    copy_key: "feature_section.icon_1",
    group_id: "feature-section",
    group_name: "Feature Section",
    subgroup: "Feature Section 1",
    subgroup_description: "First arrival story card on the property feature showcase.",
    portal_name: "Feature Icon 1",
    description: "Optional icon paired with Feature Section 1.",
    content_slot: "icon",
    value_type: "icon",
    max_characters: null,
    is_global: false,
    sort_order: 13,
    scope: "tenant",
    default_text: "",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "",
  },
  {
    id: "ws-feat-2-h",
    key: "feature_section.headline_2",
    copy_key: "feature_section.headline_2",
    group_id: "feature-section",
    group_name: "Feature Section",
    subgroup: "Feature Section 2",
    subgroup_description: "Second arrival story card on the property feature showcase.",
    portal_name: "Feature Headline 2",
    description: FEATURE_SECTION_DESCRIPTION,
    content_slot: "headline",
    value_type: "text",
    max_characters: null,
    is_global: false,
    sort_order: 14,
    scope: "tenant",
    default_text: "Soak It All In",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Soak It All In",
  },
  {
    id: "ws-feat-2-p",
    key: "feature_section.paragraph_2",
    copy_key: "feature_section.paragraph_2",
    group_id: "feature-section",
    group_name: "Feature Section",
    subgroup: "Feature Section 2",
    subgroup_description: "Second arrival story card on the property feature showcase.",
    portal_name: "Feature Paragraph 2",
    description: FEATURE_SECTION_DESCRIPTION,
    content_slot: "body",
    value_type: "text",
    max_characters: null,
    is_global: false,
    sort_order: 15,
    scope: "tenant",
    default_text:
      "Sauna, outdoor hangs, long baths and plenty of ways to slow the whole operation down.",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value:
      "Sauna, outdoor hangs, long baths and plenty of ways to slow the whole operation down.",
  },
  {
    id: "ws-feat-2-i",
    key: "feature_section.icon_2",
    copy_key: "feature_section.icon_2",
    group_id: "feature-section",
    group_name: "Feature Section",
    subgroup: "Feature Section 2",
    subgroup_description: "Second arrival story card on the property feature showcase.",
    portal_name: "Feature Icon 2",
    description: "Optional icon paired with Feature Section 2.",
    content_slot: "icon",
    value_type: "icon",
    max_characters: null,
    is_global: false,
    sort_order: 16,
    scope: "tenant",
    default_text: "",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "",
  },
  {
    id: "ws-feat-3-h",
    key: "feature_section.headline_3",
    copy_key: "feature_section.headline_3",
    group_id: "feature-section",
    group_name: "Feature Section",
    subgroup: "Feature Section 3",
    subgroup_description: "Third arrival story card on the property feature showcase.",
    portal_name: "Feature Headline 3",
    description: FEATURE_SECTION_DESCRIPTION,
    content_slot: "headline",
    value_type: "text",
    max_characters: null,
    is_global: false,
    sort_order: 17,
    scope: "tenant",
    default_text: "Better Together",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "Better Together",
  },
  {
    id: "ws-feat-3-p",
    key: "feature_section.paragraph_3",
    copy_key: "feature_section.paragraph_3",
    group_id: "feature-section",
    group_name: "Feature Section",
    subgroup: "Feature Section 3",
    subgroup_description: "Third arrival story card on the property feature showcase.",
    portal_name: "Feature Paragraph 3",
    description: FEATURE_SECTION_DESCRIPTION,
    content_slot: "body",
    value_type: "text",
    max_characters: null,
    is_global: false,
    sort_order: 18,
    scope: "tenant",
    default_text:
      "Dinner, drinks, fireside nights and whatever happens next. Cowboy is made for gathering.",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value:
      "Dinner, drinks, fireside nights and whatever happens next. Cowboy is made for gathering.",
  },
  {
    id: "ws-feat-3-i",
    key: "feature_section.icon_3",
    copy_key: "feature_section.icon_3",
    group_id: "feature-section",
    group_name: "Feature Section",
    subgroup: "Feature Section 3",
    subgroup_description: "Third arrival story card on the property feature showcase.",
    portal_name: "Feature Icon 3",
    description: "Optional icon paired with Feature Section 3.",
    content_slot: "icon",
    value_type: "icon",
    max_characters: null,
    is_global: false,
    sort_order: 19,
    scope: "tenant",
    default_text: "",
    default_icon_path: null,
    custom_text: null,
    icon_id: null,
    value: "",
  },
];

const policiesStore: Array<
  Record<string, unknown> & {
    id: string;
    type_id: string;
    name: string;
    slug: string;
  }
> = [
  {
    id: "pol-flexible",
    type_id: "rate",
    type_name: "Rate",
    name: "Flexible Rate Policy",
    slug: "flexible-rate",
    short_name: "Flexible",
    short_description:
      "50% deposit at booking, free cancellation up to 14 days before arrival.",
    long_description:
      "Guests receive a full refund if canceled at least 14 days before check-in. Cancellations between 7 and 14 days forfeit the deposit.",
    active: 1,
    sort_order: 1,
    availability_scope: "tenant",
    assignment_count: 3,
    cancellation_penalty_window: 14,
    cancellation_penalty_timeline_id: "days",
    cancellation_full_forfeit_window: 7,
    cancellation_full_forfeit_timeline_id: "days",
    availability_locations: [],
  },
  {
    id: "pol-nonrefundable",
    type_id: "rate",
    type_name: "Rate",
    name: "Advance Purchase (Non-Refundable)",
    slug: "advance-purchase",
    short_name: "Non-Refundable",
    short_description:
      "Full payment due at booking. No refunds on cancellation.",
    long_description: "Discounted prepaid rate locked upon confirmation.",
    active: 1,
    sort_order: 2,
    availability_scope: "tenant",
    assignment_count: 1,
    cancellation_penalty_window: 0,
    cancellation_penalty_timeline_id: "days",
    cancellation_full_forfeit_window: 0,
    cancellation_full_forfeit_timeline_id: "days",
    availability_locations: [],
  },
  {
    id: "pol-pets",
    type_id: "property",
    type_name: "Property",
    name: "Dog-Friendly Stay Policy",
    slug: "dog-friendly-stay",
    short_name: "Dogs Welcome",
    short_description:
      "Up to two dogs welcome in designated cabins with a one-time cleaning fee.",
    long_description: null,
    active: 1,
    sort_order: 3,
    availability_scope: "location",
    assignment_count: 2,
    cancellation_penalty_window: null,
    cancellation_penalty_timeline_id: null,
    cancellation_full_forfeit_window: null,
    cancellation_full_forfeit_timeline_id: null,
    availability_locations: [
      {
        location_id: "catskills",
        location_name: "Urban Cowboy Catskills",
        enabled: 1,
      },
    ],
  },
];

const themesStore = [
  {
    id: "theme-lodge-pine",
    code: "lodge_pine",
    name: "Lodge Pine",
    button_style_code: "filled",
    border_style_code: "single",
    button_color_code: "forest_green",
    text_color_code: "parchment",
    accent_color_code: "saddle_rust",
    card_fill_color_code: "warm_linen",
    font_pair_code: "cowboy_editorial",
    is_active: 1,
  },
  {
    id: "theme-midnight-saddle",
    code: "midnight_saddle",
    name: "Midnight Saddle",
    button_style_code: "outline",
    border_style_code: "double",
    button_color_code: "espresso_black",
    text_color_code: "parchment",
    accent_color_code: "desert_gold",
    card_fill_color_code: null,
    font_pair_code: "cowboy_editorial",
    is_active: 1,
  },
];

const colorsStore = [
  {
    id: "col-forest",
    code: "forest_green",
    name: "Forest Green",
    hex_value: "#2F4838",
    is_active: 1,
  },
  {
    id: "col-linen",
    code: "warm_linen",
    name: "Warm Linen",
    hex_value: "#F3EFE8",
    is_active: 1,
  },
  {
    id: "col-rust",
    code: "saddle_rust",
    name: "Saddle Rust",
    hex_value: "#9E4B33",
    is_active: 1,
  },
  {
    id: "col-gold",
    code: "desert_gold",
    name: "Desert Gold",
    hex_value: "#C7A459",
    is_active: 1,
  },
  {
    id: "col-espresso",
    code: "espresso_black",
    name: "Espresso Black",
    hex_value: "#1D1B18",
    is_active: 1,
  },
  {
    id: "col-parchment",
    code: "parchment",
    name: "Parchment",
    hex_value: "#FBF9F5",
    is_active: 1,
  },
];

const fontsStore = [
  {
    id: "fnt-uchen",
    code: "uchen",
    name: "Uchen Serif",
    css_family: "Uchen, Georgia, serif",
    fallback_font_code: "georgia",
    active: 1,
  },
  {
    id: "fnt-jbmono",
    code: "jetbrains_mono",
    name: "JetBrains Mono",
    css_family: "'JetBrains Mono', ui-monospace, monospace",
    fallback_font_code: "monospace",
    active: 1,
  },
];

const fontPairsStore = [
  {
    id: "fp-editorial",
    code: "cowboy_editorial",
    name: "Cowboy Editorial",
    primary_font_code: "uchen",
    secondary_font_code: "jetbrains_mono",
    is_active: 1,
  },
];

const outletsStore = [
  {
    id: "out-dining",
    location_id: "catskills",
    name: "The Dining Room",
    slug: "the-dining-room",
    status: "published",
    outletTypeId: "restaurant",
    shortDescription: "Wood-fired Hudson Valley seasonal dining.",
    hoursOfOperation: "Wed–Sun, 5:00 PM – 10:00 PM",
    addressLine1: "37 Alpine Rd",
    city: "Big Indian",
    state: "NY",
    postalCode: "12410",
    latitude: 42.0942,
    longitude: -74.4426,
  },
  {
    id: "out-parlor",
    location_id: "catskills",
    name: "The Parlor Bar",
    slug: "the-parlor-bar",
    status: "published",
    outletTypeId: "bar",
    shortDescription: "Craft cocktails, natural wines, and fireside vinyl.",
    hoursOfOperation: "Daily, 2:00 PM – Midnight",
    addressLine1: "37 Alpine Rd",
    city: "Big Indian",
    state: "NY",
    postalCode: "12410",
    latitude: 42.0942,
    longitude: -74.4426,
  },
  {
    id: "out-robertas",
    location_id: "nashville",
    name: "Roberta's Backyard",
    slug: "robertas-backyard",
    status: "published",
    outletTypeId: "restaurant",
    shortDescription: "Brooklyn's iconic wood-fired pizza in East Nashville.",
    hoursOfOperation: "Tue–Sun, 4:00 PM – 10:00 PM",
    addressLine1: "1603 Woodland St",
    city: "Nashville",
    state: "TN",
    postalCode: "37206",
    latitude: 36.1782,
    longitude: -86.7434,
  },
];

const eventsStore = [
  {
    id: "evt-vinyl",
    location_id: "catskills",
    title: "Fireside Vinyl Sessions",
    slug: "fireside-vinyl",
    status: "published",
    venueType: "outlet",
    venueName: "The Parlor Bar",
    venueAddress: "37 Alpine Rd, Big Indian, NY",
    startsAt: "2026-12-26T20:00:00Z",
    recurrenceType: "weekly",
    weekdays: ["Fri", "Sat"],
  },
  {
    id: "evt-sauna",
    location_id: "catskills",
    title: "Morning Sauna & Cold Plunge",
    slug: "morning-sauna",
    status: "published",
    venueType: "property",
    venueName: "Estonian Sauna Deck",
    venueAddress: "37 Alpine Rd, Big Indian, NY",
    startsAt: "2026-12-27T09:00:00Z",
    recurrenceType: "weekly",
    weekdays: ["Sat", "Sun"],
  },
  {
    id: "evt-supper",
    location_id: "nashville",
    title: "Sunday Supper Club",
    slug: "sunday-supper-club",
    status: "draft",
    venueType: "outlet",
    venueName: "Roberta's Backyard",
    venueAddress: "1603 Woodland St, Nashville, TN",
    startsAt: "2026-12-28T18:00:00Z",
    recurrenceType: "monthly",
    weekdays: ["Sun"],
  },
];

const activitiesStore = [
  {
    id: "act-slide",
    name: "Slide Mountain Trail",
    slug: "slide-mountain-trail",
    shortDescription:
      "Highest peak in the Catskills — 6.8 mile loop, 15 minutes from the lodge.",
    sortOrder: 1,
    locationIds: ["catskills"],
  },
  {
    id: "act-peekamoose",
    name: "Peekamoose Blue Hole",
    slug: "peekamoose-blue-hole",
    shortDescription:
      "Crystal-clear mountain swimming hole tucked in Sundown Wild Forest.",
    sortOrder: 2,
    locationIds: ["catskills"],
  },
  {
    id: "act-phoenicia",
    name: "Phoenicia Diner",
    slug: "phoenicia-diner",
    shortDescription:
      "Classic Catskills breakfast counter serving local trout and skillets.",
    sortOrder: 3,
    locationIds: ["catskills"],
  },
];

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store, private",
    },
  });
}

function buildbookingEngineOptionsPayload(locations: readonly PreviewLocation[]) {
  const definitions = BOOKING_ENGINE_OPTION_DEFINITIONS.map((def) => {
    const val = optionValues.get(def.settingKey) ?? def.defaultValue;
    const state = {
      value: val,
      source: "tenant" as const,
      configured: true,
      enabled: true,
    };
    const properties: Record<string, typeof state> = {};
    for (const loc of locations) {
      const propKey = `${def.settingKey}::${loc.id}`;
      properties[loc.id] = {
        value: optionValues.get(propKey) ?? val,
        source: optionValues.has(propKey)
          ? ("property" as unknown as "tenant")
          : "tenant",
        configured: optionValues.has(propKey),
        enabled: true,
      };
    }
    return {
      settingKey: def.settingKey,
      groupName: def.groupName,
      portalName: def.portalName,
      description: def.description,
      valueType: def.valueType,
      defaultValue: def.defaultValue,
      isGlobal: def.isGlobal,
      tenant: state,
      properties,
    };
  });

  return {
    definitions,
    locations: locations.map(({ id, slug, name }) => ({ id, slug, name })),
    rateCardsEnabled: optionValues.get(CONFIGURABLE_RATE_CARDS_KEY) === true,
  };
}

function buildMediaAssets(
  hotel: LiveLocationPayload | null,
  addOns: LiveAddOn[],
) {
  const hero = hotel?.heroImageUrl || FALLBACK_HERO_URL;
  const items: Array<Record<string, unknown>> = [
    {
      id: "med-hero-catskills",
      mediaId: "med-hero-catskills",
      filename: "alpine-bathing-suite-tub.jpg",
      originalFilename: "Alpine Bathing Suite - tub shot.jpeg",
      sourceAssetId: "wf-hero-1",
      sourceUrl: hero,
      width: 1920,
      height: 1280,
      altText:
        "Alpine Bathing Suite cast-iron soaking tub overlooking the Catskills",
      description:
        "Primary hero photo pulled live from Urban Cowboy Lodge & Resort",
      caption: "Alpine Bathing Suite",
      tags: ["hero", "catskills", "suite"],
      attribution: "Urban Cowboy",
      status: "active",
      currentVersionId: "mv-1",
      version: 1,
      locationId: "catskills",
      location_id: "catskills",
      kind: "image",
      cloudinaryPublicId: null,
      cloudinaryVersion: null,
      sha256: null,
      byteSize: 428000,
      mimeType: "image/jpeg",
      createdAt: "2026-11-18T14:00:00Z",
      updatedAt: "2026-12-01T10:00:00Z",
      placementsCount: 3,
    },
  ];

  for (const [idx, addOn] of addOns.slice(0, 6).entries()) {
    if (!addOn.imageUrl) continue;
    items.push({
      id: `med-addon-${idx + 1}`,
      mediaId: `med-addon-${idx + 1}`,
      filename: `${addOn.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`,
      originalFilename: addOn.name,
      sourceAssetId: addOn.id,
      sourceUrl: addOn.imageUrl,
      width: 1200,
      height: 900,
      altText: addOn.name,
      description: addOn.shortDescription ?? addOn.longDescription ?? null,
      caption: addOn.name,
      tags: ["add-on", "catskills"],
      attribution: "Urban Cowboy",
      status: "active",
      currentVersionId: `mv-addon-${idx + 1}`,
      version: 1,
      locationId: "catskills",
      location_id: "catskills",
      kind: "image",
      cloudinaryPublicId: null,
      cloudinaryVersion: null,
      sha256: null,
      byteSize: 185000,
      mimeType: "image/jpeg",
      createdAt: "2026-11-22T09:00:00Z",
      updatedAt: "2026-12-01T10:00:00Z",
      placementsCount: 1,
    });
  }

  return items;
}

/**
 * Preview API handler backed by live read-only public Urban Cowboy endpoints
 * (/api/content/locations, /api/content/add-ons) plus rich seeded records for
 * authenticated admin panels so every layout, list, and card renders real content.
 */
export async function handleLocalMockApiRequest(
  request: Request,
): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;
  const method = request.method.toUpperCase();
  const d1Locations = await getD1PreviewLocations(TENANT_ID);
  const LOCATIONS =
    d1Locations && d1Locations.length > 0
      ? d1Locations
      : FALLBACK_PREVIEW_LOCATIONS;

  if (pathname.startsWith("/api/icons/")) {
    if (method !== "GET" && method !== "HEAD") {
      return new Response(null, {
        status: 405,
        headers: { Allow: "GET, HEAD" },
      });
    }
    // Mock metadata does not contain registry artwork. Never invent SVGs.
    return new Response(null, { status: 404 });
  }

  let body: Record<string, unknown> | null = null;
  if (method !== "GET" && method !== "HEAD" && method !== "DELETE") {
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      body = null;
    }
  }

  if (pathname === "/api/engine-options/flags" && method === "GET") {
    return json({
      rateCardsEnabled: optionValues.get(CONFIGURABLE_RATE_CARDS_KEY) === true,
    });
  }

  if (pathname === "/api/admin/engine-options") {
    if (method === "GET") return json(buildbookingEngineOptionsPayload(LOCATIONS));
    if (method === "PATCH" && body && typeof body.settingKey === "string") {
      const value = body.value as boookingEngineOptionValue;
      const locationId =
        typeof body.locationId === "string" ? body.locationId : null;
      const key = locationId
        ? `${body.settingKey}::${locationId}`
        : body.settingKey;
      optionValues.set(key, value);
      return json({
        settingKey: body.settingKey,
        value,
        source: locationId ? "property" : "tenant",
      });
    }
  }

  if (pathname === "/api/admin/property-scope" && method === "GET") {
    return json({
      tenantId: TENANT_ID,
      portfolio: true,
      roles: ["viewer", "admin"],
      directoryRole: "admin",
      canManageUsers: true,
      canGrantAdmin: true,
      items: LOCATIONS.map(({ id, name, slug }) => ({ id, name, slug })),
    });
  }

  if (pathname === "/api/admin/references" && method === "GET") {
    return json({
      tenantId: TENANT_ID,
      domains: {
        locations: LOCATIONS,
        room_types: roomsStore.map((r) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          location_id: r.location_id,
        })),
        buildings: BUILDINGS,
        amenity_feature_categories: [
          { id: "rooms", name: "Rooms", tenant_id: TENANT_ID, active: 1 },
          { id: "property", name: "Property", tenant_id: TENANT_ID, active: 1 },
          { id: "outlet", name: "Outlet", tenant_id: TENANT_ID, active: 1 },
          { id: "location", name: "Location", tenant_id: TENANT_ID, active: 1 },
          { id: "other", name: "Other", tenant_id: TENANT_ID, active: 1 },
        ],
        amenity_feature_types: [
          { id: "feature", name: "Feature", tenant_id: TENANT_ID, active: 1 },
          { id: "amenity", name: "Amenity", tenant_id: TENANT_ID, active: 1 },
        ],
      },
    });
  }

  if (pathname === "/api/d1/locations" && method === "GET") {
    return json({ items: LOCATIONS });
  }

  if (pathname === "/api/d1/rooms" && method === "GET") {
    return json({ items: roomsStore });
  }

  if (pathname === "/api/admin/room-lookups" && method === "GET") {
    return json({
      properties: LOCATIONS.map((l) => ({
        id: l.id,
        name: l.name,
        code: l.code,
        slug: l.slug,
      })),
      buildings: BUILDINGS.map((b) => ({
        id: b.id,
        property_id: b.location_id,
        location_id: b.location_id,
        name: b.name,
        code: b.code,
        slug: b.slug,
        sort_order: b.sortOrder,
      })),
      roomClasses: ROOM_CLASSES,
      bedTypes: BED_TYPES,
      roomTypeGroups: ROOM_GROUPS,
      reviewSources: [
        { id: "rev-google", code: "GOOGLE", name: "Google", sort_order: 10 },
        {
          id: "rev-tripadvisor",
          code: "TRIPADVISOR",
          name: "TripAdvisor",
          sort_order: 20,
        },
      ],
      matchInterests: [
        {
          id: "int-soak",
          code: "SOAK",
          name: "Soaking & Wellness",
          sort_order: 10,
        },
        {
          id: "int-nature",
          code: "NATURE",
          name: "Mountain Quiet",
          sort_order: 20,
        },
        {
          id: "int-design",
          code: "DESIGN",
          name: "Western Design",
          sort_order: 30,
        },
      ],
      amenities: amenitiesStore.map((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        icon_name: a.icon_name,
      })),
      policies: policiesStore.map((p) => ({
        id: p.id,
        name: p.name,
        policy_type: p.type_id,
        type_id: p.type_id,
        short_description: p.short_description,
      })),
      physicalRooms: [
        {
          id: "unit-101",
          location_id: "catskills",
          name: "Suite 101",
          inventory_kind: "room",
          room_type_id: "room-alpine-bathing-suite",
          room_type_name: "Alpine Bathing Suite",
        },
        {
          id: "unit-102",
          location_id: "catskills",
          name: "Suite 102",
          inventory_kind: "room",
          room_type_id: "room-alpine-bathing-suite",
          room_type_name: "Alpine Bathing Suite",
        },
        {
          id: "unit-c1",
          location_id: "catskills",
          name: "Cabin 1",
          inventory_kind: "cabin",
          room_type_id: "room-creekside-cabin",
          room_type_name: "Creekside Cabin",
        },
      ],
    });
  }

  if (pathname === "/api/admin/rooms" && method === "GET") {
    const locFilter = url.searchParams.get("location");
    const items = locFilter
      ? roomsStore.filter((r) => r.location_id === locFilter)
      : roomsStore;
    return json({ items });
  }

  const roomDetailMatch = pathname.match(/^\/api\/admin\/rooms\/([^/]+)$/);
  if (roomDetailMatch) {
    const id = decodeURIComponent(roomDetailMatch[1]);
    const room = roomsStore.find((r) => r.id === id);
    if (!room) return json({ error: "not_found" }, 404);
    if (method === "GET") {
      const live = await loadPublicLiveData();
      const heroUrl = live.hotel?.heroImageUrl || FALLBACK_HERO_URL;
      return json({
        room,
        photos: [
          {
            id: `ph-${room.id}-1`,
            mediaAssetId: "med-hero-catskills",
            url: heroUrl,
            sourceUrl: heroUrl,
            caption: `${room.name} — primary view`,
            altText: room.name,
            displayOrder: 0,
            isPrimary: true,
          },
        ],
        amenities: amenitiesStore.slice(0, 4).map((a) => ({
          id: a.id,
          amenityId: a.id,
          name: a.name,
          category: a.category,
          enabled: 1,
        })),
        policies: [
          {
            id: "pol-flexible",
            policyId: "pol-flexible",
            name: "Flexible Rate Policy",
            type_id: "rate",
          },
        ],
        reviews: [
          {
            id: `rev-${room.id}-1`,
            source_id: "rev-google",
            source_name: "Google",
            author_name: "Hannah M.",
            rating: 5,
            body: "Unforgettable soaking tub and crackling wood stove. Already planning our return.",
            featured: 1,
          },
        ],
        propertyRooms: [
          {
            id: "unit-101",
            name: "Suite 101",
            room_type_id: room.id,
            room_type_name: room.name,
          },
          {
            id: "unit-102",
            name: "Suite 102",
            room_type_id: room.id,
            room_type_name: room.name,
          },
        ],
        matching: {
          profile: {
            tagline: room.benefit_statement,
            description: room.short_description,
            dogPolicy: "allowed",
            agePolicy: "none",
          },
          partyScores: { partner: 5, friends: 3, family: 2, solo: 4 },
          features: {
            indoorTub: true,
            outdoorSoak: true,
            privateDeck: true,
            scenicView: true,
            ownPlace: false,
            simpleCozy: false,
            heatedFloors: true,
            fireplace: true,
            fullKitchen: false,
            separateLivingRoom: false,
          },
          interestScores: [],
        },
        sourceMetadata: { source_last_synced_utc: "2026-12-19T12:00:00Z" },
      });
    }
    if (method === "PATCH" && body) {
      Object.assign(room, body);
      return json({ ok: true, room });
    }
  }

  const propEditorMatch = pathname.match(
    /^\/api\/admin\/property-editor\/(locations|buildings)\/([^/]+)$/,
  );
  if (propEditorMatch && method === "GET") {
    const [, entity, rawId] = propEditorMatch;
    const id = decodeURIComponent(rawId);
    const live = await loadPublicLiveData();
    const heroUrl = live.hotel?.heroImageUrl || FALLBACK_HERO_URL;

    if (entity === "locations") {
      const loc = LOCATIONS.find((l) => l.id === id);
      if (!loc) return json({ error: "not_found" }, 404);
      // The D1 property editor owns the full record; the mock cannot synthesize it.
      return json({ error: "property_editor_unavailable" }, 503);
    }

    const bld = BUILDINGS.find((b) => b.id === id) ?? BUILDINGS[0];
    return json({
      record: bld,
      mediaPlacements: [
        {
          mediaAssetId: "med-hero-catskills",
          placementType: "hero",
          displayOrder: 0,
          sourceUrl: heroUrl,
          filename: "alpine-bathing-suite-tub.jpg",
          assetStatus: "active",
        },
      ],
    });
  }

  if (pathname === "/api/content/editor/items" && method === "GET") {
    return json({ items: [] });
  }

  if (
    pathname === "/api/admin/amenities" ||
    pathname === "/api/admin/amenities-features"
  ) {
    if (method === "GET") return json({ items: amenitiesStore });
    if (method === "POST" && body) {
      const id = `feat-${Date.now()}`;
      const cat = String(body.categoryId ?? "rooms");
      const record = {
        id,
        name: String(body.name ?? "Untitled"),
        slug: String(body.slug ?? id),
        categoryId: cat.toLowerCase(),
        category: cat[0].toUpperCase() + cat.slice(1).toLowerCase(),
        typeId: String(body.typeId ?? "feature"),
        description:
          typeof body.description === "string" ? body.description : null,
        icon_name: null,
        isGlobal: body.isGlobal !== false,
      };
      amenitiesStore.push(record);
      return json(record, 201);
    }
  }

  if (pathname === "/api/admin/icons" && method === "GET") {
    const live = await loadPublicLiveData();
    const icons = (live.hotel?.features ?? []).map((feat, idx) => ({
      id: `icon-live-${idx + 1}`,
      name: feat.headline ?? `Feature Icon ${idx + 1}`,
      slug: (feat.headline ?? `feature-${idx + 1}`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-"),
      category: "property",
      url: feat.iconUrl ?? null,
    }));
    return json({
      items: icons.length
        ? icons
        : [
            {
              id: "icon-hammock",
              name: "Hammock",
              slug: "hammock",
              category: "property",
              url: null,
            },
            {
              id: "icon-sauna",
              name: "Estonian Sauna",
              slug: "estonian-sauna",
              category: "property",
              url: null,
            },
            {
              id: "icon-campfire",
              name: "Campfire",
              slug: "campfire",
              category: "property",
              url: null,
            },
          ],
    });
  }

  if (pathname === "/api/admin/site-settings" && method === "GET") {
    return json({
      itemId: "site-settings-preview",
      source: "local-preview",
      published: siteSettingsWorking,
      working: siteSettingsWorking,
      workingRevisionId: `rev-${siteSettingsRevision}`,
      revisions: [
        {
          id: `rev-${siteSettingsRevision}`,
          revision: siteSettingsRevision,
          publishedAt: null,
          createdBy: "preview@urbancowboy.local",
          createdAt: new Date().toISOString(),
        },
      ],
    });
  }

  if (pathname === "/api/admin/app-settings") {
    if (method === "GET") {
      return json({
        items: appSettingsStore,
        locations: LOCATIONS.map(({ id, name, slug }) => ({ id, name, slug })),
      });
    }
    if (method === "POST" && body) {
      const id = `setting-${Date.now()}`;
      const item = { ...body, id };
      appSettingsStore.push(item);
      return json(item, 201);
    }
  }

  if (
    pathname.startsWith("/api/admin/app-settings/") &&
    method === "PATCH" &&
    body
  ) {
    const id = decodeURIComponent(pathname.split("/").pop() ?? "");
    const idx = appSettingsStore.findIndex((item) => item.id === id);
    if (idx >= 0) {
      appSettingsStore[idx] = { ...appSettingsStore[idx], ...body, id };
      return json(appSettingsStore[idx]);
    }
    return json({ error: "not_found" }, 404);
  }

  if (
    pathname.startsWith("/api/content/editor/items/") &&
    method === "PATCH" &&
    body
  ) {
    if (body.payload && typeof body.payload === "object") {
      siteSettingsWorking = {
        ...siteSettingsWorking,
        ...(body.payload as Partial<typeof siteSettingsWorking>),
      };
    }
    siteSettingsRevision += 1;
    return json({
      id: pathname.split("/").pop(),
      revisionId: `rev-${siteSettingsRevision}`,
    });
  }

  if (pathname === "/api/content/offers" && method === "GET") {
    return json({
      items: [
        {
          id: "off-bar",
          location_id: "catskills",
          name: "Best Available Rate",
          headline: "Flexible direct rate with breakfast option",
          status: "published",
          rateProductId: "mews-rate-bar-01",
        },
        {
          id: "off-adv",
          location_id: "catskills",
          name: "Advance Purchase",
          headline: "Save 15% when you book 21+ days ahead",
          status: "published",
          rateProductId: "mews-rate-adv-02",
        },
        {
          id: "off-midweek",
          location_id: "catskills",
          name: "Midweek Mountain Escape",
          headline: "Stay 3 nights Sun–Thu and save 20%",
          status: "published",
          rateProductId: "mews-rate-mw-03",
        },
        {
          id: "off-member",
          location_id: "nashville",
          name: "Cowboy Member Rate",
          headline: "Members-only direct pricing",
          status: "draft",
          rateProductId: "mews-rate-mem-04",
        },
      ],
    });
  }

  if (pathname === "/api/d1/add-ons" && method === "GET") {
    const live = await loadPublicLiveData();
    const items = live.addOns.length
      ? live.addOns.map((a, idx) => ({
          id: a.id,
          name: a.name,
          itemName: a.itemName ?? a.name,
          slug: a.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          shortDescription: a.shortDescription ?? null,
          description: a.longDescription ?? a.shortDescription ?? null,
          status: "published",
          mewsProductId: a.mewsProductId ?? null,
          iconMediaAssetId: a.imageUrl ?? null,
          quantityCap: 4,
          enableQuantity: true,
          sortOrder: idx + 1,
          locationIds: ["catskills"],
        }))
      : [
          {
            id: "ao-truffles",
            name: "Chocolate Truffles",
            itemName: "Chocolate Truffles",
            slug: "chocolate-truffles",
            shortDescription:
              "Six handpicked assorted Catskills chocolate truffles.",
            status: "published",
            locationIds: ["catskills"],
            sortOrder: 1,
          },
          {
            id: "ao-wine",
            name: "Let's Drink Wine",
            itemName: "Let's Drink Wine",
            slug: "lets-drink-wine",
            shortDescription:
              "House-selected bottle waiting in your room on arrival.",
            status: "published",
            locationIds: ["catskills"],
            sortOrder: 2,
          },
        ];
    return json({ items });
  }

  if (pathname === "/api/content/upgrades" && method === "GET") {
    return json({
      items: [
        {
          id: "upg-tub",
          location_id: "catskills",
          name: "Soaking Tub Suite Upgrade",
          description: "Step up to an Alpine Bathing Suite with creek view.",
          priority: 1,
          audienceRule: "Standard room bookings",
          roomRule: "Mountain King → Alpine Suite",
          status: "published",
        },
        {
          id: "upg-cabin",
          location_id: "catskills",
          name: "Private Cabin Upgrade",
          description:
            "Upgrade to a standalone woodland cabin with outdoor soak.",
          priority: 2,
          audienceRule: "Couples & dog owners",
          roomRule: "Lodge → Creekside Cabin",
          status: "published",
        },
        {
          id: "upg-checkout",
          location_id: "catskills",
          name: "Late Check-Out (2 PM)",
          description: "Stretch your final morning with extra sauna time.",
          priority: 3,
          audienceRule: "All arrivals",
          roomRule: "All rooms",
          status: "published",
        },
      ],
    });
  }

  if (pathname === "/api/content/policy-language" && method === "GET") {
    return json({
      language: {
        refundableLanguage: "Full refund",
        refundableLanguageSubTitle: "Cancel and get your deposit back",
        partiallyRefundableLanguage: "Deposit kept",
        partiallyRefundableLanguageSubTitle: "Cancellation fee applies",
        nonRefundableLanguage: "Nothing back",
        nonRefundableLanguageSubTitle: "Stay is fully paid and locked",
        atTimeOfBooking: "Due today",
        atTimeOfBookingSubTitle: "Amount charged once confirmed",
        nextDueDate: "Final payment",
        nextDueDateSubTitle: "Remaining amount due",
      },
    });
  }

  if (pathname === "/api/admin/outlets" && method === "GET") {
    return json({ outlets: outletsStore, items: outletsStore });
  }

  if (pathname === "/api/admin/outlet-types" && method === "GET") {
    return json({
      types: [
        { id: "restaurant", code: "restaurant", name: "Restaurant" },
        { id: "bar", code: "bar", name: "Bar & Lounge" },
      ],
    });
  }

  if (pathname === "/api/admin/events" && method === "GET") {
    return json({ events: eventsStore, items: eventsStore });
  }

  if (pathname === "/api/admin/activities" && method === "GET") {
    return json({ activities: activitiesStore, items: activitiesStore });
  }

  if (pathname === "/api/admin/recovery/campaigns" && method === "GET") {
    return json({
      campaigns: [
        {
          id: "cmp-abandoned-1h",
          name: "1-Hour Cart Reminder",
          status: "active",
          delayMinutes: 60,
          template: "Your cabin is still waiting",
        },
      ],
    });
  }

  if (pathname === "/api/admin/recovery/carts" && method === "GET") {
    return json({
      carts: [
        {
          id: "cart-8912",
          guest_email: "guest.demo@example.com",
          room_name: "Alpine Bathing Suite",
          status: "abandoned",
          created_at: "2026-12-19T14:22:00Z",
        },
      ],
    });
  }

  if (pathname === "/api/admin/recovery/deliveries" && method === "GET") {
    return json({
      deliveries: [
        {
          id: "del-104",
          cart_id: "cart-8912",
          channel: "email",
          status: "sent",
          sent_at: "2026-12-19T15:22:00Z",
        },
      ],
    });
  }

  if (pathname === "/api/recovery" && method === "GET") {
    return json({
      items: [
        {
          id: "rec-1",
          cart_id: "cart-8912",
          guest_name: "Morgan Ellis",
          status: "open",
          created_at: "2026-12-19T14:22:00Z",
        },
      ],
    });
  }

  if (pathname === "/api/admin/audit-logs" && method === "GET") {
    return json({
      tenantId: TENANT_ID,
      scope: url.searchParams.get("location") ? "property" : "portfolio",
      items: [
        {
          id: "aud-1",
          action: "policy.updated",
          targetType: "policy",
          targetId: "pol-flexible",
          targetLabel: "Flexible Rate Policy",
          actor: "preview@urbancowboy.local",
          redactedKeys: [],
          createdAt: "2026-12-19T16:10:00Z",
        },
        {
          id: "aud-2",
          action: "room.published",
          targetType: "room_type",
          targetId: "room-alpine-bathing-suite",
          targetLabel: "Alpine Bathing Suite",
          actor: "preview@urbancowboy.local",
          redactedKeys: [],
          createdAt: "2026-12-19T14:05:00Z",
        },
      ],
      nextCursor: null,
      filters: {
        actions: ["policy.updated", "room.published"],
        targetTypes: ["policy", "room_type"],
      },
    });
  }

  if (pathname === "/api/admin/data-sync" && method === "GET") {
    return json({
      tenantId: TENANT_ID,
      caller: { canTriggerSync: false },
      summary: {
        totalReferences: 3,
        healthyCount: 3,
        staleCount: 0,
        failedCount: 0,
        unreconciledCount: 0,
        staleMappingsCount: 0,
        unsyncedCanonicalCount: 0,
        lastSyncedAt: "2026-12-19T16:00:00Z",
        lastReconciledAt: "2026-12-19T16:00:00Z",
        lastFailureAt: null,
        lastFailureCode: null,
        staleThresholdHours: 24,
      },
      items: [
        {
          id: "sync-1",
          referenceType: "room_category",
          referenceId: "mews-cat-alpine-01",
          internalName: "Alpine Bathing Suite",
          internalId: "room-alpine-bathing-suite",
          mewsName: "Alpine Bathing Suite",
          mewsId: "mews-cat-alpine-01",
          status: "healthy",
          mappingStatus: "mapped",
          syncedAt: "2026-12-19T16:00:00Z",
          reconciledAt: "2026-12-19T16:00:00Z",
          ageHours: 1,
          staleReasons: [],
        },
        {
          id: "sync-2",
          referenceType: "room_category",
          referenceId: "mews-cat-cabin-02",
          internalName: "Creekside Cabin",
          internalId: "room-creekside-cabin",
          mewsName: "Creekside Cabin",
          mewsId: "mews-cat-cabin-02",
          status: "healthy",
          mappingStatus: "mapped",
          syncedAt: "2026-12-19T16:00:00Z",
          reconciledAt: "2026-12-19T16:00:00Z",
          ageHours: 1,
          staleReasons: [],
        },
        {
          id: "sync-3",
          referenceType: "room_category",
          referenceId: "mews-cat-mking-03",
          internalName: "Mountain King",
          internalId: "room-mountain-king",
          mewsName: "Mountain King",
          mewsId: "mews-cat-mking-03",
          status: "healthy",
          mappingStatus: "mapped",
          syncedAt: "2026-12-19T16:00:00Z",
          reconciledAt: "2026-12-19T16:00:00Z",
          ageHours: 1,
          staleReasons: [],
        },
      ],
      mappings: [],
      unsyncedCanonical: [],
      recentSyncEvents: [],
      recentEvents: [],
      events: [],
    });
  }

  if (pathname === "/api/admin/media" && method === "GET") {
    const live = await loadPublicLiveData();
    const items = buildMediaAssets(live.hotel, live.addOns);
    return json({ items, nextCursor: null, hasMore: false });
  }

  if (pathname === "/api/admin/themes/lookups" && method === "GET") {
    return json({
      borderStyles: [
        { code: "none", label: "None", description: "No border" },
        { code: "single", label: "Single", description: "1px hairline border" },
        { code: "double", label: "Double", description: "Double frame border" },
      ],
      buttonStyles: [
        { code: "filled", label: "Filled", description: "Solid primary fill" },
        {
          code: "outline",
          label: "Outline",
          description: "Transparent with border",
        },
      ],
      websafeFonts: [
        { code: "georgia", label: "Georgia", family: "Georgia, serif" },
        {
          code: "monospace",
          label: "Monospace",
          family: "ui-monospace, monospace",
        },
      ],
    });
  }

  if (pathname === "/api/admin/themes/colors" && method === "GET") {
    return json({ items: colorsStore, colors: colorsStore });
  }

  if (pathname === "/api/admin/themes/fonts" && method === "GET") {
    return json({ items: fontsStore, fonts: fontsStore });
  }

  if (pathname === "/api/admin/themes/font-pairs" && method === "GET") {
    return json({ items: fontPairsStore, fontPairs: fontPairsStore });
  }

  if (pathname === "/api/admin/themes" && method === "GET") {
    return json({
      themes: themesStore,
      colors: colorsStore,
      fonts: fontsStore,
      fontPairs: fontPairsStore,
      items: themesStore,
    });
  }

  if (pathname === "/api/admin/users" && method === "GET") {
    return json({
      items: [
        {
          id: "usr-gary",
          email: "gary@aparium.app",
          role: "admin",
          scope: "portfolio",
          status: "active",
        },
        {
          id: "usr-ops",
          email: "lodge-ops@urbancowboy.com",
          role: "editor",
          scope: "catskills",
          status: "active",
        },
      ],
      locations: LOCATIONS.map(({ id, name, slug }) => ({ id, name, slug })),
      caller: {
        canManageUsers: true,
        canGrantAdmin: true,
        portfolio: true,
      },
    });
  }

  if (pathname === "/api/admin/system-users" && method === "GET") {
    return json({
      items: [
        {
          id: "sys-1",
          email: "gary@aparium.app",
          role: "system_admin",
          status: "active",
        },
      ],
      tenants: [],
    });
  }

  if (pathname === "/api/admin/wordsmith") {
    if (method === "GET") {
      return json({ items: wordsmithStore });
    }
    if (method === "PATCH" && body && Array.isArray(body.entries)) {
      for (const rawEntry of body.entries) {
        if (!rawEntry || typeof rawEntry !== "object") continue;
        const entry = rawEntry as {
          key?: string;
          value?: string;
          reset?: boolean;
        };
        const target = wordsmithStore.find(
          (item) => item.copy_key === entry.key,
        );
        if (target) {
          if (entry.reset) {
            target.custom_text = null;
            target.value = target.default_text;
          } else if (typeof entry.value === "string") {
            target.custom_text = entry.value;
            target.value = entry.value;
          }
        }
      }
      return json({ ok: true, items: wordsmithStore });
    }
  }

  if (pathname === "/api/admin/app-copy" && method === "GET") {
    const rawLoc = url.searchParams.get("location")?.trim() || null;
    const normalizedLoc =
      rawLoc && rawLoc !== "all" && rawLoc !== "portfolio" ? rawLoc : null;
    const matchedLoc = normalizedLoc
      ? (LOCATIONS.find(
          (loc) => loc.id === normalizedLoc || loc.slug === normalizedLoc,
        ) ?? null)
      : null;
    const selectedLocationId = matchedLoc ? matchedLoc.id : normalizedLoc;

    const groups = [...wordsmithGroups]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((g) => ({
        id: g.id,
        name: g.name,
        description: g.description,
        sortOrder: g.sort_order,
      }));

    const definitions = [...wordsmithStore]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => {
        const tenantText = item.custom_text;
        const tenantIconId = item.icon_id;
        const hasTenantOverride = tenantText !== null || tenantIconId !== null;

        const propRow =
          selectedLocationId && !item.is_global
            ? (wordsmithPropertyOverrides.get(
                `${item.copy_key}::${selectedLocationId}`,
              ) ?? null)
            : null;
        const propText = propRow ? propRow.text : null;
        const propIconId = propRow ? propRow.iconId : null;
        const hasPropOverride = propText !== null || propIconId !== null;

        const isIcon = item.value_type === "icon";
        const effectiveText = isIcon
          ? null
          : propText !== null
            ? propText
            : tenantText !== null
              ? tenantText
              : item.default_text;

        const effectiveIconId = isIcon
          ? propIconId !== null
            ? propIconId
            : tenantIconId !== null
              ? tenantIconId
              : null
          : null;

        const effectiveIconPath = isIcon
          ? effectiveIconId
            ? `/api/icons/${encodeURIComponent(effectiveIconId)}.svg${selectedLocationId ? `?location=${encodeURIComponent(selectedLocationId)}` : ""}`
            : item.default_icon_path
          : null;

        const source: "system" | "tenant" | "property" = isIcon
          ? propIconId !== null
            ? "property"
            : tenantIconId !== null
              ? "tenant"
              : "system"
          : propText !== null
            ? "property"
            : tenantText !== null
              ? "tenant"
              : "system";

        return {
          copyKey: item.copy_key,
          groupId: item.group_id,
          groupName: item.group_name,
          subgroup: item.subgroup,
          subgroupDescription: item.subgroup_description,
          portalName: item.portal_name,
          description: item.description,
          contentSlot: item.content_slot,
          valueType: item.value_type,
          defaultText: item.default_text,
          defaultIconPath: item.default_icon_path,
          maxCharacters: item.max_characters,
          isGlobal: item.is_global,
          sortOrder: item.sort_order,
          tenantOverride: hasTenantOverride
            ? { text: tenantText, iconId: tenantIconId }
            : null,
          propertyOverride: hasPropOverride
            ? { text: propText, iconId: propIconId }
            : null,
          effectiveText,
          effectiveIconId,
          effectiveIconPath,
          source,
        };
      });

    return json({
      groups,
      definitions,
      locations: LOCATIONS.map(({ id, name, slug }) => ({ id, name, slug })),
      selectedLocationId,
    });
  }

  const appCopyMatch = pathname.match(/^\/api\/admin\/app-copy\/([^/]+)$/);
  if (appCopyMatch && method === "PUT") {
    const copyKey = decodeURIComponent(appCopyMatch[1]);
    const target = wordsmithStore.find((item) => item.copy_key === copyKey);
    if (!target) {
      return json({ error: "not_found" }, 404);
    }
    const scope = body?.scope === "property" ? "property" : "tenant";
    const inherit = body?.inherit === true;
    const rawLocationId =
      typeof body?.locationId === "string" ? body.locationId.trim() : "";

    if (scope === "property") {
      if (target.is_global) {
        return json({ error: "global_definition_no_property_override" }, 403);
      }
      if (!rawLocationId) {
        return json({ error: "location_id_required" }, 400);
      }
      const overrideKey = `${copyKey}::${rawLocationId}`;
      if (inherit) {
        wordsmithPropertyOverrides.delete(overrideKey);
      } else if (target.value_type === "icon") {
        const iconId =
          typeof body?.iconId === "string" ? body.iconId.trim() : "";
        if (!iconId) {
          return json({ error: "icon_id_required" }, 400);
        }
        wordsmithPropertyOverrides.set(overrideKey, { text: null, iconId });
      } else {
        if (typeof body?.text !== "string") {
          return json({ error: "text_required" }, 400);
        }
        const text = body.text;
        const problem = validateAppCopyText(
          target.group_name,
          text,
          target.max_characters,
        );
        if (problem) {
          return json({ error: problem }, 400);
        }
        wordsmithPropertyOverrides.set(overrideKey, { text, iconId: null });
      }
      return json({ ok: true, copyKey, scope, locationId: rawLocationId });
    }

    if (inherit) {
      if (target.value_type === "icon") {
        target.icon_id = null;
      } else {
        target.custom_text = null;
        target.value = target.default_text;
      }
    } else if (target.value_type === "icon") {
      const iconId =
        typeof body?.iconId === "string" ? body.iconId.trim() : "";
      if (!iconId) {
        return json({ error: "icon_id_required" }, 400);
      }
      target.icon_id = iconId;
    } else {
      if (typeof body?.text !== "string") {
        return json({ error: "text_required" }, 400);
      }
      const text = body.text;
      const problem = validateAppCopyText(
        target.group_name,
        text,
        target.max_characters,
      );
      if (problem) {
        return json({ error: problem }, 400);
      }
      target.custom_text = text;
      target.value = text;
    }
    return json({ ok: true, copyKey, scope, locationId: null });
  }

  if (pathname === "/api/admin/policies/lookups" && method === "GET") {
    return json({
      policyTypes: [
        { code: "property", name: "Property", active: 1 },
        { code: "room_type", name: "Room Type", active: 1 },
        { code: "rate", name: "Rate", active: 1 },
      ],
      timeUnits: [
        { code: "hours", name: "Hours" },
        { code: "days", name: "Days" },
      ],
      locations: LOCATIONS.map(({ id, name, slug }) => ({ id, name, slug })),
      rates: [
        {
          id: "off-bar",
          name: "Best Available Rate",
          location_id: "catskills",
        },
        { id: "off-adv", name: "Advance Purchase", location_id: "catskills" },
      ],
      geoRegions: [
        { code: "europe", name: "Europe" },
        { code: "asia", name: "Asia" },
        { code: "mexico", name: "Mexico" },
        { code: "canada", name: "Canada" },
        { code: "united_states", name: "United States" },
      ],
    });
  }

  if (pathname === "/api/admin/policies") {
    if (method === "GET") {
      const filterType = url.searchParams.get("type");
      const items = filterType
        ? policiesStore.filter((p) => p.type_id === filterType)
        : policiesStore;
      return json({ items });
    }
    if (method === "POST" && body) {
      const name = String(body.name ?? "New Policy").trim();
      const id = `pol-${Date.now()}`;
      const record = {
        id,
        type_id: String(body.typeId ?? "rate"),
        type_name:
          String(body.typeId ?? "rate") === "rate" ? "Rate" : "Property",
        name,
        slug:
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "") || id,
        short_name: null,
        short_description: null,
        long_description: null,
        active: 1,
        sort_order: policiesStore.length + 1,
        availability_scope: "unknown",
        assignment_count: 0,
        cancellation_penalty_window: null,
        cancellation_penalty_timeline_id: null,
        cancellation_full_forfeit_window: null,
        cancellation_full_forfeit_timeline_id: null,
        availability_locations: [],
      };
      policiesStore.push(record);
      return json(record, 201);
    }
  }

  const policyAvailabilityMatch = pathname.match(
    /^\/api\/admin\/policies\/([^/]+)\/availability$/,
  );
  if (policyAvailabilityMatch && method === "PUT" && body) {
    const id = decodeURIComponent(policyAvailabilityMatch[1]);
    const item = policiesStore.find((p) => p.id === id);
    if (!item) return json({ error: "not_found" }, 404);
    const scope = String(body.availabilityScope ?? "unknown");
    const locIds = Array.isArray(body.locationIds)
      ? (body.locationIds as string[])
      : [];
    item.availability_scope = scope;
    item.availability_locations = locIds.map((locId) => ({
      location_id: locId,
      location_name: LOCATIONS.find((l) => l.id === locId)?.name ?? locId,
      enabled: 1,
    }));
    return json(item);
  }

  const policyIdMatch = pathname.match(/^\/api\/admin\/policies\/([^/]+)$/);
  if (policyIdMatch) {
    const id = decodeURIComponent(policyIdMatch[1]);
    const idx = policiesStore.findIndex((p) => p.id === id);
    if (method === "GET") {
      return idx >= 0
        ? json(policiesStore[idx])
        : json({ error: "not_found" }, 404);
    }
    if (method === "PATCH" && body) {
      if (idx < 0) return json({ error: "not_found" }, 404);
      const current = policiesStore[idx];
      policiesStore[idx] = {
        ...current,
        name: typeof body.name === "string" ? body.name : current.name,
        active:
          typeof body.active === "boolean"
            ? body.active
              ? 1
              : 0
            : current.active,
        sort_order:
          typeof body.sortOrder === "number"
            ? body.sortOrder
            : current.sort_order,
        short_description: body.shortDescription ?? current.short_description,
        long_description: body.longDescription ?? current.long_description,
        cancellation_penalty_window:
          body.cancellationPenaltyWindow !== undefined
            ? body.cancellationPenaltyWindow
            : current.cancellation_penalty_window,
        cancellation_penalty_timeline_id:
          body.cancellationPenaltyTimelineId !== undefined
            ? body.cancellationPenaltyTimelineId
            : current.cancellation_penalty_timeline_id,
        cancellation_full_forfeit_window:
          body.cancellationFullForfeitWindow !== undefined
            ? body.cancellationFullForfeitWindow
            : current.cancellation_full_forfeit_window,
        cancellation_full_forfeit_timeline_id:
          body.cancellationFullForfeitTimelineId !== undefined
            ? body.cancellationFullForfeitTimelineId
            : current.cancellation_full_forfeit_timeline_id,
      };
      return json(policiesStore[idx]);
    }
    if (method === "DELETE") {
      if (idx >= 0) policiesStore.splice(idx, 1);
      return json({ ok: true });
    }
  }

  if (pathname === "/api/analytics/summary" && method === "GET") {
    return json({
      items: [
        {
          location_id: "catskills",
          day: "2026-12-19",
          metric: "booking_views",
          currency: null,
          value: 1420,
          tenant_id: TENANT_ID,
        },
        {
          location_id: "catskills",
          day: "2026-12-19",
          metric: "rate_searches",
          currency: null,
          value: 486,
          tenant_id: TENANT_ID,
        },
        {
          location_id: "catskills",
          day: "2026-12-19",
          metric: "confirmed_bookings",
          currency: null,
          value: 24,
          tenant_id: TENANT_ID,
        },
        {
          location_id: "catskills",
          day: "2026-12-19",
          metric: "gross_revenue_usd",
          currency: "USD",
          value: 18420,
          tenant_id: TENANT_ID,
        },
      ],
    });
  }

  if (method === "GET" || method === "HEAD") {
    return json({ items: [] });
  }

  return json({ ok: true, id: `local-${Date.now()}` });
}
