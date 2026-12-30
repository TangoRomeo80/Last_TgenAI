"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";
import { reorderAboutFeatures } from "../actions";

export interface AboutSectionRow {
  id: number;
  year: number;
  heading: string;
  heading_highlight: string;
  intro: string;
  badge: string;
  subheading: string;
  description: string;
}

export interface AboutFeatureRow {
  id: number;
  year: number;
  title: string;
  description: string;
  icon_path: string;
  sort_order: number;
}

const SECTION_FIELDS = [
  { key: "heading", label: "Heading", type: "text" },
  { key: "heading_highlight", label: "Heading Highlight", type: "text" },
  { key: "badge", label: "Badge", type: "text" },
  { key: "subheading", label: "Subheading", type: "text" },
  { key: "intro", label: "Introduction", type: "textarea" },
  { key: "description", label: "Description", type: "textarea" },
];

const DEFAULT_ICON = "M12 4v16m8-8H4";

export function AboutSectionView({
  section,
  features,
  year,
}: {
  section: AboutSectionRow | null;
  features: AboutFeatureRow[];
  year: number;
}) {
  const crud = useCrud("about_sections", year);
  const featureCrud = useCrud("about_features", year);
  const toast = useToast();
  const router = useRouter();

  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [featureDraft, setFeatureDraft] = useState<Record<string, unknown>>({});

  const [confirmDelete, setConfirmDelete] = useState<
    | { kind: "section"; id: number; label: string }
    | { kind: "feature"; id: number; label: string }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const [dragId, setDragId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  /* ---------- Feature filtering ---------- */
  const filteredFeatures = useMemo(() => {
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

  /* ---------- SECTION CRUD ---------- */
  function editSection() {
    if (!section) {
      setDraft({
        year,
        heading: "",
        heading_highlight: "",
        badge: "",
        subheading: "",
        intro: "",
        description: "",
      });
      crud.startCreate();
    } else {
      setDraft({ ...section });
      crud.startEdit(section as unknown as Record<string, unknown>);
    }
  }

  async function saveSection(data: Record<string, unknown>) {
    try {
      await crud.handleSave(data);
      toast.show(section ? "About section updated" : "About section created");
      router.refresh();
    } catch {
      toast.show("Save failed", "error");
    }
  }

  function requestDeleteSection(id: number) {
    setConfirmDelete({
      kind: "section",
      id,
      label: "the entire About section",
    });
  }

  async function doDeleteSection(id: number) {
    setDeleting(true);
    try {
      await crud.handleDelete(id);
      toast.show("About section deleted");
      router.refresh();
    } catch {
      toast.show("Delete failed", "error");
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  }

  /* ---------- FEATURE CRUD ---------- */
  function editFeature(f: AboutFeatureRow) {
    setFeatureDraft({ ...f });
    featureCrud.startEdit(f as unknown as Record<string, unknown>);
  }

  function addFeature() {
    setFeatureDraft({
      year,
      title: "",
      description: "",
      icon_path: "",
      sort_order: features.length,
    });
    featureCrud.startCreate();
  }

  async function saveFeature(data: Record<string, unknown>) {
    try {
      await featureCrud.handleSave(data);
      toast.show(featureCrud.creating ? "Feature added" : "Feature updated");
      router.refresh();
    } catch {
      toast.show("Save failed", "error");
    }
  }

  function requestDeleteFeature(id: number) {
    setConfirmDelete({ kind: "feature", id, label: "this feature" });
  }

  async function doDeleteFeature(id: number) {
    setDeleting(true);
    try {
      await featureCrud.handleDelete(id);
      toast.show("Feature deleted");
      router.refresh();
    } catch {
      toast.show("Delete failed", "error");
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  }

  /* ---------- DRAG & DROP ---------- */
  async function handleDrop(targetId: number) {
    if (dragId === null || dragId === targetId) {
      setDragId(null);
      setDragOverId(null);
      return;
    }
    const list = [...filteredFeatures];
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

  const editingSection = crud.editing || crud.creating;
  const editingFeature = featureCrud.editing || featureCrud.creating;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500/30 to-secondary/20 border border-primary-400/30 flex items-center justify-center text-xl">
            📝
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              About Section
              <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {section
                ? "Intro & feature highlights displayed on the home page"
                : "Not configured for this year"}
            </p>
          </div>
        </div>
        <button
          onClick={editSection}
          className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-[0_0_15px_rgba(37,99,235,0.4)] flex items-center gap-1.5"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.5}
              d={
                section
                  ? "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  : "M12 4v16m8-8H4"
              }
            />
          </svg>
          {section ? "Edit Section" : "Create Section"}
        </button>
      </div>

      {/* Section edit form */}
      {editingSection && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveSection(draft);
          }}
          className="glass rounded-3xl p-6 border border-primary-400/30 space-y-4 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-500 via-secondary to-primary-500" />
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-500/20 border border-primary-400/30 flex items-center justify-center text-primary-300">
              {crud.creating ? "✚" : "✎"}
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              {crud.creating ? "Create About Section" : "Edit About Section"}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SECTION_FIELDS.map((f) => (
              <label
                key={f.key}
                className={f.type === "textarea" ? "sm:col-span-2 block" : "block"}
              >
                <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                  {f.label}
                </span>
                {f.type === "textarea" ? (
                  <textarea
                    value={String(draft[f.key] ?? "")}
                    onChange={(e) =>
                      setDraft({ ...draft, [f.key]: e.target.value || null })
                    }
                    rows={3}
                    className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                  />
                ) : (
                  <input
                    type="text"
                    value={String(draft[f.key] ?? "")}
                    onChange={(e) =>
                      setDraft({ ...draft, [f.key]: e.target.value || null })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                  />
                )}
              </label>
            ))}
          </div>
          <div className="flex gap-2 pt-2 border-t border-white/10">
            <button
              type="submit"
              disabled={crud.saving}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 shadow-[0_0_15px_rgba(37,99,235,0.4)]"
            >
              {crud.saving ? "Saving…" : "Save Section"}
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

      {/* Current section preview */}
      {section && !editingSection && (
        <div className="glass rounded-3xl p-6 sm:p-8 border border-white/10 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-500/60 via-secondary/60 to-primary-500/60" />

          <div className="flex items-start justify-between gap-4 mb-5 flex-wrap">
            <div className="flex-1 min-w-0">
              <span className="inline-block px-3 py-1 rounded-full bg-primary-500/15 border border-primary-500/30 text-primary-300 text-[10px] font-bold uppercase tracking-wider mb-3">
                {section.badge}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight mb-2">
                {section.heading}{" "}
                <span className="text-primary-400">{section.heading_highlight}</span>
              </h3>
              <p className="text-sm text-gray-300 leading-relaxed">{section.intro}</p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button
                onClick={editSection}
                className="text-xs px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition"
              >
                Edit
              </button>
              <button
                onClick={() => requestDeleteSection(section.id)}
                className="text-xs px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition"
              >
                Delete
              </button>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-white/10">
            <h4 className="font-display text-lg font-bold text-white mb-1.5">
              {section.subheading}
            </h4>
            <p className="text-sm text-gray-400 leading-relaxed">
              {section.description}
            </p>
          </div>
        </div>
      )}

      {/* Empty section state */}
      {!section && !editingSection && (
        <div className="glass rounded-2xl p-10 border border-white/10 text-center">
          <div className="text-5xl mb-4">📝</div>
          <h3 className="font-display text-lg font-bold text-white mb-2">
            No About section for {year}
          </h3>
          <p className="text-sm text-gray-400 mb-6 max-w-md mx-auto">
            Create the About section to display the intro and subheading on the home page.
          </p>
          <button
            onClick={editSection}
            className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
          >
            + Create About Section
          </button>
        </div>
      )}

      {/* Feature Highlights header */}
      <div className="flex items-center justify-between pt-4 border-t border-white/10 flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/30 to-primary-500/20 border border-amber-400/30 flex items-center justify-center text-lg">
            ✨
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Feature Highlights
              <span className="ml-2 text-primary-300 text-sm">· {features.length}</span>
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Drag cards to reorder · shown below the About intro
            </p>
          </div>
        </div>
        <button
          onClick={addFeature}
          disabled={!section}
          className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-[0_0_15px_rgba(37,99,235,0.4)] disabled:opacity-50 disabled:cursor-not-allowed"
          title={!section ? "Create the section first" : ""}
        >
          + Add Feature
        </button>
      </div>

      {/* Feature toolbar */}
      {features.length > 0 && (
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
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                />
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
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Feature edit form */}
      {editingFeature && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveFeature(featureDraft);
          }}
          className="glass rounded-2xl p-5 border border-primary-400/30 space-y-3 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-500 via-secondary to-primary-500" />
          <h3 className="font-display text-base font-bold text-white">
            {featureCrud.creating ? "Add Feature" : "Edit Feature"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Title
              </span>
              <input
                type="text"
                value={String(featureDraft.title ?? "")}
                onChange={(e) =>
                  setFeatureDraft({ ...featureDraft, title: e.target.value })
                }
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
                value={Number(featureDraft.sort_order ?? 0)}
                onChange={(e) =>
                  setFeatureDraft({
                    ...featureDraft,
                    sort_order: Number(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Icon Path (SVG path <code className="text-primary-300 font-mono">d</code> attribute)
              </span>
              <input
                type="text"
                value={String(featureDraft.icon_path ?? "")}
                onChange={(e) =>
                  setFeatureDraft({ ...featureDraft, icon_path: e.target.value })
                }
                placeholder="e.g. M9 5H7a2 2 0..."
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm font-mono text-xs focus:border-secondary/70 focus:outline-none"
              />
              {Boolean(featureDraft.icon_path) && (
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
                        d={String(featureDraft.icon_path || DEFAULT_ICON)}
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
                value={String(featureDraft.description ?? "")}
                onChange={(e) =>
                  setFeatureDraft({
                    ...featureDraft,
                    description: e.target.value,
                  })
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
              disabled={featureCrud.saving}
              className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-60"
            >
              {featureCrud.saving ? "Saving…" : "Save Feature"}
            </button>
            <button
              type="button"
              onClick={featureCrud.cancel}
              className="px-4 py-2 rounded-lg border border-white/15 hover:border-white/30 text-gray-300 text-sm font-medium hover:bg-white/5 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Features grid */}
      {filteredFeatures.length > 0 && viewMode === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFeatures.map((f) => (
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

              <h4 className="font-display text-base font-bold text-white mb-1.5">
                {f.title}
              </h4>
              <p className="text-xs text-gray-400 leading-relaxed flex-1">
                {f.description}
              </p>

              <div className="mt-4 pt-3 border-t border-white/10 flex gap-1.5">
                <button
                  onClick={() => editFeature(f)}
                  className="flex-1 text-[11px] px-2 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition"
                >
                  Edit
                </button>
                <button
                  onClick={() => requestDeleteFeature(f.id)}
                  className="text-[11px] px-2 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Features list */}
      {filteredFeatures.length > 0 && viewMode === "list" && (
        <div className="glass rounded-2xl border border-white/10 overflow-hidden divide-y divide-white/5">
          {filteredFeatures.map((f) => (
            <div
              key={f.id}
              className="flex items-center gap-4 p-3 hover:bg-white/[0.03] transition"
            >
              <span
                className="text-gray-500 hover:text-primary-300 cursor-grab"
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
                <p className="text-sm font-semibold text-white truncate">{f.title}</p>
                <p className="text-xs text-gray-400 truncate">{f.description}</p>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-400 font-semibold shrink-0">
                #{f.sort_order}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => editFeature(f)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium"
                >
                  Edit
                </button>
                <button
                  onClick={() => requestDeleteFeature(f.id)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty features state */}
      {filteredFeatures.length === 0 && section && !editingFeature && (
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
              onClick={addFeature}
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

      {/* Saving order spinner */}
      {savingOrder && (
        <div className="fixed bottom-6 right-6 px-4 py-3 rounded-xl glass border border-primary-400/40 text-sm text-white shadow-2xl flex items-center gap-2 z-50">
          <svg
            className="w-4 h-4 animate-spin text-secondary"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              opacity="0.25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              opacity="0.75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            />
          </svg>
          Saving order…
        </div>
      )}

      {/* Confirmation dialog */}
      <ConfirmDialog
        open={confirmDelete !== null}
        title={
          confirmDelete?.kind === "section"
            ? "Delete About Section?"
            : "Delete Feature?"
        }
        description={
          confirmDelete
            ? `This will permanently remove ${confirmDelete.label}. This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onCancel={() => !deleting && setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.kind === "section") doDeleteSection(confirmDelete.id);
          else doDeleteFeature(confirmDelete.id);
        }}
      />
    </div>
  );
}
