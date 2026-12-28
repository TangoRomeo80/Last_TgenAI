import { pool } from "@/lib/db";

export interface PrivacyPolicy {
  title: string;
  subtitle: string | null;
  intro: string | null;
  info_collect: string | null;
  how_we_use: string | null;
  cookies_tracking: string | null;
  contact_email: string;
  updated_year: number | null;
}

export interface TermsOfService {
  title: string;
  content: string;
  contact_email: string;
}

export async function getPrivacyPolicy(year: number): Promise<PrivacyPolicy | null> {
  const { rows } = await pool.query<PrivacyPolicy>(
    `SELECT title, subtitle, intro, info_collect, how_we_use, cookies_tracking, contact_email, updated_year
     FROM privacy_policies
     WHERE year = $1
     LIMIT 1`,
    [year]
  );
  return rows[0] ?? null;
}

export async function getTermsOfService(year: number): Promise<TermsOfService | null> {
  const { rows } = await pool.query<TermsOfService>(
    `SELECT title, content, contact_email
     FROM terms_of_service
     WHERE year = $1
     LIMIT 1`,
    [year]
  );
  return rows[0] ?? null;
}
