"use client";

import { MyAssetsView } from "@/components/my-assets-view";
import { StaffPageShell } from "@/components/layout/staff-page-shell";

export default function StaffAssetsPage() {
  return <MyAssetsView Shell={StaffPageShell} />;
}
