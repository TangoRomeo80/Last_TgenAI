import { pool } from "@/lib/db";

export interface SpeakerAdminRow {
  id: number;
  year: number;
  name: string;
  title: string;
  image: string;
  bio: string;
  sort_order: number;
}

export async function getSpeakersAdmin(year: number): Promise<SpeakerAdminRow[]> {
  const { rows } = await pool.query<SpeakerAdminRow>(
    `SELECT id, year, name, title, image, bio, sort_order
     FROM speakers
     WHERE year = $1
     ORDER BY sort_order ASC, id ASC`,
    [year]
  );
  return rows;
}
