"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";
import { reorderRegistrationFees } from "../actions";

export interface RegistrationFeeRow {
  id: number;
  year: number;
  category: string;
  early_bird: string;
  regular: string;
  sort_order: number;
}

/* Extract numeric value from price string like "$250" */
function priceNum(s: string): number {
  const n = parseFloat(String(s).replace(/[^0-9.]/g, ""));
  return isNaN(n) ? 0 : n;
}

function savings(early: string, regular: string): string | null {
  const e = priceNum(early);
  const r = priceNum(regular);
  if (!e || !r || e >= r) return null;
  const diff = r - e;
  return `Save $${diff}`;
}

const CATEGORY_COLORS = [
  "from-primary-500/25 to-secondary/10 border-primary-400/30",
  "from-purple-500/25 to-fuchsia-500/10 border-purple-400/30",
  "from-emerald-500/25 to-teal-500/10 border-emerald-400/30",
  "from-amber-500/25 to-orange-500/10 border-amber-400/30",
  "from-pink-500/25 to-rose-500/10 border-pink-400/30",
  "from-cyan-500/25 to-sky-500/10 border-cyan-400/30",
  "from-indigo-500/25 to-blue-500/10 border-indigo-400/30",
];

function catColor(idx: number) {
  return CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
}

export function RegistrationFeesView({
  fees,
  year,
}: {
  fees: RegistrationFeeRow[];
  year: number;
}) {
  const crud = useCrud("registration_fees", year);
  const toast = useToast();
  const router = useRouter();

  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmDelete, setConfirmDelete] = useState<RegistrationFeeRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");

  const [dragId, setDragId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [...fees].sort((a, b) => a.sort_order - b.sort_order);
    if (!q) return list;
    return list.filter((f) => f.category.toLowerCase().includes(q));
  }, [fees, search]);

  function openCreate() {
    setDraft({
      year,
      category: "",
      early_bird: "",
      regular: "",
      sort_order: fees.length,
    });
    crud.startCreate();
  }

  function openEdit(f: RegistrationFeeRow) {
    setDraft({ ...f });
    crud.startEdit(f as unknown as Record<string, unknown>);
  }

  async function save(data: Record<string, unknown>) {
    try {
      await crud.handleSave(data);
      toast.show(crud.creating ? "Fee added" : "Fee updated");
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
      toast.show("Fee deleted");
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
      await reorderRegistrationFees(newOrderIds);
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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500/30 to-primary-500/20 border border-violet-400/30 flex items-center justify-center text-xl">
            💵
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Registration Fees
              <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {fees.length} categor{fees.length === 1 ? "y" : "ies"} · drag to reorder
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
          Add Category
        </button>
      </div>

      {/* Search */}
      {fees.length > 0 && (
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
            placeholder="Search categories..."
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
              {crud.creating ? "Add Registration Fee" : "Edit Registration Fee"}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Category
              </span>
              <input
                type="text"
                value={String(draft.category ?? "")}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                placeholder="e.g. Author (Academia)"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                required
              />
            </label>

            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Early Bird Price
              </span>
              <input
                type="text"
                value={String(draft.early_bird ?? "")}
                onChange={(e) => setDraft({ ...draft, early_bird: e.target.value })}
                placeholder="e.g. $250"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                required
              />
            </label>

            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Regular Price
              </span>
              <input
                type="text"
                value={String(draft.regular ?? "")}
                onChange={(e) => setDraft({ ...draft, regular: e.target.value })}
                placeholder="e.g. $350"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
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
                onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
          </div>

          <div className="flex gap-2 pt-2 border-t border-white/10">
            <button
              type="submit"
              disabled={crud.saving}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 shadow-[0_0_15px_rgba(37,99,235,0.4)]"
            >
              {crud.saving ? "Saving…" : "Save Fee"}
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
          <div className="text-5xl mb-4">💵</div>
          <h3 className="font-display text-lg font-bold text-white mb-2">
            {fees.length === 0
              ? `No registration fees for ${year}`
              : `No results for "${search}"`}
          </h3>
          <p className="text-sm text-gray-400 mb-6 max-w-md mx-auto">
            {fees.length === 0
              ? "Add pricing categories like Author (Academia), Student, Industry, etc."
              : "Try a different search term."}
          </p>
          {fees.length === 0 ? (
            <button
              onClick={openCreate}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              + Add First Fee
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

      {/* Fee cards grid */}
      {sorted.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sorted.map((f, idx) => {
            const save = savings(f.early_bird, f.regular);
            const color = catColor(idx);
            return (
              <div
                key={f.id}
                draggable
                onDragStart={(e) => {
                  setDragId(f.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setDragOverId(null);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragId !== null && dragId !== f.id) setDragOverId(f.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === f.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(f.id);
                }}
                className={`glass rounded-2xl p-5 border transition-all flex flex-col group cursor-grab active:cursor-grabbing ${
                  dragOverId === f.id
                    ? "border-secondary/60 ring-2 ring-secondary/40"
                    : "border-white/10 hover:border-primary-400/40"
                } ${dragId === f.id ? "opacity-40" : ""}`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br border flex items-center justify-center text-base shrink-0 ${color}`}>
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div className="flex items-center gap-1.5">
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
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-400 font-semibold">
                      #{f.sort_order}
                    </span>
                  </div>
                </div>

                {/* Category name */}
                <h3 className="font-display text-base font-bold text-white mb-4">
                  {f.category}
                </h3>

                {/* Prices */}
                <div className="space-y-2 flex-1">
                  {/* Early bird */}
                  <div className="rounded-xl p-3 bg-secondary/10 border border-secondary/30 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-secondary font-bold">
                        Early Bird
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">By March 31</p>
                    </div>
                    <p className="font-display text-xl font-extrabold text-secondary">
                      {f.early_bird}
                    </p>
                  </div>

                  {/* Regular */}
                  <div className="rounded-xl p-3 bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                        Regular
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">After deadline</p>
                    </div>
                    <p className="font-display text-xl font-extrabold text-white">
                      {f.regular}
                    </p>
                  </div>
                </div>

                {/* Savings badge */}
                {save && (
                  <div className="mt-3 text-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                      💰 {save} with early bird
                    </span>
                  </div>
                )}

                {/* Actions */}
                <div className="mt-4 pt-3 border-t border-white/10 flex gap-1.5">
                  <button
                    onClick={() => openEdit(f)}
                    className="flex-1 text-xs px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setConfirmDelete(f)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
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
        title="Delete Fee Category?"
        description={
          confirmDelete
            ? `This will permanently remove "${confirmDelete.category}". This action cannot be undone.`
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
