import crypto from "node:crypto";

/**
 * Pure, deterministic interest-aware matchmaking queue with:
 * 1. Exact/overlapping interest priority matching
 * 2. Fallback general matching after wait threshold (prevents queue starvation)
 * 3. Skip cooldown & mutual block-list exclusion
 */
export class Matchmaker {
  constructor({ interestFallbackMs = 15000, skipCooldownMs = 60000 } = {}) {
    this.interestFallbackMs = interestFallbackMs;
    this.skipCooldownMs = skipCooldownMs;
    // userId -> { userId, socketId, displayName, interests, blockedUserIds, joinedAt }
    this.queue = new Map();
    // "userA::userB" (sorted) -> expiry timestamp
    this.cooldowns = new Map();
  }

  _pairKey(a, b) {
    return a < b ? `${a}::${b}` : `${b}::${a}`;
  }

  _pruneCooldowns(now = Date.now()) {
    for (const [key, expiresAt] of this.cooldowns.entries()) {
      if (expiresAt <= now) {
        this.cooldowns.delete(key);
      }
    }
  }

  recordSkip(userA, userB, now = Date.now()) {
    if (!userA || !userB || userA === userB) return;
    this.cooldowns.set(this._pairKey(userA, userB), now + this.skipCooldownMs);
  }

  isOnCooldown(userA, userB, now = Date.now()) {
    const expiresAt = this.cooldowns.get(this._pairKey(userA, userB));
    if (!expiresAt) return false;
    if (expiresAt <= now) {
      this.cooldowns.delete(this._pairKey(userA, userB));
      return false;
    }
    return true;
  }

  isBlocked(entryA, entryB) {
    return (
      entryA.blockedUserIds.has(entryB.userId) ||
      entryB.blockedUserIds.has(entryA.userId)
    );
  }

  getSharedInterests(interestsA = [], interestsB = []) {
    const setB = new Set(interestsB);
    return interestsA.filter((tag) => setB.has(tag));
  }

  enqueue(peer, now = Date.now()) {
    this._pruneCooldowns(now);
    const entry = {
      userId: String(peer.userId),
      socketId: String(peer.socketId),
      displayName: peer.displayName,
      interests: Array.isArray(peer.interests)
        ? [...new Set(peer.interests.map((t) => String(t).toLowerCase()))]
        : [],
      blockedUserIds: new Set((peer.blockedUserIds || []).map(String)),
      joinedAt: now,
    };

    // Ensure duplicate queue entries for the same user are replaced cleanly
    this.queue.set(entry.userId, entry);
    return this.tryMatchFor(entry.userId, now);
  }

  dequeue(userId) {
    return this.queue.delete(String(userId));
  }

  size() {
    return this.queue.size;
  }

  /**
   * Attempts to find the highest-scoring eligible peer in the queue for userId.
   * Returns a match payload `{ roomId, peerA, peerB, sharedInterests, matchType }` or null.
   */
  tryMatchFor(userId, now = Date.now()) {
    const seeker = this.queue.get(String(userId));
    if (!seeker) return null;

    let bestCandidate = null;
    let bestShared = [];
    let bestScore = -1;

    for (const candidate of this.queue.values()) {
      if (candidate.userId === seeker.userId) continue;
      if (this.isBlocked(seeker, candidate)) continue;
      if (this.isOnCooldown(seeker.userId, candidate.userId, now)) continue;

      const shared = this.getSharedInterests(seeker.interests, candidate.interests);
      const seekerWaitedMs = now - seeker.joinedAt;
      const candidateWaitedMs = now - candidate.joinedAt;
      const eitherReadyForFallback =
        seeker.interests.length === 0 ||
        candidate.interests.length === 0 ||
        seekerWaitedMs >= this.interestFallbackMs ||
        candidateWaitedMs >= this.interestFallbackMs;

      // Require overlapping interests unless at least one peer has no interests or waited past fallback window
      if (shared.length === 0 && !eitherReadyForFallback) continue;

      // Prefer most shared interests, then longest waiting peer
      const waitBonus = Math.min(candidateWaitedMs / 1000, 30) * 0.01;
      const score = shared.length * 10 + waitBonus;

      if (score > bestScore) {
        bestScore = score;
        bestCandidate = candidate;
        bestShared = shared;
      }
    }

    if (!bestCandidate) return null;

    this.queue.delete(seeker.userId);
    this.queue.delete(bestCandidate.userId);

    return {
      roomId: `room_${crypto.randomUUID()}`,
      peerA: {
        userId: seeker.userId,
        socketId: seeker.socketId,
        displayName: seeker.displayName,
        interests: seeker.interests,
      },
      peerB: {
        userId: bestCandidate.userId,
        socketId: bestCandidate.socketId,
        displayName: bestCandidate.displayName,
        interests: bestCandidate.interests,
      },
      sharedInterests: bestShared,
      matchType: bestShared.length > 0 ? "interest" : "fallback",
      matchedAt: now,
    };
  }
}
