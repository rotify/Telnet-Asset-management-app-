"use client";

import { useEffect, useState } from "react";
import {
  assignLogin,
  listStaffProfiles,
  revokeLogin,
  pretty,
  type HrStaff,
} from "@/lib/hr";
import { LoginBadge } from "@/components/hr/hr-ui";

const FILTERS = ["pending", "active", "revoked", "all"] as const;

// Super admin: gives employees created by HR a login (the backend emails a
// temporary password) or revokes it without deleting the profile.
export function LoginAccessSection() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("pending");
  const [rows, setRows] = useState<HrStaff[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    setRows(null);
    setError(null);
    listStaffProfiles({ login_status: filter === "all" ? undefined : filter })
      .then((p) => setRows(p.results))
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load staff profiles."));
  }, [filter]);

  async function act(s: HrStaff, kind: "assign" | "revoke") {
    const ok = window.confirm(
      kind === "assign"
        ? s.login_status === "active"
          ? `Reset ${s.full_name}'s password? New temporary credentials are emailed to ${s.email}.`
          : `Assign a login to ${s.full_name}? Temporary credentials are emailed to ${s.email}.`
        : `Revoke ${s.full_name}'s login? Their profile is kept.`
    );
    if (!ok) return;
    setBusyId(s.id);
    setError(null);
    setNote(null);
    try {
      const updated = await (kind === "assign" ? assignLogin(s.id) : revokeLogin(s.id));
      setRows((list) =>
        (list ?? [])
          .map((x) => (x.id === s.id ? { ...x, ...updated } : x))
          .filter((x) => filter === "all" || x.login_status === filter)
      );
      setNote(
        kind === "revoke"
          ? `Login revoked for ${s.full_name}.`
          : s.login_status === "active"
          ? `New temporary password emailed to ${s.full_name}.`
          : `Login assigned to ${s.full_name}.`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-[#121B3B]">Login Access</h2>
      <p className="mt-1 text-sm text-slate-500">
        Employee profiles added by HR have no login until a Super Admin assigns one.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              filter === f
                ? "bg-telnet-primary text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {pretty(f)}
          </button>
        ))}
      </div>
      {error && <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {note && <p className="mt-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{note}</p>}
      <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Employee ID</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Login status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows === null && !error && <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-500">Loading…</td></tr>}
            {rows !== null && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">No profiles.</td></tr>}
            {(rows ?? []).map((s) => (
              <tr key={s.id} className="border-b border-slate-50 last:border-0">
                <td className="px-4 py-3 font-semibold text-[#121B3B]">{s.full_name}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{s.employee_id}</td>
                <td className="px-4 py-3 text-slate-600">{s.email}</td>
                <td className="px-4 py-3"><LoginBadge status={s.login_status} /></td>
                <td className="px-4 py-3 text-right">
                  {s.login_status === "active" ? (
                    <div className="flex justify-end gap-2">
                      <button type="button" disabled={busyId === s.id} onClick={() => act(s, "assign")} className="rounded-md border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                        Reset password
                      </button>
                      <button type="button" disabled={busyId === s.id} onClick={() => act(s, "revoke")} className="rounded-md border border-red-200 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60">
                        Revoke login
                      </button>
                    </div>
                  ) : (
                    <button type="button" disabled={busyId === s.id} onClick={() => act(s, "assign")} className="rounded-md bg-telnet-primary px-3 py-1 text-xs font-semibold text-white hover:bg-telnet-primaryHover disabled:opacity-60">
                      {s.login_status === "revoked" ? "Reassign login" : "Assign login"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
