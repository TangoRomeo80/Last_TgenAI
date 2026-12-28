import { cookies } from "next/headers";
import { verifyToken } from "./token";

export const ADMIN_COOKIE = "tgenai_admin_token";

export async function isAdminAuthed(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  return verifyToken(token) !== null;
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdminAuthed())) {
    throw new Error("Unauthorized");
  }
}
