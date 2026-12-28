import { pool } from "@/lib/db";

export interface PrivacyPolicyRow {
  id: number;
  year: number;
  title: string;
  subtitle: string;
  intro: string;
  info_collect: string;
  how_we_use: string;
  cookies_tracking: string;
  contact_email: string;
  updated_year: string;
}

export async function getPrivacyPoliciesAdmin(
  year: number
): Promise<PrivacyPolicyRow[]> {
  const { rows } = await pool.query<PrivacyPolicyRow>(
    `SELECT id, year, title, subtitle, intro, info_collect,
            how_we_use, cookies_tracking, contact_email, updated_year
     FROM privacy_policies
     WHERE year = $1
     ORDER BY id ASC`,
    [year]
  );
  return rows;
}
