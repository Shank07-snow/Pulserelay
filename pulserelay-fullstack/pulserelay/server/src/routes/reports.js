import { Router } from "express";
import { Report } from "../models/Report.js";
import { User } from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { createReportSchema, validateBody } from "../middleware/validate.js";
import { logger } from "../config/logger.js";

const AUTO_FLAG_THRESHOLD = 5;

export function createReportsRouter() {
  const router = Router();

  router.post("/", requireAuth, validateBody(createReportSchema), async (req, res, next) => {
    try {
      const { roomId, reportedUserId, reason, details } = req.validated;
      const reporterId = String(req.user._id);

      if (reporterId === reportedUserId) {
        return res.status(400).json({ error: "You cannot report yourself." });
      }

      const report = await Report.create({
        roomId,
        reporterId,
        reportedUserId,
        reason,
        details,
      });

      // Automatically block reported peer for the reporter
      await User.findByIdAndUpdate(reporterId, {
        $addToSet: { blockedUserIds: reportedUserId },
      });

      // Increment report counter on reported user and auto-suspend above threshold
      const updated = await User.findByIdAndUpdate(
        reportedUserId,
        { $inc: { reportCount: 1 } },
        { new: true }
      );
      if (updated && updated.reportCount >= AUTO_FLAG_THRESHOLD && !updated.isBanned) {
        updated.isBanned = true;
        await updated.save();
        logger.warn("User auto-suspended after reaching report threshold", {
          userId: reportedUserId,
          reportCount: updated.reportCount,
        });
      }

      res.status(201).json({
        message: "Report submitted and peer blocked from future matches.",
        reportId: String(report._id),
      });
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(409).json({ error: "You have already reported this call." });
      }
      next(err);
    }
  });

  return router;
}
