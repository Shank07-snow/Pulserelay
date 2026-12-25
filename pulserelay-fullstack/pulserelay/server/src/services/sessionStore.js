/**
 * Tracks active in-memory call rooms and socket -> room/user mappings.
 * Swap this interface with a Redis adapter/store for multi-node horizontal scaling.
 */
export class SessionStore {
  constructor() {
    // roomId -> { roomId, peerA, peerB, sharedInterests, matchType, startedAt }
    this.rooms = new Map();
    // socketId -> { userId, roomId }
    this.socketIndex = new Map();
    // userId -> socketId
    this.userToSocket = new Map();
  }

  registerSocket(userId, socketId) {
    this.userToSocket.set(String(userId), String(socketId));
    this.socketIndex.set(String(socketId), { userId: String(userId), roomId: null });
  }

  unregisterSocket(socketId) {
    const info = this.socketIndex.get(String(socketId));
    if (!info) return null;
    this.socketIndex.delete(String(socketId));
    if (this.userToSocket.get(info.userId) === String(socketId)) {
      this.userToSocket.delete(info.userId);
    }
    return info;
  }

  createRoom(match) {
    const room = {
      ...match,
      startedAt: Date.now(),
    };
    this.rooms.set(room.roomId, room);

    const aInfo = this.socketIndex.get(room.peerA.socketId);
    if (aInfo) aInfo.roomId = room.roomId;
    const bInfo = this.socketIndex.get(room.peerB.socketId);
    if (bInfo) bInfo.roomId = room.roomId;

    return room;
  }

  getRoom(roomId) {
    return this.rooms.get(roomId) || null;
  }

  getRoomBySocket(socketId) {
    const info = this.socketIndex.get(String(socketId));
    if (!info || !info.roomId) return null;
    return this.rooms.get(info.roomId) || null;
  }

  getPartner(roomId, userId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    if (room.peerA.userId === String(userId)) return room.peerB;
    if (room.peerB.userId === String(userId)) return room.peerA;
    return null;
  }

  closeRoom(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    this.rooms.delete(roomId);

    for (const peer of [room.peerA, room.peerB]) {
      const info = this.socketIndex.get(peer.socketId);
      if (info && info.roomId === roomId) {
        info.roomId = null;
      }
    }

    const durationSec = Math.max(0, Math.round((Date.now() - room.startedAt) / 1000));
    return { room, durationSec };
  }

  getStats() {
    return {
      onlineUsers: this.userToSocket.size,
      activeRooms: this.rooms.size,
    };
  }
}
