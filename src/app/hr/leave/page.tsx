"use client";

import { useEffect, useMemo, useState } from "react";
import { fmtRange, listLeave, listStaffProfiles, pretty, type HrLeave, type HrStaff } from "@/lib/hr";
import { HrPageShell } from "@/components/layout/hr-page-shell";
import { ErrorNote, LeaveBadge } from "@/components/hr/hr-ui";
import { LeaveReviewModal } from "@/components/hr/leave-review-modal";

const TABS = ["all", "pending", "approved", "rejected", "cancelled"] as const;

function requestId(l: HrLeave): string {
  const year = /^(\d{4})/.exec(l.start_date)?.[1] ?? "";
  return `LV-${year}-${String(l.id).padStart(3, "0")}`;
}

export default function HrLeavePage() {
  const [leave, setLeave] = useState<HrLeave[] | null>(null);
  const [staff, setStaff] = useState<HrStaff[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const [search, setSearch] = useState("");
  const [reviewing, setReviewing] = useState<HrLeave | null>(null);

  useEffect(() => {
    listLeave()
      .then((p) => setLeave(p.results))
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load leave requests."));
    listStaffProfiles().then((p) => setStaff(p.results)).catch(() => setStaff([]));
  }, []);

  const branchOf = useMemo(() => new Map(staff.map((s) => [s.id, s.branch])), [staff]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (leave ?? [])
      .filter((l) => tab === "all" || l.status === tab)
      .filter(
        (l) =>
          !q ||
          `${l.staff_name} ${requestId(l)} ${l.leave_type} ${branchOf.get(l.staff) ?? ""}`
            .toLowerCase()
            .includes(q)
      )
      .sort((a, b) => b.id - a.id);
  }, [leave, tab, search, branchOf]);

  const count = (t: (typeof TABS)[number]) =>
    t === "all" ? (leave ?? []).length : (leave ?? []).filter((l) => l.status === t).length;

  return (
    <HrPageShell
      title="Leave Management"
      description="Review and track staff leave requests across regional branches."
      crumbs={[{ label: "HR Management" }, { label: "Leave Management" }]}
      search={search}
      onSearchChange={setSearch}
    >
      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              tab === t
                ? "bg-telnet-primary text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {pretty(t)} {leave && <span className="opacity-70">({count(t)})</span>}
          </button>
        ))}
      </div>

      <div className="mt-4"><ErrorNote message={error} /></div>

      <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3">Request ID</th>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Branch</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Dates</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {leave === null && !error && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            )}
            {leave !== null && rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No leave requests found.</td></tr>
            )}
            {rows.map((l) => (
              <tr key={l.id} className="border-b border-slate-50 last:border-0">
                <td className="px-4 py-3 text-xs text-slate-600">{requestId(l)}</td>
                <td className="px-4 py-3 font-semibold text-[#121B3B]">{l.staff_name}</td>
                <td className="px-4 py-3 text-slate-600">{branchOf.get(l.staff) ?? "—"}</td>
                <td className="px-4 py-3 text-slate-600">{pretty(l.leave_type)} Leave</td>
                <td className="px-4 py-3 text-slate-600">{fmtRange(l.start_date, l.end_date, l.duration_days)}</td>
                <td className="px-4 py-3"><LeaveBadge status={l.status} /></td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => setReviewing(l)} className="rounded-md border border-telnet-primary/40 px-3 py-1 text-xs font-semibold text-telnet-primary hover:bg-[#F0FAFF]">
                    Review
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {leave !== null && (
          <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            Showing {rows.length} of {leave.length}
          </p>
        )}
      </div>

      {reviewing && (
        <LeaveReviewModal
          leave={reviewing}
          onClose={() => setReviewing(null)}
          onDone={(u) => {
            setLeave((list) => (list ?? []).map((x) => (x.id === u.id ? u : x)));
            setReviewing(null);
          }}
        />
      )}
    </HrPageShell>
  );
}
