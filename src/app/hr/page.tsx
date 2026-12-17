"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  fmtDate,
  fmtRange,
  listLeave,
  listOffboarding,
  listStaffProfiles,
  pretty,
  type HrLeave,
  type HrOffboarding,
  type HrStaff,
} from "@/lib/hr";
import { HrPageShell } from "@/components/layout/hr-page-shell";
import {
  Avatar,
  Card,
  EmploymentBadge,
  ErrorNote,
  LeaveBadge,
  LoginBadge,
  StatTile,
} from "@/components/hr/hr-ui";
import { LeaveReviewModal } from "@/components/hr/leave-review-modal";

export default function HrOverviewPage() {
  const [staff, setStaff] = useState<HrStaff[] | null>(null);
  const [staffTotal, setStaffTotal] = useState(0);
  const [leave, setLeave] = useState<HrLeave[] | null>(null);
  const [exits, setExits] = useState<HrOffboarding[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<HrLeave | null>(null);

  useEffect(() => {
    const fail = (e: unknown) =>
      setError(e instanceof Error ? e.message : "Couldn't load some HR data.");
    listStaffProfiles().then((p) => { setStaff(p.results); setStaffTotal(p.count); }).catch(fail);
    listLeave().then((p) => setLeave(p.results)).catch(fail);
    listOffboarding().then((p) => setExits(p.results)).catch(fail);
  }, []);

  const pendingLeave = useMemo(() => (leave ?? []).filter((l) => l.status === "pending"), [leave]);
  const activeExits = useMemo(
    () => (exits ?? []).filter((o) => o.status === "pending").sort((a, b) => a.last_working_date.localeCompare(b.last_working_date)),
    [exits]
  );
  const loginsPending = (staff ?? []).filter((s) => s.login_status === "pending").length;
  const branches = new Set((staff ?? []).map((s) => s.branch).filter(Boolean)).size;
  const recent = useMemo(() => [...(staff ?? [])].sort((a, b) => b.id - a.id).slice(0, 4), [staff]);
  const staffById = useMemo(() => new Map((staff ?? []).map((s) => [s.id, s])), [staff]);

  return (
    <HrPageShell
      title="HR Overview"
      description="Monitor headcount, portal login readiness, leave approvals, and scheduled exits across all branches."
      crumbs={[{ label: "Telnet AMS" }, { label: "HR Overview" }]}
    >
      <div className="mt-4"><ErrorNote message={error} /></div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Total employees" value={staff ? staffTotal : "—"} note={staff ? `Across ${branches} branch${branches === 1 ? "" : "es"}` : "Loading…"} />
        <StatTile label="Logins pending" value={staff ? loginsPending : "—"} note="Awaiting IT Security setup" />
        <StatTile label="Leave requests pending" value={leave ? pendingLeave.length : "—"} note="Requires HR review" />
        <StatTile label="Active offboardings" value={exits ? activeExits.length : "—"} note="Scheduled exits & handovers" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Pending leave requests" action={<Link href="/hr/leave" className="text-xs font-semibold text-telnet-primary hover:underline">View all</Link>}>
          {leave === null ? (
            <p className="p-5 text-sm text-slate-500">Loading…</p>
          ) : pendingLeave.length === 0 ? (
            <p className="p-5 text-sm text-slate-400">No pending leave requests.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {pendingLeave.slice(0, 4).map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#121B3B]">{l.staff_name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {pretty(l.leave_type)} Leave · {fmtRange(l.start_date, l.end_date)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <LeaveBadge status={l.status} />
                    <button type="button" onClick={() => setReviewing(l)} className="rounded-md border border-telnet-primary/40 px-3 py-1 text-xs font-semibold text-telnet-primary hover:bg-[#F0FAFF]">
                      Review
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Upcoming exits" action={<Link href="/hr/offboarding" className="text-xs font-semibold text-telnet-primary hover:underline">View all</Link>}>
          {exits === null ? (
            <p className="p-5 text-sm text-slate-500">Loading…</p>
          ) : activeExits.length === 0 ? (
            <p className="p-5 text-sm text-slate-400">No upcoming exits.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {activeExits.slice(0, 4).map((o) => {
                const s = staffById.get(o.staff);
                return (
                  <li key={o.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={o.staff_name} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#121B3B]">{o.staff_name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {[s?.department, s?.branch].filter(Boolean).join(" · ") || pretty(o.exit_type)}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[11px] text-slate-400">Last working date</p>
                      <p className="text-sm font-semibold text-[#121B3B]">{fmtDate(o.last_working_date)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Card title="Recent hires" subtitle="Newly added staff and their read-only portal login status" action={<Link href="/hr/staff" className="text-xs font-semibold text-telnet-primary hover:underline">Open directory</Link>}>
          {staff === null ? (
            <p className="p-5 text-sm text-slate-500">Loading…</p>
          ) : recent.length === 0 ? (
            <p className="p-5 text-sm text-slate-400">No employees yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.map((s) => (
                <li key={s.id} className="grid grid-cols-1 items-center gap-3 px-5 py-3 sm:grid-cols-[2fr_1.5fr_1fr_1fr_auto]">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={s.full_name} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#121B3B]">{s.full_name}</p>
                      <p className="truncate text-xs text-slate-500">{s.employee_id} · {s.job_title}</p>
                    </div>
                  </div>
                  <p className="truncate text-xs text-slate-600">{[s.department, s.branch].filter(Boolean).join(" · ")}</p>
                  <EmploymentBadge status={s.employment_status} />
                  <LoginBadge status={s.login_status} />
                  <Link href={`/hr/staff/${s.id}`} className="justify-self-start rounded-md border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:justify-self-end">
                    Edit
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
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
