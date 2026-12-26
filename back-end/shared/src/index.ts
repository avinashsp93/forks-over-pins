export type ApiHealthResponse = {
  status: "ok";
  service: "forks-over-pins-api";
  timestamp: string;
};

export type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};
