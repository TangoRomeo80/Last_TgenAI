import { pool } from "@/lib/db";

export interface Venue {
  name: string;
  address: string;
  map_embed_url: string;
  map_link_url: string;
}

export interface Accommodation {
  name: string;
  info: string;
  map_url: string;
  website_url: string;
}

export interface SupportingInstitution {
  badge: string;
  heading: string;
  name: string;
  location: string;
  logo_path: string;
}

export async function getVenue(year: number): Promise<Venue | null> {
  const { rows } = await pool.query<Venue>(
    `SELECT name, address, map_embed_url, map_link_url
     FROM venues WHERE year = $1 LIMIT 1`,
    [year]
  );
  return rows[0] ?? null;
}

export async function getAccommodations(year: number): Promise<Accommodation[]> {
  const { rows } = await pool.query<Accommodation>(
    `SELECT name, info, map_url, website_url
     FROM accommodations WHERE year = $1
     ORDER BY sort_order ASC, id ASC`,
    [year]
  );
  return rows;
}

export async function getSupportingInstitutions(year: number): Promise<SupportingInstitution[]> {
  const { rows } = await pool.query<SupportingInstitution>(
    `SELECT badge, heading, name, location, logo_path
     FROM supporting_institutions WHERE year = $1
     ORDER BY sort_order ASC, id ASC`,
    [year]
  );
  return rows;
}
