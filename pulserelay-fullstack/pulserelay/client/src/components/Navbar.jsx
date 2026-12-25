import React from "react";
import { Radio, History, LogOut, Video } from "lucide-react";

export function Navbar({ user, liveStats, activeView, onNavigate, onLogout }) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-obsidian/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <button
          onClick={() => onNavigate("call")}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/30">
            <Video className="h-5 w-5" />
          </span>
          <div>
            <span className="text-base font-semibold tracking-tight text-white">
              PulseRelay
            </span>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Radio className="h-3 w-3 text-emeraldPulse" />
              <span>{liveStats?.onlineUsers ?? 0} online</span>
              <span className="text-slate-600">•</span>
              <span>{liveStats?.activeRooms ?? 0} active calls</span>
            </div>
          </div>
        </button>

        {user && (
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => onNavigate(activeView === "history" ? "call" : "history")}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-surface px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-panel"
            >
              <History className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {activeView === "history" ? "Back to Call" : "Call History"}
              </span>
            </button>

            <div className="hidden items-center gap-2 rounded-lg border border-white/10 bg-surface px-3 py-1.5 text-xs text-slate-300 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emeraldPulse" />
              <span className="font-medium text-white">{user.displayName}</span>
            </div>

            <button
              onClick={onLogout}
              title="Sign out"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-surface text-slate-400 transition hover:border-red-500/40 hover:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
