"use client";

import { useEffect, useMemo, useState } from "react";
import {
  cancelOffboarding,
  completeOffboarding,
  createOffboarding,
  fmtDate,
  listOffboarding,
  listStaffProfiles,
  pretty,
  type HrOffboarding,
  type HrStaff,
} from "@/lib/hr";
import { HrPageShell } from "@/components/layout/hr-page-shell";
import { Avatar, ErrorNote, Field, LeaveBadge, Modal, inputClasses } from "@/components/hr/hr-ui";

const EXIT_TYPES = ["resignation", "termination", "retirement", "end_of_contract"];

function RecordModal({
  record,
  onClose,
  onChange,
}: {
  record: HrOffboarding;
  onClose: () => void;
  onChange: (o: HrOffboarding) => void;
}) {
  const open = record.status === "pending";
  const [assets, setAssets] = useState(record.asset_return_confirmed);
  const [interview, setInterview] = useState(record.exit_interview_completed);
  const [docs, setDocs] = useState(record.document_handover_completed);
  const [notes, setNotes] = useState(record.clearance_notes ?? "");
  const [busy, setBusy] = useState<"complete" | "cancel" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: "complete" | "cancel") {
    setBusy(kind);
    setError(null);
    try {
      onChange(
        kind === "complete"
          ? await completeOffboarding(record.id, {
              clearance_notes: notes.trim(),
              asset_return_confirmed: assets,
              exit_interview_completed: interview,
              document_handover_completed: docs,
            })
          : await cancelOffboarding(record.id)
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
      setBusy(null);
    }
  }

  const box = (label: string, v: boolean, set: (b: boolean) => void) => (
    <label className="flex items-center gap-2 text-sm text-slate-700">
      <input type="checkbox" checked={v} disabled={!open} onChange={(e) => set(e.target.checked)} />
      {label}
    </label>
  );

  return (
    <Modal
      title={`${record.staff_name} — ${pretty(record.exit_type)}`}
      subtitle={`Last working date ${fmtDate(record.last_working_date)}`}
      onClose={onClose}
    >
      <div className="flex items-center gap-2 text-xs text-slate-500">
        Status: <LeaveBadge status={record.status} />
      </div>
      {record.reason && <p className="mt-3 rounded-lg border border-slate-200 p-3 text-sm text-slate-700">{record.reason}</p>}
      <div className="mt-3 space-y-2">
        {box("Assets returned", assets, setAssets)}
        {box("Exit interview completed", interview, setInterview)}
        {box("Documents handed over", docs, setDocs)}
      </div>
      <div className="mt-3">
        <label className="text-xs font-medium text-[#121B3B]">Clearance notes</label>
        <textarea rows={2} disabled={!open} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputClasses} mt-1`} />
      </div>
      {open && (
        <p className="mt-3 text-xs text-slate-500">
          Completing marks the employee as exited, unassigns their assets and deactivates their login.
        </p>
      )}
      {error && <div className="mt-3"><ErrorNote message={error} /></div>}
      {open && (
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" disabled={!!busy} onClick={() => run("cancel")} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60">
            {busy === "cancel" ? "Cancelling…" : "Cancel case"}
          </button>
          <button type="button" disabled={!!busy || !(assets && interview && docs)} onClick={() => run("complete")} className="rounded-lg bg-telnet-primary px-4 py-2 text-sm font-semibold text-white hover:bg-telnet-primaryHover disabled:opacity-50">
            {busy === "complete" ? "Completing…" : "Complete offboarding"}
          </button>
        </div>
      )}
    </Modal>
  );
}

function StartModal({
  staff,
  onClose,
  onCreated,
}: {
  staff: HrStaff[];
  onClose: () => void;
  onCreated: (o: HrOffboarding) => void;
}) {
  const [who, setWho] = useState("");
  const [exitType, setExitType] = useState(EXIT_TYPES[0]);
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!who || !date) return setError("Choose an employee and a last working date.");
    setBusy(true);
    setError(null);
    try {
      onCreated(
        await createOffboarding({ staff: Number(who), exit_type: exitType, last_working_date: date, reason: reason.trim() })
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't start offboarding.");
      setBusy(false);
    }
  }

  return (
    <Modal title="Start offboarding" subtitle="Creates a pending offboarding case" onClose={onClose}>
      <div className="space-y-3">
        <Field label="Employee" required>
          <select className={inputClasses} value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">Select employee</option>
            {staff.filter((s) => s.employment_status !== "exited").map((s) => (
              <option key={s.id} value={s.id}>{s.full_name} · {s.employee_id}</option>
            ))}
          </select>
        </Field>
        <Field label="Exit type" required>
          <select className={inputClasses} value={exitType} onChange={(e) => setExitType(e.target.value)}>
            {EXIT_TYPES.map((t) => <option key={t} value={t}>{pretty(t)}</option>)}
          </select>
        </Field>
        <Field label="Last working date" required>
          <input type="date" className={inputClasses} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Reason">
          <textarea rows={2} className={inputClasses} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <ErrorNote message={error} />
        <div className="flex justify-end">
          <button type="button" disabled={busy} onClick={submit} className="rounded-lg bg-telnet-primary px-4 py-2 text-sm font-semibold text-white hover:bg-telnet-primaryHover disabled:opacity-60">
            {busy ? "Saving…" : "Start offboarding"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default function HrOffboardingPage() {
  const [cases, setCases] = useState<HrOffboarding[] | null>(null);
  const [staff, setStaff] = useState<HrStaff[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [viewing, setViewing] = useState<HrOffboarding | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    listOffboarding()
      .then((p) => setCases(p.results))
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load offboarding cases."));
    listStaffProfiles().then((p) => setStaff(p.results)).catch(() => setStaff([]));
  }, []);

  const byId = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (cases ?? [])
      .filter((o) => !q || `${o.staff_name} ${byId.get(o.staff)?.employee_id ?? ""} ${o.exit_type}`.toLowerCase().includes(q))
      .sort((a, b) => a.last_working_date.localeCompare(b.last_working_date));
  }, [cases, search, byId]);

  function replace(o: HrOffboarding) {
    setCases((list) => (list ?? []).map((x) => (x.id === o.id ? o : x)));
    setViewing(null);
  }

  return (
    <HrPageShell
      title="Offboarding"
      description="Track upcoming staff departures and asset clearance status. Portal login revocation is handled by IT Security."
      crumbs={[{ label: "HR Management" }, { label: "Offboarding" }]}
      search={search}
      onSearchChange={setSearch}
      actions={
        <button type="button" onClick={() => setStarting(true)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Start offboarding
        </button>
      }
    >
      <div className="mt-4"><ErrorNote message={error} /></div>

      <div className="mt-4 rounded-xl bg-white shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
        {cases === null && !error && <p className="p-5 text-sm text-slate-500">Loading…</p>}
        {cases !== null && rows.length === 0 && <p className="p-5 text-sm text-slate-400">No offboarding cases.</p>}
        <ul className="divide-y divide-slate-100">
          {rows.map((o) => {
            const s = byId.get(o.staff);
            return (
              <li key={o.id} className="grid grid-cols-1 items-center gap-3 px-5 py-4 sm:grid-cols-[2fr_1fr_1fr_auto_auto]">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={o.staff_name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#121B3B]">{o.staff_name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {[s?.employee_id, s?.department, s?.branch].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Last working date</p>
                  <p className="text-sm font-semibold text-[#121B3B]">{fmtDate(o.last_working_date)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Exit type</p>
                  <p className="text-sm text-[#121B3B]">{pretty(o.exit_type)}</p>
                </div>
                <LeaveBadge status={o.status} />
                <button type="button" onClick={() => setViewing(o)} className="justify-self-start rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:justify-self-end">
                  View record
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {viewing && <RecordModal record={viewing} onClose={() => setViewing(null)} onChange={replace} />}
      {starting && (
        <StartModal
          staff={staff}
          onClose={() => setStarting(false)}
          onCreated={(o) => {
            setCases((list) => [o, ...(list ?? [])]);
            setStarting(false);
          }}
        />
      )}
    </HrPageShell>
  );
}
