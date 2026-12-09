# AGENTS.md

Guidance for AI agents working in this repository. Read this before making changes.

## Project overview

A tiny Node.js/TypeScript server that turns a Subsonic library into Sony
PSP-compatible RSS feeds, so the PSP's built-in browser can stream music
without custom firmware. Feed generation, cover-art resizing, transcoded
stream proxying, and scrobble-back all happen here.

## Stack & tooling

- **Language:** TypeScript (strict mode), ESM (`"type": "module"`).
- **Runtime:** Node.js. Native `node:test` + `node:assert/strict` for tests —
  no testing framework, no mocks library.
- **Lint/format:** Biome (4-space indent, single quotes, semicolons, trailing
  commas, 120-char line width). Run `npm run lint`, autofix with
  `npm run lint:fix`.
- **Important:** imports must use **`.js` extensions** in ESM (`./foo.js`, not
  `./foo`), per `moduleResolution: NodeNext`.

## Commands

```bash
npm run build     # tsc -> dist/
npm run lint      # biome check
npm run lint:fix  # biome check --fix
npm test          # node --test on src/*.test.ts
npm run dev       # tsx watch with plain-text logs
```

## Codebase philosophy

- **Keep it simple. Prioritize pragmatism over completeness.** This is a small,
  focused tool. If handling an edge case would balloon the codebase or add
  substantial complexity, drop it and don't over-engineer. Favor the shortest
  path that solves the real problem.
- **Small, single-purpose modules.** Each file does one thing (e.g. `xml.ts`,
  `logger.ts`, `subsonic.ts`, `stream.ts`). Keep it that way — don't grow files
  into kitchen sinks.
- **Pure functions over classes and side effects.** Put pure logic in exported
  functions that take inputs and return outputs (see `xml.ts`, `utils.ts`,
  `feed.ts`). Keep IO (HTTP, env, logging) at the edges — mainly `index.ts`.
- **Tiny, atomic helpers.** Prefer lots of small named functions
  (`escapeXml`, `tag`, `stripExtension`, `formatDuration`) over inline logic.
- **Strict TypeScript.** `strict: true` is on. No `any`; type the boundary
  types (`Child`, `Playlist`, `ArtistID3`) in `subsonic.ts` and import them
  where needed.
- **Config via env vars.** Everything is `PSSP_`-prefixed, read once in
  `config.ts` with safe defaults. Don't add new ad-hoc env reads elsewhere.
- **Structured logging.** Use the pino `logger` from `logger.ts` with a
  context object first argument, not `console.log`.
- **Self-contained tests.** Colocate `*.test.ts` next to the module, prefer
  nested `t.test()` subtests, and assert exact (deterministic) values — see
  `feed.test.ts`, which pins precise dates/strings.
- **Determinism & the PSP.** Generated feeds must remain PSP-compatible and
  deterministic (dates, ordering). Be careful changing output formats.

## Testing conventions

When adding or changing behavior, add/update the colocated `*.test.ts`. Tests
run via `npm test`. Keep them fast, deterministic, and free of external network
calls (mock/stub the Subsonic API boundary rather than hitting a real server).

## Pull requests

Work in a dedicated feature branch (e.g. `feature-name`, `fix-name`) and open
PRs against `main`.

### Title
One line, imperative and concrete, describing the actual change. No filler.
Automatically-suffixed issue/PR numbers (`#1`) are fine to leave in.

### Body

Don't hard-wrap Markdown text in PR bodies: GitHub renders each single newline
as a line break, so wrapped paragraphs appear broken. Keep each paragraph on
one source line for full-width rendering.

# Summary
1-3 sentences: the issue, what changed, and why (if you have that context).

# Changes
List of 1-5 most important changes. May reference relevant files,
dependencies, version numbers, etc.

### Before opening
- Run the checks CI runs and fix failures: `npm run build`, `npm run lint`,
  `npm test`.
- `npm run build` after src changes so `dist/` stays current.
- Never commit `node_modules` or `dist` churn unrelated to your change.
- Make sure new/changed behavior has a colocated test.
