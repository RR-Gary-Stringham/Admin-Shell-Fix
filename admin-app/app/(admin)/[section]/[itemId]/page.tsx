import { PageLayout } from "@components/layouts/PageLayout";
import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { BenefitsPanel } from "@components/pages/details/BenefitPanel";
import { HighlightPanel } from "@components/pages/details/HighlightPanel";
import { PropertyEditor } from "@components/pages/details/PropertyEditor";
import { IconLibrarySection } from "@components/pages/content/IconLibrarySection";
import { MediaLibrarySection } from "@components/pages/content/MediaLibrarySection";
import { WordsmithSection } from "@components/pages/content/WordsmithSection";
import { RoomTypeEditor } from "@components/pages/rooms/RoomTypeEditor";
import { getAdminPageBySlug } from "@lib/navigation";
import {
  adminPageFromSegment,
  ROUTE_CAPABILITY,
  routeIdFromSegment,
} from "@lib/routes";
import { can, getAdminSession } from "@lib/session";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

const ITEM_DETAIL_SECTIONS = new Set([
  "locations",
  "buildings",
  "highlights",
  "rooms",
  "amenities",
  "wordsmith",
  "icons",
  "media",
]);

interface SectionItemPageProps {
  params: Promise<{ section: string; itemId: string }>;
}

export async function generateMetadata({
  params,
}: SectionItemPageProps): Promise<Metadata> {
  const { section, itemId } = await params;
  const page = getAdminPageBySlug(section);
  const label = page?.label ?? section;
  return {
    title:
      itemId === "new"
        ? `New ${label} — Admin Portal`
        : `${label} Details — Admin Portal`,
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

export default async function SectionItemPage({
  params,
}: SectionItemPageProps) {
  const { section, itemId } = await params;
  const decodedItemId = decodeURIComponent(itemId);

  if (!ITEM_DETAIL_SECTIONS.has(section)) {
    notFound();
  }

  const route = routeIdFromSegment(section);
  const page = adminPageFromSegment(section) ?? getAdminPageBySlug(section);
  if (!page) {
    notFound();
  }

  const session = await getAdminSession();
  if (!session) {
    notFound();
  }

  const slug = page.slug;
  const title = page.label;
  const description = page.description;
  const breadcrumb = [
    { label: page.group },
    ...(page.subgroup ? [{ label: page.subgroup }] : []),
    { label: title, href: `/${slug}` },
  ];

  const pageMeta: SectionPageMeta = { breadcrumb, title, description, slug };

  const requiredCapability =
    (route ? ROUTE_CAPABILITY[route] : undefined) ??
    ROUTE_CAPABILITY[slug] ??
    "read";

  if (!can(session, requiredCapability)) {
    return (
      <PageLayout
        breadcrumb={[
          ...breadcrumb,
          { label: decodedItemId === "new" ? "New" : decodedItemId },
        ]}
        title={title}
        description={description}
        directoryMode={false}
      >
        <InsufficientRoleAlert label={title} />
      </PageLayout>
    );
  }

  switch (slug) {
    case "locations":
    case "buildings":
      return (
        <PropertyEditor
          entity={slug}
          pageMeta={pageMeta}
          initialItemId={decodedItemId}
        />
      );
    case "highlights":
      return (
        <HighlightPanel pageMeta={pageMeta} initialItemId={decodedItemId} />
      );
    case "rooms":
      return (
        <RoomTypeEditor pageMeta={pageMeta} initialItemId={decodedItemId} />
      );
    case "amenities":
      return (
        <BenefitsPanel
          pageMeta={pageMeta}
          initialItemId={decodedItemId}
          collectionScope={{
            slug: page.slug,
            label: page.label,
            filterCategories: page.filterCategories ?? ["Rooms"],
          }}
        />
      );
    case "wordsmith":
      return (
        <WordsmithSection pageMeta={pageMeta} initialItemId={decodedItemId} />
      );
    case "icons":
      return (
        <IconLibrarySection pageMeta={pageMeta} initialItemId={decodedItemId} />
      );
    case "media":
      return (
        <MediaLibrarySection
          pageMeta={pageMeta}
          initialItemId={decodedItemId}
        />
      );
    default:
      notFound();
  }
}
