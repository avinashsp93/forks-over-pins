import { app } from "./app.js";
import { env } from "./config/env.js";

const server = app.listen(env.port, () => {
  process.stdout.write(`Forks Over Pins API listening on port ${env.port}\n`);
});

function shutdown() {
  server.close((error) => {
    if (error) {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 1;
    }
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
