import { useCallback, useEffect, useRef, useState } from "react";
import { collectConnectionStats } from "../lib/stats.js";

const DEFAULT_ICE_SERVERS = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
];

export function useWebRTC({ socket, iceServers }) {
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const activeRoomRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const statsIntervalRef = useRef(null);

  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [connectionState, setConnectionState] = useState("idle");
  const [mediaError, setMediaError] = useState("");
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [telemetry, setTelemetry] = useState(null);

  const ensureLocalMedia = useCallback(async (videoDeviceId, audioDeviceId) => {
    if (localStreamRef.current) return localStreamRef.current;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoDeviceId
          ? { deviceId: { exact: videoDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
        audio: audioDeviceId
          ? { deviceId: { exact: audioDeviceId }, echoCancellation: true, noiseSuppression: true }
          : { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });

      localStreamRef.current = stream;
      setLocalStream(stream);
      setMicEnabled(true);
      setCamEnabled(true);
      setMediaError("");
      return stream;
    } catch (err) {
      setMediaError(
        err.name === "NotAllowedError"
          ? "Camera and microphone permissions are required to start a call."
          : "Could not access camera or microphone. Check if another app is using them."
      );
      throw err;
    }
  }, []);

  const stopStatsPolling = useCallback(() => {
    if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
      statsIntervalRef.current = null;
    }
  }, []);

  const cleanupPeerConnection = useCallback(() => {
    stopStatsPolling();
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    pendingCandidatesRef.current = [];
    activeRoomRef.current = null;
    setRemoteStream(null);
    setTelemetry(null);
    setConnectionState("idle");
  }, [stopStatsPolling]);

  const flushPendingCandidates = useCallback(async (pc) => {
    while (pendingCandidatesRef.current.length > 0) {
      const candidate = pendingCandidatesRef.current.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale ICE candidates from superseded offers
      }
    }
  }, []);

  const startStatsPolling = useCallback(
    (roomId, pc) => {
      stopStatsPolling();
      statsIntervalRef.current = setInterval(async () => {
        const snapshot = await collectConnectionStats(pc);
        if (!snapshot) return;
        setTelemetry(snapshot);
        if (socket && roomId) {
          socket.emit("call:telemetry", {
            roomId,
            avgRttMs: snapshot.rttMs,
            packetLossPct: snapshot.packetLossPct,
            connectionType: snapshot.connectionType,
          });
        }
      }, 2500);
    },
    [socket, stopStatsPolling]
  );

  const createPeerConnection = useCallback(
    async (roomId) => {
      cleanupPeerConnection();
      const stream = await ensureLocalMedia();
      activeRoomRef.current = roomId;

      const pc = new RTCPeerConnection({
        iceServers: iceServers?.length ? iceServers : DEFAULT_ICE_SERVERS,
        iceCandidatePoolSize: 4,
      });

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const inbound = new MediaStream();
      setRemoteStream(inbound);

      pc.ontrack = (event) => {
        event.streams[0]?.getTracks().forEach((track) => {
          inbound.addTrack(track);
        });
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && socket && activeRoomRef.current === roomId) {
          socket.emit("signal:ice-candidate", {
            roomId,
            candidate: event.candidate,
          });
        }
      };

      pc.onconnectionstatechange = async () => {
        const state = pc.connectionState;
        setConnectionState(state);

        if (state === "connected") {
          startStatsPolling(roomId, pc);
        } else if (state === "failed") {
          // Graceful automatic ICE restart attempt before giving up
          try {
            const offer = await pc.createOffer({ iceRestart: true });
            await pc.setLocalDescription(offer);
            socket?.emit("signal:offer", { roomId, sdp: offer });
          } catch {
            // Peer likely disconnected completely
          }
        }
      };

      pcRef.current = pc;
      setConnectionState("connecting");
      return pc;
    },
    [cleanupPeerConnection, ensureLocalMedia, iceServers, socket, startStatsPolling]
  );

  const startAsInitiator = useCallback(
    async (roomId) => {
      const pc = await createPeerConnection(roomId);
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await pc.setLocalDescription(offer);
      socket?.emit("signal:offer", { roomId, sdp: offer });
    },
    [createPeerConnection, socket]
  );

  const handleOffer = useCallback(
    async ({ roomId, sdp }) => {
      let pc = pcRef.current;
      if (!pc || activeRoomRef.current !== roomId) {
        pc = await createPeerConnection(roomId);
      }
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      await flushPendingCandidates(pc);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket?.emit("signal:answer", { roomId, sdp: answer });
    },
    [createPeerConnection, flushPendingCandidates, socket]
  );

  const handleAnswer = useCallback(
    async ({ roomId, sdp }) => {
      const pc = pcRef.current;
      if (!pc || activeRoomRef.current !== roomId) return;
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      await flushPendingCandidates(pc);
    },
    [flushPendingCandidates]
  );

  const handleIceCandidate = useCallback(async ({ roomId, candidate }) => {
    const pc = pcRef.current;
    if (!pc || activeRoomRef.current !== roomId || !pc.remoteDescription) {
      pendingCandidatesRef.current.push(candidate);
      return;
    }
    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch {
      // Ignore invalid/late ICE candidate
    }
  }, []);

  const toggleMic = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicEnabled(track.enabled);
  }, []);

  const toggleCam = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCamEnabled(track.enabled);
  }, []);

  // Hot-swap camera or microphone mid-call without dropping the peer connection
  const switchDevice = useCallback(async (kind, deviceId) => {
    if (!deviceId || !localStreamRef.current) return;
    const constraints =
      kind === "video"
        ? { video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } } }
        : { audio: { deviceId: { exact: deviceId }, echoCancellation: true, noiseSuppression: true } };

    const newStream = await navigator.mediaDevices.getUserMedia(constraints);
    const newTrack = kind === "video" ? newStream.getVideoTracks()[0] : newStream.getAudioTracks()[0];
    if (!newTrack) return;

    const oldTrack =
      kind === "video"
        ? localStreamRef.current.getVideoTracks()[0]
        : localStreamRef.current.getAudioTracks()[0];

    if (pcRef.current) {
      const sender = pcRef.current.getSenders().find((s) => s.track?.kind === kind);
      if (sender) {
        await sender.replaceTrack(newTrack);
      }
    }

    if (oldTrack) {
      localStreamRef.current.removeTrack(oldTrack);
      oldTrack.stop();
    }
    localStreamRef.current.addTrack(newTrack);
    setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
  }, []);

  const stopLocalMedia = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupPeerConnection();
      stopLocalMedia();
    };
  }, [cleanupPeerConnection, stopLocalMedia]);

  return {
    localStream,
    remoteStream,
    connectionState,
    mediaError,
    micEnabled,
    camEnabled,
    telemetry,
    ensureLocalMedia,
    startAsInitiator,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    cleanupPeerConnection,
    toggleMic,
    toggleCam,
    switchDevice,
  };
}
