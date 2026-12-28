import { pool } from "@/lib/db";

export interface CommitteeMemberAdmin {
  id: number;
  group_id: number;
  name: string;
  affiliation: string;
  sort_order: number;
  group_title: string;
}

export interface CommitteeGroupOption {
  id: number;
  title: string;
}

export async function getCommitteeMembersByYear(
  year: number
): Promise<CommitteeMemberAdmin[]> {
  const { rows } = await pool.query<CommitteeMemberAdmin>(
    `SELECT m.id, m.group_id, m.name, m.affiliation, m.sort_order,
            g.title AS group_title
     FROM committee_members m
     JOIN committee_groups g ON g.id = m.group_id
     WHERE g.year = $1
     ORDER BY g.sort_order ASC, m.sort_order ASC, m.id ASC`,
    [year]
  );
  return rows;
}

export async function getCommitteeGroupOptions(
  year: number
): Promise<CommitteeGroupOption[]> {
  const { rows } = await pool.query<CommitteeGroupOption>(
    `SELECT id, title FROM committee_groups WHERE year = $1 ORDER BY sort_order ASC`,
    [year]
  );
  return rows;
}
