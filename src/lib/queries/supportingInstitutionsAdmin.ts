import { pool } from "@/lib/db";

export interface SupportingInstitutionRow {
  id: number;
  year: number;
  badge: string;
  heading: string;
  name: string;
  location: string;
  logo_path: string;
  sort_order: number;
}

export async function getSupportingInstitutionsAdmin(
  year: number
): Promise<SupportingInstitutionRow[]> {
  const { rows } = await pool.query<SupportingInstitutionRow>(
    `SELECT id, year, badge, heading, name, location, logo_path, sort_order
     FROM supporting_institutions
     WHERE year = $1
     ORDER BY sort_order ASC, id ASC`,
    [year]
  );
  return rows;
}
