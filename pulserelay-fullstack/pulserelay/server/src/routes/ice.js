import { Router } from "express";
import { buildIceServers } from "../services/iceConfig.js";
import { requireAuth } from "../middleware/auth.js";

export function createIceRouter() {
  const router = Router();

  router.get("/", requireAuth, (_req, res) => {
    res.json({
      iceServers: buildIceServers(),
      iceCandidatePoolSize: 4,
    });
  });

  return router;
}
