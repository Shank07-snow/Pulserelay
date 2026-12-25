import React, { useEffect, useState } from "react";
import { Clock, Users, Activity } from "lucide-react";
import { api } from "../lib/api.js";

function formatDuration(sec = 0) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function HistoryPage() {
  const [data, setData] = useState({ stats: { totalCalls: 0, totalDurationSec: 0 }, sessions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getCallHistory(25)
      .then(setData)
      .catch((err) => setError(err.message || "Could not load call history."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-400">
        Loading call history…
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-white">Call History & Stats</h1>
      <p className="mt-1 text-sm text-slate-400">
        Recent peer-to-peer sessions persisted with match type and network telemetry.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-surface p-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-accent">
            <Users className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs text-slate-400">Total Calls</p>
            <p className="text-2xl font-bold text-white">{data.stats?.totalCalls ?? 0}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-surface p-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emeraldPulse/15 text-emeraldPulse">
            <Clock className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs text-slate-400">Total Talk Time</p>
            <p className="text-2xl font-bold text-white">
              {formatDuration(data.stats?.totalDurationSec ?? 0)}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <p className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </p>
      )}

      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-surface">
        {data.sessions.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">
            No completed calls yet. Start matching to see your session logs here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-obsidian/50 text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Partner</th>
                  <th className="px-4 py-3 font-medium">Match Type</th>
                  <th className="px-4 py-3 font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">Avg RTT</th>
                  <th className="px-4 py-3 font-medium">End Reason</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {data.sessions.map((s) => (
                  <tr key={s.roomId} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium text-white">
                      {s.partner?.displayName || "Unknown"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium capitalize ${
                          s.matchType === "interest"
                            ? "bg-accent/20 text-accent"
                            : "bg-white/10 text-slate-300"
                        }`}
                      >
                        {s.matchType}
                      </span>
                    </td>
                    <td className="px-4 py-3">{formatDuration(s.durationSec)}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1">
                        <Activity className="h-3 w-3 text-emeraldPulse" />
                        {s.telemetry?.avgRttMs ? `${s.telemetry.avgRttMs} ms` : "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 capitalize">{s.endReason}</td>
                    <td className="px-4 py-3 text-slate-400">
                      {new Date(s.startedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
