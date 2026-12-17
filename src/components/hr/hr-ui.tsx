"use client";

import { useEffect } from "react";
import { StatusDot, type StatusTone } from "@/components/status-dot";
import { initials, pretty } from "@/lib/hr";

export function Avatar({ name }: { name: string }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8F2FF] text-xs font-bold text-telnet-primary">
      {initials(name)}
    </span>
  );
}

const EMPLOYMENT_TONE: Record<string, StatusTone> = {
  active: "green",
  on_leave: "orange",
  notice_period: "orange",
  exited: "slate",
};
export function EmploymentBadge({ status }: { status: string }) {
  return <StatusDot label={pretty(status) || "—"} tone={EMPLOYMENT_TONE[status] ?? "slate"} />;
}

const LOGIN_TONE: Record<string, StatusTone> = {
  active: "green",
  pending: "orange",
  revoked: "red",
};
export function LoginBadge({ status }: { status: string }) {
  return <StatusDot label={pretty(status) || "—"} tone={LOGIN_TONE[status] ?? "slate"} />;
}

const LEAVE_TONE: Record<string, StatusTone> = {
  pending: "orange",
  approved: "green",
  rejected: "red",
  cancelled: "slate",
  completed: "green",
};
export function LeaveBadge({ status }: { status: string }) {
  return <StatusDot label={pretty(status)} tone={LEAVE_TONE[status] ?? "slate"} />;
}

export function Card({
  title,
  action,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl bg-white shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#121B3B]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#121B3B]">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-md px-2 text-lg leading-none text-slate-400 hover:bg-slate-100"
          >
            ×
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export const inputClasses =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-telnet-primary focus:outline-none disabled:bg-slate-50 disabled:text-slate-500";

export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-[#121B3B]">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      {message}
    </p>
  );
}

export function StatTile({
  label,
  value,
  note,
}: {
  label: string;
  value: React.ReactNode;
  note: string;
}) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-[#121B3B]">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </div>
  );
}
