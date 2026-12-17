"use client";

import { useEffect, useMemo, useState } from "react";
import { getDriverRequests, reviewDriverRequest } from "@/lib/api";
import { AssignDriverDialog } from "@/components/assign-driver-dialog";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { StatusDot } from "@/components/status-dot";
import { DataList } from "@/components/data-list";
import { MenuItem, ThreeDotMenu } from "@/components/three-dot-menu";
import { ViewToggleButton } from "@/components/view-toggle";
import { DR_TONE, drLabel, fmtWhen, requestWindow } from "@/lib/driver-requests";
import type { DriverRequest } from "@/types/workflow";

const STATUSES = ["All", "requested", "approved", "assigned", "rejected"];

export default function DriverRequestsPage() {
  const [requests, setRequests] = useState<DriverRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState<"table" | "card">("table");

  const [assigning, setAssigning] = useState<DriverRequest | null>(null);

  useEffect(() => {
    getDriverRequests()
      .then(setRequests)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Couldn't load requests.")
      )
      .finally(() => setIsLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== "All" && r.status !== statusFilter) return false;
      return (
        !q ||
        `${r.details ?? ""} ${r.requested_by_name ?? ""} ${r.status} ${r.assigned_driver_name ?? ""}`
          .toLowerCase()
          .includes(q)
      );
    });
  }, [requests, search, statusFilter]);

  function patch(updated: DriverRequest) {
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)));
  }

  async function review(r: DriverRequest, action: "approve" | "reject") {
    let note: string | undefined;
    if (action === "reject") {
      const reason = window.prompt("Reason for rejecting (shown to the requester):");
      if (reason === null) return;
      note = reason.trim() || undefined;
    } else if (!window.confirm("Approve this driver request?")) {
      return;
    }
    setError(null);
    try {
      patch(await reviewDriverRequest(r.id, action, note));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update the request.");
    }
  }

  function openAssign(r: DriverRequest) {
    setAssigning(r);
  }

  function actions(r: DriverRequest) {
    const canReview = r.status === "requested";
    const canAssign = r.status === "approved";
    if (!canReview && !canAssign) return <span className="text-xs text-slate-400">—</span>;
    return (
      <ThreeDotMenu>
        {(close) => (
          <div>
            {canReview && (
              <>
                <MenuItem onClick={() => { close(); review(r, "approve"); }}>Approve</MenuItem>
                <MenuItem tone="danger" onClick={() => { close(); review(r, "reject"); }}>
                  Reject
                </MenuItem>
              </>
            )}
            {canAssign && (
              <MenuItem onClick={() => { close(); openAssign(r); }}>Assign driver</MenuItem>
            )}
          </div>
        )}
      </ThreeDotMenu>
    );
  }

  
  return (
    <AdminPageShell
      title="Driver Requests"
      description="Requests for a driver: review, approve, then assign a driver."
      search={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search requests…"
      actions={
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-telnet-primary focus:outline-none"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                Status: {s === "All" ? "All" : drLabel(s)}
              </option>
            ))}
          </select>
          <ViewToggleButton
            viewMode={viewMode}
            onToggle={() => setViewMode((m) => (m === "table" ? "card" : "table"))}
          />
        </div>
      }
    >
      {isLoading && <p className="mt-6 text-sm text-slate-500">Loading requests…</p>}
      {error && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {!isLoading && !error && filtered.length === 0 && (
        <p className="mt-6 rounded-xl bg-white p-6 text-center text-sm text-slate-400 shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
          No driver requests.
        </p>
      )}
      {filtered.length > 0 && (
        <DataList
          rows={filtered}
          rowKey={(r) => r.id}
          viewMode={viewMode}
          columns={[
            {
              header: "Requested by",
              cell: (r) => (
                <div>
                  <p className="font-semibold text-slate-800">{r.requested_by_name ?? "—"}</p>
                  <p className="text-xs text-slate-400">{fmtWhen(r.created_at)}</p>
                </div>
              ),
            },
            { header: "Details", cell: (r) => <span className="text-slate-600">{r.details || "—"}</span> },
            { header: "When", cell: (r) => <span className="text-slate-500">{requestWindow(r)}</span> },
            {
              header: "Status",
              cell: (r) => <StatusDot label={drLabel(r.status)} tone={DR_TONE[r.status] ?? "slate"} />,
            },
            {
              header: "Approval",
              cell: (r) => (
                <span className="text-xs text-slate-500">
                  {r.status === "rejected"
                    ? r.rejection_note || "Rejected"
                    : r.approved_at
                    ? `Approved ${fmtWhen(r.approved_at)}${r.requires_superadmin_approval ? " (admin)" : ""}`
                    : r.requires_superadmin_approval
                    ? "Needs admin approval"
                    : "Awaiting manager"}
                </span>
              ),
            },
            {
              header: "Assigned",
              cell: (r) => <span className="text-slate-500">{r.assigned_driver_name ?? "—"}</span>,
            },
            { header: "Actions", cell: (r) => actions(r) },
          ]}
          renderCard={(r) => (
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800">{r.requested_by_name ?? "—"}</p>
                  <p className="text-xs text-slate-500">{requestWindow(r)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <StatusDot label={drLabel(r.status)} tone={DR_TONE[r.status] ?? "slate"} />
                  {actions(r)}
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-600">{r.details || "—"}</p>
            </div>
          )}
        />
      )}

      {assigning && (
        <AssignDriverDialog
          request={assigning}
          onClose={() => setAssigning(null)}
          onAssigned={(u) => {
            patch(u);
            setAssigning(null);
          }}
        />
      )}
    </AdminPageShell>
  );
}
