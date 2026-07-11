import { spawn } from "node:child_process";

/**
 * Agent states supported by Otty.
 *
 * - processing: agent is working
 * - idle:       agent is idle / task completed
 * - awaiting:   agent is waiting for user input or confirmation
 */
export type OttyState = "processing" | "idle" | "awaiting";

/** Default path to otty-cli (bundled inside Otty.app on macOS) */
const OTTY_CLI_DEFAULT = "/Applications/Otty.app/Contents/MacOS/otty-cli";

export interface ReportStateOptions {
  /** pi session ID, used by Otty to match the terminal pane */
  sessionId: string | undefined;
  /** Current working directory, helps Otty match the pane on first sight */
  cwd: string;
  /** Agent process PID */
  pid: number;
}

/**
 * Report the agent state to Otty.
 *
 * Calls `otty-cli state:claude` via a detached subprocess. Runs in the
 * background and swallows all errors so a missing Otty app never breaks
 * the pi session.
 *
 * Otty locates its IPC socket via the OTTY_SOCKET environment variable
 * (injected by the Otty terminal), which otty-cli reads automatically.
 */
export function reportState(
  state: OttyState,
  options: ReportStateOptions,
): void {
  const cli = process.env.OTTY_CLI ?? OTTY_CLI_DEFAULT;

  // Without a session ID, Otty cannot match the pane — skip silently
  if (!options.sessionId) return;

  const args = [
    "state:claude",
    `session-id=${options.sessionId}`,
    `state=${state}`,
    `cwd=${options.cwd}`,
    `agent-pid=${options.pid}`,
  ];

  try {
    const child = spawn(cli, args, {
      detached: true,
      stdio: "ignore",
      // Inherit env so OTTY_SOCKET and other Otty-injected vars are available
      env: process.env,
    });
    // Swallow all errors — Otty being unavailable must not affect pi
    child.on("error", () => {});
    child.unref();
  } catch {
    // Swallow synchronous spawn errors too
  }
}
