import { verifyToken } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { CallSession } from "../models/CallSession.js";
import { chatMessageSchema } from "../middleware/validate.js";
import { logger } from "../config/logger.js";

/**
 * Registers Socket.IO authentication, matchmaking queue events, WebRTC signaling relay
 * (SDP offer/answer + ICE candidates + ICE restart), ephemeral chat, and teardown.
 */
export function attachSignalingHandler(io, { matchmaker, sessionStore }) {
  // Authenticate every socket handshake via JWT
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || "").replace(/^Bearer\s+/i, "");

      if (!token) {
        return next(new Error("Missing authentication token"));
      }

      const payload = verifyToken(token);
      const user = await User.findById(payload.sub);
      if (!user || user.isBanned) {
        return next(new Error("Unauthorized or suspended account"));
      }

      socket.data.user = {
        id: String(user._id),
        displayName: user.displayName,
        interests: user.interests || [],
        blockedUserIds: user.blockedUserIds || [],
      };
      next();
    } catch {
      next(new Error("Invalid authentication token"));
    }
  });

  // Periodic fallback pass so waiting users match even if no new peer arrives
  const fallbackInterval = setInterval(async () => {
    const userIds = [...matchmaker.queue.keys()];
    for (const userId of userIds) {
      const match = matchmaker.tryMatchFor(userId);
      if (match) {
        await finalizeMatch(io, match, { sessionStore });
      }
    }
  }, 3000);
  if (fallbackInterval.unref) fallbackInterval.unref();

  const broadcastLiveStats = () => {
    io.emit("stats:update", {
      ...sessionStore.getStats(),
      queueLength: matchmaker.size(),
    });
  };

  io.on("connection", (socket) => {
    const user = socket.data.user;
    sessionStore.registerSocket(user.id, socket.id);
    logger.debug("Socket connected", { userId: user.id, socketId: socket.id });
    broadcastLiveStats();

    socket.on("queue:join", async (payload = {}, ack) => {
      try {
        // Leave any lingering active room first
        const existingRoom = sessionStore.getRoomBySocket(socket.id);
        if (existingRoom) {
          await terminateRoom(io, existingRoom.roomId, "skip", socket.id, {
            matchmaker,
            sessionStore,
          });
        }

        // Refresh latest interests & block list from DB
        const freshUser = await User.findById(user.id).lean();
        const interests = Array.isArray(payload.interests)
          ? payload.interests.slice(0, 5)
          : freshUser?.interests || user.interests;
        const blockedUserIds = freshUser?.blockedUserIds || user.blockedUserIds;

        user.interests = interests;
        user.blockedUserIds = blockedUserIds;

        const match = matchmaker.enqueue({
          userId: user.id,
          socketId: socket.id,
          displayName: user.displayName,
          interests,
          blockedUserIds,
        });

        broadcastLiveStats();

        if (match) {
          await finalizeMatch(io, match, { sessionStore });
          broadcastLiveStats();
          if (typeof ack === "function") ack({ status: "matched", roomId: match.roomId });
        } else {
          socket.emit("queue:waiting", {
            position: matchmaker.size(),
            interests,
          });
          if (typeof ack === "function") ack({ status: "waiting" });
        }
      } catch (err) {
        logger.error("queue:join failed", { userId: user.id, error: err.message });
        if (typeof ack === "function") ack({ status: "error", message: "Could not join queue" });
      }
    });

    socket.on("queue:leave", (ack) => {
      matchmaker.dequeue(user.id);
      broadcastLiveStats();
      if (typeof ack === "function") ack({ status: "left" });
    });

    // WebRTC signaling relay (only within an active verified room)
    socket.on("signal:offer", ({ roomId, sdp }) => {
      const partner = sessionStore.getPartner(roomId, user.id);
      if (!partner || !sdp) return;
      io.to(partner.socketId).emit("signal:offer", { roomId, sdp });
    });

    socket.on("signal:answer", ({ roomId, sdp }) => {
      const partner = sessionStore.getPartner(roomId, user.id);
      if (!partner || !sdp) return;
      io.to(partner.socketId).emit("signal:answer", { roomId, sdp });
    });

    socket.on("signal:ice-candidate", ({ roomId, candidate }) => {
      const partner = sessionStore.getPartner(roomId, user.id);
      if (!partner || !candidate) return;
      io.to(partner.socketId).emit("signal:ice-candidate", { roomId, candidate });
    });

    // Ephemeral room text chat with strict validation
    socket.on("chat:message", (rawPayload, ack) => {
      const parsed = chatMessageSchema.safeParse(rawPayload);
      if (!parsed.success) {
        if (typeof ack === "function") ack({ ok: false, error: "Invalid message" });
        return;
      }

      const { roomId, text } = parsed.data;
      const partner = sessionStore.getPartner(roomId, user.id);
      if (!partner) {
        if (typeof ack === "function") ack({ ok: false, error: "Room not active" });
        return;
      }

      const message = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        roomId,
        senderId: user.id,
        senderName: user.displayName,
        text,
        sentAt: new Date().toISOString(),
      };

      io.to(partner.socketId).emit("chat:message", message);
      if (typeof ack === "function") ack({ ok: true, message });
    });

    socket.on("chat:typing", ({ roomId, isTyping }) => {
      const partner = sessionStore.getPartner(roomId, user.id);
      if (!partner) return;
      io.to(partner.socketId).emit("chat:typing", {
        roomId,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on("call:reaction", ({ roomId, emoji }) => {
      const ALLOWED = new Set(["👍", "😂", "🔥", "🎉", "👋", "❤️"]);
      if (!ALLOWED.has(emoji)) return;
      const partner = sessionStore.getPartner(roomId, user.id);
      if (!partner) return;
      io.to(partner.socketId).emit("call:reaction", { roomId, emoji });
    });

    socket.on("call:telemetry", async ({ roomId, avgRttMs, packetLossPct, connectionType }) => {
      if (!roomId || !sessionStore.getRoom(roomId)) return;
      try {
        await CallSession.findOneAndUpdate(
          { roomId },
          {
            $set: {
              "telemetry.avgRttMs": typeof avgRttMs === "number" ? Math.round(avgRttMs) : null,
              "telemetry.packetLossPct":
                typeof packetLossPct === "number" ? Number(packetLossPct.toFixed(2)) : null,
              "telemetry.connectionType":
                typeof connectionType === "string" ? connectionType.slice(0, 32) : null,
            },
          }
        );
      } catch (err) {
        logger.debug("Telemetry persist failed", { roomId, error: err.message });
      }
    });

    socket.on("call:end", async ({ roomId, reason = "hangup" } = {}, ack) => {
      const safeReason = ["skip", "hangup", "reported"].includes(reason) ? reason : "hangup";
      await terminateRoom(io, roomId, safeReason, socket.id, {
        matchmaker,
        sessionStore,
      });
      broadcastLiveStats();
      if (typeof ack === "function") ack({ status: "ended" });
    });

    socket.on("disconnect", async () => {
      matchmaker.dequeue(user.id);
      const room = sessionStore.getRoomBySocket(socket.id);
      if (room) {
        await terminateRoom(io, room.roomId, "disconnect", socket.id, {
          matchmaker,
          sessionStore,
        });
      }
      sessionStore.unregisterSocket(socket.id);
      logger.debug("Socket disconnected", { userId: user.id, socketId: socket.id });
      broadcastLiveStats();
    });
  });

  return () => clearInterval(fallbackInterval);
}

async function finalizeMatch(io, match, { sessionStore }) {
  const room = sessionStore.createRoom(match);

  const socketA = io.sockets.sockets.get(room.peerA.socketId);
  const socketB = io.sockets.sockets.get(room.peerB.socketId);
  if (socketA) socketA.join(room.roomId);
  if (socketB) socketB.join(room.roomId);

  try {
    await CallSession.create({
      roomId: room.roomId,
      participants: [
        {
          userId: room.peerA.userId,
          displayName: room.peerA.displayName,
          interests: room.peerA.interests,
        },
        {
          userId: room.peerB.userId,
          displayName: room.peerB.displayName,
          interests: room.peerB.interests,
        },
      ],
      sharedInterests: room.sharedInterests,
      matchType: room.matchType,
      startedAt: new Date(room.startedAt),
    });
  } catch (err) {
    logger.warn("Could not persist CallSession start", {
      roomId: room.roomId,
      error: err.message,
    });
  }

  // Deterministic WebRTC offerer: peerA creates the SDP offer (prevents glare)
  io.to(room.peerA.socketId).emit("match:found", {
    roomId: room.roomId,
    isInitiator: true,
    sharedInterests: room.sharedInterests,
    matchType: room.matchType,
    partner: {
      userId: room.peerB.userId,
      displayName: room.peerB.displayName,
      interests: room.peerB.interests,
    },
  });

  io.to(room.peerB.socketId).emit("match:found", {
    roomId: room.roomId,
    isInitiator: false,
    sharedInterests: room.sharedInterests,
    matchType: room.matchType,
    partner: {
      userId: room.peerA.userId,
      displayName: room.peerA.displayName,
      interests: room.peerA.interests,
    },
  });

  logger.info("Peers matched", {
    roomId: room.roomId,
    matchType: room.matchType,
    sharedInterests: room.sharedInterests,
  });
}

async function terminateRoom(io, roomId, reason, actorSocketId, { matchmaker, sessionStore }) {
  const closed = sessionStore.closeRoom(roomId);
  if (!closed) return;

  const { room, durationSec } = closed;

  if (reason === "skip" || reason === "reported") {
    matchmaker.recordSkip(room.peerA.userId, room.peerB.userId);
  }

  for (const peer of [room.peerA, room.peerB]) {
    const peerSocket = io.sockets.sockets.get(peer.socketId);
    if (peerSocket) {
      peerSocket.leave(roomId);
      peerSocket.emit("call:ended", {
        roomId,
        reason,
        durationSec,
        endedBySelf: peer.socketId === actorSocketId,
      });
    }
  }

  try {
    await CallSession.findOneAndUpdate(
      { roomId },
      {
        $set: {
          endedAt: new Date(),
          durationSec,
          endReason: reason,
        },
      }
    );

    await User.updateMany(
      { _id: { $in: [room.peerA.userId, room.peerB.userId] } },
      { $inc: { "stats.totalCalls": 1, "stats.totalDurationSec": durationSec } }
    );
  } catch (err) {
    logger.warn("Could not persist CallSession end", { roomId, error: err.message });
  }

  logger.info("Call room closed", { roomId, reason, durationSec });
}
