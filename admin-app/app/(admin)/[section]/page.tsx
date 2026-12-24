import { PageLayout } from "@components/layouts/PageLayout";
import { EmptyPanel } from "@components/ui/panel-states";
// Domain panels — uncomment each import as you move its folder into components/
import { AuditLogPanel } from "@components/pages//settings/AuditLogPanel";
import { DataSyncPanel } from "@components/pages/settings/DataSyncPanel";
import { InstagramFeedPanel } from "@components/pages/content/InstagramFeedPanel";
import {
EventPanel,
LocalInsightPanel,
OutletEventPanel,
} from "@components/pages/details/OutletEventPanel";
import { HighlightPanel } from "@components/pages/details/HighlightPanel";
import { PolicyPanel } from "@components/pages/policies/PolicyPanel";
import { PropertyEditor } from "@components/pages/details/PropertyEditor";
import { RateCardPanel } from "@components/pages/rates/RateCardPanel";
import { RoomTypeEditor } from "@components/pages/rooms/RoomTypeEditor";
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
 * Maps each section slug directly to its domain panel inside PageLayout.
 */
function renderSectionContent(
  slug: string,
  page: AdminPage,
  _canManageSettings: boolean,
) {
  switch (slug) {
    case "locations":
    case "buildings":
      return <PropertyEditor entity={slug} />;
    case "highlights":
      return <HighlightPanel />;
    case "rooms":
      return <RoomTypeEditor />;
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
    case "users-access":
      return <UsersAccessPanel canManage={_canManageSettings} />;
    case "data-sync":
      return <DataSyncPanel canTriggerProp={_canManageSettings} />;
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

  // Resolve metadata & capability from navigation/routes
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

  return (
    <PageLayout
      breadcrumb={breadcrumb}
      title={title}
      description={description}
      directoryMode={false}
    >
      {page ? (
        renderSectionContent(slug, page, can(session, "settings"))
      ) : (
        <EmptyPanel
          message={`Mount the ${title} panel here for /${slug}.`}
        />
      )}
    </PageLayout>
  );
}
