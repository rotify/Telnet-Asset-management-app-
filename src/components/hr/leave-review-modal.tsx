"use client";

import { useState } from "react";
import { reviewLeave, fmtRange, pretty, type HrLeave } from "@/lib/hr";
import { ErrorNote, LeaveBadge, Modal, inputClasses } from "@/components/hr/hr-ui";

// Review popup: HR approves or rejects a pending leave request.
export function LeaveReviewModal({
  leave,
  onClose,
  onDone,
}: {
  leave: HrLeave;
  onClose: () => void;
  onDone: (updated: HrLeave) => void;
}) {
  const [notes, setNotes] = useState(leave.review_notes ?? "");
  const [busy, setBusy] = useState<"approved" | "rejected" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pending = leave.status === "pending";

  async function decide(status: "approved" | "rejected") {
    setBusy(status);
    setError(null);
    try {
      onDone(await reviewLeave(leave.id, status, notes.trim()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the decision.");
      setBusy(null);
    }
  }

  return (
    <Modal
      title={`${leave.staff_name} — ${pretty(leave.leave_type)} Leave`}
      subtitle={`LV-${String(leave.id).padStart(4, "0")}`}
      onClose={onClose}
    >
      <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs">
        <div>
          <p className="text-slate-500">Requested dates</p>
          <p className="mt-1 font-semibold text-[#121B3B]">
            {fmtRange(leave.start_date, leave.end_date, leave.duration_days)}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Current status</p>
          <div className="mt-1">
            <LeaveBadge status={leave.status} />
          </div>
        </div>
      </div>
      <div className="mt-3">
        <p className="text-xs font-medium text-[#121B3B]">Reason / handover note</p>
        <p className="mt-1 rounded-lg border border-slate-200 p-3 text-sm text-slate-700">
          {leave.reason || "No reason given."}
        </p>
      </div>
      {pending ? (
        <div className="mt-3">
          <label className="text-xs font-medium text-[#121B3B]">Review notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional note for the employee"
            className={`${inputClasses} mt-1`}
          />
        </div>
      ) : (
        leave.review_notes && (
          <p className="mt-3 text-xs text-slate-500">Review notes: {leave.review_notes}</p>
        )
      )}
      {error && (
        <div className="mt-3">
          <ErrorNote message={error} />
        </div>
      )}
      {pending && (
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            disabled={!!busy}
            onClick={() => decide("rejected")}
            className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
          >
            {busy === "rejected" ? "Rejecting…" : "Reject"}
          </button>
          <button
            type="button"
            disabled={!!busy}
            onClick={() => decide("approved")}
            className="rounded-lg bg-telnet-primary px-4 py-2 text-sm font-semibold text-white hover:bg-telnet-primaryHover disabled:opacity-60"
          >
            {busy === "approved" ? "Approving…" : "Approve leave"}
          </button>
        </div>
      )}
    </Modal>
  );
}
