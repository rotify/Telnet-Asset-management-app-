"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createStaffProfile,
  listStaffProfiles,
  updateStaffProfile,
  type HrStaff,
  type StaffProfileInput,
} from "@/lib/hr";
import { ErrorNote, Field, inputClasses } from "@/components/hr/hr-ui";

const DEPARTMENTS = ["ABS", "ITECO", "SOFTWORKS", "HR", "MANAGEMENT"];
const BRANCHES = [
  { value: "LAGOS", label: "Lagos" },
  { value: "ABUJA", label: "Abuja" },
  { value: "PORT_HARCOURT", label: "Port Harcourt" },
];
const EMPLOYMENT_TYPES = [
  { value: "staff", label: "Full-time" },
  { value: "contractor", label: "Contractor" },
  { value: "intern", label: "Intern" },
];
const EMPLOYMENT_STATUSES = [
  { value: "active", label: "Active" },
  { value: "on_leave", label: "On Leave" },
];

interface FormState {
  full_name: string;
  employee_id: string;
  email: string;
  phone_number: string;
  date_of_birth: string;
  home_address: string;
  department: string;
  job_title: string;
  employment_type: string;
  date_joined: string;
  branch: string;
  employment_status: string;
  reporting_manager: string;
  supervisor: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
}

const EMPTY: FormState = {
  full_name: "", employee_id: "", email: "", phone_number: "", date_of_birth: "",
  home_address: "", department: "", job_title: "", employment_type: "staff",
  date_joined: "", branch: "", employment_status: "active", reporting_manager: "",
  supervisor: "", emergency_contact_name: "", emergency_contact_phone: "",
};

function fromStaff(s: HrStaff): FormState {
  return {
    full_name: s.full_name ?? "",
    employee_id: s.employee_id ?? "",
    email: s.email ?? "",
    phone_number: s.phone_number ?? "",
    date_of_birth: s.date_of_birth ?? "",
    home_address: s.home_address ?? "",
    department: s.department ?? "",
    job_title: s.job_title ?? "",
    employment_type: s.employment_type ?? "staff",
    date_joined: s.date_joined ?? "",
    branch: s.branch ?? "",
    employment_status: s.employment_status ?? "active",
    reporting_manager: s.reporting_manager ? String(s.reporting_manager) : "",
    supervisor: s.supervisor ? String(s.supervisor) : "",
    emergency_contact_name: s.emergency_contact_name ?? "",
    emergency_contact_phone: s.emergency_contact_phone ?? "",
  };
}

function Section({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl bg-white p-5 shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
      <h2 className="text-sm font-semibold text-[#121B3B]">{title}</h2>
      <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

// Shared by Add Employee and Edit Employee. HR only saves the profile; the
// backend ignores login fields, which a super admin controls.
export function EmployeeForm({ existing }: { existing?: HrStaff }) {
  const router = useRouter();
  const editing = !!existing;
  const [form, setForm] = useState<FormState>(existing ? fromStaff(existing) : EMPTY);
  const [people, setPeople] = useState<HrStaff[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existing) setForm(fromStaff(existing));
  }, [existing]);

  useEffect(() => {
    listStaffProfiles().then((p) => setPeople(p.results)).catch(() => setPeople([]));
  }, []);

  const set = (k: keyof FormState) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const bind = (k: keyof FormState) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      set(k)(e.target.value),
  });

  const departments = useMemo(
    () => Array.from(new Set([...DEPARTMENTS, ...people.map((p) => p.department).filter(Boolean), form.department].filter(Boolean))),
    [people, form.department]
  );
  const branches = BRANCHES.some((b) => b.value === form.branch) || !form.branch
    ? BRANCHES
    : [...BRANCHES, { value: form.branch, label: form.branch }];
  const types = EMPLOYMENT_TYPES.some((t) => t.value === form.employment_type)
    ? EMPLOYMENT_TYPES
    : [...EMPLOYMENT_TYPES, { value: form.employment_type, label: form.employment_type }];
  const statuses = EMPLOYMENT_STATUSES.some((t) => t.value === form.employment_status)
    ? EMPLOYMENT_STATUSES
    : [...EMPLOYMENT_STATUSES, { value: form.employment_status, label: form.employment_status.replace(/_/g, " ") }];
  const others = people.filter((p) => p.id !== existing?.id);

  async function save() {
    setError(null);
    const missing: string[] = [];
    const need: [keyof FormState, string][] = [
      ["full_name", "Full name"], ["employee_id", "Employee ID"], ["email", "Email"],
      ["phone_number", "Phone number"], ["date_of_birth", "Date of birth"],
      ["home_address", "Home address"], ["department", "Department"], ["job_title", "Job title"],
      ["date_joined", "Date joined"], ["branch", "Region"], ["reporting_manager", "Reporting manager"],
      ["supervisor", "Supervisor"], ["emergency_contact_name", "Emergency contact name"],
      ["emergency_contact_phone", "Emergency contact phone"],
    ];
    for (const [k, label] of need) if (!form[k].trim()) missing.push(label);
    if (missing.length) return setError(`Required: ${missing.join(", ")}.`);
    if (!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(form.date_of_birth.trim()))
      return setError("Date of birth must be month and day only, as MM-DD (e.g. 04-18).");

    const body: StaffProfileInput = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      phone_number: form.phone_number.trim(),
      date_of_birth: form.date_of_birth.trim(),
      home_address: form.home_address.trim(),
      department: form.department,
      job_title: form.job_title.trim(),
      employment_type: form.employment_type,
      date_joined: form.date_joined,
      employment_status: form.employment_status,
      branch: form.branch.trim(),
      reporting_manager: Number(form.reporting_manager),
      supervisor: Number(form.supervisor),
      emergency_contact_name: form.emergency_contact_name.trim(),
      emergency_contact_phone: form.emergency_contact_phone.trim(),
    };
    setSaving(true);
    try {
      if (existing) await updateStaffProfile(existing.id, body);
      else await createStaffProfile({ ...body, employee_id: form.employee_id.trim() });
      router.push("/hr/staff");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the employee.");
      setSaving(false);
    }
  }

  const personOption = (p: HrStaff) => (
    <option key={p.id} value={p.id}>
      {p.full_name} · {p.employee_id}{p.job_title ? ` · ${p.job_title}` : ""}
    </option>
  );

  return (
    <div className="mt-6 space-y-4">
      <p className="rounded-lg border border-[#BFE3F8] bg-[#F0FAFF] px-4 py-3 text-xs text-slate-600">
        Login status is read-only for HR and managed by Super Admin. Saving here
        only updates the employee profile{editing ? "; Employee ID can't be changed after creation." : "; no login is created."}
      </p>

      <Section title="Personal Details" subtitle="Identity, contact information, and birthday (month & day only)">
        <Field label="Full name" required><input className={inputClasses} placeholder="e.g. Ada Okafor" {...bind("full_name")} /></Field>
        <Field label="Employee ID" required hint={editing ? "Employee ID is permanent and cannot be modified." : undefined}>
          <input className={inputClasses} placeholder="e.g. TEL-EMP-190" disabled={editing} {...bind("employee_id")} />
        </Field>
        <Field label="Email" required><input type="email" className={inputClasses} {...bind("email")} /></Field>
        <Field label="Phone number" required><input className={inputClasses} placeholder="+234…" {...bind("phone_number")} /></Field>
        <Field label="Date of birth (MM-DD)" required hint="Month and day only — year is not collected.">
          <input className={inputClasses} placeholder="04-18" maxLength={5} {...bind("date_of_birth")} />
        </Field>
        <Field label="Home address" required><input className={inputClasses} {...bind("home_address")} /></Field>
      </Section>

      <Section title="Employment Details" subtitle="Role assignment, contract classification, and branch placement">
        <Field label="Department" required>
          <select className={inputClasses} {...bind("department")}>
            <option value="">Select department</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Job title" required><input className={inputClasses} {...bind("job_title")} /></Field>
        <Field label="Employment type" required>
          <select className={inputClasses} {...bind("employment_type")}>
            {types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Date joined" required><input type="date" className={inputClasses} {...bind("date_joined")} /></Field>
        <Field label="Region" required>
          <select className={inputClasses} {...bind("branch")}>
            <option value="">Select region</option>
            {branches.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </select>
        </Field>
        <Field label="Employment status">
          <select className={inputClasses} {...bind("employment_status")}>
            {statuses.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
      </Section>

      <Section title="Reporting Structure" subtitle="Assign line reporting manager and direct supervisor">
        <Field label="Reporting manager" required>
          <select className={inputClasses} {...bind("reporting_manager")}>
            <option value="">Select reporting manager</option>
            {others.map(personOption)}
          </select>
        </Field>
        <Field label="Supervisor" required>
          <select className={inputClasses} {...bind("supervisor")}>
            <option value="">Select supervisor</option>
            {others.map(personOption)}
          </select>
        </Field>
      </Section>

      <Section title="Emergency Contact" subtitle="Next-of-kin or emergency contact reachable during work hours">
        <Field label="Contact name" required><input className={inputClasses} {...bind("emergency_contact_name")} /></Field>
        <Field label="Contact phone" required><input className={inputClasses} {...bind("emergency_contact_phone")} /></Field>
      </Section>

      <ErrorNote message={error} />

      <div className="flex items-center justify-between rounded-xl bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
        <p className="text-xs text-slate-500">Changes update the employee HR record immediately.</p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => router.push("/hr/staff")} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            Cancel
          </button>
          <button type="button" onClick={save} disabled={saving} className="rounded-lg bg-telnet-primary px-4 py-2 text-sm font-semibold text-white hover:bg-telnet-primaryHover disabled:opacity-60">
            {saving ? "Saving…" : editing ? "Save changes" : "Add employee"}
          </button>
        </div>
      </div>
    </div>
  );
}
