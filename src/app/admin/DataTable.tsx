"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createRow, updateRow, deleteRow } from "./actions";

const HIDDEN_FIELDS = new Set(["id", "created_at", "updated_at"]);

export function DataTable({
  table,
  rows,
  year,
}: {
  table: string;
  rows: Record<string, unknown>[];
  year: number | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [creating, setCreating] = useState(false);

  const columns =
    rows.length > 0
      ? Object.keys(rows[0]).filter((c) => !HIDDEN_FIELDS.has(c))
      : [];

  async function handleDelete(id: unknown) {
    /* native confirm removed */
    await deleteRow(table, Number(id));
    router.refresh();
  }

  async function handleSave(data: Record<string, unknown>) {
    if (editing) {
      await updateRow(table, Number(editing.id), data);
    } else {
      if (year && table !== "conferences" && !("year" in data)) {
        data.year = year;
      }
      await createRow(table, data);
    }
    setEditing(null);
    setCreating(false);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {/* Header + Add */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold capitalize text-white">
            {table.replace(/_/g, " ")}
            {year && (
              <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            )}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {rows.length} record{rows.length === 1 ? "" : "s"}
          </p>
        </div>
        <button
          onClick={() => {
            setEditing({});
            setCreating(true);
          }}
          className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl text-xs font-semibold transition shadow-[0_0_15px_rgba(37,99,235,0.4)]"
        >
          + Add New
        </button>
      </div>

      {/* Edit / Create form */}
      {(editing || creating) && (
        <EditForm
          table={table}
          initial={editing ?? {}}
          year={year}
          columns={columns.length ? columns : Object.keys(editing ?? {})}
          onCancel={() => {
            setEditing(null);
            setCreating(false);
          }}
          onSave={handleSave}
        />
      )}

      {/* Table */}
      <div className="glass rounded-2xl border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-white/5 text-gray-300 text-[10px] sm:text-xs uppercase tracking-wider">
              <tr>
                {columns.map((c) => (
                  <th key={c} className="text-left p-3 whitespace-nowrap">
                    {c.replace(/_/g, " ")}
                  </th>
                ))}
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="p-10 text-center text-gray-400 text-sm"
                  >
                    No records yet.
                    {year && (
                      <span className="block text-xs text-gray-500 mt-1">
                        Year filter: {year}
                      </span>
                    )}
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr
                  key={String(r.id)}
                  className="hover:bg-white/[0.03] transition-colors"
                >
                  {columns.map((c) => (
                    <td key={c} className="p-3 align-top max-w-xs">
                      <span className="line-clamp-2 text-gray-200">
                        {String(r[c] ?? "").slice(0, 100)}
                      </span>
                    </td>
                  ))}
                  <td className="p-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => {
                        setEditing(r);
                        setCreating(false);
                      }}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium mr-1 transition"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(r.id)}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function EditForm({
  table,
  initial,
  year,
  columns,
  onCancel,
  onSave,
}: {
  table: string;
  initial: Record<string, unknown>;
  year: number | null;
  columns: string[];
  onCancel: () => void;
  onSave: (data: Record<string, unknown>) => Promise<void>;
}) {
  const [data, setData] = useState<Record<string, unknown>>(() => {
    const d: Record<string, unknown> = { ...initial };
    if (year && table !== "conferences" && !d.year) d.year = year;
    return d;
  });
  const [saving, setSaving] = useState(false);

  const visibleCols = Array.from(
    new Set([...columns, "year", ...Object.keys(initial)])
  ).filter((c) => !HIDDEN_FIELDS.has(c));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(data);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="glass rounded-2xl p-5 border border-primary-400/30 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-bold text-white">
          {initial.id ? "Edit Row" : "New Row"}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-gray-400 hover:text-white transition"
        >
          Cancel
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {visibleCols.map((c) => (
          <label key={c} className="block text-xs text-gray-300">
            <span className="uppercase tracking-wider text-gray-400 mb-1 block text-[10px]">
              {c.replace(/_/g, " ")}
            </span>
            <input
              type="text"
              value={
                data[c] === null || data[c] === undefined ? "" : String(data[c])
              }
              onChange={(e) =>
                setData((d) => ({ ...d, [c]: e.target.value || null }))
              }
              className="w-full px-3 py-2 rounded-lg bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
            />
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg border border-white/15 text-gray-300 text-sm hover:bg-white/5"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
