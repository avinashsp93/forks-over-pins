import type { ApiHealthResponse } from "@forks-over-pins/shared";

export function getHealthStatus(): ApiHealthResponse {
  return {
    status: "ok",
    service: "forks-over-pins-api",
    timestamp: new Date().toISOString(),
  };
}
