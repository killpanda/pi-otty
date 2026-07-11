import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { reportState } from "../src/otty-client";

/**
 * pi-otty — Otty terminal notification integration extension.
 *
 * Inspired by kimi-otty (https://github.com/youngxhui/kimi-otty), this
 * extension reports the pi coding agent lifecycle state to the Otty
 * terminal via otty-cli IPC, so Otty can show status badges and fire
 * notifications in the terminal pane.
 *
 * Otty receives states via the `otty-cli state:claude` command. Three
 * states are supported:
 *   - processing: agent is working (shows processing badge)
 *   - idle:       agent task completed (fires completion notification)
 *   - awaiting:   agent awaits user input (fires awaiting-input notification)
 *
 * Event mapping (pi → Otty state, mirroring the kimi-otty hook mapping):
 *   session_start       → idle        (maps to Kimi SessionStart)
 *   before_agent_start  → processing  (maps to Kimi UserPromptSubmit)
 *   tool_call           → processing  (maps to Kimi PreToolUse / PostToolUse)
 *   agent_settled       → idle        (maps to Kimi Stop)
 *   session_shutdown    → idle        (session closing, clear state)
 */
export default function (pi: ExtensionAPI): void {
  // Session start / resume / reload → idle
  // Mirrors the kimi-otty SessionStart hook
  pi.on("session_start", async (_event, ctx) => {
    reportState("idle", {
      sessionId: ctx.sessionManager.getSessionId(),
      cwd: ctx.cwd,
      pid: process.pid,
    });
  });

  // User submitted a prompt, agent is about to start → processing
  // Mirrors the kimi-otty UserPromptSubmit hook
  // This is the earliest point confirming the agent has begun processing
  pi.on("before_agent_start", async (_event, ctx) => {
    reportState("processing", {
      sessionId: ctx.sessionManager.getSessionId(),
      cwd: ctx.cwd,
      pid: process.pid,
    });
  });

  // Tool call → processing
  // Mirrors the kimi-otty PreToolUse / PostToolUse hooks
  // Ensures the state is correct even if before_agent_start did not fire
  pi.on("tool_call", async (_event, ctx) => {
    reportState("processing", {
      sessionId: ctx.sessionManager.getSessionId(),
      cwd: ctx.cwd,
      pid: process.pid,
    });
  });

  // Agent fully stopped (auto-retries, auto-compaction, and queued
  // follow-ups all processed) → idle
  // Mirrors the kimi-otty Stop hook
  // Uses agent_settled rather than agent_end because pi may still retry
  // or compact after agent_end
  pi.on("agent_settled", async (_event, ctx) => {
    reportState("idle", {
      sessionId: ctx.sessionManager.getSessionId(),
      cwd: ctx.cwd,
      pid: process.pid,
    });
  });

  // Session closed (quit / reload / new / resume / fork) → idle
  // Clear state so Otty stops showing the processing badge
  pi.on("session_shutdown", async (_event, ctx) => {
    reportState("idle", {
      sessionId: ctx.sessionManager.getSessionId(),
      cwd: ctx.cwd,
      pid: process.pid,
    });
  });
}
