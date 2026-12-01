/**
 * Keeps the AI server running. Started by Windows when the computer turns on
 * (the "Kalabo AI server" scheduled task: install-ai-autostart.bat), or by hand:
 *   node scripts/supervisor.mjs
 *
 * What it does, in order:
 *   1. makes sure only one copy runs (storage/supervisor.pid);
 *   2. frees ports 8100 and 5050 if an old copy of THIS server still holds them;
 *   3. starts ChromaDB (scripts/start-chroma.mjs) and waits until it answers;
 *   4. starts the AI server (src/index.ts, through tsx) and waits until
 *      http://127.0.0.1:5050/api/health answers;
 *   5. checks the health address every minute. If either program stops, or the
 *      server stops answering three times in a row, both are stopped and started
 *      again (waiting 5 s, then longer if it keeps failing, up to 2 minutes).
 *
 * Why not "npm run start:prod" in a window (the old start-ai-server.bat)? That
 * window was the server: closing it, pressing Ctrl+C or signing out stopped it
 * (exit code 3221225786 in the log), and it only started after someone signed in.
 *
 * Logs (each kept under 5 MB; the one before is kept as .1):
 *   storage/ai-server.log   this supervisor and the AI server
 *   storage/chroma.log      ChromaDB (very chatty, so kept apart)
 */
import { spawn, execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STORAGE = path.join(ROOT, "storage");
const PID_FILE = path.join(STORAGE, "supervisor.pid");
const SERVER_LOG = path.join(STORAGE, "ai-server.log");
const CHROMA_LOG = path.join(STORAGE, "chroma.log");
const TSX_CLI = path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");
const MAX_LOG = 5 * 1024 * 1024;
const WIN = process.platform === "win32";

/** Ports from .env (PORT, CHROMA_URL), else the defaults. */
function ports() {
  let port = 5050;
  let chroma = 8100;
  try {
    const env = readFileSync(path.join(ROOT, ".env"), "utf8");
    const p = env.match(/^\s*PORT\s*=\s*(\d+)/m);
    const c = env.match(/^\s*CHROMA_URL\s*=\s*\S*:(\d+)/m);
    if (p) port = Number(p[1]);
    if (c) chroma = Number(c[1]);
  } catch { /* no .env: defaults */ }
  return { port, chroma };
}
const { port: SERVER_PORT, chroma: CHROMA_PORT } = ports();

mkdirSync(STORAGE, { recursive: true });

// ── Logs ─────────────────────────────────────────────────────────────────────
const stamp = () => new Date().toLocaleString("en-GB", { hour12: false });
const ANSI = /\u001b\[[0-9;]*m/g;
function write(file, text) {
  try {
    if (existsSync(file) && statSync(file).size > MAX_LOG) {
      if (existsSync(`${file}.1`)) unlinkSync(`${file}.1`);
      renameSync(file, `${file}.1`);
    }
    appendFileSync(file, text.replace(ANSI, ""));
  } catch { /* a log that cannot be written must never stop the server */ }
}
const log = (msg) => {
  const line = `[${stamp()}] [supervisor] ${msg}\n`;
  write(SERVER_LOG, line);
  process.stdout.write(line);
};

// ── One copy only ────────────────────────────────────────────────────────────
function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
if (existsSync(PID_FILE)) {
  const old = Number(readFileSync(PID_FILE, "utf8"));
  if (old && old !== process.pid && alive(old) && isOurNode(old)) {
    log(`Already running (process ${old}). This copy stops.`);
    process.exit(0);
  }
}
writeFileSync(PID_FILE, String(process.pid));

// ── Windows helpers ──────────────────────────────────────────────────────────
/** The command line of a process (Windows), or "" when it cannot be read. */
function commandLine(pid) {
  if (!WIN) return "";
  try {
    return execFileSync("powershell.exe", ["-NoProfile", "-Command", `(Get-CimInstance Win32_Process -Filter "ProcessId=${pid}").CommandLine`], { encoding: "utf8", windowsHide: true, timeout: 15000 }).trim();
  } catch {
    return "";
  }
}
/** A node.exe started from this ai-server folder (ours, safe to stop). */
function isOurNode(pid) {
  if (!WIN) return true;
  // Paths can appear as C:\Users\... or file:///C:/Users/... (tsx's loader).
  const cmd = commandLine(pid).toLowerCase().replace(/\//g, "\\");
  return cmd.includes("node") && cmd.includes(ROOT.toLowerCase().replace(/\//g, "\\"));
}
/** Process IDs listening on a TCP port (Windows). */
function listeners(port) {
  if (!WIN) return [];
  try {
    const out = execFileSync("netstat.exe", ["-ano", "-p", "tcp"], { encoding: "utf8", windowsHide: true, timeout: 15000 });
    const pids = new Set();
    for (const line of out.split(/\r?\n/)) {
      const m = line.trim().match(/^TCP\s+\S+:(\d+)\s+\S+\s+LISTENING\s+(\d+)$/i);
      if (m && Number(m[1]) === port) pids.add(Number(m[2]));
    }
    return [...pids].filter((p) => p !== process.pid && p > 4);
  } catch {
    return [];
  }
}
/** Stops a process and everything it started. */
function killTree(pid) {
  if (!pid) return;
  try {
    if (WIN) execFileSync("taskkill.exe", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true, timeout: 15000 });
    else process.kill(pid, "SIGKILL");
  } catch { /* already gone */ }
}
/** An old copy of this server still holding a port (a crash, or the task ended without its children): stop it. */
function freePort(port, name) {
  for (const pid of listeners(port)) {
    if (isOurNode(pid)) {
      log(`Port ${port} (${name}) was held by an old copy (process ${pid}); stopping it.`);
      killTree(pid);
    } else {
      log(`Port ${port} (${name}) is used by another program (process ${pid}, not this AI server). Close it, or change the port in ai-server\\.env.`);
    }
  }
}

// ── Health checks ────────────────────────────────────────────────────────────
async function answers(url, timeoutMs = 10000) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    return res.ok;
  } catch {
    return false;
  }
}
const chromaUp = () => answers(`http://127.0.0.1:${CHROMA_PORT}/api/v2/heartbeat`);
const serverUp = () => answers(`http://127.0.0.1:${SERVER_PORT}/api/health`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Waits until `check` passes; gives up early when the program it waits for has already stopped. */
async function waitFor(check, seconds, child) {
  for (let i = 0; i < seconds / 2; i++) {
    if (await check()) return true;
    if (child && child.exitCode !== null) return false;
    await sleep(2000);
  }
  return false;
}

// ── Running the two programs ─────────────────────────────────────────────────
let chroma = null;
let server = null;
let stopping = false;
/** Wakes the watch loop at once when a program stops (instead of at the next minute's check). */
let wake = () => {};

function start(name, args, file) {
  const child = spawn(process.execPath, args, {
    cwd: ROOT,
    windowsHide: true,
    env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0", NODE_ENV: process.env.NODE_ENV ?? "production" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const tag = name === "chroma" ? "" : "[server] ";
  child.stdout.on("data", (d) => write(file, tag ? String(d).replace(/^(?=.)/gm, tag) : String(d)));
  child.stderr.on("data", (d) => write(file, tag ? String(d).replace(/^(?=.)/gm, tag) : String(d)));
  child.on("exit", (code) => {
    if (!stopping) log(`${name === "chroma" ? "ChromaDB" : "The AI server"} stopped (exit code ${code}).`);
    wake();
  });
  return child;
}

function stopBoth() {
  stopping = true;
  killTree(server?.pid);
  killTree(chroma?.pid);
  server = null;
  chroma = null;
}

/** Starts ChromaDB then the server. Resolves true when both answer. */
async function startBoth() {
  stopping = false;
  freePort(CHROMA_PORT, "ChromaDB");
  freePort(SERVER_PORT, "AI server");
  log(`Starting ChromaDB on port ${CHROMA_PORT}...`);
  chroma = start("chroma", [path.join(ROOT, "scripts", "start-chroma.mjs")], CHROMA_LOG);
  if (!(await waitFor(chromaUp, 90, chroma))) {
    log("ChromaDB did not start (see storage\\chroma.log).");
    return false;
  }
  log(`ChromaDB is up. Starting the AI server on port ${SERVER_PORT}...`);
  if (!existsSync(TSX_CLI)) {
    log(`Missing ${TSX_CLI}. In the ai-server folder run: npm install`);
    return false;
  }
  server = start("server", [TSX_CLI, path.join("src", "index.ts")], SERVER_LOG);
  if (!(await waitFor(serverUp, 120, server))) {
    log("The AI server did not start (see the lines above).");
    return false;
  }
  log(`The AI server is up: http://localhost:${SERVER_PORT}`);
  return true;
}

function shutdown(reason) {
  log(`Stopping (${reason}).`);
  stopBoth();
  try { unlinkSync(PID_FILE); } catch { /* fine */ }
  process.exit(0);
}
process.on("SIGINT", () => shutdown("Ctrl+C"));
process.on("SIGTERM", () => shutdown("asked to stop"));
process.on("SIGBREAK", () => shutdown("window closed"));

// ── Main loop ────────────────────────────────────────────────────────────────
log(`Supervisor started (process ${process.pid}, Node ${process.version}).`);
let wait = 5000;
for (;;) {
  const ok = await startBoth();
  const startedAt = Date.now();
  let misses = 0;
  // Watch until something goes wrong.
  while (ok) {
    await Promise.race([sleep(60_000), new Promise((r) => { wake = r; })]);
    if (!server || server.exitCode !== null || !chroma || chroma.exitCode !== null) break;
    if (await serverUp()) misses = 0;
    else if (++misses >= 3) {
      log("The AI server has not answered for 3 minutes.");
      break;
    }
  }
  stopBoth();
  // Ran well for 10 minutes or more: try again quickly. Keeps failing: wait longer each time (up to 2 minutes).
  wait = Date.now() - startedAt > 10 * 60_000 ? 5000 : Math.min(wait * 2, 120_000);
  log(`Starting again in ${Math.round(wait / 1000)} seconds.`);
  await sleep(wait);
}
