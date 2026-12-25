import React, { useEffect, useRef } from "react";
import { Loader2, UserRound } from "lucide-react";
import { TelemetryBadge } from "./TelemetryBadge.jsx";

export function VideoStage({
  localStream,
  remoteStream,
  callStatus,
  connectionState,
  partner,
  sharedInterests,
  telemetry,
  camEnabled,
  reactions,
}) {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  return (
    <div className="relative flex h-[62vh] min-h-[380px] w-full overflow-hidden rounded-2xl border border-white/10 bg-surface shadow-2xl">
      {/* Remote video */}
      <video
        ref={remoteVideoRef}
        autoPlay
        playsInline
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          callStatus === "in_call" && remoteStream ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Empty / Searching overlay */}
      {callStatus !== "in_call" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-surface to-obsidian px-6 text-center">
          {callStatus === "searching" ? (
            <>
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent/15 ring-1 ring-accent/30">
                <Loader2 className="h-8 w-8 animate-spin text-accent" />
              </div>
              <h2 className="text-lg font-semibold text-white">Finding your next match…</h2>
              <p className="mt-1 max-w-sm text-sm text-slate-400">
                Matching on your interests first, then expanding to the open pool automatically.
              </p>
            </>
          ) : (
            <>
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/5 ring-1 ring-white/10">
                <UserRound className="h-8 w-8 text-slate-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Ready to connect</h2>
              <p className="mt-1 max-w-sm text-sm text-slate-400">
                Click <span className="font-medium text-accent">Start Matching</span> below to pair
                with someone over a direct P2P video stream.
              </p>
            </>
          )}
        </div>
      )}

      {/* Partner info & live telemetry HUD */}
      {callStatus === "in_call" && partner && (
        <div className="absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3.5 py-1.5 backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emeraldPulse" />
            <span className="text-xs font-semibold text-white">{partner.displayName}</span>
            {sharedInterests?.length > 0 && (
              <span className="rounded-full bg-accent/25 px-2 py-0.5 text-[10px] font-medium text-accent">
                Shared: {sharedInterests.join(", ")}
              </span>
            )}
          </div>
          <TelemetryBadge telemetry={telemetry} connectionState={connectionState} />
        </div>
      )}

      {/* Floating emoji reactions */}
      <div className="pointer-events-none absolute bottom-20 left-6 flex flex-col items-center">
        {reactions.map((r) => (
          <span
            key={r.id}
            className="animate-reaction absolute bottom-0 text-4xl drop-shadow-lg"
            style={{ left: `${r.offset}px` }}
          >
            {r.emoji}
          </span>
        ))}
      </div>

      {/* Local PiP video */}
      <div className="absolute bottom-4 right-4 h-28 w-40 overflow-hidden rounded-xl border border-white/20 bg-obsidian shadow-xl sm:h-36 sm:w-52">
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className={`mirror h-full w-full object-cover ${camEnabled ? "opacity-100" : "opacity-0"}`}
        />
        {!camEnabled && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">
            Camera Off
          </div>
        )}
        <span className="absolute bottom-1.5 left-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-slate-200">
          You
        </span>
      </div>
    </div>
  );
}
