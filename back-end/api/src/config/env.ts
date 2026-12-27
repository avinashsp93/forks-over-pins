import "dotenv/config";

const parsedPort = Number(process.env.PORT ?? 4000);

if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const configuredOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (configuredOrigins.length === 0) {
  throw new Error("CORS_ORIGINS must contain at least one allowed origin.");
}

const corsOrigins = configuredOrigins.map((origin) => {
  let parsedOrigin: URL;

  try {
    parsedOrigin = new URL(origin);
  } catch {
    throw new Error(`Invalid origin in CORS_ORIGINS: ${origin}`);
  }

  if (
    !["http:", "https:"].includes(parsedOrigin.protocol) ||
    parsedOrigin.pathname !== "/" ||
    parsedOrigin.search ||
    parsedOrigin.hash
  ) {
    throw new Error(`CORS_ORIGINS entries must be HTTP(S) origins: ${origin}`);
  }

  return parsedOrigin.origin;
});

export const env = {
  port: parsedPort,
  clerkSecretKey: process.env.CLERK_SECRET_KEY,
  corsOrigins: new Set(corsOrigins),
};
