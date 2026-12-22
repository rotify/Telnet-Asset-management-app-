"use client";

import { ReportIssueView, type ReportShellProps } from "@/components/report-issue-view";
import { HrPageShell } from "@/components/layout/hr-page-shell";

function HrReportShell(props: ReportShellProps) {
  return <HrPageShell {...props} hideAddEmployee />;
}

export default function HrReportIssuePage() {
  return <ReportIssueView Shell={HrReportShell} />;
}
