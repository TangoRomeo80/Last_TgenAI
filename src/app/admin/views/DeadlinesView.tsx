"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";
import { STANDARD_DEADLINE_LABELS } from "@/lib/deadlines";
import { updateRow } from "../actions";

export interface DeadlineRow {
  id: number;
  year: number;
  deadline_date: string;
  label: string;
  highlight: boolean;
  sort_order: number;
  previous_deadline_date?: string | null;
}

function formatDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function daysFromNow(iso: string): number {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return 0;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function DeadlinesView({
  deadlines,
  year,
}: {
  deadlines: DeadlineRow[];
  year: number;
}) {
  const crud = useCrud("deadlines", year);
  const toast = useToast();
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmDelete, setConfirmDelete] = useState<DeadlineRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const sorted = useMemo(
    () => [...deadlines].sort((a, b) => a.deadline_date.localeCompare(b.deadline_date)),
    [deadlines]
  );

  function openCreate() {
    setDraft({
      year,
      deadline_date: "",
      label: "",
      highlight: false,
      sort_order: deadlines.length,
    });
    crud.startCreate();
  }

  function openEdit(d: DeadlineRow) {
    setDraft({ ...d });
    crud.startEdit(d as unknown as Record<string, unknown>);
  }

  async function save(data: Record<string, unknown>) {
    const editingId = (crud.editing as { id?: number } | null)?.id;

    if (editingId) {
      const existing = deadlines.find((d) => d.id === editingId);
      const nextDate = String(data.deadline_date ?? "");
      const prevDate = String(existing?.deadline_date ?? "");
      const nextLabel = String(data.label ?? "");
      const prevLabel = String(existing?.label ?? "");
      const nextHighlight = Boolean(data.highlight);
      const prevHighlight = Boolean(existing?.highlight);
      const nextSort = Number(data.sort_order ?? 0);
      const prevSort = Number(existing?.sort_order ?? 0);
      if (
        nextDate === prevDate &&
        nextLabel === prevLabel &&
        nextHighlight === prevHighlight &&
        nextSort === prevSort
      ) {
        toast.show("No changes to save — date is the same as current");
        return;
      }
    }

    const payload: Record<string, unknown> = {
      year,
      deadline_date: data.deadline_date,
      label: data.label,
      highlight: Boolean(data.highlight),
      sort_order: Number(data.sort_order ?? 0),
    };
    if (editingId) payload.id = editingId;

    try {
      await crud.handleSave(payload);
      toast.show(crud.creating ? "Deadline added" : "Deadline updated");
      router.refresh();
    } catch (e) {
      toast.show("Save failed: " + (e as Error).message, "error");
    }
  }

  async function doDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await crud.handleDelete(confirmDelete.id);
      toast.show("Deadline deleted");
      setConfirmDelete(null);
      router.refresh();
    } catch {
      toast.show("Delete failed", "error");
    } finally {
      setDeleting(false);
    }
  }

  async function toggleHighlight(d: DeadlineRow) {
    try {
      await updateRow("deadlines", d.id, { highlight: !d.highlight });
      toast.show(d.highlight ? "Highlight removed" : "Highlighted");
      router.refresh();
    } catch {
      toast.show("Failed to update", "error");
    }
  }

  const editing = crud.editing || crud.creating;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-pink-500/30 to-primary-500/20 border border-pink-400/30 flex items-center justify-center text-xl">
            ⏰
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Deadlines <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {deadlines.length} deadline{deadlines.length === 1 ? "" : "s"} · sorted by date
            </p>
          </div>
        </div>
        <button
          onClick={openCreate}
          className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-[0_0_15px_rgba(37,99,235,0.4)] flex items-center gap-1.5"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          Add Deadline
        </button>
      </div>

      {editing && (
        <form
          onSubmit={(e) => { e.preventDefault(); save(draft); }}
          className="glass rounded-3xl p-6 border border-primary-400/30 space-y-4 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-500 via-secondary to-primary-500" />
          <h3 className="font-display text-lg font-bold text-white">
            {crud.creating ? "Add Deadline" : "Update Deadline"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Date</span>
              <input
                type="date"
                style={{ colorScheme: "dark" }}
                value={String(draft.deadline_date ?? "")}
                onChange={(e) => setDraft({ ...draft, deadline_date: e.target.value || null })}
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                required
              />
            </label>
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Sort Order</span>
              <input
                type="number"
                value={Number(draft.sort_order ?? 0)}
                onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Label</span>
              <select
                value={
                  STANDARD_DEADLINE_LABELS.includes(
                    String(draft.label ?? "") as (typeof STANDARD_DEADLINE_LABELS)[number]
                  )
                    ? String(draft.label ?? "")
                    : "__other__"
                }
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === "__other__") setDraft({ ...draft, label: "" });
                  else setDraft({ ...draft, label: v });
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              >
                {STANDARD_DEADLINE_LABELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
                <option value="__other__">Other (custom)</option>
              </select>
              {(!draft.label ||
                !STANDARD_DEADLINE_LABELS.includes(
                  String(draft.label) as (typeof STANDARD_DEADLINE_LABELS)[number]
                )) && (
                <input
                  type="text"
                  value={String(draft.label ?? "")}
                  onChange={(e) => setDraft({ ...draft, label: e.target.value || null })}
                  placeholder="Enter custom label"
                  className="mt-2 w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                  required={!draft.label}
                />
              )}
              {Boolean(draft.previous_deadline_date) && (
                <p className="text-xs text-gray-500 mt-1">
                  Previous:{" "}
                  <span className="line-through decoration-red-400/80">
                    {String(draft.previous_deadline_date)}
                  </span>
                </p>
              )}
            </label>
            <label className="flex items-center gap-2 sm:col-span-2 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.highlight)}
                onChange={(e) => setDraft({ ...draft, highlight: e.target.checked })}
                className="w-4 h-4 accent-amber-400"
              />
              <span>Highlight this deadline (amber accent on timeline)</span>
            </label>
          </div>
          <div className="flex gap-2 pt-2 border-t border-white/10">
            <button
              type="submit"
              disabled={crud.saving}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 shadow-[0_0_15px_rgba(37,99,235,0.4)]"
            >
              {crud.saving ? "Saving…" : "Save Deadline"}
            </button>
            <button
              type="button"
              onClick={crud.cancel}
              className="px-5 py-2.5 rounded-xl border border-white/15 hover:border-white/30 text-gray-300 text-sm font-medium hover:bg-white/5 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {sorted.length === 0 && !editing && (
        <div className="glass rounded-2xl p-10 border border-white/10 text-center">
          <div className="text-5xl mb-4">⏰</div>
          <h3 className="font-display text-lg font-bold text-white mb-2">
            No deadlines for {year}
          </h3>
          <p className="text-sm text-gray-400 mb-6 max-w-md mx-auto">
            Add key submission milestones for TGenAI {year}.
          </p>
          <button
            onClick={openCreate}
            className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
          >
            + Add First Deadline
          </button>
        </div>
      )}

      {sorted.length > 0 && (
        <div className="relative pl-10">
          <div className="absolute left-4 top-0 bottom-0 w-[2px] bg-gradient-to-b from-primary-500/50 via-secondary/40 to-transparent" />
          <div className="space-y-4">
            {sorted.map((d) => {
              const days = daysFromNow(d.deadline_date);
              const passed = days < 0;
              const soon = days >= 0 && days <= 30;
              const active = !passed && !soon;

              return (
                <div key={d.id} className="relative">
                  <div
                    className={`absolute -left-[27px] top-4 w-4 h-4 rounded-full border-2 border-dark flex items-center justify-center ${
                      passed
                        ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.6)]"
                        : d.highlight
                        ? "bg-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.8)]"
                        : soon
                        ? "bg-pink-400 shadow-[0_0_12px_rgba(244,114,182,0.6)]"
                        : "bg-primary-500 shadow-[0_0_12px_rgba(37,99,235,0.5)]"
                    }`}
                  />
                  <div
                    className={`glass rounded-2xl p-5 border transition flex items-center gap-4 flex-wrap ${
                      d.highlight
                        ? "border-amber-400/40 shadow-[0_0_25px_rgba(251,191,36,0.15)]"
                        : "border-white/10 hover:border-primary-400/40"
                    }`}
                  >
                    <div className="flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="font-display text-lg font-bold text-gradient">
                          {formatDate(d.deadline_date)}
                        </p>
                        {passed && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                            ✓ Passed
                          </span>
                        )}
                        {soon && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-pink-300 bg-pink-500/15 border border-pink-400/30 px-2 py-0.5 rounded-full">
                            ⏳ Soon
                          </span>
                        )}
                        {active && !d.highlight && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-primary-300 bg-primary-500/15 border border-primary-400/30 px-2 py-0.5 rounded-full">
                            ● Active
                          </span>
                        )}
                        {d.highlight && !passed && !soon && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 rounded-full">
                            ★ Highlighted
                          </span>
                        )}
                      </div>
                      <p className="text-white font-medium">{d.label}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {passed
                          ? `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`
                          : days === 0
                          ? "Today"
                          : `in ${days} day${days === 1 ? "" : "s"}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => toggleHighlight(d)}
                        className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition ${
                          d.highlight
                            ? "bg-amber-500/20 hover:bg-amber-500/40 text-amber-200"
                            : "bg-white/5 hover:bg-white/10 text-gray-400"
                        }`}
                        title={d.highlight ? "Remove highlight" : "Highlight deadline"}
                      >
                        ★
                      </button>
                      <button
                        onClick={() => openEdit(d)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition"
                      >
                        Update
                      </button>
                      <button
                        onClick={() => setConfirmDelete(d)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Deadline?"
        description={confirmDelete ? `This will permanently remove "${confirmDelete.label}". This action cannot be undone.` : ""}
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onCancel={() => !deleting && setConfirmDelete(null)}
        onConfirm={doDelete}
      />
    </div>
  );
}
