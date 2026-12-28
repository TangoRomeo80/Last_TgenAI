import { pool } from "@/lib/db";

export interface ConferenceRow {
  year: number;
  title: string;
  theme: string | null;
  dates: string | null;
  location: string | null;
  is_active: boolean;
  start_date: string | null;
  end_date: string | null;
  footer_description: string | null;
}

export async function getConferences(): Promise<ConferenceRow[]> {
  const { rows } = await pool.query<ConferenceRow>(
    `SELECT year, title, theme, dates, location, is_active,
            to_char(start_date, 'YYYY-MM-DD') AS start_date,
            to_char(end_date,   'YYYY-MM-DD') AS end_date,
            footer_description
     FROM conferences
     ORDER BY year ASC`
  );
  return rows;
}

export async function getConferenceByYear(year: number): Promise<ConferenceRow | null> {
  const { rows } = await pool.query<ConferenceRow>(
    `SELECT year, title, theme, dates, location, is_active,
            to_char(start_date, 'YYYY-MM-DD') AS start_date,
            to_char(end_date,   'YYYY-MM-DD') AS end_date,
            footer_description
     FROM conferences
     WHERE year = $1
     LIMIT 1`,
    [year]
  );
  return rows[0] ?? null;
}

export async function getActiveYear(): Promise<number> {
  const { rows } = await pool.query<{ year: number }>(
    `SELECT year FROM conferences WHERE is_active = TRUE LIMIT 1`
  );
  return rows[0]?.year ?? 2027;
}

export async function setActiveYear(year: number): Promise<void> {
  await pool.query(`UPDATE conferences SET is_active = (year = $1)`, [year]);
}
