export type boookingEngineOptionValue = boolean | string;

export const CONFIGURABLE_RATE_CARDS_KEY = "configurable-rate-cards";
export const BOOKING_ENGINE_OPTIONS_CHANGE_EVENT = "booking-engine-options-changed";

export const LAYOUT_OPTIONS = ["card", "photo"] as const;
export type LayoutOption = (typeof LAYOUT_OPTIONS)[number];

export interface bookingEngineOptionDefinition {
  settingKey: string;
  groupName: string;
  portalName: string;
  description: string;
  valueType: "boolean" | "string";
  defaultValue: boookingEngineOptionValue;
  isGlobal: boolean;
}

export const BOOKING_ENGINE_OPTION_DEFINITIONS: readonly bookingEngineOptionDefinition[] = [
  {
    settingKey: CONFIGURABLE_RATE_CARDS_KEY,
    groupName: "Design & Merchandising",
    portalName: "Configurable Rate Cards & Themes",
    description:
      "Enable schema-driven rate card layouts and property color theme customization.",
    valueType: "boolean",
    defaultValue: true,
    isGlobal: true,
  },
  {
    settingKey: "booking-engine-layout-mode",
    groupName: "Booking Engine Layout",
    portalName: "Booking Engine Layout",
    description:"Choose between a card layout or photo-led page layout.",
    valueType: "string",
    defaultValue: "card",
    isGlobal: false,
  },
  {
    settingKey: "enable-event-dates-quick-select",
    groupName: "Booking Journey",
    portalName: "Event Dates Quick Selection",
    description:"Show upcoming live event date chips inside the booking search bar.",
    valueType: "boolean",
    defaultValue: false,
    isGlobal: false,
  },
  {
    settingKey: "enable-room-matcher",
    groupName: "Discovery",
    portalName: "Room Matcher",
    description:
      "Offer the guided travel-party and vibe matching flow alongside room browsing.",
    valueType: "boolean",
    defaultValue: true,
    isGlobal: false,
  },
  {
    settingKey: "enable-booking-recovery",
    groupName: "Commercial",
    portalName: "Booking Recovery Prompts",
    description:
      "Allow abandoned checkout sessions to trigger configured recovery workflows.",
    valueType: "boolean",
    defaultValue: false,
    isGlobal: true,
  },
];

export function notifyBoookingEngineOptionsChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(BOOKING_ENGINE_OPTIONS_CHANGE_EVENT));
  }
}
