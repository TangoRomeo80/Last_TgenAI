import { pool } from "@/lib/db";

export interface AdminDeadline {
  id: number;
  year: number;
  label: string;
  deadline_date: string;
  previous_deadline_date: string | null;
  highlight: boolean;
  sort_order: number;
  is_current: boolean;
}

export async function getDeadlinesAdmin(year: number): Promise<AdminDeadline[]> {
  const { rows } = await pool.query(
    `WITH ranked AS (
       SELECT
         id, year, label,
         deadline_date::text          AS deadline_date,
         previous_deadline_date::text AS previous_deadline_date,
         highlight, sort_order,
         ROW_NUMBER() OVER (
           PARTITION BY label
           ORDER BY deadline_date DESC, id DESC
         ) AS rn
       FROM deadlines
       WHERE year = $1
     )
     SELECT *, (rn = 1) AS is_current
     FROM ranked
     ORDER BY sort_order ASC, deadline_date ASC`,
    [year]
  );
  return rows;
}
