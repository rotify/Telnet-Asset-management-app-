"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getStaffProfile, type HrStaff } from "@/lib/hr";
import { HrPageShell } from "@/components/layout/hr-page-shell";
import { EmployeeForm } from "@/components/hr/employee-form";
import { ErrorNote, LoginBadge } from "@/components/hr/hr-ui";

export default function HrEditEmployeePage() {
  const params = useParams<{ id: string }>();
  const [staff, setStaff] = useState<HrStaff | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getStaffProfile(Number(params.id))
      .then(setStaff)
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load the employee."));
  }, [params.id]);

  return (
    <HrPageShell
      title={staff ? `Edit employee — ${staff.full_name}` : "Edit employee"}
      description="Update employee personal, employment, reporting structure, and emergency contact details."
      crumbs={[{ label: "Employees", href: "/hr/staff" }, { label: "Edit employee" }]}
      hideAddEmployee
      actions={
        staff && (
          <span className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs text-slate-500">
            Login status: <LoginBadge status={staff.login_status} />
          </span>
        )
      }
    >
      <div className="mt-4"><ErrorNote message={error} /></div>
      {staff ? <EmployeeForm existing={staff} /> : !error && <p className="mt-6 text-sm text-slate-500">Loading…</p>}
    </HrPageShell>
  );
}
