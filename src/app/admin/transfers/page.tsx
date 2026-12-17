"use client";

import { useEffect, useMemo, useState } from "react";
import {
  createEquipmentTransfer,
  getEquipment,
  getEquipmentTransfers,
  getStaff,
} from "@/lib/api";
import type { Staff } from "@/types/staff";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { DataList, EmptyNote } from "@/components/data-list";
import { ViewToggleButton } from "@/components/view-toggle";
import type { Equipment } from "@/types/asset";
import type { EquipmentTransfer } from "@/types/workflow";

const toWho = (t: { transferred_to?: string | null; destination?: string | null }) =>
  t.transferred_to || t.destination || "";
const deptOf = (t: { transferred_to_department?: string | null; department?: string | null }) =>
  t.transferred_to_department || t.department || "";

const EMPTY = { equipment: "", destination: "", department: "", reason: "" };

export default function TransfersPage() {
  const [transfers, setTransfers] = useState<EquipmentTransfer[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [people, setPeople] = useState<Staff[]>([]);
  const [personId, setPersonId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [equipmentFilter, setEquipmentFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "card">("table");

  useEffect(() => {
    Promise.all([
      getEquipmentTransfers(),
      getEquipment().catch(() => [] as Equipment[]),
      getStaff().catch(() => [] as Staff[]),
    ])
      .then(([t, e, s]) => {
        setTransfers(t);
        setEquipment(e);
        setPeople(s.filter((p) => p.is_active));
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Couldn't load transfers.")
      )
      .finally(() => setIsLoading(false));
  }, []);

  const nameById = useMemo(
    () => new Map(equipment.map((e) => [e.id, e.name])),
    [equipment]
  );
  const label = (t: EquipmentTransfer) =>
    t.equipment_name || nameById.get(t.equipment) || `Equipment #${t.equipment}`;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transfers.filter((t) => {
      if (equipmentFilter !== "All" && String(t.equipment) !== equipmentFilter)
        return false;
      return (
        !q ||
        `${label(t)} ${toWho(t)} ${deptOf(t)} ${t.reason ?? ""}`
          .toLowerCase()
          .includes(q)
      );
    });
  }, [transfers, search, equipmentFilter, nameById]);

  async function handleCreate() {
    setFormError(null);
    if (!form.equipment || !form.destination.trim()) {
      setFormError("Equipment and who it is transferred to are required.");
      return;
    }
    if (
      !window.confirm(
        "Transfer this equipment? This also updates its assigned user."
      )
    )
      return;
    setIsSaving(true);
    try {
      const created = await createEquipmentTransfer({
        equipment: Number(form.equipment),
        transferred_to: form.destination.trim(),
        transferred_to_department: form.department.trim() || undefined,
        reason: form.reason.trim() || undefined,
      });
      setTransfers((prev) => [created, ...prev]);
      setForm(EMPTY);
      setPersonId("");
      setShowForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Couldn't transfer.");
    } finally {
      setIsSaving(false);
    }
  }

  const input =
    "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-telnet-primary focus:outline-none";

  return (
    <AdminPageShell
      title="Equipment Transfers"
      description="Move equipment to a new location or department and keep the history."
      search={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search transfers…"
      actions={
        <div className="flex items-center gap-2">
          <ViewToggleButton
            viewMode={viewMode}
            onToggle={() => setViewMode((m) => (m === "table" ? "card" : "table"))}
          />
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e293b]"
          >
            {showForm ? "Cancel" : "+ New Transfer"}
          </button>
        </div>
      }
    >
      {showForm && (
        <div className="mt-4 rounded-xl bg-white p-4 shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              className={input}
              value={form.equipment}
              onChange={(e) => setForm((f) => ({ ...f, equipment: e.target.value }))}
            >
              <option value="">Select equipment…</option>
              {equipment.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
            <select
              className={input}
              value={personId}
              onChange={(e) => {
                const p = people.find((x) => String(x.id) === e.target.value);
                setPersonId(e.target.value);
                setForm((f) => ({
                  ...f,
                  destination: p ? `${p.first_name} ${p.last_name}`.trim() : "",
                  department: p?.department ?? f.department,
                }));
              }}
            >
              <option value="">Transfer to…</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {`${p.first_name} ${p.last_name}`.trim()} · {p.staff_id}
                </option>
              ))}
            </select>
            <input
              className={input}
              placeholder="Department"
              value={form.department}
              onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
            />
            <textarea
              className={`${input} sm:col-span-3`}
              placeholder="Reason"
              rows={2}
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
            />
          </div>
          {formError && <p className="mt-2 text-sm text-red-600">{formError}</p>}
          <button
            type="button"
            disabled={isSaving}
            onClick={handleCreate}
            className="mt-3 rounded-lg bg-telnet-primary px-4 py-2 text-sm font-semibold text-white hover:bg-telnet-primaryHover disabled:opacity-60"
          >
            {isSaving ? "Transferring…" : "Submit transfer"}
          </button>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <select className={input} value={equipmentFilter} onChange={(e) => setEquipmentFilter(e.target.value)}>
          <option value="All">Equipment: All</option>
          {equipment.map((e) => (
            <option key={e.id} value={String(e.id)}>
              {e.name}
            </option>
          ))}
        </select>
        {(equipmentFilter !== "All" || search) && (
          <button
            type="button"
            onClick={() => {
              setEquipmentFilter("All");
              setSearch("");
            }}
            className="text-sm font-semibold text-telnet-primary hover:underline"
          >
            Clear filter
          </button>
        )}
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {isLoading && <p className="mt-6 text-sm text-slate-500">Loading transfers…</p>}
      {!isLoading && !error && filtered.length === 0 && (
        <EmptyNote>No transfers found.</EmptyNote>
      )}

      {filtered.length > 0 && (
        <DataList
          rows={filtered}
          rowKey={(t) => t.id}
          viewMode={viewMode}
          columns={[
            { header: "Equipment", cell: (t) => <span className="font-semibold text-slate-800">{label(t)}</span> },
            { header: "Transferred to", cell: (t) => toWho(t) || "—" },
            { header: "Department", cell: (t) => deptOf(t) || "—" },
            { header: "Reason", cell: (t) => t.reason || "—" },
            { header: "Date", cell: (t) => (t.created_at ? new Date(t.created_at).toLocaleDateString("en-GB") : "—") },
          ]}
          renderCard={(t) => (
            <>
              <p className="font-semibold text-slate-800">{label(t)}</p>
              <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs">
                <div>
                  <p className="text-slate-400">Transferred to</p>
                  <p className="text-slate-700">{toWho(t) || "—"}</p>
                </div>
                <div>
                  <p className="text-slate-400">Department</p>
                  <p className="text-slate-700">{deptOf(t) || "—"}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-400">Reason</p>
                  <p className="text-slate-700">{t.reason || "—"}</p>
                </div>
              </div>
            </>
          )}
        />
      )}
    </AdminPageShell>
  );
}
