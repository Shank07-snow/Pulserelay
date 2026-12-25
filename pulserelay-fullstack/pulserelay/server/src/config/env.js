import "dotenv/config";

function parseList(value, fallback = []) {
  if (!value || !value.trim()) return fallback;
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

const isTest = process.env.NODE_ENV === "test";

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  isTest,
  port: Number.parseInt(process.env.PORT || "5000", 10),
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/pulserelay",
  clientOrigins: parseList(process.env.CLIENT_ORIGIN, ["http://localhost:5173"]),
  jwtSecret:
    process.env.JWT_SECRET ||
    (isTest
      ? "test_only_secret_key_must_be_at_least_32_characters"
      : "dev_only_secret_change_in_production_32_chars_min"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  matchInterestFallbackMs: Number.parseInt(
    process.env.MATCH_INTEREST_FALLBACK_MS || "15000",
    10
  ),
  skipCooldownMs: Number.parseInt(process.env.SKIP_COOLDOWN_MS || "60000", 10),
  stunUrls: parseList(process.env.STUN_URLS, [
    "stun:stun.l.google.com:19302",
    "stun:stun1.l.google.com:19302",
  ]),
  turnUrls: parseList(process.env.TURN_URLS, []),
  turnUsername: process.env.TURN_USERNAME || "",
  turnCredential: process.env.TURN_CREDENTIAL || "",
  rateLimitWindowMs: Number.parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000", 10),
  rateLimitMaxRequests: Number.parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "120", 10),
});

export function validateEnv() {
  if (env.isProd) {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error("JWT_SECRET must be at least 32 characters in production.");
    }
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is required in production.");
    }
  }
}
