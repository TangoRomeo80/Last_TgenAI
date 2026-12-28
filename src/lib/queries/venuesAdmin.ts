import { pool } from "@/lib/db";

export interface VenueRow {
  id: number;
  year: number;
  name: string;
  address: string;
  map_embed_url: string;
  map_link_url: string;
}

export async function getVenuesAdmin(year: number): Promise<VenueRow[]> {
  const { rows } = await pool.query<VenueRow>(
    `SELECT id, year, name, address, map_embed_url, map_link_url
     FROM venues
     WHERE year = $1
     ORDER BY id ASC`,
    [year]
  );
  return rows;
}
