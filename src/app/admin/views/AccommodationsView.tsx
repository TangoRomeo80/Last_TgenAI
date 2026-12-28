"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";

export interface AccommodationItem {
  id: number;
  year: number;
  name: string;
  info: string;
  map_url: string;
  website_url: string;
  sort_order: number;
}

export function AccommodationsView({
  accommodations,
  year,
}: {
  accommodations: AccommodationItem[];
  year: number;
}) {
  const crud = useCrud("accommodations", year);
  const toast = useToast();
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmDelete, setConfirmDelete] = useState<AccommodationItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");

  const [dragId, setDragId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [...accommodations].sort((a, b) => a.sort_order - b.sort_order);
    if (!q) return list;
    return list.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.info?.toLowerCase().includes(q)
    );
  }, [accommodations, search]);

  function openCreate() {
    setDraft({
      year,
      name: "",
      info: "",
      map_url: "",
      website_url: "",
      sort_order: accommodations.length,
    });
    crud.startCreate();
  }

  function openEdit(a: AccommodationItem) {
    setDraft({ ...a });
    crud.startEdit(a as unknown as Record<string, unknown>);
  }

  async function save(data: Record<string, unknown>) {
    try {
      await crud.handleSave(data);
      toast.show(crud.creating ? "Accommodation added" : "Accommodation updated");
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
      toast.show("Accommodation deleted");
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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500/30 to-primary-500/20 border border-indigo-400/30 flex items-center justify-center text-xl">
            🏨
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Accommodations <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {accommodations.length} hotel{accommodations.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <button
          onClick={openCreate}
          className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-[0_0_15px_rgba(37,99,235,0.4)] flex items-center gap-1.5"
        >
          + Add Hotel
        </button>
      </div>

      {accommodations.length > 0 && (
        <div className="relative max-w-md">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hotels..."
            className="w-full pl-3 pr-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white placeholder-gray-400 focus:border-secondary/70 focus:outline-none"
          />
        </div>
      )}

      {editing && (
        <form
          onSubmit={(e) => { e.preventDefault(); save(draft); }}
          className="glass rounded-3xl p-6 border border-primary-400/30 space-y-4 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-500 via-secondary to-primary-500" />
          <h3 className="font-display text-lg font-bold text-white">
            {crud.creating ? "Add Accommodation" : "Edit Accommodation"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Hotel Name</span>
              <input
                type="text"
                value={String(draft.name ?? "")}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                required
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Info</span>
              <textarea
                rows={3}
                value={String(draft.info ?? "")}
                onChange={(e) => setDraft({ ...draft, info: e.target.value })}
                placeholder="Distance from venue, pricing, amenities..."
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Website URL</span>
              <input
                type="url"
                value={String(draft.website_url ?? "")}
                onChange={(e) => setDraft({ ...draft, website_url: e.target.value })}
                placeholder="https://hotel.example.com"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Map URL</span>
              <input
                type="url"
                value={String(draft.map_url ?? "")}
                onChange={(e) => setDraft({ ...draft, map_url: e.target.value })}
                placeholder="https://maps.google.com/?q=..."
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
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
          </div>
          <div className="flex gap-2 pt-2 border-t border-white/10">
            <button type="submit" disabled={crud.saving} className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 shadow-[0_0_15px_rgba(37,99,235,0.4)]">
              {crud.saving ? "Saving…" : "Save Accommodation"}
            </button>
            <button type="button" onClick={crud.cancel} className="px-5 py-2.5 rounded-xl border border-white/15 hover:border-white/30 text-gray-300 text-sm font-medium hover:bg-white/5 transition">
              Cancel
            </button>
          </div>
        </form>
      )}

      {sorted.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sorted.map((a) => (
            <div
              key={a.id}
              className="glass rounded-2xl border border-white/10 hover:border-primary-400/40 transition p-5 flex flex-col"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/25 to-primary-500/10 border border-indigo-400/30 flex items-center justify-center text-lg shrink-0">
                  🏨
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-400 font-semibold">
                  #{a.sort_order}
                </span>
              </div>

              <h3 className="font-display text-base font-bold text-white mb-2">{a.name}</h3>
              {a.info && (
                <p className="text-xs text-gray-400 leading-relaxed mb-4 flex-1">{a.info}</p>
              )}

              <div className="flex flex-wrap gap-2 mt-2">
                {a.website_url && (
                  <a
                    href={a.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-3 py-1.5 rounded-lg bg-primary-600/20 hover:bg-primary-600/40 text-primary-200 font-medium transition"
                  >
                    Website ↗
                  </a>
                )}
                {a.map_url && (
                  <a
                    href={a.map_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-3 py-1.5 rounded-lg bg-secondary/10 hover:bg-secondary/20 text-secondary font-medium transition"
                  >
                    Map ↗
                  </a>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex gap-2">
                <button
                  onClick={() => openEdit(a)}
                  className="flex-1 text-xs px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition"
                >
                  Edit
                </button>
                <button
                  onClick={() => setConfirmDelete(a)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {sorted.length === 0 && !editing && (
        <div className="glass rounded-2xl p-10 border border-white/10 text-center">
          <div className="text-5xl mb-4">🏨</div>
          <h3 className="font-display text-lg font-bold text-white mb-2">
            {accommodations.length === 0
              ? `No accommodations for ${year}`
              : `No results for "${search}"`}
          </h3>
          {accommodations.length === 0 && (
            <button
              onClick={openCreate}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              + Add First Hotel
            </button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Accommodation?"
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
