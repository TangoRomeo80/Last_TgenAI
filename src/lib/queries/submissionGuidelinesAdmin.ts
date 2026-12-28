import { pool } from "@/lib/db";

export interface SubmissionGuidelineRow {
  id: number;
  year: number;
  num: string;
  label: string;
  text: string;
  sort_order: number;
}

export async function getSubmissionGuidelinesAdmin(
  year: number
): Promise<SubmissionGuidelineRow[]> {
  const { rows } = await pool.query<SubmissionGuidelineRow>(
    `SELECT id, year, num, label, text, sort_order
     FROM submission_guidelines
     WHERE year = $1
     ORDER BY sort_order ASC, id ASC`,
    [year]
  );
  return rows;
}
