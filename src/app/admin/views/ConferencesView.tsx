"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";
import { setActiveConference, cloneConferenceYear } from "../actions";

const FIELDS = [
  { key: "year", label: "Year", type: "number", group: "identity" },
  { key: "title", label: "Title", type: "text", group: "identity", wide: true },
  { key: "theme", label: "Theme", type: "text", group: "identity", wide: true },
  { key: "location", label: "Location", type: "text", group: "identity" },
  { key: "start_date", label: "Start Date", type: "date", group: "dates" },
  { key: "end_date", label: "End Date", type: "date", group: "dates" },
  { key: "footer_description", label: "Footer Description", type: "textarea", group: "details", wide: true },
];

function toISODate(v: unknown): string {
  if (!v) return "";
  if (v instanceof Date) {
    const y = v.getFullYear();
    const m = String(v.getMonth() + 1).padStart(2, "0");
    const d = String(v.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  return s;
}

function formatDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function ConferencesView({ rows }: { rows: Record<string, unknown>[] }) {
  const crud = useCrud("conferences", null);
  const toast = useToast();
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmTarget, setConfirmTarget] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Record<string, unknown> | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [settingActive, setSettingActive] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [cloneFrom, setCloneFrom] = useState(true);

  // Escape key closes modal
  useEffect(() => {
    if (confirmTarget === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !settingActive) setConfirmTarget(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [confirmTarget, settingActive]);

  function openEdit(row: Record<string, unknown>) {
    setDraft({
      ...row,
      start_date: toISODate(row.start_date),
      end_date: toISODate(row.end_date),
    });
    crud.startEdit(row);
  }

  function openCreate() {
    setDraft({ year: new Date().getFullYear() + 1, is_active: false });
    crud.startCreate();
  }

  async function save(data: Record<string, unknown>) {
    const wasCreating = crud.creating;
    const newYear = Number(data.year);

    try {
      await crud.handleSave(data);

      if (wasCreating && cloneFrom && Number.isFinite(newYear)) {
        const activeRow = rows.find((r) => r.is_active === true || String(r.is_active) === "true" || String(r.is_active) === "t");
        const sourceYear = activeRow
          ? Number(activeRow.year)
          : rows[0]
          ? Number(rows[0].year)
          : null;

        if (sourceYear && sourceYear !== newYear) {
          setCloning(true);
          try {
            await cloneConferenceYear(sourceYear, newYear);
            toast.show(`Conference ${newYear} created · cloned from ${sourceYear}`);
          } catch (err) {
            toast.show("Created, but clone failed: " + (err as Error).message, "error");
          } finally {
            setCloning(false);
          }
          router.refresh();
          return;
        }
      }

      toast.show(wasCreating ? "Conference created" : "Conference updated");
      router.refresh();
    } catch (e) {
      toast.show("Save failed: " + (e as Error).message, "error");
    }
  }

  async function doDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await crud.handleDelete(confirmDelete.id as number);
      toast.show("Conference deleted");
      setConfirmDelete(null);
      router.refresh();
    } catch (e) {
      toast.show("Delete failed: " + (e as Error).message, "error");
    } finally {
      setDeleting(false);
    }
  }

  async function confirmActivate(year: number) {
    setSettingActive(true);
    try {
      await setActiveConference(year);
      toast.show(`TGenAI ${year} is now the active conference`);
      router.refresh();
    } catch {
      toast.show("Failed to activate", "error");
    } finally {
      setSettingActive(false);
      setConfirmTarget(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500/30 to-secondary/20 border border-primary-400/30 flex items-center justify-center text-xl">
            📅
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Conferences
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {rows.length === 0
                ? "No conferences in the database yet"
                : `${rows.length} year${rows.length === 1 ? "" : "s"} · toggle switch to publish`}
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
          Add Conference
        </button>
      </div>

      {/* Empty state */}
      {rows.length === 0 && (
        <div className="glass rounded-2xl p-10 border border-white/10 text-center">
          <div className="text-5xl mb-4">📅</div>
          <h3 className="font-display text-lg font-bold text-white mb-2">
            No conferences found
          </h3>
          <p className="text-sm text-gray-400 mb-6 max-w-md mx-auto">
            The conferences table doesn't have any rows yet. Add a conference to get started.
          </p>
          <button
            onClick={openCreate}
            className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
          >
            + Add First Conference
          </button>
        </div>
      )}

      {/* Create / Edit form */}
      {(crud.editing || crud.creating) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(draft);
          }}
          className="glass rounded-3xl p-6 border border-primary-400/30 space-y-6 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-500 via-secondary to-primary-500" />
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-500/20 border border-primary-400/30 flex items-center justify-center text-primary-300">
              {crud.creating ? "✚" : "✎"}
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              {crud.creating ? "New Conference" : "Edit Conference"}
            </h3>
          </div>

          {/* Identity group */}
          <div>
            <p className="text-[10px] uppercase tracking-widest text-primary-400 font-bold mb-2.5">
              Identity
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FIELDS.filter((f) => f.group === "identity").map((f) => (
                <label key={f.key} className={f.wide ? "sm:col-span-2 block" : "block"}>
                  <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                    {f.label}
                  </span>
                  <input
                    type={f.type}
                    value={String(draft[f.key] ?? "")}
                    onChange={(e) =>
                      setDraft({ ...draft, [f.key]: e.target.value || null })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                  />
                </label>
              ))}
            </div>
          </div>

          {crud.creating && (
            <label className="flex items-start gap-2 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={cloneFrom}
                onChange={(e) => setCloneFrom(e.target.checked)}
                className="w-4 h-4 accent-secondary mt-0.5"
              />
              <span>
                Clone content from active year
                <span className="block text-xs text-gray-500 mt-0.5">
                  Copies About, Features, Speakers, Tracks, Committee, Guidelines, Fees, Privacy &amp; Terms.
                </span>
              </span>
            </label>
          )}

          {/* Dates group */}
          <div>
            <p className="text-[10px] uppercase tracking-widest text-primary-400 font-bold mb-2.5">
              Dates
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FIELDS.filter((f) => f.group === "dates").map((f) => (
                <label key={f.key} className="block">
                  <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                    {f.label}
                  </span>
                  <input
                    type="date"
                    style={{ colorScheme: "dark" }}
                    value={String(draft[f.key] ?? "")}
                    onChange={(e) =>
                      setDraft({ ...draft, [f.key]: e.target.value || null })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Details group */}
          <div>
            <p className="text-[10px] uppercase tracking-widest text-primary-400 font-bold mb-2.5">
              Additional details
            </p>
            {FIELDS.filter((f) => f.group === "details").map((f) => (
              <label key={f.key} className="block">
                <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                  {f.label}
                </span>
                <textarea
                  value={String(draft[f.key] ?? "")}
                  onChange={(e) =>
                    setDraft({ ...draft, [f.key]: e.target.value || null })
                  }
                  rows={3}
                  className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
                />
              </label>
            ))}
          </div>

          <div className="flex gap-2 pt-2 border-t border-white/10">
            <button
              type="submit"
              disabled={crud.saving}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 shadow-[0_0_15px_rgba(37,99,235,0.4)]"
            >
              {crud.saving ? "Saving…" : "Save Changes"}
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

      {/* Cards grid */}
      {rows.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((c) => {
            const year = Number(c.year);
            const active = Boolean(c.is_active);
            return (
              <div
                key={String(c.id)}
                className={`glass rounded-2xl border transition-all flex flex-col relative overflow-hidden group ${
                  active
                    ? "border-primary-400/50 shadow-[0_0_35px_rgba(37,99,235,0.2)]"
                    : "border-white/10 hover:border-white/25"
                }`}
              >
                {active && (
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-400 via-secondary to-primary-400" />
                )}

                {/* Card header */}
                <div className="p-5 pb-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-display text-2xl font-extrabold text-gradient leading-none">
                          TGenAI {year}
                        </h3>
                      </div>
                      <div
                        className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest ${
                          active ? "text-emerald-400" : "text-gray-500"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            active ? "bg-emerald-400 animate-pulse" : "bg-gray-600"
                          }`}
                        />
                        {active ? "Live on public site" : "Inactive"}
                      </div>
                    </div>

                    {/* Toggle */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={active}
                      disabled={settingActive}
                      onClick={() => {
                        if (active) return;
                        setConfirmTarget(year);
                      }}
                      className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors shrink-0 ${
                        active
                          ? "bg-primary-500 cursor-default"
                          : "bg-white/10 hover:bg-white/20 cursor-pointer"
                      } ${settingActive ? "opacity-60" : ""}`}
                      title={active ? "Currently active" : "Set as active"}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform shadow-md ${
                          active ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Body */}
                <div className="px-5 pb-4 flex-1">
                  <p className="text-sm text-white font-medium leading-snug">
                    {String(c.title ?? "")}
                  </p>
                  <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">
                    {String(c.theme ?? "")}
                  </p>

                  {/* Meta grid */}
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <span className="w-6 h-6 rounded-md bg-white/5 flex items-center justify-center shrink-0 text-sm">
                        📍
                      </span>
                      <span className="truncate">{String(c.location ?? "—")}</span>
                    </div>
                    <div className="flex items-start gap-2 text-xs text-gray-400">
                      <span className="w-6 h-6 rounded-md bg-white/5 flex items-center justify-center shrink-0 text-sm">
                        📅
                      </span>
                      <div className="flex flex-wrap gap-1">
                        <span className="px-2 py-0.5 rounded-md bg-primary-500/15 text-primary-200 border border-primary-400/20">
                          {formatDate(String(c.start_date ?? ""))}
                        </span>
                        <span className="text-gray-600 self-center">→</span>
                        <span className="px-2 py-0.5 rounded-md bg-secondary/10 text-secondary border border-secondary/20">
                          {formatDate(String(c.end_date ?? ""))}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="p-3 border-t border-white/10 flex gap-2">
                  <button
                    onClick={() => openEdit(c)}
                    className="flex-1 text-xs px-3 py-2 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition flex items-center justify-center gap-1.5"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Edit
                  </button>
                  <button
                    onClick={() => setConfirmDelete(c)}
                    className="text-xs px-3 py-2 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition flex items-center gap-1.5"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation modal */}
      {confirmTarget !== null && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !settingActive && setConfirmTarget(null)}
        >
          <div
            className="glass rounded-3xl p-6 sm:p-7 max-w-lg w-full border border-primary-400/40 relative overflow-hidden shadow-[0_20px_80px_rgba(0,0,0,0.7)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-400 via-secondary to-primary-400" />
            <div className="absolute -top-16 -right-16 w-40 h-40 bg-primary-500/20 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-start gap-4 mb-4">
              <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 text-amber-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-tight">
                  Activate TGenAI {confirmTarget}?
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  This will change what visitors see on the public site.
                </p>
              </div>
            </div>

            <div className="text-sm text-gray-300 leading-relaxed mb-5 pl-[60px]">
              The currently active year will be{" "}
              <strong className="text-amber-300">deactivated</strong>, and all
              public pages will switch to{" "}
              <strong className="text-primary-300">TGenAI {confirmTarget}</strong>.
              Visitors without a saved year preference will see this year by default.
            </div>

            <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 mb-5 flex items-center gap-3">
              <span className="text-base shrink-0">📅</span>
              <p className="text-xs text-gray-300">
                You can switch back at any time by toggling another year.
              </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                disabled={settingActive}
                className="px-4 py-2.5 rounded-xl border border-white/15 hover:border-white/30 hover:bg-white/5 text-gray-300 text-sm font-medium transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => confirmActivate(confirmTarget)}
                disabled={settingActive}
                className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 transition-all shadow-[0_0_20px_rgba(37,99,235,0.45)] hover:shadow-[0_0_30px_rgba(37,99,235,0.65)] flex items-center justify-center gap-2"
              >
                {settingActive ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Activating…
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    Yes, activate
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Conference?"
        description={
          confirmDelete
            ? `This will permanently remove TGenAI ${confirmDelete.year} and all its content (About, Features, Deadlines, Speakers, Tracks, Committee, Guidelines, Fees, Venues, Accommodations, Sponsors, Privacy, Terms). This cannot be undone.`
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
