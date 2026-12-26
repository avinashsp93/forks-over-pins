import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  _next,
) => {
  if (
    error instanceof Error &&
    error.message === "Origin not allowed by CORS"
  ) {
    response.status(403).json({
      error: {
        code: "ORIGIN_NOT_ALLOWED",
        message: "This origin is not allowed.",
      },
    });
    return;
  }

  response.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected server error occurred.",
    },
  });
};
