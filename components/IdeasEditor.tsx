"use client";

import { X, Save } from "lucide-react";
import { useState } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  content: string;
  onChange: (content: string) => void;
};

export function IdeasEditor({ open, onClose, content, onChange }: Props) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save");
        return;
      }
      onClose();
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-2xl bg-[#0f0f1e] rounded-xl border border-white/[0.08] flex flex-col overflow-hidden shadow-2xl max-h-[80vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
          <h2 className="text-sm font-bold text-[#e2e8f0]">Edit Ideas</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-green-500/20 border border-green-500/30 text-green-400 hover:bg-green-500/30 transition-colors disabled:opacity-40"
            >
              <Save size={12} />
              {saving ? "Saving..." : "Save"}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-[#64748b] hover:text-[#e2e8f0] hover:bg-white/[0.06] transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <p className="text-[11px] text-[#475569] mb-3">
            Paste ideas, one per line, separated by <code className="text-[#60a5fa]"> | </code>
          </p>
          <textarea
            value={content}
            onChange={(e) => onChange(e.target.value)}
            className="w-full h-72 bg-[#0d0d18] border border-white/[0.06] rounded-lg p-4 text-[13px] text-[#cbd5e1] font-mono leading-relaxed resize-none focus:outline-none focus:border-indigo-500/40 placeholder-[#334155]"
            placeholder={"Miért eszel mindig otthon? | Mert finomabb és olcsóbb.\nMiért nem dolgozol? | Mert nyugdíjas vagyok már."}
            spellCheck={false}
          />
          {error && (
            <p className="text-[11px] text-red-400 mt-2">{error}</p>
          )}
        </div>
      </div>
    </div>
  );
}
