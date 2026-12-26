import { spawn } from "node:child_process";

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const workspaces = [
  { name: "web", args: ["run", "dev", "--workspace", "@forks-over-pins/web"] },
  { name: "api", args: ["run", "dev", "--workspace", "@forks-over-pins/api"] },
];

const children = [];
let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (child.exitCode === null) child.kill("SIGTERM");
  }

  process.exitCode = exitCode;
}

for (const { name, args } of workspaces) {
  const child = spawn(npmCommand, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  children.push(child);

  child.on("error", (error) => {
    process.stderr.write(`Failed to start ${name}: ${error.message}\n`);
    shutdown(1);
  });

  child.on("exit", (code) => {
    if (!shuttingDown) shutdown(code ?? 0);
  });
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
