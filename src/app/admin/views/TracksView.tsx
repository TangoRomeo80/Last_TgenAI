"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";
import { reorderTracks } from "../actions";

export interface TrackRow {
  id: number;
  year: number;
  title: string;
  description: string;
  sort_order: number;
}

export function TracksView({
  tracks: initialTracks,
  year,
}: {
  tracks: TrackRow[];
  year: number;
}) {
  const crud = useCrud("tracks", year);
  const toast = useToast();
  const router = useRouter();
  const [tracks, setTracks] = useState<TrackRow[]>(initialTracks);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmDelete, setConfirmDelete] = useState<TrackRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  function openCreate() {
    setDraft({ year, title: "", description: "", sort_order: tracks.length });
    crud.startCreate();
  }

  function openEdit(t: TrackRow) {
    setDraft({ ...t });
    crud.startEdit(t as unknown as Record<string, unknown>);
  }

  async function save(data: Record<string, unknown>) {
    const editingId = (crud.editing as { id?: number } | null)?.id;
    if (editingId) {
      const existing = tracks.find((t) => t.id === editingId);
      if (
        existing &&
        String(data.title ?? "") === String(existing.title ?? "") &&
        String(data.description ?? "") === String(existing.description ?? "") &&
        Number(data.sort_order ?? 0) === Number(existing.sort_order ?? 0)
      ) {
        toast.show("No changes to save — track is the same as current");
        return;
      }
    }
    try {
      await crud.handleSave(data);
      toast.show(crud.creating ? "Track added" : "Track updated");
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
      toast.show("Track deleted");
      setConfirmDelete(null);
      setTracks((prev) => prev.filter((t) => t.id !== confirmDelete.id));
      router.refresh();
    } catch {
      toast.show("Delete failed", "error");
    } finally {
      setDeleting(false);
    }
  }

  async function persistOrder(list: TrackRow[]) {
    setSavingOrder(true);
    try {
      await reorderTracks(list.map((t) => t.id));
      toast.show("Track order updated");
      router.refresh();
    } catch {
      toast.show("Failed to save order", "error");
      setTracks(initialTracks);
    } finally {
      setSavingOrder(false);
    }
  }

  function handleDragStart(id: number) {
    setDraggedId(id);
  }

  function handleDragOver(e: React.DragEvent, targetId: number) {
    e.preventDefault();
    if (draggedId === null || draggedId === targetId) return;
    setDragOverId(targetId);

    setTracks((prev) => {
      const fromIndex = prev.findIndex((t) => t.id === draggedId);
      const toIndex = prev.findIndex((t) => t.id === targetId);
      if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }

  function handleDragEnd() {
    const changed = draggedId !== null;
    setDragOverId(null);
    setDraggedId(null);
    if (changed) {
      persistOrder(tracks);
    }
  }

  const editing = crud.editing || crud.creating;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500/30 to-secondary/20 border border-primary-400/30 flex items-center justify-center text-xl">
            🧭
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Tracks <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {tracks.length} track{tracks.length === 1 ? "" : "s"} · drag cards to reorder
            </p>
          </div>
        </div>
        <button
          onClick={openCreate}
          disabled={savingOrder}
          className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-[0_0_15px_rgba(37,99,235,0.4)] flex items-center gap-1.5 disabled:opacity-60"
        >
          + Add Track
        </button>
      </div>

      {editing && (
        <form
          onSubmit={(e) => { e.preventDefault(); save(draft); }}
          className="glass rounded-3xl p-6 border border-primary-400/30 space-y-4 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-500 via-secondary to-primary-500" />
          <h3 className="font-display text-lg font-bold text-white">
            {crud.creating ? "Add Track" : "Edit Track"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Title</span>
              <input
                type="text"
                value={String(draft.title ?? "")}
                onChange={(e) => setDraft({ ...draft, title: e.target.value || null })}
                placeholder="e.g. Generative AI in Diagnostics"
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
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Description</span>
              <textarea
                rows={4}
                value={String(draft.description ?? "")}
                onChange={(e) => setDraft({ ...draft, description: e.target.value || null })}
                placeholder="Describe the scope of this track..."
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                required
              />
            </label>
          </div>
          <div className="flex gap-2 pt-2 border-t border-white/10">
            <button type="submit" disabled={crud.saving} className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 shadow-[0_0_15px_rgba(37,99,235,0.4)]">
              {crud.saving ? "Saving…" : "Save Track"}
            </button>
            <button type="button" onClick={crud.cancel} className="px-5 py-2.5 rounded-xl border border-white/15 hover:border-white/30 text-gray-300 text-sm font-medium hover:bg-white/5 transition">
              Cancel
            </button>
          </div>
        </form>
      )}

      {tracks.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {tracks.map((t, idx) => {
            const isDragged = draggedId === t.id;
            const isOver = dragOverId === t.id && draggedId !== t.id;
            return (
              <div
                key={t.id}
                draggable={!savingOrder}
                onDragStart={() => handleDragStart(t.id)}
                onDragOver={(e) => handleDragOver(e, t.id)}
                onDragEnd={handleDragEnd}
                onDrop={(e) => { e.preventDefault(); handleDragEnd(); }}
                className={`glass rounded-2xl p-6 border transition relative overflow-hidden group flex flex-col justify-between cursor-grab active:cursor-grabbing select-none ${
                  isDragged
                    ? "opacity-40 scale-[0.98] border-primary-400/60"
                    : isOver
                    ? "border-secondary/70 shadow-[0_0_25px_rgba(56,189,248,0.25)] scale-[1.01]"
                    : "border-white/10 hover:border-primary-400/40"
                }`}
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-primary-600/10 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110 pointer-events-none" />
                <div className="flex items-center justify-between gap-2 mb-2 relative">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                    #{idx + 1}
                  </span>
                  <span className="text-gray-500 group-hover:text-gray-300 text-sm" title="Drag to reorder">
                    ⋮⋮
                  </span>
                </div>
                <div className="relative">
                  <h3 className="text-lg font-bold text-white mb-2">{t.title}</h3>
                  <p className="text-gray-400 text-xs sm:text-sm leading-relaxed">{t.description}</p>
                </div>
                <div className="flex items-center gap-2 mt-5 pt-3 border-t border-white/10 relative">
                  <button
                    type="button"
                    onClick={() => openEdit(t)}
                    className="flex-1 text-xs px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition"
                  >
                    Update
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(t)}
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

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Track?"
        description={confirmDelete ? `This will permanently remove "${confirmDelete.title}". This action cannot be undone.` : ""}
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onCancel={() => !deleting && setConfirmDelete(null)}
        onConfirm={doDelete}
      />
    </div>
  );
}
