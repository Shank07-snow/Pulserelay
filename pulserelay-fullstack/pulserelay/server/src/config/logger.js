const LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const activeLevel =
  process.env.LOG_LEVEL && process.env.LOG_LEVEL in LEVELS
    ? LEVELS[process.env.LOG_LEVEL]
    : process.env.NODE_ENV === "production"
      ? LEVELS.info
      : LEVELS.debug;

function emit(level, message, meta = {}) {
  if (LEVELS[level] > activeLevel) return;
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(Object.keys(meta).length > 0 ? { meta } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  error: (message, meta) => emit("error", message, meta),
  warn: (message, meta) => emit("warn", message, meta),
  info: (message, meta) => emit("info", message, meta),
  debug: (message, meta) => emit("debug", message, meta),
};
