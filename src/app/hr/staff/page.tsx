"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { listStaffProfiles, pretty, type HrStaff } from "@/lib/hr";
import { HrPageShell } from "@/components/layout/hr-page-shell";
import { Avatar, EmploymentBadge, ErrorNote, LoginBadge } from "@/components/hr/hr-ui";

const SORTS = {
  employee_id: "Employee ID",
  name: "Name",
  department: "Department",
} as const;
type SortKey = keyof typeof SORTS;

const selectClasses =
  "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-telnet-primary focus:outline-none";

export default function HrStaffPage() {
  const [staff, setStaff] = useState<HrStaff[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("All");
  const [branch, setBranch] = useState("All");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState<SortKey>("employee_id");

  useEffect(() => {
    listStaffProfiles()
      .then((p) => setStaff(p.results))
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load employees."));
  }, []);

  const uniq = (pick: (s: HrStaff) => string) =>
    Array.from(new Set((staff ?? []).map(pick).filter(Boolean))).sort();
  const depts = useMemo(() => uniq((s) => s.department), [staff]); // eslint-disable-line react-hooks/exhaustive-deps
  const branches = useMemo(() => uniq((s) => s.branch), [staff]); // eslint-disable-line react-hooks/exhaustive-deps
  const statuses = useMemo(() => uniq((s) => s.employment_status), [staff]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (staff ?? []).filter(
      (s) =>
        (dept === "All" || s.department === dept) &&
        (branch === "All" || s.branch === branch) &&
        (status === "All" || s.employment_status === status) &&
        (!q ||
          `${s.full_name} ${s.employee_id} ${s.email} ${s.department} ${s.branch} ${s.job_title}`
            .toLowerCase()
            .includes(q))
    );
    const key = (s: HrStaff) =>
      sort === "name" ? s.full_name : sort === "department" ? s.department : s.employee_id;
    return list.sort((a, b) => key(a).localeCompare(key(b), undefined, { numeric: true }));
  }, [staff, search, dept, branch, status, sort]);

  return (
    <HrPageShell
      title="Employees"
      description="Manage staff profiles across branches. Portal login status is read-only and controlled by IT Security."
      crumbs={[{ label: "HR Management" }, { label: "Employees" }]}
      search={search}
      onSearchChange={setSearch}
    >
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <select value={dept} onChange={(e) => setDept(e.target.value)} className={selectClasses} aria-label="Department">
          <option value="All">Department: All</option>
          {depts.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={branch} onChange={(e) => setBranch(e.target.value)} className={selectClasses} aria-label="Branch">
          <option value="All">Branch: All</option>
          {branches.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectClasses} aria-label="Employment status">
          <option value="All">Employment status: All</option>
          {statuses.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={selectClasses} aria-label="Sort by">
          {Object.entries(SORTS).map(([k, label]) => <option key={k} value={k}>Sort by: {label}</option>)}
        </select>
      </div>

      <div className="mt-4"><ErrorNote message={error} /></div>

      <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3">Full name</th>
              <th className="px-4 py-3">Employee ID</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Branch</th>
              <th className="px-4 py-3">Employment status</th>
              <th className="px-4 py-3">Login status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff === null && !error && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
            )}
            {staff !== null && rows.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400">No employees match.</td></tr>
            )}
            {rows.map((s) => (
              <tr key={s.id} className="border-b border-slate-50 last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={s.full_name} />
                    <span className="font-semibold text-[#121B3B]">{s.full_name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">{s.employee_id}</td>
                <td className="px-4 py-3 text-slate-600">{s.email}</td>
                <td className="px-4 py-3 text-slate-600">{s.department}</td>
                <td className="px-4 py-3 text-slate-600">{s.branch}</td>
                <td className="px-4 py-3"><EmploymentBadge status={s.employment_status} /></td>
                <td className="px-4 py-3"><LoginBadge status={s.login_status} /></td>
                <td className="px-4 py-3">
                  <Link href={`/hr/staff/${s.id}`} className="rounded-md border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {staff !== null && (
          <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            Showing {rows.length} of {staff.length}
          </p>
        )}
      </div>
    </HrPageShell>
  );
}
