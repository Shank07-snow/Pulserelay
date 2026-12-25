import React from "react";
import { Wifi, WifiOff } from "lucide-react";

const QUALITY_STYLES = {
  good: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  fair: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  poor: "border-red-500/30 bg-red-500/10 text-red-300",
};

export function TelemetryBadge({ telemetry, connectionState }) {
  if (connectionState === "idle") return null;

  if (!telemetry) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[11px] font-medium text-slate-300 backdrop-blur">
        {connectionState === "connected" ? (
          <Wifi className="h-3 w-3 text-emeraldPulse" />
        ) : (
          <WifiOff className="h-3 w-3 animate-pulse text-amber-400" />
        )}
        <span className="capitalize">{connectionState}</span>
      </div>
    );
  }

  const badgeClass = QUALITY_STYLES[telemetry.quality] || QUALITY_STYLES.good;
  const routeLabel =
    telemetry.connectionType === "relay" ? "TURN Relay" : `P2P (${telemetry.connectionType})`;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium backdrop-blur ${badgeClass}`}
    >
      <Wifi className="h-3 w-3" />
      <span>{telemetry.rttMs !== null ? `${telemetry.rttMs} ms` : "—"}</span>
      <span className="opacity-40">|</span>
      <span>{telemetry.packetLossPct !== null ? `${telemetry.packetLossPct}% loss` : "0% loss"}</span>
      <span className="hidden opacity-40 sm:inline">|</span>
      <span className="hidden sm:inline">{routeLabel}</span>
    </div>
  );
}
