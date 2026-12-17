import { redirect } from "next/navigation";

// Password change now lives on My Profile.
export default function ManagerSettingsPage() {
  redirect("/manager/profile");
}
