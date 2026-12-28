import { pool } from "@/lib/db";

export interface RegistrationFeeRow {
  id: number;
  year: number;
  category: string;
  early_bird: string;
  regular: string;
  sort_order: number;
}

export async function getRegistrationFeesAdmin(
  year: number
): Promise<RegistrationFeeRow[]> {
  const { rows } = await pool.query<RegistrationFeeRow>(
    `SELECT id, year, category, early_bird, regular, sort_order
     FROM registration_fees
     WHERE year = $1
     ORDER BY sort_order ASC, id ASC`,
    [year]
  );
  return rows;
}
