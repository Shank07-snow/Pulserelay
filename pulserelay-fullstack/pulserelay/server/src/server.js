import http from "node:http";
import { Server as SocketIOServer } from "socket.io";
import { env, validateEnv } from "./config/env.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { logger } from "./config/logger.js";
import { Matchmaker } from "./services/matchmaker.js";
import { SessionStore } from "./services/sessionStore.js";
import { createApp } from "./app.js";
import { attachSignalingHandler } from "./sockets/signalingHandler.js";

async function bootstrap() {
  validateEnv();
  await connectDB();

  const matchmaker = new Matchmaker({
    interestFallbackMs: env.matchInterestFallbackMs,
    skipCooldownMs: env.skipCooldownMs,
  });
  const sessionStore = new SessionStore();

  const app = createApp({ matchmaker, sessionStore });
  const server = http.createServer(app);

  const io = new SocketIOServer(server, {
    cors: {
      origin: env.isProd ? env.clientOrigins : true,
      credentials: true,
    },
    pingInterval: 20000,
    pingTimeout: 10000,
  });

  const stopFallbackTimer = attachSignalingHandler(io, { matchmaker, sessionStore });

  server.listen(env.port, () => {
    logger.info("PulseRelay server listening", {
      port: env.port,
      env: env.nodeEnv,
      origins: env.clientOrigins,
    });
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    stopFallbackTimer();
    io.close();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

bootstrap().catch((err) => {
  logger.error("Fatal startup error", { error: err.message });
  process.exit(1);
});
