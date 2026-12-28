import { pool } from "@/lib/db";

export interface AccommodationRow {
  id: number;
  year: number;
  name: string;
  info: string;
  map_url: string;
  website_url: string;
  sort_order: number;
}

export async function getAccommodationsAdmin(
  year: number
): Promise<AccommodationRow[]> {
  const { rows } = await pool.query<AccommodationRow>(
    `SELECT id, year, name, info, map_url, website_url, sort_order
     FROM accommodations
     WHERE year = $1
     ORDER BY sort_order ASC, id ASC`,
    [year]
  );
  return rows;
}
