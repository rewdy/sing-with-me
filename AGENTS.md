# Working on Sing with Me

## Product

Sing with Me is a free choir practice app. Singers upload MusicXML, see the written score, hear piano playback, and practice their own voice against the ensemble. Scores and practice settings stay in the browser. Desktop and iPad are the primary design targets, with responsive phone support.

The first music-engine proof of concept and visual design pass are complete. The current app is the baseline for further development.

- Support MusicXML (`.musicxml`, `.xml`, compressed `.mxl`). Future formats should convert to MusicXML. Additional formats are outside the current scope.
- Keep the app client-side, without accounts, payments, paid playback services, or a score-processing backend.
- Save only the most recent successfully loaded score and its settings in IndexedDB. A multi-score library is deferred.
- Piano is the current playback instrument. Preserve the possibility of a limited instrument selector later (e.g. synthesized choir or electric piano).
- Measure-range selection and looping are deferred.

## Development workflow

Use **pnpm**, pinned in `package.json`. Keep `pnpm-lock.yaml` as the dependency lockfile. Use `pnpm add` or `pnpm add -D` for dependencies and `pnpm exec` for project binaries.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm exec playwright install chromium webkit
pnpm test:e2e
pnpm build
```

The browser suite expects a dev server at `http://127.0.0.1:5173` and starts one if needed. For a manually started server, use `pnpm dev --host 127.0.0.1`. Vite builds static assets to `dist/`. Changes to behavior should be verified through normal app entry points, including the relevant browser tests.

Use OpenSpec for change planning and requirements. Read the relevant existing change/spec artifacts before creating a change, and keep task checkboxes aligned with verified work. The current capability requirements live in [openspec/specs](openspec/specs). The foundation is recorded in the archived [validate-music-engine](openspec/changes/archive/2026-12-25-validate-music-engine/proposal.md). Use the current docs and implementation for subsequent design decisions.

## Architecture and coding conventions

- TypeScript, React, Jotai, Wouter, Mantine, Vite. Build on the existing stack.
- Use direct Verovio and SpessaSynth integration and the existing engine interfaces. Keep musical conversion, timing and audio logic in `src/music/`, independent of visual controls.
- Treat the sequencer's score-time position as the playback clock. Preserve stable written note/measure IDs and the separate playback occurrence sequence for repeats.
- Detect voices from explicit score identity and verified MIDI note mappings. Preserve full-ensemble playback and disable affected per-voice controls if identification or mapping is ambiguous. Never guess a voice identity solely by pitch range.
- Keep audio mixing and notation visibility independently controlled. Maintain a single active player, release resources on replacement/unload, and preserve the previous score when import fails.
- Route practice-setting updates through the existing update/persistence flow. Merge defaults when restoring older records.
- Treat uploaded XML, MXL archive entries, and rendered markup as untrusted input. Keep local file processing and existing validation, bounded decompression and SVG sanitization intact.
- Use original practice exercises or authorized scores for fixtures. Preserve third-party license notices and verify license compatibility when changing libraries or sound assets.
- Preserve existing behavior through refactors. Prefer small, readable changes and targeted regression tests for timing, routing, persistence or interaction changes.

## UI conventions

- Maintain the Swiss-inspired design, using Poppins and filled Phosphor icons from `react-icons/pi`.
- Define design tokens, typography, spacing and component defaults in [src/theme.ts](src/theme.ts). Prefer Mantine components, theme configuration and style props/styles API. Use custom CSS only for behavior or layout the theme cannot express, such as score SVG highlighting and responsive workspace constraints. Keep component CSS scoped.
- Use the existing ink-blue, accent-red, amber and neutral tokens. The amber dot communicates modified parts settings. Avoid gratuitous new colors or decorative UI.
- Keep the score the main content. Use the header for zoom and score actions, the bottom transport for frequent playback controls, and the right-hand slide-out panel for voice mixing and notation options.
- Preserve standard black staff lines, ledger lines, note stems and beams. Active noteheads and related playback highlights use red. The transport measure number uses default text color.

## Read next

- [Architecture](docs/architecture.md) — module ownership, conversion/timing, voice routing, persistence, and technical invariants.
- [Design guidelines](docs/design.md) — decisions from the visual design pass, control behavior, and keyboard shortcuts.
- [Validation findings](docs/validation.md) — fixtures, browser evidence, licensing and outstanding release work.
- [README](README.md) — setup, user-facing features and project status.
