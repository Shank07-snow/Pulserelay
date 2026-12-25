import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SessionStore } from "../src/services/sessionStore.js";

describe("SessionStore", () => {
  it("tracks sockets, creates rooms, resolves partners, and closes cleanly", () => {
    const store = new SessionStore();
    store.registerSocket("u1", "s1");
    store.registerSocket("u2", "s2");

    assert.deepEqual(store.getStats(), { onlineUsers: 2, activeRooms: 0 });

    const room = store.createRoom({
      roomId: "room_1",
      peerA: { userId: "u1", socketId: "s1", displayName: "Alice", interests: ["tech"] },
      peerB: { userId: "u2", socketId: "s2", displayName: "Bob", interests: ["tech"] },
      sharedInterests: ["tech"],
      matchType: "interest",
    });

    assert.equal(room.roomId, "room_1");
    assert.deepEqual(store.getStats(), { onlineUsers: 2, activeRooms: 1 });
    assert.equal(store.getPartner("room_1", "u1").userId, "u2");
    assert.equal(store.getPartner("room_1", "u2").userId, "u1");
    assert.equal(store.getPartner("room_1", "stranger"), null);

    const closed = store.closeRoom("room_1");
    assert.ok(closed);
    assert.equal(closed.room.roomId, "room_1");
    assert.ok(closed.durationSec >= 0);
    assert.equal(store.getRoom("room_1"), null);
    assert.equal(store.getRoomBySocket("s1"), null);

    store.unregisterSocket("s1");
    assert.deepEqual(store.getStats(), { onlineUsers: 1, activeRooms: 0 });
  });
});
