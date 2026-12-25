import React from "react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  SkipForward,
  PhoneOff,
  MessageSquare,
  Flag,
  Settings,
  Play,
  Square,
} from "lucide-react";

const REACTIONS = ["👍", "😂", "🔥", "👋"];

export function ControlBar({
  callStatus,
  micEnabled,
  camEnabled,
  chatOpen,
  unreadCount,
  onStart,
  onStopSearch,
  onSkip,
  onHangup,
  onToggleMic,
  onToggleCam,
  onToggleChat,
  onOpenReport,
  onOpenSettings,
  onReaction,
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface px-4 py-3">
      {/* Primary actions */}
      <div className="flex items-center gap-2">
        {callStatus === "idle" && (
          <button
            onClick={onStart}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent/25 transition hover:brightness-110"
          >
            <Play className="h-4 w-4 fill-current" />
            Start Matching
          </button>
        )}

        {callStatus === "searching" && (
          <button
            onClick={onStopSearch}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-5 py-2.5 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/25"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            Cancel Search
          </button>
        )}

        {callStatus === "in_call" && (
          <>
            <button
              onClick={onSkip}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
            >
              <SkipForward className="h-4 w-4" />
              Next
            </button>
            <button
              onClick={onHangup}
              className="inline-flex items-center gap-2 rounded-xl bg-red-500/90 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500"
            >
              <PhoneOff className="h-4 w-4" />
              End
            </button>
          </>
        )}
      </div>

      {/* Quick Reactions */}
      {callStatus === "in_call" && (
        <div className="hidden items-center gap-1 rounded-xl border border-white/10 bg-obsidian/60 px-2 py-1 md:flex">
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => onReaction(emoji)}
              className="rounded-lg px-2 py-1 text-base transition hover:bg-white/10"
              title={`Send ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Media & Utility Controls */}
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleMic}
          title={micEnabled ? "Mute microphone" : "Unmute microphone"}
          className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
            micEnabled
              ? "border-white/10 bg-panel text-slate-200 hover:bg-white/10"
              : "border-red-500/40 bg-red-500/20 text-red-300"
          }`}
        >
          {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
        </button>

        <button
          onClick={onToggleCam}
          title={camEnabled ? "Turn camera off" : "Turn camera on"}
          className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
            camEnabled
              ? "border-white/10 bg-panel text-slate-200 hover:bg-white/10"
              : "border-red-500/40 bg-red-500/20 text-red-300"
          }`}
        >
          {camEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
        </button>

        <button
          onClick={onToggleChat}
          title="Toggle chat"
          className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${
            chatOpen
              ? "border-accent/50 bg-accent/20 text-accent"
              : "border-white/10 bg-panel text-slate-200 hover:bg-white/10"
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          {unreadCount > 0 && !chatOpen && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          onClick={onOpenSettings}
          title="Audio & video devices"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-panel text-slate-200 transition hover:bg-white/10"
        >
          <Settings className="h-4 w-4" />
        </button>

        {callStatus === "in_call" && (
          <button
            onClick={onOpenReport}
            title="Report & block user"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-panel text-slate-400 transition hover:border-red-500/40 hover:text-red-400"
          >
            <Flag className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
