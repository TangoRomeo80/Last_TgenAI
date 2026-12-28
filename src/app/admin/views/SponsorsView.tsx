"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";

export interface SponsorItem {
  id: number;
  year: number;
  badge: string;
  heading: string;
  name: string;
  location: string;
  logo_path: string;
  sort_order: number;
}

export function SponsorsView({
  sponsors,
  year,
}: {
  sponsors: SponsorItem[];
  year: number;
}) {
  const crud = useCrud("supporting_institutions", year);
  const toast = useToast();
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmDelete, setConfirmDelete] = useState<SponsorItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [...sponsors].sort((a, b) => a.sort_order - b.sort_order);
    if (!q) return list;
    return list.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.heading?.toLowerCase().includes(q) ||
        s.badge?.toLowerCase().includes(q) ||
        s.location?.toLowerCase().includes(q)
    );
  }, [sponsors, search]);

  function openCreate() {
    setDraft({
      year,
      badge: "",
      heading: "",
      name: "",
      location: "",
      logo_path: "",
      sort_order: sponsors.length,
    });
    crud.startCreate();
  }

  function openEdit(s: SponsorItem) {
    setDraft({ ...s });
    crud.startEdit(s as unknown as Record<string, unknown>);
  }

  async function save(data: Record<string, unknown>) {
    try {
      await crud.handleSave(data);
      toast.show(crud.creating ? "Sponsor added" : "Sponsor updated");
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
      toast.show("Sponsor deleted");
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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500/30 to-primary-500/20 border border-amber-400/30 flex items-center justify-center text-xl">
            🤝
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Sponsors <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {sponsors.length} sponsor{sponsors.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <button
          onClick={openCreate}
          className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-[0_0_15px_rgba(37,99,235,0.4)] flex items-center gap-1.5"
        >
          + Add Sponsor
        </button>
      </div>

      {sponsors.length > 0 && (
        <div className="relative max-w-md">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sponsors..."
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
            {crud.creating ? "Add Sponsor" : "Edit Sponsor"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Badge</span>
              <input
                type="text"
                value={String(draft.badge ?? "")}
                onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
                placeholder="e.g. Host / Supporting Institution"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Heading</span>
              <input
                type="text"
                value={String(draft.heading ?? "")}
                onChange={(e) => setDraft({ ...draft, heading: e.target.value })}
                placeholder="e.g. Supporting Institution"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Name</span>
              <input
                type="text"
                value={String(draft.name ?? "")}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. American International University-Bangladesh (AIUB)"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                required
              />
            </label>
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Location</span>
              <input
                type="text"
                value={String(draft.location ?? "")}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                placeholder="e.g. Dhaka, Bangladesh"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">Logo Path</span>
              <input
                type="text"
                value={String(draft.logo_path ?? "")}
                onChange={(e) => setDraft({ ...draft, logo_path: e.target.value })}
                placeholder="/assets/aiub.png"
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
              {crud.saving ? "Saving…" : "Save Sponsor"}
            </button>
            <button type="button" onClick={crud.cancel} className="px-5 py-2.5 rounded-xl border border-white/15 hover:border-white/30 text-gray-300 text-sm font-medium hover:bg-white/5 transition">
              Cancel
            </button>
          </div>
        </form>
      )}

      {sorted.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sorted.map((s) => (
            <div
              key={s.id}
              className="glass rounded-2xl border border-white/10 hover:border-primary-400/40 transition p-5 flex flex-col"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-16 h-16 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                  {s.logo_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.logo_path}
                      alt={s.name}
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <span className="text-2xl">🤝</span>
                  )}
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-400 font-semibold">
                  #{s.sort_order}
                </span>
              </div>

              {s.badge && (
                <span className="self-start text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary-500/15 border border-primary-400/30 text-primary-300 mb-2">
                  {s.badge}
                </span>
              )}

              {s.heading && (
                <p className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                  {s.heading}
                </p>
              )}

              <h3 className="font-display text-base font-bold text-white mt-1">{s.name}</h3>
              {s.location && (
                <p className="text-xs text-gray-400 mt-1">📍 {s.location}</p>
              )}

              <div className="mt-4 pt-3 border-t border-white/10 flex gap-2">
                <button
                  onClick={() => openEdit(s)}
                  className="flex-1 text-xs px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition"
                >
                  Edit
                </button>
                <button
                  onClick={() => setConfirmDelete(s)}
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
          <div className="text-5xl mb-4">🤝</div>
          <h3 className="font-display text-lg font-bold text-white mb-2">
            {sponsors.length === 0
              ? `No sponsors for ${year}`
              : `No results for "${search}"`}
          </h3>
          {sponsors.length === 0 && (
            <button
              onClick={openCreate}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              + Add First Sponsor
            </button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Sponsor?"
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
