import { useCallback, useEffect, useState } from "react";

export function useMediaDevices() {
  const [videoDevices, setVideoDevices] = useState([]);
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedVideoId, setSelectedVideoId] = useState("");
  const [selectedAudioId, setSelectedAudioId] = useState("");

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videos = devices.filter((d) => d.kind === "videoinput");
    const audios = devices.filter((d) => d.kind === "audioinput");

    setVideoDevices(videos);
    setAudioDevices(audios);

    if (!selectedVideoId && videos[0]?.deviceId) setSelectedVideoId(videos[0].deviceId);
    if (!selectedAudioId && audios[0]?.deviceId) setSelectedAudioId(audios[0].deviceId);
  }, [selectedVideoId, selectedAudioId]);

  useEffect(() => {
    refreshDevices();
    navigator.mediaDevices?.addEventListener?.("devicechange", refreshDevices);
    return () => {
      navigator.mediaDevices?.removeEventListener?.("devicechange", refreshDevices);
    };
  }, [refreshDevices]);

  return {
    videoDevices,
    audioDevices,
    selectedVideoId,
    selectedAudioId,
    setSelectedVideoId,
    setSelectedAudioId,
    refreshDevices,
  };
}
