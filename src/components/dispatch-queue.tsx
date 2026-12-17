"use client";

import { useEffect, useState } from "react";
import { getDriverRequests } from "@/lib/api";
import { AssignDriverDialog } from "@/components/assign-driver-dialog";
import { requestWindow } from "@/lib/driver-requests";
import type { DriverRequest } from "@/types/workflow";

export function DispatchQueue() {
  const [requests, setRequests] = useState<DriverRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<DriverRequest | null>(null);

  useEffect(() => {
    getDriverRequests()
      .then((all) => setRequests(all.filter((r) => r.status === "approved")))
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load requests."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <h2 className="mt-8 text-lg font-bold text-[#121B3B]">Ready to dispatch ({requests.length})</h2>
      <p className="mt-1 text-sm text-slate-500">
        Approved driver requests. Assign a driver.
      </p>
      {loading && <p className="mt-3 text-sm text-slate-500">Loading…</p>}
      {error && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}
      {!loading && !error && requests.length === 0 && (
        <p className="mt-3 rounded-xl bg-white p-6 text-center text-sm text-slate-400 shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
          No approved requests are waiting.
        </p>
      )}
      <div className="mt-3 space-y-2">
        {requests.map((r) => (
          <div key={r.id} className="rounded-xl bg-white p-4 shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-800">{r.requested_by_name ?? "Staff member"}</p>
                <p className="text-sm text-slate-600">{r.details || "Driver request"}</p>
                <p className="text-xs text-slate-500">{requestWindow(r)}</p>
              </div>
              <button
                type="button"
                onClick={() => setActive(r)}
                className="rounded-lg bg-[#0F172A] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#1e293b]"
              >
                Assign driver
              </button>
            </div>
          </div>
        ))}
      </div>

      {active && (
        <AssignDriverDialog
          request={active}
          onClose={() => setActive(null)}
          onAssigned={() => {
            setRequests((prev) => prev.filter((r) => r.id !== active.id));
            setActive(null);
          }}
        />
      )}
    </>
  );
}
