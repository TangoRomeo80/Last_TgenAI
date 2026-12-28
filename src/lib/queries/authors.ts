import { pool } from "@/lib/db";

export interface SubmissionGuideline {
  num: string;
  label: string;
  text: string;
}

export interface RegistrationFee {
  category: string;
  early_bird: string;
  regular: string;
}

export async function getSubmissionGuidelines(year: number): Promise<SubmissionGuideline[]> {
  const { rows } = await pool.query<SubmissionGuideline>(
    `SELECT num, label, text
     FROM submission_guidelines
     WHERE year = $1
     ORDER BY sort_order ASC, id ASC`,
    [year]
  );
  return rows;
}

export async function getRegistrationFees(year: number): Promise<RegistrationFee[]> {
  const { rows } = await pool.query<RegistrationFee>(
    `SELECT category, early_bird, regular
     FROM registration_fees
     WHERE year = $1
     ORDER BY sort_order ASC, id ASC`,
    [year]
  );
  return rows;
}
