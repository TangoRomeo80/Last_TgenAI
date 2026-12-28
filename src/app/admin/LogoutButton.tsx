"use client";

import { useRouter } from "next/navigation";
import { logoutAdmin } from "./actions";

export function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await logoutAdmin();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <button
      onClick={logout}
      className="text-xs px-3 py-1.5 rounded-lg border border-white/15 hover:border-white/30 text-gray-300 hover:text-white transition"
    >
      Logout
    </button>
  );
}
