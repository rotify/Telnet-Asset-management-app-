import type { LoginPayload, LoginResponse } from "@/types/auth";

const TOKEN_KEY = "telnet_auth_token";
const USERNAME_KEY = "telnet_auth_username";
const ROLE_KEY = "telnet_auth_role";


const SUPERADMIN_USERNAMES = ["olastickz", "telnet"];

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.message ?? "Invalid username or password.");
  }

  return data as LoginResponse;
}

export function storeSession(
  token: string,
  username: string,
  rememberMe: boolean
) {
  const storage = rememberMe ? window.localStorage : window.sessionStorage;
  storage.setItem(TOKEN_KEY, token);
  storage.setItem(USERNAME_KEY, username);
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem(TOKEN_KEY) ??
    window.sessionStorage.getItem(TOKEN_KEY)
  );
}

export function getStoredUsername(): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem(USERNAME_KEY) ??
    window.sessionStorage.getItem(USERNAME_KEY)
  );
}

export function clearStoredSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USERNAME_KEY);
  window.sessionStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(USERNAME_KEY);
  window.localStorage.removeItem(ROLE_KEY);
  window.sessionStorage.removeItem(ROLE_KEY);
}

// The backend role is saved next to the token so any user with the `admin`
// role is treated as a super admin (not just a fixed list of usernames).
export function storeRole(role: string | null | undefined) {
  if (typeof window === "undefined" || !role) return;
  const storage = window.localStorage.getItem(TOKEN_KEY)
    ? window.localStorage
    : window.sessionStorage;
  storage.setItem(ROLE_KEY, role);
}

export function getStoredRole(): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem(ROLE_KEY) ??
    window.sessionStorage.getItem(ROLE_KEY)
  );
}

export function isSuperAdmin(username: string | null): boolean {
  if (getStoredRole() === "admin") return true;
  if (!username) return false;
  return SUPERADMIN_USERNAMES.includes(username.trim().toLowerCase());
}

export function postLoginRedirectPath(username: string, role?: string | null): string {
  if (role && /^hr/i.test(role)) return "/hr";
  return role === "admin" || isSuperAdmin(username) ? "/admin/dashboard" : "/dashboard";
}

export async function requestPasswordReset(username: string): Promise<void> {
  await fetch("/api/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  });
}
