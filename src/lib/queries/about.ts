import { pool } from "@/lib/db";

export interface AboutSectionRow {
  id: number;
  year: number;
  heading: string;
  heading_highlight: string;
  intro: string;
  badge: string;
  subheading: string;
  description: string;
}

export interface AboutFeatureRow {
  id: number;
  year: number;
  title: string;
  description: string;
  icon_path: string;
  sort_order: number;
}

export async function getAboutSection(year: number): Promise<AboutSectionRow | null> {
  const { rows } = await pool.query<AboutSectionRow>(
    `SELECT id, year, heading, heading_highlight, intro, badge, subheading, description
     FROM about_sections WHERE year = $1 LIMIT 1`,
    [year]
  );
  return rows[0] ?? null;
}

export async function getAboutFeatures(year: number): Promise<AboutFeatureRow[]> {
  const { rows } = await pool.query<AboutFeatureRow>(
    `SELECT id, year, title, description, icon_path, sort_order
     FROM about_features WHERE year = $1 ORDER BY sort_order ASC, id ASC`,
    [year]
  );
  return rows;
}
