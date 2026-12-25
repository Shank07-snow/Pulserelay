import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Matchmaker } from "../src/services/matchmaker.js";

describe("Matchmaker", () => {
  it("matches two peers with overlapping interests immediately", () => {
    const mm = new Matchmaker({ interestFallbackMs: 15000, skipCooldownMs: 60000 });
    const t0 = 1000;

    const first = mm.enqueue(
      { userId: "u1", socketId: "s1", displayName: "Alice", interests: ["tech", "music"] },
      t0
    );
    assert.equal(first, null);
    assert.equal(mm.size(), 1);

    const match = mm.enqueue(
      { userId: "u2", socketId: "s2", displayName: "Bob", interests: ["music", "gaming"] },
      t0 + 500
    );
    assert.ok(match);
    assert.equal(match.matchType, "interest");
    assert.deepEqual(match.sharedInterests, ["music"]);
    assert.equal(mm.size(), 0);
  });

  it("prefers the candidate with more shared interests", () => {
    const mm = new Matchmaker({ interestFallbackMs: 15000, skipCooldownMs: 60000 });
    const t0 = 1000;

    // Disjoint waiting peers stay queued until a bridge seeker arrives
    mm.enqueue({ userId: "u1", socketId: "s1", displayName: "One", interests: ["music"] }, t0);
    mm.enqueue(
      { userId: "u2", socketId: "s2", displayName: "Two", interests: ["tech", "career"] },
      t0 + 100
    );
    assert.equal(mm.size(), 2);

    const match = mm.enqueue(
      { userId: "u3", socketId: "s3", displayName: "Three", interests: ["music", "tech", "career"] },
      t0 + 200
    );
    assert.ok(match);
    assert.equal(match.peerB.userId, "u2");
    assert.deepEqual(match.sharedInterests, ["tech", "career"]);
    assert.equal(mm.size(), 1);
  });

  it("waits for fallback window before matching disjoint interests", () => {
    const mm = new Matchmaker({ interestFallbackMs: 15000, skipCooldownMs: 60000 });
    const t0 = 1000;

    mm.enqueue({ userId: "u1", socketId: "s1", displayName: "Alice", interests: ["books"] }, t0);
    const tooEarly = mm.enqueue(
      { userId: "u2", socketId: "s2", displayName: "Bob", interests: ["fitness"] },
      t0 + 5000
    );
    assert.equal(tooEarly, null);
    assert.equal(mm.size(), 2);

    const fallbackMatch = mm.tryMatchFor("u2", t0 + 16000);
    assert.ok(fallbackMatch);
    assert.equal(fallbackMatch.matchType, "fallback");
    assert.deepEqual(fallbackMatch.sharedInterests, []);
    assert.equal(mm.size(), 0);
  });

  it("respects skip cooldown and prevents immediate re-matching", () => {
    const mm = new Matchmaker({ interestFallbackMs: 0, skipCooldownMs: 60000 });
    const t0 = 1000;

    mm.recordSkip("u1", "u2", t0);
    assert.equal(mm.isOnCooldown("u1", "u2", t0 + 1000), true);
    assert.equal(mm.isOnCooldown("u2", "u1", t0 + 1000), true);

    mm.enqueue({ userId: "u1", socketId: "s1", displayName: "Alice", interests: ["tech"] }, t0 + 1000);
    const blockedByCooldown = mm.enqueue(
      { userId: "u2", socketId: "s2", displayName: "Bob", interests: ["tech"] },
      t0 + 2000
    );
    assert.equal(blockedByCooldown, null);

    // After cooldown expires, match succeeds
    const afterCooldown = mm.tryMatchFor("u2", t0 + 61000);
    assert.ok(afterCooldown);
  });

  it("never matches mutually or one-way blocked users", () => {
    const mm = new Matchmaker({ interestFallbackMs: 0, skipCooldownMs: 60000 });
    const t0 = 1000;

    mm.enqueue(
      {
        userId: "u1",
        socketId: "s1",
        displayName: "Alice",
        interests: ["tech"],
        blockedUserIds: ["u2"],
      },
      t0
    );
    const match = mm.enqueue(
      {
        userId: "u2",
        socketId: "s2",
        displayName: "Bob",
        interests: ["tech"],
        blockedUserIds: [],
      },
      t0 + 100
    );
    assert.equal(match, null);
    assert.equal(mm.size(), 2);
  });

  it("replaces duplicate queue entries when same user re-queues", () => {
    const mm = new Matchmaker();
    mm.enqueue({ userId: "u1", socketId: "s1", displayName: "Alice", interests: ["music"] });
    mm.enqueue({ userId: "u1", socketId: "s2", displayName: "Alice", interests: ["tech"] });
    assert.equal(mm.size(), 1);
    assert.equal(mm.queue.get("u1").socketId, "s2");
  });
});
