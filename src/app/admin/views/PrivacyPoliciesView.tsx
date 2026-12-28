"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCrud } from "../useCrud";
import { useToast } from "../Toast";
import { ConfirmDialog } from "../ConfirmDialog";

export interface PrivacyPolicyItem {
  id: number;
  year: number;
  title: string;
  subtitle: string;
  intro: string;
  info_collect: string;
  how_we_use: string;
  cookies_tracking: string;
  contact_email: string;
  updated_year: string;
}

const SECTIONS: {
  key: keyof PrivacyPolicyItem;
  label: string;
  icon: string;
  placeholder: string;
}[] = [
  {
    key: "intro",
    label: "Introduction",
    icon: "📖",
    placeholder: "Opening overview of your privacy policy...",
  },
  {
    key: "info_collect",
    label: "Information We Collect",
    icon: "📥",
    placeholder: "What personal information is collected...",
  },
  {
    key: "how_we_use",
    label: "How We Use Information",
    icon: "⚙️",
    placeholder: "How collected information is used...",
  },
  {
    key: "cookies_tracking",
    label: "Cookies & Tracking",
    icon: "🍪",
    placeholder: "Cookies and tracking technologies usage...",
  },
];

export function PrivacyPoliciesView({
  policies,
  year,
}: {
  policies: PrivacyPolicyItem[];
  year: number;
}) {
  const crud = useCrud("privacy_policies", year);
  const toast = useToast();
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [confirmDelete, setConfirmDelete] = useState<PrivacyPolicyItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(
    policies[0]?.id ?? null
  );

  function openCreate() {
    setDraft({
      year,
      title: "Privacy Policy",
      subtitle: "",
      intro: "",
      info_collect: "",
      how_we_use: "",
      cookies_tracking: "",
      contact_email: "",
      updated_year: String(year),
    });
    crud.startCreate();
  }

  function openEdit(p: PrivacyPolicyItem) {
    setDraft({ ...p });
    crud.startEdit(p as unknown as Record<string, unknown>);
  }

  async function save(data: Record<string, unknown>) {
    try {
      await crud.handleSave(data);
      toast.show(crud.creating ? "Privacy policy created" : "Privacy policy updated");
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
      toast.show("Privacy policy deleted");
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
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500/30 to-primary-500/20 border border-emerald-400/30 flex items-center justify-center text-xl">
            🔒
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Privacy Policy
              <span className="ml-2 text-primary-300 text-sm">· {year}</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {policies.length} document{policies.length === 1 ? "" : "s"} ·
              public legal page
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
          Add Policy
        </button>
      </div>

      {/* Form */}
      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(draft);
          }}
          className="glass rounded-3xl p-6 border border-primary-400/30 space-y-5 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary-500 via-secondary to-primary-500" />
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-500/20 border border-primary-400/30 flex items-center justify-center text-primary-300">
              {crud.creating ? "✚" : "✎"}
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              {crud.creating ? "New Privacy Policy" : "Edit Privacy Policy"}
            </h3>
          </div>

          {/* Title + meta */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block sm:col-span-2">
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
                Updated Year
              </span>
              <input
                type="text"
                value={String(draft.updated_year ?? "")}
                onChange={(e) => setDraft({ ...draft, updated_year: e.target.value })}
                placeholder="2027"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
            <label className="block sm:col-span-3">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5">
                Subtitle
              </span>
              <input
                type="text"
                value={String(draft.subtitle ?? "")}
                onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                placeholder="e.g. How TGenAI collects, uses, and protects your data"
                className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
              />
            </label>
          </div>

          {/* Content sections */}
          <div className="space-y-3">
            {SECTIONS.map((s) => (
              <label key={s.key} className="block">
                <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5 flex items-center gap-1.5">
                  <span>{s.icon}</span>
                  {s.label}
                </span>
                <textarea
                  rows={3}
                  value={String(draft[s.key] ?? "")}
                  onChange={(e) =>
                    setDraft({ ...draft, [s.key]: e.target.value })
                  }
                  placeholder={s.placeholder}
                  className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none font-mono"
                />
              </label>
            ))}
          </div>

          <label className="block">
            <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1.5 flex items-center gap-1.5">
              <span>✉️</span>Contact Email
            </span>
            <input
              type="email"
              value={String(draft.contact_email ?? "")}
              onChange={(e) => setDraft({ ...draft, contact_email: e.target.value })}
              placeholder="privacy@example.com"
              className="w-full px-3 py-2.5 rounded-xl bg-dark/60 border border-white/10 text-white text-sm focus:border-secondary/70 focus:outline-none"
            />
          </label>

          <div className="flex gap-2 pt-2 border-t border-white/10">
            <button
              type="submit"
              disabled={crud.saving}
              className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 shadow-[0_0_15px_rgba(37,99,235,0.4)]"
            >
              {crud.saving ? "Saving…" : "Save Policy"}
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
      {policies.length === 0 && !editing && (
        <div className="glass rounded-2xl p-10 border border-white/10 text-center">
          <div className="text-5xl mb-4">🔒</div>
          <h3 className="font-display text-lg font-bold text-white mb-2">
            No privacy policy for {year}
          </h3>
          <p className="text-sm text-gray-400 mb-6 max-w-md mx-auto">
            Add a privacy policy document that will be linked from the footer.
          </p>
          <button
            onClick={openCreate}
            className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
          >
            + Add First Policy
          </button>
        </div>
      )}

      {/* Document cards */}
      {policies.length > 0 && (
        <div className="space-y-4">
          {policies.map((p) => {
            const isOpen = expanded === p.id;
            const wordCount =
              [
                p.intro,
                p.info_collect,
                p.how_we_use,
                p.cookies_tracking,
              ]
                .filter(Boolean)
                .join(" ")
                .split(/\s+/)
                .filter(Boolean).length;
            const sectionsCount = [
              p.intro,
              p.info_collect,
              p.how_we_use,
              p.cookies_tracking,
            ].filter(Boolean).length;

            return (
              <div
                key={p.id}
                className="glass rounded-2xl border border-white/10 hover:border-primary-400/40 transition overflow-hidden"
              >
                {/* Doc header */}
                <div className="p-5 flex items-start gap-4 flex-wrap">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500/25 to-primary-500/10 border border-emerald-400/30 flex items-center justify-center text-xl shrink-0">
                    🔒
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-display text-lg font-bold text-white">
                        {p.title}
                      </h3>
                      {p.updated_year && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary-500/15 border border-primary-400/30 text-primary-300 font-semibold">
                          Updated {p.updated_year}
                        </span>
                      )}
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-400 font-semibold">
                        {sectionsCount} sections · {wordCount} words
                      </span>
                    </div>
                    {p.subtitle && (
                      <p className="text-xs text-gray-400 mt-0.5">{p.subtitle}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setExpanded(isOpen ? null : p.id)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 font-medium transition"
                    >
                      {isOpen ? "Collapse" : "Preview"}
                    </button>
                    <button
                      onClick={() => openEdit(p)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-medium transition"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setConfirmDelete(p)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-200 font-medium transition"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Preview */}
                {isOpen && (
                  <div className="border-t border-white/10 p-5 space-y-4 bg-black/20">
                    {SECTIONS.map((s) => {
                      const val = String(p[s.key] ?? "");
                      if (!val) return null;
                      return (
                        <div key={s.key} className="space-y-1.5">
                          <h4 className="text-xs uppercase tracking-wider text-primary-300 font-bold flex items-center gap-1.5">
                            <span>{s.icon}</span>
                            {s.label}
                          </h4>
                          <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
                            {val}
                          </p>
                        </div>
                      );
                    })}
                    {p.contact_email && (
                      <div className="pt-3 border-t border-white/10">
                        <p className="text-xs text-gray-500">
                          Contact:{" "}
                          <a
                            href={`mailto:${p.contact_email}`}
                            className="text-secondary hover:underline"
                          >
                            {p.contact_email}
                          </a>
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Privacy Policy?"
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
