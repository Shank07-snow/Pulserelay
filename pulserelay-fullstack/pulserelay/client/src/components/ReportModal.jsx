import React, { useState } from "react";
import { ShieldAlert, X } from "lucide-react";

const REASONS = [
  { value: "harassment", label: "Harassment or bullying" },
  { value: "nudity_or_explicit", label: "Inappropriate or explicit content" },
  { value: "spam_or_scam", label: "Spam or scam" },
  { value: "hate_speech", label: "Hate speech" },
  { value: "other", label: "Other safety concern" },
];

export function ReportModal({ isOpen, onClose, onSubmit, partnerName }) {
  const [reason, setReason] = useState("harassment");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({ reason, details });
      setDetails("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-surface p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-white">Report {partnerName}</h3>
              <p className="text-xs text-slate-400">
                Ends the call and permanently blocks future matches.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
            >
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Additional context (optional)
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Briefly describe what happened…"
              className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-red-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-400 disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Report & Block"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
