"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";

export interface SpeakerRow {
  id: number;
  year: number;
  name: string;
  title: string;
  image: string;
  bio: string;
  sort_order: number;
}

export function SpeakersView({
  speakers,
  year,
}: {
  speakers: SpeakerRow[];
  year: number;
}) {
  const crud = useCrud("speakers", year);
  const toast = useToast();
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmDelete, setConfirmDelete] = useState<SpeakerRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setDraft({ year, name: "", title: "", image: "", bio: "", sort_order: speakers.length });
    crud.startCreate();
  }

  function openEdit(s: SpeakerRow) {
    setDraft({ ...s });
    crud.startEdit(s as unknown as Record<string, unknown>);
  }

  async function save(data: Record<string, unknown>) {
    try {
      await crud.handleSave(data);
      toast.show(crud.creating ? "Speaker added" : "Speaker updated");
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
      toast.show("Speaker deleted");
      setConfirmDelete(null);
      router.refresh();
    } catch {
      toast.show("Delete failed", "error");
    } finally {
      setDeleting(false);
    }
  }

  const editing = crud.editing || crud.creating;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-pink-500/30 to-primary-500/20 border border-pink-400/30 flex items-center justify-center text-xl">
            🎙️
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Speakers <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {speakers.length} speaker{speakers.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <button
          onClick={openCreate}
          className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-[0_0_15px_rgba(37,99,235,0.4)] flex items-center gap-1.5"
        >
          + Add Speaker
        </button>
      </div>

      {editing && (
        <form
          onSubmit={(e) => { e.preventDefault(); save(draft); }}
          className="glass rounded-3xl p-6 border border-primary-400/30 space-y-4 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-500 via-secondary to-primary-500" />
          <h3 className="font-display text-lg font-bold text-white">
            {crud.creating ? "Add Speaker" : "Edit Speaker"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Name</span>
              <input
                type="text"
                value={String(draft.name ?? "")}
                onChange={(e) => setDraft({ ...draft, name: e.target.value || null })}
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
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Title</span>
              <input
                type="text"
                value={String(draft.title ?? "")}
                onChange={(e) => setDraft({ ...draft, title: e.target.value || null })}
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Image path</span>
              <input
                type="text"
                value={String(draft.image ?? "")}
                onChange={(e) => setDraft({ ...draft, image: e.target.value || null })}
                placeholder="/assets/name.jpg"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Bio</span>
              <textarea
                rows={4}
                value={String(draft.bio ?? "")}
                onChange={(e) => setDraft({ ...draft, bio: e.target.value || null })}
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
          </div>
          <div className="flex gap-2 pt-2 border-t border-white/10">
            <button type="submit" disabled={crud.saving} className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 shadow-[0_0_15px_rgba(37,99,235,0.4)]">
              {crud.saving ? "Saving…" : "Save Speaker"}
            </button>
            <button type="button" onClick={crud.cancel} className="px-5 py-2.5 rounded-xl border border-white/15 hover:border-white/30 text-gray-300 text-sm font-medium hover:bg-white/5 transition">
              Cancel
            </button>
          </div>
        </form>
      )}

      {speakers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {speakers.map((s) => (
            <div key={s.id} className="glass rounded-2xl border border-white/10 p-4 flex gap-4">
              {s.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.image} alt={s.name} className="w-20 h-20 rounded-xl object-cover shrink-0 border border-white/10" />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-white/5 shrink-0 flex items-center justify-center text-2xl">🎙️</div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-white truncate">{s.name}</h3>
                <p className="text-xs text-primary-300 mt-0.5 line-clamp-2">{s.title}</p>
                <p className="text-xs text-gray-400 mt-2 line-clamp-2">{s.bio}</p>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => openEdit(s)} className="text-xs px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition">
                    Edit
                  </button>
                  <button onClick={() => setConfirmDelete(s)} className="text-xs px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition">
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Speaker?"
        description={confirmDelete ? `This will permanently remove "${confirmDelete.name}". This action cannot be undone.` : ""}
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onCancel={() => !deleting && setConfirmDelete(null)}
        onConfirm={doDelete}
      />
    </div>
  );
}
