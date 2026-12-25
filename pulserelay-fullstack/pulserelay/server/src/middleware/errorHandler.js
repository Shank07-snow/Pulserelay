import { logger } from "../config/logger.js";
import { env } from "../config/env.js";

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err?.code === 11000) {
    return res.status(409).json({
      error: "Resource already exists.",
    });
  }

  const status = err?.statusCode || err?.status || 500;
  logger.error("Unhandled HTTP error", {
    status,
    method: req.method,
    path: req.originalUrl,
    error: err?.message,
  });

  res.status(status).json({
    error: status >= 500 && env.isProd ? "Internal server error." : err?.message || "Unexpected error.",
  });
}
