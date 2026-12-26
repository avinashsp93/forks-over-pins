# API architecture

## Current scope

The Express application lives in `back-end/api`. It currently exposes one public endpoint:

- `GET /api/health` — returns the service status and an ISO timestamp.

The endpoint is a service-liveness check, not a database or dependency-readiness check.

## Request pipeline

1. Helmet sets common HTTP security headers.
2. CORS checks browser origins against the explicit `CORS_ORIGINS` allowlist.
3. JSON request parsing is capped at 10 KB.
4. Requests under `/api` pass through an in-memory rate limiter (100 requests per 15 minutes per client IP).
5. Route modules delegate to controllers; controllers call services.
6. Not-found and centralized error handlers return stable JSON error shapes without stack traces.

Configuration is validated at startup. Copy `back-end/api/.env.example` to `back-end/api/.env` to override `PORT` and `CORS_ORIGINS`.

## Security boundaries

CORS is a browser cross-origin policy, not authentication. Helmet, rate limiting, request-size limits, and generic error responses are baseline protections; they do not make future user-specific routes safe by themselves.

Before adding private data or write endpoints, define and implement:

- An identity provider and server-side token/session verification.
- Authorization checks at the resource/action level.
- Input validation for every route payload and query parameter.
- A persistence and migration strategy, if data needs to survive process restarts.
- A production rate-limit store appropriate for multiple API instances.
- Trusted-proxy configuration only when the production hosting topology is known.

The health endpoint intentionally remains public. The API does not serve the public chess datasets; those remain static frontend assets.

## Development

Run `npm run dev:api` for the API alone or `npm run dev` for the web app and API together. Vite proxies `/api` requests to the local API port during development.
