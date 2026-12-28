import { pool } from "@/lib/db";

export interface TermsOfServiceRow {
  id: number;
  year: number;
  title: string;
  content: string;
  contact_email: string;
}

export async function getTermsOfServiceAdmin(
  year: number
): Promise<TermsOfServiceRow[]> {
  const { rows } = await pool.query<TermsOfServiceRow>(
    `SELECT id, year, title, content, contact_email
     FROM terms_of_service
     WHERE year = $1
     ORDER BY id ASC`,
    [year]
  );
  return rows;
}
