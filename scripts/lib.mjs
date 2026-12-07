// Shared helpers for the project scripts. Plain Node, so they behave the same on
// Windows, macOS and Linux (no `rm`, `cp`, `&&` or other shell-specific syntax).
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const isWindows = process.platform === "win32";
export const isMac = process.platform === "darwin";
export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Run a command in the project root with inherited stdio and resolve with its
 * exit code. On Windows, tools like `yarn` are `.cmd` shims that Node can only
 * start through a shell, so we enable one there. Arguments here are always
 * fixed strings from our own scripts, never user input.
 */
export function run(command, args = [], options = {}) {
  return new Promise((resolveRun) => {
    const child = spawn(command, args, {
      cwd: root,
      stdio: "inherit",
      shell: isWindows,
      ...options,
    });
    child.on("error", (error) => {
      console.error(`Could not start "${command}": ${error.message}`);
      resolveRun(127);
    });
    child.on("close", (code) => resolveRun(code ?? 1));
  });
}

/** Run `yarn <args>`; exits the process on failure. */
export async function yarn(...args) {
  const code = await run("yarn", args);
  if (code !== 0) process.exit(code);
}

/** True if `command --version` starts and exits 0. */
export async function commandExists(command) {
  const code = await run(command, ["--version"], { stdio: "ignore" });
  return code === 0;
}

export function pathInRoot(...parts) {
  return resolve(root, ...parts);
}

// Wrangler is started through Node directly (no shell), so arguments with spaces
// or quotes (SQL, --var values) behave identically on every OS.
const wranglerBin = resolve(root, "node_modules", "wrangler", "bin", "wrangler.js");

/** Run wrangler and capture its output. */
export function wranglerCapture(args) {
  return new Promise((resolveRun) => {
    const child = spawn(process.execPath, [wranglerBin, ...args], { cwd: root });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (error) => resolveRun({ code: 127, stdout, stderr: String(error) }));
    child.on("close", (code) => resolveRun({ code: code ?? 1, stdout, stderr }));
  });
}

/** Start a long-running wrangler (e.g. `dev`); stop it with stopTree(child). */
export function startWrangler(args) {
  return spawn(process.execPath, [wranglerBin, ...args], { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
}

/** Stop a child we started, and the processes it started (wrangler spawns workerd). */
export function stopTree(child) {
  if (!child?.pid) return;
  if (isWindows) {
    spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
  }
}

export { existsSync };
