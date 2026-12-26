import type { ErrorRequestHandler, Response } from "express";
import type { ApiErrorResponse } from "@forks-over-pins/shared";

function sendError(
  response: Response,
  status: number,
  code: string,
  message: string,
) {
  const body: ApiErrorResponse = {
    error: { code, message },
  };

  response.status(status).json(body);
}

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
    sendError(response, 403, "ORIGIN_NOT_ALLOWED", "This origin is not allowed.");
    return;
  }

  sendError(
    response,
    500,
    "INTERNAL_SERVER_ERROR",
    "An unexpected server error occurred.",
  );
};
