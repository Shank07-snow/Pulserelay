import { Router } from "express";
import mongoose from "mongoose";

export function createHealthRouter({ matchmaker, sessionStore }) {
  const router = Router();

  router.get("/", (_req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    const stats = sessionStore.getStats();

    res.status(dbReady ? 200 : 503).json({
      status: dbReady ? "ok" : "degraded",
      service: "pulserelay-server",
      uptimeSec: Math.round(process.uptime()),
      database: dbReady ? "connected" : "disconnected",
      live: {
        ...stats,
        queueLength: matchmaker.size(),
      },
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
