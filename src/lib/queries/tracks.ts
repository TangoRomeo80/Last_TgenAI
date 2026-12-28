import { pool } from "@/lib/db";

export interface Track {
  title: string;
  description: string;
}

export async function getTracks(year = 2027): Promise<Track[]> {
  const { rows } = await pool.query<Track>(
    `
    SELECT title, description
    FROM tracks
    WHERE year = $1
    ORDER BY sort_order ASC, id ASC
    `,
    [year]
  );
  return rows;
}
