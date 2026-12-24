import type { BreadcrumbSegment } from "@components/layouts/PageLayout";

/** Server-resolved metadata passed to section components that own PageLayout directly. */
export interface SectionPageMeta {
  breadcrumb: readonly BreadcrumbSegment[];
  title: string;
  description?: string;
  slug: string;
}
