import { pool } from "@/lib/db";

export interface CommitteeGroupAdminRow {
  id: number;
  year: number;
  title: string;
  layout: string;
  sort_order: number;
  member_count: number;
}

export async function getCommitteeGroupsAdmin(
  year: number
): Promise<CommitteeGroupAdminRow[]> {
  const { rows } = await pool.query<CommitteeGroupAdminRow>(
    `SELECT g.id, g.year, g.title, g.layout, g.sort_order,
            COALESCE(count(m.id), 0)::int AS member_count
     FROM committee_groups g
     LEFT JOIN committee_members m ON m.group_id = g.id
     WHERE g.year = $1
     GROUP BY g.id
     ORDER BY g.sort_order ASC, g.id ASC`,
    [year]
  );
  return rows;
}
