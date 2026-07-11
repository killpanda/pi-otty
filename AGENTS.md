# AGENTS.md

Guidance for AI coding agents working on this repository.

## Project Overview

pi-otty is a [pi coding agent](https://pi.dev) extension that integrates with the [Otty](https://otty.sh/) terminal. It reports the agent's lifecycle state (processing / idle) to Otty via the `otty-cli state:claude` IPC command, enabling status badges and notifications in the terminal pane.

Inspired by [kimi-otty](https://github.com/youngxhui/kimi-otty), which provides the same integration for the Kimi Code CLI.

## Repository Structure

```
pi-otty/
├── package.json          # npm manifest + pi package declaration (pi.extensions)
├── tsconfig.json         # TypeScript config (type-check only, no emit)
├── extensions/
│   └── index.ts          # pi extension entry point — subscribes to lifecycle events
└── src/
    └── otty-client.ts    # Otty IPC client — spawns otty-cli to report state
```

## Key Concepts

- **pi extension**: A TypeScript module with a default factory function receiving `ExtensionAPI`. Loaded by pi from `extensions/` (declared in `package.json` under the `pi` key).
- **Otty IPC**: Otty exposes a bundled CLI at `/Applications/Otty.app/Contents/MacOS/otty-cli`. Calling `otty-cli state:claude session-id=... state=... cwd=... agent-pid=...` reports the agent state. Otty injects `OTTY_SOCKET` into the environment so otty-cli can find the IPC socket.
- **State mapping**: pi lifecycle events map to Otty states — `session_start`→idle, `before_agent_start`/`tool_call`→processing, `agent_settled`/`session_shutdown`→idle.

## Development

```bash
npm install                 # install dev dependencies (pi-coding-agent types, typescript)
npx tsc --noEmit            # type check
pi -e ./extensions/index.ts # quick test the extension
```

There is no build step — pi loads TypeScript directly via [jiti](https://github.com/unjs/jiti). The `tsconfig.json` is for type checking only (`noEmit: true`).

## Conventions

- **Language**: All code comments, documentation, commit messages, and issues must be in English.
- **No build output**: Do not commit compiled `.js` or `.d.ts` files. The `.gitignore` excludes them.
- **Error handling**: All Otty IPC calls must be fire-and-forget with swallowed errors — a missing or broken Otty app must never affect the pi session.
- **Dependencies**: `@earendil-works/pi-coding-agent` is a `peerDependency` (provided by pi at runtime). Do not add it to `dependencies`. Runtime npm deps, if ever needed, go in `dependencies`.
- **Testing**: Manual testing via `pi -e ./extensions/index.ts` inside an Otty terminal pane. Verify that the tab badge reflects processing/idle states.

## Publishing

```bash
npm publish --registry=https://registry.npmjs.org --otp=<OTP>
```

The global npm registry is set to the npmmirror mirror, so `--registry` must point to the official npm registry for authentication and publishing. After publishing, users install with `pi install npm:pi-otty`.
