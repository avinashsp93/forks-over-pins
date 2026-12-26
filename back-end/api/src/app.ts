import cors from "cors";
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
