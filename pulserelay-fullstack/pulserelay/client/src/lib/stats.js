/**
 * Extracts readable real-time telemetry (RTT, jitter, packet loss, candidate type)
 * from RTCPeerConnection.getStats().
 */
export async function collectConnectionStats(pc) {
  if (!pc || pc.connectionState === "closed") return null;

  const report = await pc.getStats();
  let rttMs = null;
  let jitterMs = null;
  let packetLossPct = null;
  let connectionType = "unknown";
  let bytesReceived = 0;

  let activePair = null;
  const localCandidates = new Map();

  report.forEach((stat) => {
    if (stat.type === "local-candidate") {
      localCandidates.set(stat.id, stat);
    }
    if (stat.type === "candidate-pair" && stat.state === "succeeded" && stat.nominated) {
      activePair = stat;
    }
    if (stat.type === "inbound-rtp" && stat.kind === "video") {
      if (typeof stat.jitter === "number") {
        jitterMs = Math.round(stat.jitter * 1000);
      }
      const received = stat.packetsReceived || 0;
      const lost = stat.packetsLost || 0;
      const total = received + lost;
      if (total > 0) {
        packetLossPct = Number(((Math.max(lost, 0) / total) * 100).toFixed(1));
      }
      bytesReceived = stat.bytesReceived || 0;
    }
  });

  if (activePair) {
    if (typeof activePair.currentRoundTripTime === "number") {
      rttMs = Math.round(activePair.currentRoundTripTime * 1000);
    }
    const local = localCandidates.get(activePair.localCandidateId);
    if (local?.candidateType) {
      connectionType = local.candidateType; // host, srflx, prflx, relay
    }
  }

  let quality = "good";
  if (rttMs !== null && rttMs > 250) quality = "poor";
  else if ((rttMs !== null && rttMs > 120) || (packetLossPct !== null && packetLossPct > 3))
    quality = "fair";

  return { rttMs, jitterMs, packetLossPct, connectionType, bytesReceived, quality };
}
