import React, { useCallback, useEffect, useRef, useState } from "react";
import { InterestPicker } from "../components/InterestPicker.jsx";
import { VideoStage } from "../components/VideoStage.jsx";
import { ControlBar } from "../components/ControlBar.jsx";
import { ChatDrawer } from "../components/ChatDrawer.jsx";
import { ReportModal } from "../components/ReportModal.jsx";
import { DeviceSettingsModal } from "../components/DeviceSettingsModal.jsx";
import { useWebRTC } from "../hooks/useWebRTC.js";
import { useMediaDevices } from "../hooks/useMediaDevices.js";
import { api } from "../lib/api.js";

export function CallRoom({ user, socket, iceServers, availableInterests, onUserUpdate }) {
  const [callStatus, setCallStatus] = useState("idle"); // idle | searching | in_call
  const [activeRoom, setActiveRoom] = useState(null); // { roomId, partner, sharedInterests }
  const [interests, setInterests] = useState(user.interests || []);
  const [messages, setMessages] = useState([]);
  const [chatOpen, setChatOpen] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [reactions, setReactions] = useState([]);
  const [reportOpen, setReportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState("");
  const pendingAutoNextRef = useRef(false);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }, []);

  const webrtc = useWebRTC({ socket, iceServers });
  const devices = useMediaDevices();

  const pushReaction = useCallback((emoji) => {
    const id = `${Date.now()}-${Math.random()}`;
    const offset = Math.floor(Math.random() * 80);
    setReactions((prev) => [...prev, { id, emoji, offset }]);
    setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== id));
    }, 1900);
  }, []);

  const joinQueue = useCallback(async () => {
    try {
      await webrtc.ensureLocalMedia(devices.selectedVideoId, devices.selectedAudioId);
      devices.refreshDevices();
    } catch {
      return;
    }
    setMessages([]);
    setPartnerTyping(false);
    setActiveRoom(null);
    setCallStatus("searching");
    socket?.emit("queue:join", { interests });
  }, [devices, interests, socket, webrtc]);

  const leaveQueue = useCallback(() => {
    socket?.emit("queue:leave");
    setCallStatus("idle");
  }, [socket]);

  const handleSkip = useCallback(() => {
    if (!activeRoom?.roomId) return;
    pendingAutoNextRef.current = true;
    socket?.emit("call:end", { roomId: activeRoom.roomId, reason: "skip" });
  }, [activeRoom, socket]);

  const handleHangup = useCallback(() => {
    if (!activeRoom?.roomId) return;
    pendingAutoNextRef.current = false;
    socket?.emit("call:end", { roomId: activeRoom.roomId, reason: "hangup" });
  }, [activeRoom, socket]);

  // Register Socket.IO signaling & room lifecycle listeners
  useEffect(() => {
    if (!socket) return;

    const onMatchFound = async (payload) => {
      setActiveRoom({
        roomId: payload.roomId,
        partner: payload.partner,
        sharedInterests: payload.sharedInterests || [],
      });
      setMessages([]);
      setUnreadCount(0);
      setCallStatus("in_call");
      showToast(
        payload.sharedInterests?.length
          ? `Matched on ${payload.sharedInterests.join(", ")}!`
          : `Connected with ${payload.partner.displayName}`
      );

      if (payload.isInitiator) {
        await webrtc.startAsInitiator(payload.roomId);
      }
    };

    const onOffer = (payload) => webrtc.handleOffer(payload);
    const onAnswer = (payload) => webrtc.handleAnswer(payload);
    const onIce = (payload) => webrtc.handleIceCandidate(payload);

    const onCallEnded = ({ reason, durationSec, endedBySelf }) => {
      webrtc.cleanupPeerConnection();
      setActiveRoom(null);
      setMessages([]);
      setPartnerTyping(false);
      setCallStatus("idle");

      if (pendingAutoNextRef.current) {
        pendingAutoNextRef.current = false;
        joinQueue();
        return;
      }

      if (!endedBySelf) {
        showToast(
          reason === "disconnect"
            ? "Partner disconnected."
            : `Call ended (${durationSec}s).`
        );
      }
    };

    const onChatMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
      if (!chatOpen) setUnreadCount((c) => c + 1);
    };

    const onTyping = ({ isTyping }) => setPartnerTyping(Boolean(isTyping));
    const onReaction = ({ emoji }) => pushReaction(emoji);

    socket.on("match:found", onMatchFound);
    socket.on("signal:offer", onOffer);
    socket.on("signal:answer", onAnswer);
    socket.on("signal:ice-candidate", onIce);
    socket.on("call:ended", onCallEnded);
    socket.on("chat:message", onChatMessage);
    socket.on("chat:typing", onTyping);
    socket.on("call:reaction", onReaction);

    return () => {
      socket.off("match:found", onMatchFound);
      socket.off("signal:offer", onOffer);
      socket.off("signal:answer", onAnswer);
      socket.off("signal:ice-candidate", onIce);
      socket.off("call:ended", onCallEnded);
      socket.off("chat:message", onChatMessage);
      socket.off("chat:typing", onTyping);
      socket.off("call:reaction", onReaction);
    };
  }, [socket, webrtc, chatOpen, joinQueue, pushReaction, showToast]);

  const handleToggleInterest = async (tag) => {
    const next = interests.includes(tag)
      ? interests.filter((t) => t !== tag)
      : [...interests, tag];
    setInterests(next);
    try {
      const res = await api.updateInterests(next);
      onUserUpdate(res.user);
    } catch {
      // Keep local selection silently if transient network error
    }
  };

  const handleSendMessage = (text) => {
    if (!activeRoom?.roomId || !socket) return;
    socket.emit("chat:message", { roomId: activeRoom.roomId, text }, (ack) => {
      if (ack?.ok && ack.message) {
        setMessages((prev) => [...prev, ack.message]);
      }
    });
  };

  const handleTypingChange = (isTyping) => {
    if (!activeRoom?.roomId || !socket) return;
    socket.emit("chat:typing", { roomId: activeRoom.roomId, isTyping });
  };

  const handleReaction = (emoji) => {
    if (!activeRoom?.roomId || !socket) return;
    pushReaction(emoji);
    socket.emit("call:reaction", { roomId: activeRoom.roomId, emoji });
  };

  const handleReportSubmit = async ({ reason, details }) => {
    if (!activeRoom) return;
    await api.submitReport({
      roomId: activeRoom.roomId,
      reportedUserId: activeRoom.partner.userId,
      reason,
      details,
    });
    pendingAutoNextRef.current = false;
    socket?.emit("call:end", { roomId: activeRoom.roomId, reason: "reported" });
    showToast("User reported and blocked from future matches.");
  };

  const handleSelectVideo = async (deviceId) => {
    devices.setSelectedVideoId(deviceId);
    await webrtc.switchDevice("video", deviceId);
  };

  const handleSelectAudio = async (deviceId) => {
    devices.setSelectedAudioId(deviceId);
    await webrtc.switchDevice("audio", deviceId);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full border border-white/15 bg-panel px-4 py-2 text-xs font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}

      {webrtc.mediaError && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {webrtc.mediaError}
        </div>
      )}

      {/* Interest filter bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface px-4 py-3">
        <span className="text-xs font-medium text-slate-400">Match Interests:</span>
        <InterestPicker
          available={availableInterests}
          selected={interests}
          onToggle={handleToggleInterest}
        />
      </div>

      {/* Main video + optional ephemeral chat layout */}
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="flex-1">
          <VideoStage
            localStream={webrtc.localStream}
            remoteStream={webrtc.remoteStream}
            callStatus={callStatus}
            connectionState={webrtc.connectionState}
            partner={activeRoom?.partner}
            sharedInterests={activeRoom?.sharedInterests}
            telemetry={webrtc.telemetry}
            camEnabled={webrtc.camEnabled}
            reactions={reactions}
          />
          <ControlBar
            callStatus={callStatus}
            micEnabled={webrtc.micEnabled}
            camEnabled={webrtc.camEnabled}
            chatOpen={chatOpen}
            unreadCount={unreadCount}
            onStart={joinQueue}
            onStopSearch={leaveQueue}
            onSkip={handleSkip}
            onHangup={handleHangup}
            onToggleMic={webrtc.toggleMic}
            onToggleCam={webrtc.toggleCam}
            onToggleChat={() => {
              setChatOpen((o) => !o);
              setUnreadCount(0);
            }}
            onOpenReport={() => setReportOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onReaction={handleReaction}
          />
        </div>

        <ChatDrawer
          isOpen={chatOpen}
          onClose={() => setChatOpen(false)}
          messages={messages}
          currentUserId={user.id}
          partnerTyping={partnerTyping}
          disabled={callStatus !== "in_call"}
          onSendMessage={handleSendMessage}
          onTypingChange={handleTypingChange}
        />
      </div>

      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        onSubmit={handleReportSubmit}
        partnerName={activeRoom?.partner?.displayName || "Partner"}
      />

      <DeviceSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        videoDevices={devices.videoDevices}
        audioDevices={devices.audioDevices}
        selectedVideoId={devices.selectedVideoId}
        selectedAudioId={devices.selectedAudioId}
        onSelectVideo={handleSelectVideo}
        onSelectAudio={handleSelectAudio}
      />
    </main>
  );
}
