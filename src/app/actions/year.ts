"use server";

import { cookies } from "next/headers";
import { YEAR_COOKIE } from "@/lib/year";
import { revalidatePath } from "next/cache";

export async function setYearAction(year: number) {
  const store = await cookies();
  store.set(YEAR_COOKIE, String(year), {
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    // No maxAge → session cookie → cleared on browser close
  });
  revalidatePath("/");
  revalidatePath("/committee");
}
