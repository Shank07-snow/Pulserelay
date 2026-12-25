import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { createRateLimiter } from "./middleware/rateLimiter.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";
import { createHealthRouter } from "./routes/health.js";
import { createAuthRouter } from "./routes/auth.js";
import { createIceRouter } from "./routes/ice.js";
import { createSessionsRouter } from "./routes/sessions.js";
import { createReportsRouter } from "./routes/reports.js";

export function createApp({ matchmaker, sessionStore }) {
  const app = express();

  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.clientOrigins.includes(origin) || !env.isProd) {
          return callback(null, true);
        }
        return callback(new Error("CORS origin not allowed"));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: "64kb" }));
  app.use(
    "/api",
    createRateLimiter({
      windowMs: env.rateLimitWindowMs,
      max: env.rateLimitMaxRequests,
    })
  );

  app.use("/api/health", createHealthRouter({ matchmaker, sessionStore }));
  app.use("/api/auth", createAuthRouter());
  app.use("/api/ice-servers", createIceRouter());
  app.use("/api/sessions", createSessionsRouter());
  app.use("/api/reports", createReportsRouter());

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
