"use client";

import { MyAssetsView, type AssetsShellProps } from "@/components/my-assets-view";
import { HrPageShell } from "@/components/layout/hr-page-shell";

function HrAssetsShell(props: AssetsShellProps) {
  return <HrPageShell {...props} hideAddEmployee />;
}

export default function HrAssetsPage() {
  return <MyAssetsView Shell={HrAssetsShell} showVehicles={false} />;
}
