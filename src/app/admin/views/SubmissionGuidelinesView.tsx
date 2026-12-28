"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";
import { reorderSubmissionGuidelines } from "../actions";

export interface SubmissionGuidelineRow {
  id: number;
  year: number;
  num: string;
  label: string;
  text: string;
  sort_order: number;
}

export function SubmissionGuidelinesView({
  guidelines,
  year,
}: {
  guidelines: SubmissionGuidelineRow[];
  year: number;
}) {
  const crud = useCrud("submission_guidelines", year);
  const toast = useToast();
  const router = useRouter();

  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmDelete, setConfirmDelete] = useState<SubmissionGuidelineRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");

  const [dragId, setDragId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [...guidelines].sort((a, b) => a.sort_order - b.sort_order);
    if (!q) return list;
    return list.filter(
      (g) =>
        g.label.toLowerCase().includes(q) ||
        g.text.toLowerCase().includes(q) ||
        g.num.toLowerCase().includes(q)
    );
  }, [guidelines, search]);

  function openCreate() {
    const next = guidelines.length + 1;
    setDraft({
      year,
      num: String(next).padStart(2, "0"),
      label: "",
      text: "",
      sort_order: guidelines.length,
    });
    crud.startCreate();
  }

  function openEdit(g: SubmissionGuidelineRow) {
    setDraft({ ...g });
    crud.startEdit(g as unknown as Record<string, unknown>);
  }

  async function save(data: Record<string, unknown>) {
    try {
      await crud.handleSave(data);
      toast.show(crud.creating ? "Guideline added" : "Guideline updated");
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
      toast.show("Guideline deleted");
      router.refresh();
    } catch {
      toast.show("Delete failed", "error");
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  }

  async function handleDrop(targetId: number) {
    if (dragId === null || dragId === targetId) {
      setDragId(null);
      setDragOverId(null);
      return;
    }
    const list = [...sorted];
    const fromIdx = list.findIndex((x) => x.id === dragId);
    const toIdx = list.findIndex((x) => x.id === targetId);
    if (fromIdx === -1 || toIdx === -1) {
      setDragId(null);
      setDragOverId(null);
      return;
    }
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    const newOrderIds = list.map((x) => x.id);

    setSavingOrder(true);
    try {
      await reorderSubmissionGuidelines(newOrderIds);
      toast.show("Order saved");
      router.refresh();
    } catch {
      toast.show("Failed to save order", "error");
    } finally {
      setSavingOrder(false);
      setDragId(null);
      setDragOverId(null);
    }
  }

  const editing = crud.editing || crud.creating;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500/30 to-secondary/20 border border-primary-400/30 flex items-center justify-center text-xl">
            📄
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Submission Guidelines
              <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {guidelines.length} guideline{guidelines.length === 1 ? "" : "s"} · drag to reorder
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
          Add Guideline
        </button>
      </div>

      {/* Search */}
      {guidelines.length > 0 && (
        <div className="relative max-w-md">
          <svg
            className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 103.5 10.5a7.5 7.5 0 0013.15 6.15z"
            />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guidelines..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white placeholder-gray-400 focus:border-secondary/70 focus:outline-none"
          />
        </div>
      )}

      {/* Edit / Create form */}
      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(draft);
          }}
          className="glass rounded-3xl p-6 border border-primary-400/30 space-y-4 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-500 via-secondary to-primary-500" />
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-500/20 border border-primary-400/30 flex items-center justify-center text-primary-300">
              {crud.creating ? "✚" : "✎"}
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              {crud.creating ? "Add Submission Guideline" : "Edit Submission Guideline"}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Number
              </span>
              <input
                type="text"
                value={String(draft.num ?? "")}
                onChange={(e) => setDraft({ ...draft, num: e.target.value })}
                placeholder="e.g. 01"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm font-mono focus:border-secondary/70 focus:outline-none"
                required
              />
            </label>

            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Sort Order
              </span>
              <input
                type="number"
                value={Number(draft.sort_order ?? 0)}
                onChange={(e) =>
                  setDraft({ ...draft, sort_order: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Label
              </span>
              <input
                type="text"
                value={String(draft.label ?? "")}
                onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                placeholder="e.g. Full Papers"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                required
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Text
              </span>
              <textarea
                value={String(draft.text ?? "")}
                onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                rows={4}
                placeholder="Guideline description..."
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                required
              />
            </label>
          </div>

          <div className="flex gap-2 pt-2 border-t border-white/10">
            <button
              type="submit"
              disabled={crud.saving}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 shadow-[0_0_15px_rgba(37,99,235,0.4)]"
            >
              {crud.saving ? "Saving…" : "Save Guideline"}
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

      {/* Empty state */}
      {sorted.length === 0 && !editing && (
        <div className="glass rounded-2xl p-10 border border-white/10 text-center">
          <div className="text-5xl mb-4">📄</div>
          <h3 className="font-display text-lg font-bold text-white mb-2">
            {guidelines.length === 0
              ? `No submission guidelines for ${year}`
              : `No results for "${search}"`}
          </h3>
          <p className="text-sm text-gray-400 mb-6 max-w-md mx-auto">
            {guidelines.length === 0
              ? "Add submission guidelines that appear in the For Authors section."
              : "Try a different search term."}
          </p>
          {guidelines.length === 0 ? (
            <button
              onClick={openCreate}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              + Add First Guideline
            </button>
          ) : (
            <button
              onClick={() => setSearch("")}
              className="px-4 py-2 rounded-lg border border-white/15 text-gray-300 text-sm"
            >
              Clear search
            </button>
          )}
        </div>
      )}

      {/* Numbered step cards */}
      {sorted.length > 0 && (
        <div className="relative pl-14">
          <div className="absolute left-7 top-4 bottom-4 w-[2px] bg-gradient-to-b from-primary-500/50 via-secondary/40 to-transparent" />

          <div className="space-y-3">
            {sorted.map((g) => (
              <div
                key={g.id}
                draggable
                onDragStart={(e) => {
                  setDragId(g.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setDragOverId(null);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragId !== null && dragId !== g.id) setDragOverId(g.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === g.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(g.id);
                }}
                className={`relative group cursor-grab active:cursor-grabbing transition ${
                  dragId === g.id ? "opacity-40" : ""
                }`}
              >
                {/* Number badge */}
                <div
                  className={`absolute -left-[46px] top-3 w-10 h-10 rounded-xl border-2 border-dark flex items-center justify-center font-display font-extrabold text-sm shadow-lg transition-all ${
                    dragOverId === g.id
                      ? "bg-secondary text-dark shadow-[0_0_20px_rgba(0,246,255,0.6)]"
                      : "bg-primary-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.5)]"
                  }`}
                >
                  {g.num}
                </div>

                <div
                  className={`glass rounded-2xl p-5 border transition-all ${
                    dragOverId === g.id
                      ? "border-secondary/60 ring-2 ring-secondary/40"
                      : "border-white/10 hover:border-primary-400/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-display text-base font-bold text-white mb-1.5">
                        {g.label}
                      </h4>
                      <p className="text-sm text-gray-400 leading-relaxed">
                        {g.text}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className="text-gray-500 hover:text-primary-300 cursor-grab active:cursor-grabbing transition opacity-0 group-hover:opacity-100"
                        title="Drag to reorder"
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                          <circle cx="9" cy="6" r="1.5" />
                          <circle cx="15" cy="6" r="1.5" />
                          <circle cx="9" cy="12" r="1.5" />
                          <circle cx="15" cy="12" r="1.5" />
                          <circle cx="9" cy="18" r="1.5" />
                          <circle cx="15" cy="18" r="1.5" />
                        </svg>
                      </span>
                      <button
                        onClick={() => openEdit(g)}
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setConfirmDelete(g)}
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saving order spinner */}
      {savingOrder && (
        <div className="fixed bottom-6 right-6 px-4 py-3 rounded-xl glass border border-primary-400/40 text-sm text-white shadow-2xl flex items-center gap-2 z-50">
          <svg className="w-4 h-4 animate-spin text-secondary" fill="none" viewBox="0 0 24 24">
            <circle opacity="0.25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path opacity="0.75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          Saving order…
        </div>
      )}

      {/* Confirmation dialog */}
      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Guideline?"
        description={
          confirmDelete
            ? `This will permanently remove "${confirmDelete.label}". This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onCancel={() => !deleting && setConfirmDelete(null)}
        onConfirm={doDelete}
      />
    </div>
  );
}
