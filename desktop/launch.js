const { spawn } = require("child_process");
const http = require("http");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const PORT = 20130;
const URL = `http://127.0.0.1:${PORT}/dashboard`;
const NODE = process.execPath;
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PROFILE = path.join(process.env.LOCALAPPDATA || "", "TaskRouter", "edge-profile");

function healthy() {
  return new Promise((resolve) => {
    const req = http.get({ host: "127.0.0.1", port: PORT, path: "/login", timeout: 1500 }, (res) => {
      res.resume();
      resolve(res.statusCode && res.statusCode < 500);
    });
    req.on("error", () => resolve(false));
    req.on("timeout", () => { req.destroy(); resolve(false); });
  });
}

function openWindow() {
  spawn(EDGE, [`--app=${URL}`, `--user-data-dir=${PROFILE}`, "--no-first-run", "--disable-extensions"], {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  }).unref();
}

async function waitUntilReady() {
  for (let i = 0; i < 120; i++) {
    if (await healthy()) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("gateway did not start on port " + PORT);
}

async function main() {
  if (!(await healthy())) {
    const gateway = spawn(NODE, [path.join(ROOT, "node_modules/next/dist/bin/next"), "dev", "--port", String(PORT)], {
      cwd: ROOT,
      detached: true,
      stdio: "ignore",
      windowsHide: true,
      env: { ...process.env, PORT: String(PORT), HOSTNAME: "127.0.0.1" },
    });
    gateway.unref();
    await waitUntilReady();
  }
  const { initTray } = require("../cli/src/cli/tray/tray");
  openWindow();
  initTray({ port: PORT, onOpenDashboard: openWindow, onQuit: () => process.exit(0) });
}

main().catch((err) => {
  require("fs").writeFileSync(path.join(process.env.TEMP || ".", "taskrouter-error.txt"), String(err.stack || err));
  process.exit(1);
});
