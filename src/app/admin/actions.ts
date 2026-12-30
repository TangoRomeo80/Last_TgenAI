"use server";

import { revalidatePath } from "next/cache";
import { isAdminAuthed, ADMIN_COOKIE } from "@/lib/admin/auth";
import { pool } from "@/lib/db";

const ALLOWED_TABLES = new Set([
  "conferences",
  "about_sections",
  "about_features",
  "deadlines",
  "speakers",
  "tracks",
  "committee_groups",
  "committee_members",
  "submission_guidelines",
  "registration_fees",
  "venues",
  "accommodations",
  "supporting_institutions",
  "privacy_policies",
  "terms_of_service",
]);

const NO_YEAR_TABLES = new Set(["conferences", "committee_members"]);

async function ensureAdmin() {
  if (!(await isAdminAuthed())) {
    throw new Error("Unauthorized");
  }
}

function sanitizeColumn(col: string): string {
  if (!/^[a-z_][a-z0-9_]*$/i.test(col)) {
    throw new Error(`Invalid column: ${col}`);
  }
  return col;
}

export async function createRow(table: string, data: Record<string, unknown>) {
  await ensureAdmin();
  if (!ALLOWED_TABLES.has(table)) throw new Error("Invalid table");

  const payload = { ...data };
  delete payload.id;

  if (table === "deadlines" && !("sort_order" in payload)) {
    const cur = await pool.query(
      "SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM deadlines WHERE year = $1",
      [payload.year]
    );
    payload.sort_order = cur.rows[0].next;
  }

  const keys = Object.keys(payload).filter((k) => payload[k] !== undefined);
  if (keys.length === 0) throw new Error("No fields to insert");

  const cols = keys.map(sanitizeColumn).join(", ");
  const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");
  const values = keys.map((k) => payload[k]);

  await pool.query(
    `INSERT INTO ${table} (${cols}) VALUES (${placeholders})`,
    values
  );

  revalidatePath("/");
  revalidatePath("/admin");
}

export async function updateRow(
  table: string,
  id: number,
  data: Record<string, unknown>
) {
  await ensureAdmin();
  if (!ALLOWED_TABLES.has(table)) throw new Error("Invalid table");
  if (!Number.isFinite(id)) throw new Error("Invalid id");

  const payload = { ...data };
  delete payload.id;

  if (table === "deadlines" && "deadline_date" in payload) {
    const cur = await pool.query(
      "SELECT deadline_date::text AS deadline_date FROM deadlines WHERE id = $1",
      [id]
    );
    const oldDate = cur.rows[0]?.deadline_date;
    const newDate = payload.deadline_date;
    if (oldDate && newDate && String(oldDate) !== String(newDate)) {
      payload.previous_deadline_date = oldDate;
    }
  }

  const keys = Object.keys(payload).filter((k) => payload[k] !== undefined);
  if (keys.length === 0) throw new Error("No fields to update");

  const sets = keys.map((k, i) => sanitizeColumn(k) + " = $" + (i + 1));
  const values = keys.map((k) => payload[k]);

  if (!keys.includes("updated_at")) {
    const colCheck = await pool.query(
      "SELECT 1 FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND column_name = $3 LIMIT 1",
      ["public", table, "updated_at"]
    );
    if (colCheck.rowCount && colCheck.rowCount > 0) {
      sets.push("updated_at = NOW()");
    }
  }

  values.push(id);

  await pool.query(
    "UPDATE " + table + " SET " + sets.join(", ") + " WHERE id = $" + values.length,
    values
  );

  revalidatePath("/");
  revalidatePath("/admin");
}

export async function deleteRow(table: string, id: number) {
  await ensureAdmin();
  if (!ALLOWED_TABLES.has(table)) throw new Error("Invalid table");
  if (!Number.isFinite(id)) throw new Error("Invalid id");

  await pool.query(`DELETE FROM ${table} WHERE id = $1`, [id]);

  revalidatePath("/");
  revalidatePath("/admin");
}

export async function setActiveConference(year: number) {
  await ensureAdmin();
  await pool.query("UPDATE conferences SET is_active = false");
  await pool.query("UPDATE conferences SET is_active = true WHERE year = $1", [
    year,
  ]);

  revalidatePath("/");
  revalidatePath("/admin");
}


export async function logoutAdmin() {
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
  revalidatePath("/admin");
}


export async function reorderAboutFeatures(ids: number[]) {
  await ensureAdmin();
  for (let i = 0; i < ids.length; i++) {
    await pool.query(
      "UPDATE about_features SET sort_order = $1 WHERE id = $2",
      [i, ids[i]]
    );
  }
  revalidatePath("/");
  revalidatePath("/admin");
}


export async function reorderTracks(orderedIds: number[]) {
  await ensureAdmin();
  if (!Array.isArray(orderedIds)) throw new Error("Invalid order");

  for (let i = 0; i < orderedIds.length; i++) {
    const id = Number(orderedIds[i]);
    if (!Number.isFinite(id)) continue;
    await pool.query(
      "UPDATE tracks SET sort_order = $1, updated_at = NOW() WHERE id = $2",
      [i, id]
    );
  }

  revalidatePath("/");
  revalidatePath("/admin");
}


export async function reorderCommitteeGroups(orderedIds: number[]) {
  await ensureAdmin();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (let i = 0; i < orderedIds.length; i++) {
      await client.query(
        "UPDATE committee_groups SET sort_order = $1 WHERE id = $2",
        [i, orderedIds[i]]
      );
    }

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function reorderSubmissionGuidelines(orderedIds: number[]) {
  await ensureAdmin();
  if (!Array.isArray(orderedIds)) throw new Error("Invalid order");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (let i = 0; i < orderedIds.length; i++) {
      const num = String(i + 1).padStart(2, "0");
      await client.query(
        "UPDATE submission_guidelines SET sort_order = $1, num = $2 WHERE id = $3",
        [i, num, orderedIds[i]]
      );
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function reorderRegistrationFees(orderedIds: number[]) {
  await ensureAdmin();
  if (!Array.isArray(orderedIds)) throw new Error("Invalid order");
  for (let i = 0; i < orderedIds.length; i++) {
    const id = Number(orderedIds[i]);
    if (!Number.isFinite(id)) continue;
    await pool.query("UPDATE registration_fees SET sort_order = $1 WHERE id = $2", [i, id]);
  }
  revalidatePath("/");
  revalidatePath("/admin");
}


export async function loginAdmin(password: string) {
  if (!password || typeof password !== "string") {
    throw new Error("Password required");
  }

  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    throw new Error("ADMIN_PASSWORD is not configured");
  }

  const { timingSafeEqual } = await import("crypto");
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  const ok = a.length === b.length && timingSafeEqual(a, b);
  if (!ok) {
    throw new Error("Invalid password");
  }

  const { createToken } = await import("@/lib/admin/token");
  const { ADMIN_COOKIE } = await import("@/lib/admin/auth");
  const { cookies } = await import("next/headers");

  const token = createToken();
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  revalidatePath("/admin");
  return { ok: true };
}


export async function cloneConferenceYear(fromYear: number, toYear: number) {
  await ensureAdmin();
  if (!Number.isFinite(fromYear) || !Number.isFinite(toYear)) {
    throw new Error("Invalid years");
  }
  if (fromYear === toYear) {
    throw new Error("Source and target year must be different");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const conf = await client.query(
      "SELECT id FROM conferences WHERE year = $1",
      [toYear]
    );
    if (conf.rowCount === 0) {
      await client.query("ROLLBACK");
      throw new Error("Target conference year does not exist yet");
    }

    // Clear existing rows for toYear so clone is idempotent
    const clearTables = [
      "about_sections",
      "about_features",
      "speakers",
      "tracks",
      "submission_guidelines",
      "registration_fees",
      "privacy_policies",
      "terms_of_service",
    ];
    for (const t of clearTables) {
      await client.query("DELETE FROM " + t + " WHERE year = $1", [toYear]);
    }

    // Delete committee members of toYear groups, then groups themselves
    await client.query(
      "DELETE FROM committee_members WHERE group_id IN (SELECT id FROM committee_groups WHERE year = $1)",
      [toYear]
    );
    await client.query("DELETE FROM committee_groups WHERE year = $1", [toYear]);

    const tables = [
      "about_sections",
      "about_features",
      "speakers",
      "tracks",
      "submission_guidelines",
      "registration_fees",
      "privacy_policies",
      "terms_of_service",
    ];

    for (const table of tables) {
      const colsRes = await client.query(
        "SELECT column_name FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND column_name NOT IN ('id', 'created_at', 'updated_at') ORDER BY ordinal_position",
        ["public", table]
      );
      const cols = colsRes.rows.map((r) => r.column_name);
      if (cols.length === 0) continue;

      const colList = cols.map((c) => '"' + c + '"').join(", ");
      const selectList = cols.map((c) => (c === "year" ? "$2" : '"' + c + '"')).join(", ");

      await client.query(
        "INSERT INTO " + table + " (" + colList + ") SELECT " + selectList + " FROM " + table + " WHERE year = $1",
        [fromYear, toYear]
      );
    }

    const groupsRes = await client.query(
      "SELECT * FROM committee_groups WHERE year = $1 ORDER BY sort_order ASC",
      [fromYear]
    );

    for (const g of groupsRes.rows) {
      const groupColsRes = await client.query(
        "SELECT column_name FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND column_name NOT IN ('id', 'created_at', 'updated_at') ORDER BY ordinal_position",
        ["public", "committee_groups"]
      );
      const groupCols = groupColsRes.rows.map((r) => r.column_name);

      const groupVals = groupCols.map((c) => (c === "year" ? toYear : g[c]));
      const groupPlace = groupCols.map((_, i) => "$" + (i + 1)).join(", ");
      const groupColList = groupCols.map((c) => '"' + c + '"').join(", ");

      const ins = await client.query(
        "INSERT INTO committee_groups (" + groupColList + ") VALUES (" + groupPlace + ") RETURNING id",
        groupVals
      );
      const newGroupId = ins.rows[0].id;

      const membersRes = await client.query(
        "SELECT * FROM committee_members WHERE group_id = $1 ORDER BY sort_order ASC",
        [g.id]
      );

      const memberColsRes = await client.query(
        "SELECT column_name FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND column_name NOT IN ('id', 'group_id', 'created_at', 'updated_at') ORDER BY ordinal_position",
        ["public", "committee_members"]
      );
      const memberCols = memberColsRes.rows.map((r) => r.column_name);

      for (const m of membersRes.rows) {
        const memberColList = '"group_id"' + (memberCols.length ? ", " + memberCols.map((c) => '"' + c + '"').join(", ") : "");
        const memberVals = [newGroupId, ...memberCols.map((c) => m[c])];
        const memberPlace = memberVals.map((_, i) => "$" + (i + 1)).join(", ");

        await client.query(
          "INSERT INTO committee_members (" + memberColList + ") VALUES (" + memberPlace + ")",
          memberVals
        );
      }
    }

    // footer_description clone — copy from fromYear and replace year text
    const fromConf = await client.query(
      "SELECT footer_description FROM conferences WHERE year = $1",
      [fromYear]
    );
    const origFooter = fromConf.rows[0]?.footer_description;
    if (origFooter) {
      const updatedFooter = String(origFooter).replace(
        new RegExp(String(fromYear), "g"),
        String(toYear)
      );
      await client.query(
        "UPDATE conferences SET footer_description = $1 WHERE year = $2",
        [updatedFooter, toYear]
      );
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, fromYear, toYear };
}
