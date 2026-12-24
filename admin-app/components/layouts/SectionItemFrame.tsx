"use client";

import { ItemLayout } from "@components/layouts/ItemLayout";
import type { ReactNode } from "react";

export interface SectionItemFrameProps {
  title: ReactNode;
  tooltip?: ReactNode;
  children: ReactNode;
}

/**
 * Mounts domain panels that manage their own internal list/tabs inside the
 * canonical Layer 3 ItemLayout container (`data-slot="item-view-body"`).
 */
export function SectionItemFrame({
  title,
  tooltip,
  children,
}: SectionItemFrameProps) {
  return (
    <ItemLayout
      title={title}
      tooltip={tooltip}
      showTabs={false}
      showDropdown={false}
      showActiveToggle={false}
    >
      {children}
    </ItemLayout>
  );
}
