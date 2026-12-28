import { redirect } from "next/navigation";
import { isAdminAuthed } from "@/lib/admin/auth";
import { LoginForm } from "./LoginForm";

export const instant = false;

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ required?: string }>;
}) {
  if (await isAdminAuthed()) redirect("/admin");

  const sp = await searchParams;
  const showRequiredToast = sp.required === "1";

  return <LoginForm showRequiredToast={showRequiredToast} />;
}
