"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";

export interface VenueItem {
  id: number;
  year: number;
  name: string;
  address: string;
  map_embed_url: string;
  map_link_url: string;
}

export function VenuesView({
  venues,
  year,
}: {
  venues: VenueItem[];
  year: number;
}) {
  const crud = useCrud("venues", year);
  const toast = useToast();
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmDelete, setConfirmDelete] = useState<VenueItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setDraft({
      year,
      name: "",
      address: "",
      map_embed_url: "",
      map_link_url: "",
    });
    crud.startCreate();
  }

  function openEdit(v: VenueItem) {
    setDraft({ ...v });
    crud.startEdit(v as unknown as Record<string, unknown>);
  }

  async function save(data: Record<string, unknown>) {
    try {
      await crud.handleSave(data);
      toast.show(crud.creating ? "Venue added" : "Venue updated");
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
      toast.show("Venue deleted");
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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-red-500/30 to-primary-500/20 border border-red-400/30 flex items-center justify-center text-xl">
            📍
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Venues <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {venues.length} venue{venues.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <button
          onClick={openCreate}
          className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-[0_0_15px_rgba(37,99,235,0.4)] flex items-center gap-1.5"
        >
          + Add Venue
        </button>
      </div>

      {editing && (
        <form
          onSubmit={(e) => { e.preventDefault(); save(draft); }}
          className="glass rounded-3xl p-6 border border-primary-400/30 space-y-4 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-500 via-secondary to-primary-500" />
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-500/20 border border-primary-400/30 flex items-center justify-center text-primary-300">
              {crud.creating ? "✚" : "✎"}
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              {crud.creating ? "Add Venue" : "Edit Venue"}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Name</span>
              <input
                type="text"
                value={String(draft.name ?? "")}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. AIUB Campus"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                required
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Address</span>
              <input
                type="text"
                value={String(draft.address ?? "")}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                placeholder="Full street address"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Map Embed URL</span>
              <input
                type="url"
                value={String(draft.map_embed_url ?? "")}
                onChange={(e) => setDraft({ ...draft, map_embed_url: e.target.value })}
                placeholder="https://www.google.com/maps/embed?..."
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Map Link URL</span>
              <input
                type="url"
                value={String(draft.map_link_url ?? "")}
                onChange={(e) => setDraft({ ...draft, map_link_url: e.target.value })}
                placeholder="https://maps.google.com/?q=..."
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
          </div>
          <div className="flex gap-2 pt-2 border-t border-white/10">
            <button type="submit" disabled={crud.saving} className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 shadow-[0_0_15px_rgba(37,99,235,0.4)]">
              {crud.saving ? "Saving…" : "Save Venue"}
            </button>
            <button type="button" onClick={crud.cancel} className="px-5 py-2.5 rounded-xl border border-white/15 hover:border-white/30 text-gray-300 text-sm font-medium hover:bg-white/5 transition">
              Cancel
            </button>
          </div>
        </form>
      )}

      {venues.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {venues.map((v) => (
            <div
              key={v.id}
              className="glass rounded-2xl border border-white/10 hover:border-primary-400/40 transition overflow-hidden flex flex-col"
            >
              {v.map_embed_url ? (
                <div className="w-full h-48 border-b border-white/10 bg-black/40">
                  <iframe
                    src={v.map_embed_url}
                    title={v.name}
                    className="w-full h-full"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : (
                <div className="w-full h-32 border-b border-white/10 bg-white/[0.02] flex items-center justify-center text-4xl text-gray-600">
                  📍
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-display text-lg font-bold text-white">{v.name}</h3>
                {v.address && (
                  <p className="text-xs text-gray-400 mt-1 leading-relaxed">{v.address}</p>
                )}
                <div className="mt-4 flex items-center gap-2">
                  {v.map_link_url && (
                    <a
                      href={v.map_link_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs px-3 py-1.5 rounded-lg bg-primary-600/20 hover:bg-primary-600/40 text-primary-200 font-medium transition"
                    >
                      Open in Maps ↗
                    </a>
                  )}
                  <button
                    onClick={() => openEdit(v)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setConfirmDelete(v)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition"
                  >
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
        title="Delete Venue?"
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
