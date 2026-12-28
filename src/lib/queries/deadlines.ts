import { pool } from "@/lib/db";

export interface DeadlineRow {
  id: number;
  year: number;
  deadline_date: string;
  label: string;
  highlight: boolean;
  sort_order: number;
}

export type Deadline = DeadlineRow;

export async function getDeadlines(year: number): Promise<DeadlineRow[]> {
  const { rows } = await pool.query<DeadlineRow>(
    `SELECT DISTINCT ON (label)
            id, year,
            to_char(deadline_date, 'YYYY-MM-DD') AS deadline_date,
            label, highlight, sort_order
     FROM deadlines
     WHERE year = $1
     ORDER BY label, deadline_date DESC, id DESC`,
    [year]
  );
  return rows.sort((a, b) => a.deadline_date.localeCompare(b.deadline_date));
}
