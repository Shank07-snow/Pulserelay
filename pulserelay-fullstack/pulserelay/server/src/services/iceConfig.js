import { env } from "../config/env.js";

/**
 * Returns WebRTC ICE server configuration using environment-provided STUN/TURN URLs.
 * Note: TURN credentials are strictly optional for local dev, recommended for symmetric NAT in prod.
 */
export function buildIceServers() {
  const iceServers = [];

  if (env.stunUrls.length > 0) {
    iceServers.push({
      urls: env.stunUrls.length === 1 ? env.stunUrls[0] : env.stunUrls,
    });
  }

  if (env.turnUrls.length > 0 && env.turnUsername && env.turnCredential) {
    iceServers.push({
      urls: env.turnUrls.length === 1 ? env.turnUrls[0] : env.turnUrls,
      username: env.turnUsername,
      credential: env.turnCredential,
    });
  }

  return iceServers;
}
