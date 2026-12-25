import { Router } from "express";
import { CallSession } from "../models/CallSession.js";
import { requireAuth } from "../middleware/auth.js";

export function createSessionsRouter() {
  const router = Router();

  router.get("/history", requireAuth, async (req, res, next) => {
    try {
      const limit = Math.min(Math.max(Number.parseInt(req.query.limit || "20", 10), 1), 50);
      const userId = String(req.user._id);

      const sessions = await CallSession.find({ "participants.userId": userId })
        .sort({ startedAt: -1 })
        .limit(limit)
        .lean();

      const formatted = sessions.map((s) => {
        const partner = s.participants.find((p) => p.userId !== userId) || null;
        return {
          roomId: s.roomId,
          partner: partner
            ? {
                userId: partner.userId,
                displayName: partner.displayName,
                interests: partner.interests,
              }
            : null,
          sharedInterests: s.sharedInterests,
          matchType: s.matchType,
          startedAt: s.startedAt,
          endedAt: s.endedAt,
          durationSec: s.durationSec,
          endReason: s.endReason,
          telemetry: s.telemetry,
        };
      });

      res.json({
        stats: req.user.stats,
        sessions: formatted,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
