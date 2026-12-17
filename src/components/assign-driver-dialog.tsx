"use client";

import { useEffect, useMemo, useState } from "react";
import { assignDriverRequest, getAvailableVehicles, getStaff } from "@/lib/api";
import { isDriverStaff, useDriverRoster } from "@/lib/drivers";
import { requestWindow } from "@/lib/driver-requests";
import type { Staff } from "@/types/staff";
import type { AvailableVehicle, DriverRequest } from "@/types/workflow";

const field =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-telnet-primary focus:outline-none";

// Dispatch an approved driver request: pick a driver (drivers only) and a
// vehicle that is free for the request's time window.
export function AssignDriverDialog({
  request,
  onClose,
  onAssigned,
}: {
  request: DriverRequest;
  onClose: () => void;
  onAssigned: (updated: DriverRequest) => void;
}) {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [vehicles, setVehicles] = useState<AvailableVehicle[] | null>(null);
  const [driver, setDriver] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const roster = useDriverRoster();

  useEffect(() => {
    getStaff()
      .then((s) => setStaff(s.filter((x) => x.is_active)))
      .catch(() => setStaff([]));
    getAvailableVehicles({
      requested_start: request.requested_start,
      requested_end: request.requested_end,
    })
      .then(setVehicles)
      .catch(() => setVehicles([]));
  }, [request]);

  const drivers = useMemo(
    () =>
      roster.ids ? staff.filter((s) => isDriverStaff(s, roster.ids!)) : roster.unavailable ? staff : [],
    [staff, roster]
  );

  async function confirm() {
    if (!driver) return setError("Choose a driver.");
    if (!vehicle) return setError("Choose a vehicle.");
    setSaving(true);
    setError(null);
    try {
      onAssigned(
        await assignDriverRequest(request.id, {
          assigned_driver: Number(driver),
          assigned_vehicle: Number(vehicle),
          notes: notes.trim() || undefined,
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't assign.");
      setSaving(false);
    }
  }

  const vehicleLabel = (v: AvailableVehicle) =>
    [v.name || `${v.make ?? ""} ${v.model ?? ""}`.trim(), v.license_plate && `(${v.license_plate})`]
      .filter(Boolean)
      .join(" ") || `Vehicle #${v.id}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-bold text-[#121B3B]">Assign driver</h3>
        <p className="mt-1 text-sm text-slate-500">
          {request.requested_by_name}: {requestWindow(request)}
        </p>
        <div className="mt-4 space-y-3">
          <select value={driver} onChange={(e) => setDriver(e.target.value)} className={field}>
            <option value="">
              {roster.ids === null && !roster.unavailable
                ? "Loading drivers…"
                : drivers.length
                ? "Select a driver"
                : "No drivers found"}
            </option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.first_name} {d.last_name} ({d.staff_id})
              </option>
            ))}
          </select>
          {roster.unavailable && (
            <p className="text-xs text-amber-600">
              Your role can&apos;t read login roles, so all active staff are listed. Pick a driver.
            </p>
          )}
          <select value={vehicle} onChange={(e) => setVehicle(e.target.value)} className={field}>
            <option value="">
              {vehicles === null ? "Loading vehicles…" : vehicles.length ? "Select a vehicle" : "No vehicles available"}
            </option>
            {(vehicles ?? []).map((v) => (
              <option key={v.id} value={v.id}>
                {vehicleLabel(v)}
              </option>
            ))}
          </select>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (optional)"
            className={field}
          />
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={saving}
            className="rounded-lg bg-telnet-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Assigning…" : "Assign"}
          </button>
        </div>
      </div>
    </div>
  );
}
