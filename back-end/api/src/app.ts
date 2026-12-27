import cors from "cors";
import { clerkMiddleware, getAuth } from "@clerk/express";
import type { ApiErrorResponse } from "@forks-over-pins/shared";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { healthRouter } from "./routes/health.routes.js";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());

// Clerk middleware must run before other request middleware so it can verify
// session cookies and bearer tokens and attach auth state to the request.
if (env.clerkSecretKey) app.use(clerkMiddleware());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Origin not allowed by CORS"));
    },
    methods: ["GET"],
    credentials: false,
  }),
);
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
);
app.use(express.json({ limit: "10kb" }));

app.get("/api/me", (request, response) => {
  if (!env.clerkSecretKey) { response.status(503).json({ error: { code: "AUTH_NOT_CONFIGURED" } }); return; }
  const { userId, sessionId } = getAuth(request);
  if (!userId) { response.status(401).json({ error: { code: "UNAUTHENTICATED" } }); return; }
  response.json({ userId, sessionId });
});
app.use("/api/health", healthRouter);

app.use((_request, response) => {
  const body: ApiErrorResponse = {
    error: {
      code: "NOT_FOUND",
      message: "The requested API route was not found.",
    },
  };

  response.status(404).json(body);
});

app.use(errorHandler);
