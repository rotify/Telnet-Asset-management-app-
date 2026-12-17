"use client";

import { HrPageShell } from "@/components/layout/hr-page-shell";
import { EmployeeForm } from "@/components/hr/employee-form";

export default function HrAddEmployeePage() {
  return (
    <HrPageShell
      title="Add employee"
      description="Create the employee profile. Portal login is assigned separately by Super Admin."
      crumbs={[{ label: "Employees", href: "/hr/staff" }, { label: "Add employee" }]}
      hideAddEmployee
    >
      <EmployeeForm />
    </HrPageShell>
  );
}
