"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createRow, updateRow, deleteRow } from "./actions";

const NO_YEAR_TABLES = new Set(["conferences", "committee_members"]);

export function useCrud(table: string, year: number | null) {
  const router = useRouter();
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleDelete(id: unknown) {
    /* native confirm removed — ConfirmDialog handles confirmation */
    await deleteRow(table, Number(id));
    router.refresh();
  }

  async function handleSave(data: Record<string, unknown>) {
    setSaving(true);
    try {
      // Update path: only when NOT creating and editing has a real id
      if (!creating && editing && editing.id) {
        await updateRow(table, Number(editing.id), data);
      } else {
        // Create path
        if (year && !NO_YEAR_TABLES.has(table) && !("year" in data)) {
          data.year = year;
        }
        const cleanData = { ...data };
        delete cleanData.id;
        await createRow(table, cleanData);
      }
      setEditing(null);
      setCreating(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  function startEdit(row: Record<string, unknown>) {
    setEditing(row);
    setCreating(false);
  }

  function startCreate() {
    setEditing({});
    setCreating(true);
  }

  function cancel() {
    setEditing(null);
    setCreating(false);
  }

  return {
    editing,
    creating,
    saving,
    startEdit,
    startCreate,
    cancel,
    handleDelete,
    handleSave,
  };
}
