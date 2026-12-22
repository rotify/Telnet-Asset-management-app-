import Link from "next/link";

// There's no self-service reset on the backend: a super admin resets a
// password (re-assigns the login) and the new temporary password is emailed.
export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-[calc(100vh-3rem)] items-center justify-center bg-[#EFF1F6] px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow-[0_1px_2px_rgba(16,24,64,0.06)]">
        <h1 className="text-xl font-bold text-[#121B3B]">Forgot your password?</h1>
        <p className="mt-3 text-sm text-slate-600">
          Ask your administrator to reset it. They&apos;ll email a new temporary
          password to the address on your staff profile, and you can change it
          after you sign in (My Profile → Change Password).
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-lg bg-[#0F172A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1e293b]"
        >
          Back to sign in
        </Link>
      </div>
    </main>
  );
}
