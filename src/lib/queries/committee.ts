import { pool } from "@/lib/db";

export interface CommitteeGroupData {
  title: string;
  layout?: "single" | "wide";
  members: { name: string; affiliation: string }[];
}

export async function getCommitteeGroups(year = 2027): Promise<CommitteeGroupData[]> {
  const { rows } = await pool.query(
    `
    SELECT g.id AS group_id, g.title, g.layout,
           m.name, m.affiliation
    FROM committee_groups g
    LEFT JOIN committee_members m ON m.group_id = g.id
    WHERE g.year = $1
    ORDER BY g.sort_order ASC, m.sort_order ASC
    `,
    [year]
  );

  const groupsMap = new Map<number, CommitteeGroupData>();
  for (const r of rows) {
    if (!groupsMap.has(r.group_id)) {
      groupsMap.set(r.group_id, {
        title: r.title,
        layout: r.layout,
        members: [],
      });
    }
    if (r.name) {
      groupsMap.get(r.group_id)!.members.push({
        name: r.name,
        affiliation: r.affiliation,
      });
    }
  }
  return Array.from(groupsMap.values());
}
