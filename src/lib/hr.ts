import { authedFetch, authedMutate } from "@/lib/api";

// HR role helpers + calls for the HR endpoints (leave, offboarding, staff
// profiles). Everything goes through the generic /api/remote proxy.

export function isHrRole(role: string | null | undefined): boolean {
  return !!role && /^hr/i.test(role);
}

export interface Page<T> {
  count: number;
  results: T[];
  next?: string | null;
  previous?: string | null;
}

function asPage<T>(data: unknown): Page<T> {
  if (Array.isArray(data)) return { count: data.length, results: data as T[] };
  const d = (data ?? {}) as Partial<Page<T>>;
  return { count: d.count ?? d.results?.length ?? 0, results: d.results ?? [] };
}

// ---------- Staff profiles ----------

export interface HrStaff {
  id: number;
  user: number | null;
  email: string;
  branch: string;
  staff_id: string;
  employee_id: string;
  full_name: string;
  first_name?: string;
  last_name?: string;
  is_active: boolean;
  job_title: string;
  department: string;
  supervisor: number | null;
  reporting_manager: number | null;
  login_status: string; // pending | active | revoked
  employment_type: string;
  employment_status: string; // active | on_leave | notice_period | exited
  date_joined?: string;
  date_of_birth?: string; // MM-DD
  phone_number?: string;
  home_address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}

export function listStaffProfiles(params?: {
  login_status?: string;
  page_size?: number;
}): Promise<Page<HrStaff>> {
  const q = new URLSearchParams();
  if (params?.login_status) q.set("login_status", params.login_status);
  q.set("page_size", String(params?.page_size ?? 200));
  return authedFetch<unknown>(`/api/remote/v1/admin/staff?${q}`).then((d) =>
    asPage<HrStaff>(d)
  );
}

export function getStaffProfile(id: number): Promise<HrStaff> {
  return authedFetch<HrStaff>(`/api/remote/v1/admin/staff/${id}`);
}

export interface StaffProfileInput {
  employee_id?: string;
  full_name?: string;
  email?: string;
  phone_number?: string;
  date_of_birth?: string; // MM-DD
  home_address?: string;
  department?: string;
  job_title?: string;
  employment_type?: string;
  date_joined?: string;
  employment_status?: string;
  branch?: string;
  reporting_manager?: number | null;
  supervisor?: number | null;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}

// HR creates the profile only; the backend leaves login_status "pending"
// until a super admin assigns a login.
export function createStaffProfile(body: StaffProfileInput): Promise<HrStaff> {
  return authedMutate<HrStaff>("/api/remote/v1/admin/staff", "POST", body);
}

// Login/account fields are ignored by the backend on this call.
export function updateStaffProfile(
  id: number,
  body: StaffProfileInput
): Promise<HrStaff> {
  return authedMutate<HrStaff>(`/api/remote/v1/admin/staff/${id}`, "PATCH", body);
}

// Super admin only.
export function assignLogin(id: number): Promise<HrStaff> {
  return authedMutate<HrStaff>(
    `/api/remote/v1/admin/staff/${id}/assign-login`,
    "POST",
    {}
  );
}

export function revokeLogin(id: number): Promise<HrStaff> {
  return authedMutate<HrStaff>(
    `/api/remote/v1/admin/staff/${id}/revoke-login`,
    "POST",
    {}
  );
}

// ---------- Leave ----------

export interface HrLeave {
  id: number;
  staff: number;
  staff_name: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  duration_days: number;
  reason: string;
  status: string; // pending | approved | rejected | cancelled
  review_notes: string;
  requested_by_name?: string;
  reviewed_at?: string | null;
}

export function listLeave(): Promise<Page<HrLeave>> {
  return authedFetch<unknown>("/api/remote/v1/hr/leave?page_size=200").then((d) =>
    asPage<HrLeave>(d)
  );
}

export function reviewLeave(
  id: number,
  status: "approved" | "rejected",
  review_notes: string
): Promise<HrLeave> {
  return authedMutate<HrLeave>(`/api/remote/v1/hr/leave/${id}/review`, "POST", {
    status,
    review_notes,
  });
}

export function createLeave(body: {
  staff: number;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
}): Promise<HrLeave> {
  return authedMutate<HrLeave>("/api/remote/v1/hr/leave", "POST", body);
}

// ---------- Offboarding ----------

export interface HrOffboarding {
  id: number;
  staff: number;
  staff_name: string;
  exit_type: string;
  reason: string;
  status: string; // pending | completed | cancelled
  last_working_date: string;
  clearance_notes: string;
  account_deactivated: boolean;
  asset_return_confirmed: boolean;
  exit_interview_completed: boolean;
  document_handover_completed: boolean;
  completed_at?: string | null;
}

export function listOffboarding(): Promise<Page<HrOffboarding>> {
  return authedFetch<unknown>("/api/remote/v1/hr/offboarding?page_size=200").then(
    (d) => asPage<HrOffboarding>(d)
  );
}

export function createOffboarding(body: {
  staff: number;
  exit_type: string;
  last_working_date: string;
  reason: string;
}): Promise<HrOffboarding> {
  return authedMutate<HrOffboarding>("/api/remote/v1/hr/offboarding", "POST", body);
}

export function completeOffboarding(
  id: number,
  body: {
    clearance_notes: string;
    asset_return_confirmed: boolean;
    exit_interview_completed: boolean;
    document_handover_completed: boolean;
  }
): Promise<HrOffboarding> {
  return authedMutate<HrOffboarding>(
    `/api/remote/v1/hr/offboarding/${id}/complete`,
    "POST",
    body
  );
}

export function cancelOffboarding(id: number): Promise<HrOffboarding> {
  return authedMutate<HrOffboarding>(
    `/api/remote/v1/hr/offboarding/${id}/cancel`,
    "POST",
    {}
  );
}

// ---------- Display helpers ----------

export function pretty(v: string | null | undefined): string {
  return (v ?? "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

export function fmtRange(a: string, b: string, days?: number): string {
  const short = (iso: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso;
  };
  return `${short(a)} – ${short(b)}${days ? ` (${days}d)` : ""}`;
}
