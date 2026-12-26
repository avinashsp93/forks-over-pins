import "dotenv/config";

const parsedPort = Number(process.env.PORT ?? 4000);

if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const corsOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (corsOrigins.length === 0) {
  throw new Error("CORS_ORIGINS must contain at least one allowed origin.");
}

for (const origin of corsOrigins) {
  try {
    new URL(origin);
  } catch {
    throw new Error(`Invalid origin in CORS_ORIGINS: ${origin}`);
  }
}

export const env = {
  port: parsedPort,
  corsOrigins: new Set(corsOrigins),
};
