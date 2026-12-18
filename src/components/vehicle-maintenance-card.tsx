"use client";

import { useEffect, useMemo, useState } from "react";
import { getVehicleMaintenance } from "@/lib/api";
import { downloadCsv } from "@/lib/csv";
import { daysUntil, fmtDate } from "@/lib/staff-helpers";
import { StatusDot, type StatusTone } from "@/components/status-dot";
import type { VehicleMaintenance } from "@/types/workflow";

function status(r: VehicleMaintenance): { label: string; tone: StatusTone } {
  if (r.maintenance_date) return { label: "Done", tone: "green" };
  const d = daysUntil(r.due_date ?? null);
  if (d === null) return { label: "No due date", tone: "slate" };
  if (d < 0) return { label: "Overdue", tone: "red" };
  if (d <= 14) return { label: "Due Soon", tone: "orange" };
  return { label: "Scheduled", tone: "green" };
}

// Super admin view of the maintenance logged on vehicles (by vehicle
// managers), with CSV export. Follows the page's search and status filter.
export function VehicleMaintenanceCard({
  search = "",
  statusFilter = "All",
}: {
  search?: string;
  statusFilter?: string;
}) {
  const [records, setRecords] = useState<VehicleMaintenance[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getVehicleMaintenance()
      .then(setRecords)
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load vehicle maintenance."));
  }, []);

  const q = search.trim().toLowerCase();
  const shown = useMemo(
    () =>
      (records ?? []).filter((r) => {
        const s = status(r).label;
        return (
          (statusFilter === "All" || s === statusFilter) &&
          (!q || `${r.vehicle_name ?? ""} ${r.description}`.toLowerCase().includes(q))
        );
      }),
    [records, q, statusFilter]
  );

  function exportCsv() {
    downloadCsv("vehicle-maintenance.csv", [
      ["Vehicle", "Work", "Due", "Done", "Cost", "Status", "Notes"],
      ...shown.map((r) => [
        r.vehicle_name ?? `Vehicle #${r.vehicle}`,
        r.description,
        r.due_date ?? "",
        r.maintenance_date ?? "",
        r.cost ?? "",
        status(r).label,
        r.notes ?? "",
      ]),
    ]);
  }

  return (
    <div className="mt-6 rounded-xl bg-white p-4 shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-sm font-semibold text-[#121B3B]">
          Vehicle Maintenance
          {records && <span className="ml-2 font-normal text-slate-400">({shown.length})</span>}
        </h2>
        <button
          type="button"
          onClick={exportCsv}
          disabled={shown.length === 0}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Export
        </button>
      </div>
      {error ? (
        <p className="mt-4 text-sm text-red-600">{error}</p>
      ) : records === null ? (
        <p className="mt-4 text-sm text-slate-500">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">No vehicle maintenance records.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-3">Vehicle</th>
                <th className="py-2 pr-3">Work</th>
                <th className="py-2 pr-3">Due</th>
                <th className="py-2 pr-3">Done</th>
                <th className="py-2 pr-3">Cost</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const s = status(r);
                return (
                  <tr key={r.id} className="border-t border-slate-50">
                    <td className="py-2.5 pr-3 font-semibold text-[#121B3B]">{r.vehicle_name ?? `Vehicle #${r.vehicle}`}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{r.description}</td>
                    <td className="py-2.5 pr-3 text-slate-500">{fmtDate(r.due_date ?? null)}</td>
                    <td className="py-2.5 pr-3 text-slate-500">{fmtDate(r.maintenance_date ?? null)}</td>
                    <td className="py-2.5 pr-3 text-slate-500">{r.cost || "—"}</td>
                    <td className="py-2.5"><StatusDot label={s.label} tone={s.tone} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
