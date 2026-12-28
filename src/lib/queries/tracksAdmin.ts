import { pool } from "@/lib/db";

export interface TrackAdminRow {
  id: number;
  year: number;
  title: string;
  description: string;
  sort_order: number;
}

export async function getTracksAdmin(year: number): Promise<TrackAdminRow[]> {
  const { rows } = await pool.query<TrackAdminRow>(
    `SELECT id, year, title, description, sort_order
     FROM tracks
     WHERE year = $1
     ORDER BY sort_order ASC, id ASC`,
    [year]
  );
  return rows;
}
