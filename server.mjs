import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const port = process.env.PORT?.trim() || "3000";
const nextBin = fileURLToPath(new URL("./node_modules/next/dist/bin/next", import.meta.url));
const child = spawn(process.execPath, [nextBin, "start", "--hostname", "0.0.0.0", "--port", port], {
  stdio: "inherit",
  env: { ...process.env, NODE_ENV: process.env.NODE_ENV || "production" },
});

function shut(signal) {
  child.kill(signal);
}

process.on("SIGINT", () => shut("SIGINT"));
process.on("SIGTERM", () => shut("SIGTERM"));
child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
