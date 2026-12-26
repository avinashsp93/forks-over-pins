import type { Request, Response } from "express";
import type { ApiHealthResponse } from "@forks-over-pins/shared";
import { getHealthStatus } from "../services/health.service.js";

export function healthController(
  _request: Request,
  response: Response<ApiHealthResponse>,
) {
  response.status(200).json(getHealthStatus());
}
