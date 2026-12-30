"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";
import { reorderAboutFeatures } from "../actions";

export interface AboutFeatureRow {
  id: number;
  year: number;
  title: string;
  description: string;
  icon_path: string;
  sort_order: number;
}

const DEFAULT_ICON = "M12 4v16m8-8H4";

export function AboutFeaturesView({
  features,
  year,
}: {
  features: AboutFeatureRow[];
  year: number;
}) {
  const crud = useCrud("about_features", year);
  const toast = useToast();
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmDelete, setConfirmDelete] = useState<AboutFeatureRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [dragId, setDragId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  async function handleDrop(targetId: number) {
    if (dragId === null || dragId === targetId) {
      setDragId(null);
      setDragOverId(null);
      return;
    }
    // Compute new order
    const list = [...filtered].sort((a, b) => a.sort_order - b.sort_order);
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
      await reorderAboutFeatures(newOrderIds);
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [...features].sort((a, b) => a.sort_order - b.sort_order);
    if (!q) return list;
    return list.filter(
      (f) =>
        f.title.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.icon_path.toLowerCase().includes(q)
    );
  }, [features, search]);

  function openCreate() {
    setDraft({
      year,
      title: "",
      description: "",
      icon_path: "",
      sort_order: features.length,
    });
    crud.startCreate();
  }

  function openEdit(f: AboutFeatureRow) {
    setDraft({ ...f });
    crud.startEdit(f as unknown as Record<string, unknown>);
  }

  async function save(data: Record<string, unknown>) {
    try {
      await crud.handleSave(data);
      toast.show(crud.creating ? "Feature added" : "Feature updated");
      router.refresh();
    } catch {
      toast.show("Save failed", "error");
    }
  }

  async function doDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await crud.handleDelete(confirmDelete.id);
      toast.show("Feature deleted");
      router.refresh();
    } catch {
      toast.show("Delete failed", "error");
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  }


  const editing = crud.editing || crud.creating;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500/30 to-primary-500/20 border border-amber-400/30 flex items-center justify-center text-xl">
            ✨
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              About Features
              <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {features.length} feature{features.length === 1 ? "" : "s"} · drag cards to reorder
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
          Add Feature
        </button>
      </div>

      {/* Toolbar: search + view toggle */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px] max-w-md">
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
            placeholder="Search features..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white placeholder-gray-400 focus:border-secondary/70 focus:outline-none"
          />
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-white/5 border border-white/10">
          <button
            onClick={() => setViewMode("grid")}
            className={`p-1.5 rounded-md transition ${
              viewMode === "grid"
                ? "bg-primary-600 text-white"
                : "text-gray-400 hover:text-white"
            }`}
            title="Grid view"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`p-1.5 rounded-md transition ${
              viewMode === "list"
                ? "bg-primary-600 text-white"
                : "text-gray-400 hover:text-white"
            }`}
            title="List view"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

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
              {crud.creating ? "Add Feature" : "Edit Feature"}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Title
              </span>
              <input
                type="text"
                value={String(draft.title ?? "")}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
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
                onChange={(e) =>
                  setDraft({ ...draft, sort_order: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Icon Path (SVG path{" "}
                <code className="text-primary-300 font-mono">d</code> attribute)
              </span>
              <input
                type="text"
                value={String(draft.icon_path ?? "")}
                onChange={(e) =>
                  setDraft({ ...draft, icon_path: e.target.value })
                }
                placeholder="e.g. M9 5H7a2 2 0..."
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm font-mono text-xs focus:border-secondary/70 focus:outline-none"
              />
              {/* Live preview */}
              {Boolean(draft.icon_path) && (
                <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
                  <span>Preview:</span>
                  <span className="w-8 h-8 rounded-lg bg-primary-500/20 border border-primary-400/30 flex items-center justify-center text-primary-400">
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d={String(draft.icon_path || DEFAULT_ICON)}
                      />
                    </svg>
                  </span>
                </div>
              )}
            </label>

            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Description
              </span>
              <textarea
                value={String(draft.description ?? "")}
                onChange={(e) =>
                  setDraft({ ...draft, description: e.target.value })
                }
                rows={3}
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
              {crud.saving ? "Saving…" : "Save Feature"}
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
      {filtered.length === 0 && !editing && (
        <div className="glass rounded-2xl p-10 border border-white/10 text-center">
          <div className="text-5xl mb-4">✨</div>
          <h3 className="font-display text-lg font-bold text-white mb-2">
            {features.length === 0
              ? `No features for ${year}`
              : `No results for "${search}"`}
          </h3>
          <p className="text-sm text-gray-400 mb-6 max-w-md mx-auto">
            {features.length === 0
              ? "Add feature cards to highlight what makes your conference unique."
              : "Try a different search term."}
          </p>
          {features.length === 0 ? (
            <button
              onClick={openCreate}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              + Add First Feature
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

      {/* Grid view */}
      {filtered.length > 0 && viewMode === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((f) => (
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
              className={`glass rounded-2xl p-5 border transition flex flex-col group cursor-grab active:cursor-grabbing ${
                dragOverId === f.id
                  ? "border-secondary/60 ring-2 ring-secondary/40"
                  : "border-white/10 hover:border-primary-400/40"
              } ${dragId === f.id ? "opacity-40" : ""}`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="w-11 h-11 rounded-xl bg-primary-500/20 border border-primary-400/30 flex items-center justify-center text-primary-400 shrink-0 group-hover:scale-110 transition-transform">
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
                      d={f.icon_path || DEFAULT_ICON}
                    />
                  </svg>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* drag grip */}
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
                  {/* Quick reorder */}
                  <div className="flex flex-col">
                  </div>
                </div>
              </div>

              <h4 className="font-display text-base font-bold text-white mb-1.5">
                {f.title}
              </h4>
              <p className="text-xs text-gray-400 leading-relaxed flex-1">
                {f.description}
              </p>

              <div className="mt-4 pt-3 border-t border-white/10 flex gap-1.5">
                <button
                  onClick={() => openEdit(f)}
                  className="flex-1 text-[11px] px-2 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition flex items-center justify-center gap-1"
                >
                  Edit
                </button>
                <button
                  onClick={() => setConfirmDelete(f)}
                  className="text-[11px] px-2 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List view */}
      {filtered.length > 0 && viewMode === "list" && (
        <div className="glass rounded-2xl border border-white/10 overflow-hidden divide-y divide-white/5">
          {filtered.map((f) => (
            <div
              key={f.id}
              className="flex items-center gap-4 p-3 hover:bg-white/[0.03] transition"
            >
              <div className="w-9 h-9 rounded-lg bg-primary-500/20 border border-primary-400/30 flex items-center justify-center text-primary-400 shrink-0">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d={f.icon_path || DEFAULT_ICON}
                  />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {f.title}
                </p>
                <p className="text-xs text-gray-400 truncate">
                  {f.description}
                </p>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-400 font-semibold shrink-0">
                #{f.sort_order}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => openEdit(f)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium"
                >
                  Edit
                </button>
                <button
                  onClick={() => setConfirmDelete(f)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {savingOrder && (
        <div className="fixed bottom-6 right-6 px-4 py-3 rounded-xl glass border border-primary-400/40 text-sm text-white shadow-2xl flex items-center gap-2 z-50">
          <svg className="w-4 h-4 animate-spin text-secondary" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          Saving order…
        </div>
      )}

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Feature?"
        description={
          confirmDelete
            ? `This will permanently remove "${confirmDelete.title}". This action cannot be undone.`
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
