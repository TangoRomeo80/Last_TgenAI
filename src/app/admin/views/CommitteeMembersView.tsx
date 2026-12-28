"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";

export interface CommitteeMemberAdmin {
  id: number;
  group_id: number;
  name: string;
  affiliation: string;
  sort_order: number;
  group_title: string;
}

export interface CommitteeGroupOption {
  id: number;
  title: string;
}

/* Deterministic color per group */
const GROUP_COLORS = [
  "from-primary-500/30 to-secondary/20 border-primary-400/30 text-primary-300",
  "from-purple-500/30 to-fuchsia-500/20 border-purple-400/30 text-purple-300",
  "from-emerald-500/30 to-teal-500/20 border-emerald-400/30 text-emerald-300",
  "from-amber-500/30 to-orange-500/20 border-amber-400/30 text-amber-300",
  "from-pink-500/30 to-rose-500/20 border-pink-400/30 text-pink-300",
  "from-cyan-500/30 to-sky-500/20 border-cyan-400/30 text-cyan-300",
  "from-indigo-500/30 to-blue-500/20 border-indigo-400/30 text-indigo-300",
  "from-lime-500/30 to-green-500/20 border-lime-400/30 text-lime-300",
];

function groupColor(groupId: number) {
  return GROUP_COLORS[groupId % GROUP_COLORS.length];
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

export function CommitteeMembersView({
  rows,
  groups,
  year,
}: {
  rows: CommitteeMemberAdmin[];
  groups: CommitteeGroupOption[];
  year: number;
}) {
  const crud = useCrud("committee_members", year);
  const toast = useToast();
  const router = useRouter();

  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmDelete, setConfirmDelete] = useState<CommitteeMemberAdmin | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState("");
  const [filterGroup, setFilterGroup] = useState<number | "all">("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const grouped = useMemo(
    () =>
      groups.map((g) => ({
        ...g,
        members: rows
          .filter((r) => r.group_id === g.id)
          .sort((a, b) => a.sort_order - b.sort_order),
      })),
    [groups, rows]
  );

  const visibleGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return grouped
      .filter((g) => (filterGroup === "all" ? true : g.id === filterGroup))
      .map((g) => ({
        ...g,
        members: q
          ? g.members.filter(
              (m) =>
                m.name.toLowerCase().includes(q) ||
                m.affiliation.toLowerCase().includes(q) ||
                g.title.toLowerCase().includes(q)
            )
          : g.members,
      }))
      .filter((g) => g.members.length > 0);
  }, [grouped, search, filterGroup]);

  const totalVisible = visibleGroups.reduce((s, g) => s + g.members.length, 0);

  function openCreate() {
    setDraft({
      group_id: filterGroup !== "all" ? filterGroup : groups[0]?.id ?? null,
      name: "",
      affiliation: "",
      sort_order: 0,
    });
    crud.startCreate();
  }

  function openEdit(m: CommitteeMemberAdmin) {
    setDraft({
      id: m.id,
      group_id: m.group_id,
      name: m.name,
      affiliation: m.affiliation,
      sort_order: m.sort_order,
    });
    crud.startEdit(m as unknown as Record<string, unknown>);
  }

  async function save(data: Record<string, unknown>) {
    try {
      await crud.handleSave(data);
      toast.show(crud.creating ? "Member added" : "Member updated");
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
      toast.show("Member deleted");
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
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-secondary/30 to-primary-500/20 border border-secondary/30 flex items-center justify-center text-xl">
            🧑‍💼
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Committee Members
              <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {rows.length} member{rows.length === 1 ? "" : "s"} · {groups.length} group{groups.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-white/5 border border-white/10">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-md transition ${
                viewMode === "grid" ? "bg-primary-600 text-white" : "text-gray-400 hover:text-white"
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
                viewMode === "list" ? "bg-primary-600 text-white" : "text-gray-400 hover:text-white"
              }`}
              title="List view"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>

          <button
            onClick={openCreate}
            disabled={groups.length === 0}
            className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-[0_0_15px_rgba(37,99,235,0.4)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
            title={groups.length === 0 ? "Create a committee group first" : ""}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Add Member
          </button>
        </div>
      </div>

      {/* No groups warning */}
      {groups.length === 0 && (
        <div className="glass rounded-2xl p-6 border border-amber-400/30 text-center">
          <p className="text-amber-300 text-sm font-medium">
            ⚠️ No committee groups exist for {year} yet
          </p>
          <p className="text-gray-400 text-xs mt-1">
            Create groups in the <strong>Committee Groups</strong> tab first.
          </p>
        </div>
      )}

      {/* Filter + search toolbar */}
      {groups.length > 0 && (
        <div className="space-y-3">
          {/* Group filter pills */}
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setFilterGroup("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition border ${
                filterGroup === "all"
                  ? "bg-primary-600 border-primary-400 text-white"
                  : "bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              All groups
              <span className="ml-1.5 text-[10px] opacity-70">
                {rows.length}
              </span>
            </button>
            {grouped.map((g) => (
              <button
                key={g.id}
                onClick={() => setFilterGroup(g.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition border ${
                  filterGroup === g.id
                    ? "bg-primary-600 border-primary-400 text-white"
                    : "bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {g.title}
                <span className="ml-1.5 text-[10px] opacity-70">
                  {g.members.length}
                </span>
              </button>
            ))}
          </div>

          {/* Search bar */}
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
              placeholder="Search name, affiliation, group..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white placeholder-gray-400 focus:border-secondary/70 focus:outline-none"
            />
          </div>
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
              {crud.creating ? "Add Committee Member" : "Edit Committee Member"}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Group
              </span>
              <select
                value={Number(draft.group_id ?? 0)}
                onChange={(e) =>
                  setDraft({ ...draft, group_id: Number(e.target.value) || null })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                required
              >
                <option value={0}>— Select a group —</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Name
              </span>
              <input
                type="text"
                value={String(draft.name ?? "")}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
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
                Affiliation
              </span>
              <input
                type="text"
                value={String(draft.affiliation ?? "")}
                onChange={(e) =>
                  setDraft({ ...draft, affiliation: e.target.value })
                }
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
              {crud.saving ? "Saving…" : "Save Member"}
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
      {groups.length > 0 && visibleGroups.length === 0 && !editing && (
        <div className="glass rounded-2xl p-10 border border-white/10 text-center">
          <div className="text-5xl mb-4">🧑‍💼</div>
          <h3 className="font-display text-lg font-bold text-white mb-2">
            {rows.length === 0 ? `No members for ${year}` : `No results`}
          </h3>
          <p className="text-sm text-gray-400 mb-6 max-w-md mx-auto">
            {rows.length === 0
              ? "Add the first committee member to get started."
              : "Try a different search term or filter."}
          </p>
          {rows.length === 0 ? (
            <button
              onClick={openCreate}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              + Add First Member
            </button>
          ) : (
            <button
              onClick={() => {
                setSearch("");
                setFilterGroup("all");
              }}
              className="px-4 py-2 rounded-lg border border-white/15 text-gray-300 text-sm"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Visible count when filtering */}
      {(search.trim() || filterGroup !== "all") && visibleGroups.length > 0 && (
        <p className="text-xs text-gray-400">
          Showing <strong className="text-white">{totalVisible}</strong> of{" "}
          {rows.length} members
        </p>
      )}

      {/* Grouped display */}
      {visibleGroups.length > 0 && (
        <div className="space-y-6">
          {visibleGroups.map((g) => {
            const color = groupColor(g.id);
            return (
              <div key={g.id}>
                {/* Group header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-8 h-8 rounded-lg bg-gradient-to-br border flex items-center justify-center text-sm font-bold shrink-0 ${color}`}>
                      {initials(g.title)}
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        {g.title}
                      </h3>
                      <p className="text-[11px] text-gray-400">
                        {g.members.length} member{g.members.length === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Grid view */}
                {viewMode === "grid" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {g.members.map((m) => (
                      <div
                        key={m.id}
                        className="glass rounded-2xl p-4 border border-white/10 hover:border-primary-400/40 transition flex flex-col group"
                      >
                        <div className="flex items-start gap-3 mb-3">
                          <div className={`w-11 h-11 rounded-xl bg-gradient-to-br border flex items-center justify-center text-sm font-bold shrink-0 ${color}`}>
                            {initials(m.name)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-white truncate">
                              {m.name}
                            </p>
                            <p className="text-[11px] text-gray-400 line-clamp-2 mt-0.5">
                              {m.affiliation}
                            </p>
                          </div>
                        </div>

                        <div className="mt-auto pt-3 border-t border-white/10 flex gap-1.5">
                          <button
                            onClick={() => openEdit(m)}
                            className="flex-1 text-[11px] px-2 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => setConfirmDelete(m)}
                            className="text-[11px] px-2 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  /* List view */
                  <div className="glass rounded-2xl border border-white/10 overflow-hidden divide-y divide-white/5">
                    {g.members.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center gap-3 p-3 hover:bg-white/[0.03] transition"
                      >
                        <div className={`w-9 h-9 rounded-lg bg-gradient-to-br border flex items-center justify-center text-xs font-bold shrink-0 ${color}`}>
                          {initials(m.name)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {m.name}
                          </p>
                          <p className="text-[11px] text-gray-400 truncate">
                            {m.affiliation}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => openEdit(m)}
                            className="text-[11px] px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => setConfirmDelete(m)}
                            className="text-[11px] px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation dialog */}
      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Member?"
        description={
          confirmDelete
            ? `This will permanently remove "${confirmDelete.name}" from ${confirmDelete.group_title}. This action cannot be undone.`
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
