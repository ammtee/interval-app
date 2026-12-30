/* The app on sample titles, without signing in: npm run dev:sample */
import { spawn } from "node:child_process";

const next = "node_modules/next/dist/bin/next";
spawn(process.execPath, [next, "dev", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, INTERVAL_SAMPLE: "1" },
}).on("exit", (code) => process.exit(code ?? 0));
