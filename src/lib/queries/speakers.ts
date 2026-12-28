import { pool } from "@/lib/db";

export interface Speaker {
  name: string;
  title: string;
  image: string;
  bio: string;
}

export async function getSpeakers(year = 2027): Promise<Speaker[]> {
  const { rows } = await pool.query<Speaker>(
    `
    SELECT name, title, image, bio
    FROM speakers
    WHERE year = $1
    ORDER BY sort_order ASC, id ASC
    `,
    [year]
  );
  return rows;
}
