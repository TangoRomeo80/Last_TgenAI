import { cookies } from "next/headers";
import { getActiveYear, getConferences } from "@/lib/queries/conferences";

export const YEAR_COOKIE = "tgenai_year";

export async function getSelectedYear(): Promise<number> {
  const store = await cookies();
  const raw = store.get(YEAR_COOKIE)?.value;
  const parsed = raw ? parseInt(raw, 10) : NaN;

  if (Number.isFinite(parsed)) {
    const conferences = await getConferences();
    const validYears = new Set(conferences.map((c) => c.year));
    if (validYears.has(parsed)) {
      return parsed;
    }
  }

  return await getActiveYear();
}
