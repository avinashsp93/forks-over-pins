import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { app } from "./app.js";

const server = app.listen(0);
let baseUrl = "";

before(async () => {
  await once(server, "listening");
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

describe("API foundation", () => {
  it("returns a typed health response", async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.status, "ok");
    assert.equal(body.service, "forks-over-pins-api");
    assert.equal(Number.isNaN(Date.parse(body.timestamp)), false);
  });

  it("rejects browser origins outside the configured allowlist", async () => {
    const response = await fetch(`${baseUrl}/api/health`, {
      headers: { origin: "https://untrusted.example" },
    });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.error.code, "ORIGIN_NOT_ALLOWED");
  });

  it("returns a stable JSON response for unknown routes", async () => {
    const response = await fetch(`${baseUrl}/api/not-a-route`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.error.code, "NOT_FOUND");
  });
});
