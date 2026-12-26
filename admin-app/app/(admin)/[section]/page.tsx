import { PageLayout } from "@components/layouts/PageLayout";
import { SectionItemFrame } from "@components/layouts/SectionItemFrame";
import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { EmptyPanel } from "@components/ui/panel-states";
import { AuditLogPanel } from "@components/pages/settings/AuditLogPanel";
import { DataSyncPanel } from "@components/pages/settings/DataSyncPanel";
import { IconLibrarySection } from "@components/pages/content/IconLibrarySection";
import { InstagramFeedPanel } from "@components/pages/content/InstagramFeedPanel";
import { MediaLibrarySection } from "@components/pages/content/MediaLibrarySection";
import { WordsmithSection } from "@components/pages/content/WordsmithSection";
import {
  EventPanel,
  LocalInsightPanel,
  OutletEventPanel,
} from "@components/pages/details/OutletEventPanel";
import { BenefitsPanel } from "@components/pages/details/BenefitPanel";
import { HighlightPanel } from "@components/pages/details/HighlightPanel";
import { PolicyPanel } from "@components/pages/policies/PolicyPanel";
import { PropertyEditor } from "@components/pages/details/PropertyEditor";
import { RateCardPanel } from "@components/pages/rates/RateCardPanel";
import { RoomTypeEditor } from "@components/pages/rooms/RoomTypeEditor";
import { VisualFeaturesPanel } from "@components/pages/rooms/VisualFeaturesPanel";
import { BookingEnginePanel } from "@components/pages/settings/BookingEnginePanel";
import { ThemesAndTypographyPanel } from "@components/pages/themes/ThemesAndTypographyPanel";
import { UsersAccessPanel } from "@components/pages/settings/UsersAccessPanel";
import {
  ADMIN_NAV,
  getAdminPageBySlug,
  type AdminPage,
} from "@lib/navigation";
import {
  adminPageFromSegment,
  ROUTE_CAPABILITY,
  routeIdFromSegment,
} from "@lib/routes";
import { can, getAdminSession } from "@lib/session";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

interface SectionPageProps {
  params: Promise<{ section: string }>;
}

/** Sections that own their own PageLayout (directoryMode=true on /[section]). */
const DIRECTORY_MANAGED_SECTIONS = new Set([
  "locations",
  "buildings",
  "highlights",
  "rooms",
  "amenities",
  "wordsmith",
  "icons",
  "media",
]);

/** Single-screen utility routes rendered directly in PageLayout component-slot. */
const UTILITY_SECTIONS = new Set([
  "users-access",
  "data-sync",
  "audit-log",
  "settings",
]);

export async function generateMetadata({
  params,
}: SectionPageProps): Promise<Metadata> {
  const { section } = await params;
  const page = getAdminPageBySlug(section);

  return {
    title: page ? `${page.label} — Admin Portal` : "Admin section",
  };
}

function InsufficientRoleAlert({ label }: { label: string }) {
  return (
    <div role="alert" className="rounded-md border border-border p-4">
      <h2 className="text-lg font-semibold">Insufficient role</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Your Access session does not include the required role for {label}. No
        content was loaded.
      </p>
    </div>
  );
}

/**
 * Maps each section slug to its Layer 4 domain panel.
 * - Directory sections (`locations`, `buildings`, `highlights`, `rooms`) own
 *   PageLayout(directoryMode={true}) directly and route items to /[section]/[itemId].
 * - Utility sections render directly inside PageLayout(directoryMode={false}).
 * - All other domain sections mount inside ItemLayout (`SectionItemFrame`).
 */
function renderSectionContent(
  slug: string,
  page: AdminPage,
  pageMeta: SectionPageMeta,
  canManageSettings: boolean,
) {
  switch (slug) {
    case "locations":
    case "buildings":
      return <PropertyEditor entity={slug} pageMeta={pageMeta} />;
    case "highlights":
      return <HighlightPanel pageMeta={pageMeta} />;
    case "rooms":
      return <RoomTypeEditor pageMeta={pageMeta} />;
    case "amenities":
      return (
        <BenefitsPanel
          pageMeta={pageMeta}
          collectionScope={{
            slug: page.slug,
            label: page.label,
            filterCategories: page.filterCategories ?? ["Rooms"],
          }}
        />
      );
    case "hotspots":
      return <VisualFeaturesPanel />;
    case "events":
      return <EventPanel />;
    case "outlets":
      return <OutletEventPanel />;
    case "local-insights":
      return <LocalInsightPanel />;
    case "policies":
      return <PolicyPanel />;
    case "rate-cards":
      return <RateCardPanel />;
    case "themes":
      return <ThemesAndTypographyPanel />;
    case "social-feed":
      return <InstagramFeedPanel />;
    case "icons":
      return <IconLibrarySection pageMeta={pageMeta} />;
    case "media":
      return <MediaLibrarySection pageMeta={pageMeta} />;
    case "wordsmith":
      return <WordsmithSection pageMeta={pageMeta} />;
    case "users-access":
      return <UsersAccessPanel canManage={canManageSettings} />;
    case "data-sync":
      return <DataSyncPanel canTriggerProp={canManageSettings} />;
    case "audit-log":
      return <AuditLogPanel />;
    case "settings":
      return <BookingEnginePanel />;
    default:
      return (
        <EmptyPanel
          message={`Mount the ${page.label} panel here for /${page.slug}.`}
        />
      );
  }
}

export default async function SectionPage({ params }: SectionPageProps) {
  const { section } = await params;

  const route = routeIdFromSegment(section);
  const adminPage =
    adminPageFromSegment(section) ?? getAdminPageBySlug(section);

  if (!route && !adminPage) {
    notFound();
  }

  const session = await getAdminSession();
  if (!session) {
    notFound();
  }

  const navItem = route
    ? ADMIN_NAV.find((entry) => entry.id === route)
    : undefined;
  const page = adminPage ?? getAdminPageBySlug(route ?? section);
  if (!page && !navItem) {
    notFound();
  }

  const slug = page?.slug ?? route ?? section;
  const title =
    route === "settings"
      ? "Booking Engine Options"
      : route === "analytics"
        ? "Performance Insights"
        : (page?.label ?? navItem?.label ?? slug);
  const description =
    route === "settings"
      ? "Configure booking engine features, application settings, and property defaults."
      : (page?.description ?? navItem?.description ?? "");
  const breadcrumb = page
    ? [
        { label: page.group },
        ...(page.subgroup ? [{ label: page.subgroup }] : []),
        { label: title },
      ]
    : [{ label: "Admin" }, { label: title }];

  const pageMeta: SectionPageMeta = { breadcrumb, title, description, slug };

  const requiredCapability =
    (route ? ROUTE_CAPABILITY[route] : undefined) ??
    ROUTE_CAPABILITY[slug] ??
    "read";

  if (!can(session, requiredCapability)) {
    return (
      <PageLayout
        breadcrumb={breadcrumb}
        title={title}
        description={description}
        directoryMode={false}
      >
        <InsufficientRoleAlert label={title} />
      </PageLayout>
    );
  }

  // Directory-managed sections render their own PageLayout(directoryMode={true})
  if (page && DIRECTORY_MANAGED_SECTIONS.has(slug)) {
    return renderSectionContent(
      slug,
      page,
      pageMeta,
      can(session, "settings"),
    );
  }

  const content = page ? (
    renderSectionContent(slug, page, pageMeta, can(session, "settings"))
  ) : (
    <EmptyPanel message={`Mount the ${title} panel here for /${slug}.`} />
  );

  // Single-screen utility routes mount directly in PageLayout component-slot
  if (UTILITY_SECTIONS.has(slug)) {
    return (
      <PageLayout
        breadcrumb={breadcrumb}
        title={title}
        description={description}
        directoryMode={false}
      >
        {content}
      </PageLayout>
    );
  }

  // Remaining domain sections mount inside ItemLayout (`data-slot="item-view-body"`)
  return (
    <PageLayout
      breadcrumb={breadcrumb}
      title={title}
      description={description}
      directoryMode={false}
    >
      <SectionItemFrame title={title} tooltip={description || undefined}>
        {content}
      </SectionItemFrame>
    </PageLayout>
  );
}
