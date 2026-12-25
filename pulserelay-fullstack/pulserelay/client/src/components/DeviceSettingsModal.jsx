import React from "react";
import { X } from "lucide-react";

export function DeviceSettingsModal({
  isOpen,
  onClose,
  videoDevices,
  audioDevices,
  selectedVideoId,
  selectedAudioId,
  onSelectVideo,
  onSelectAudio,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-surface p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">Camera & Microphone</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Camera</label>
            <select
              value={selectedVideoId}
              onChange={(e) => onSelectVideo(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
            >
              {videoDevices.length === 0 ? (
                <option value="">Default camera</option>
              ) : (
                videoDevices.map((d, i) => (
                  <option key={d.deviceId || i} value={d.deviceId}>
                    {d.label || `Camera ${i + 1}`}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Microphone</label>
            <select
              value={selectedAudioId}
              onChange={(e) => onSelectAudio(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
            >
              {audioDevices.length === 0 ? (
                <option value="">Default microphone</option>
              ) : (
                audioDevices.map((d, i) => (
                  <option key={d.deviceId || i} value={d.deviceId}>
                    {d.label || `Microphone ${i + 1}`}
                  </option>
                ))
              )}
            </select>
          </div>

          <p className="text-[11px] text-slate-400">
            Changes apply immediately mid-call using WebRTC track replacement without disconnecting.
          </p>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
