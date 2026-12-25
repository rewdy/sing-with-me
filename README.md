# Sing with Me

**[Try Sing with Me](https://sing-with-me.rewdy.lol/)**

Sing with Me is a free, browser-based choir practice tool. Upload sheet music in MusicXML format, follow the score as it plays, and sing along with piano playback. Practice your own part alone or emphasize it in the ensemble.

Everything runs locally in the browser. No account, payment, or server-side score processing is required.

## Features

- Import MusicXML (`.musicxml`, `.xml`) and compressed MusicXML (`.mxl`).
- Render sheet music and lyrics, highlight the current notes and follow playback automatically.
- Play, pause, restart, click a measure to seek, or jump forward/backward by a configurable number of measures. Follow musical repeats, alternate endings and supported returns.
- Adjust the tempo in BPM without changing note pitch. Zoom the notation independently, with automatic reflow.
- Identify vocal parts when possible, adjust volumes, mute/solo parts, or use **Focus** to hear one voice above the ensemble. Optionally show only a selected voice's notation. When voice ownership is ambiguous, general playback remains available.
- Automatically restore the latest successfully loaded score and its practice settings, including tempo, mix, notation visibility and zoom, from local IndexedDB. Use the X in the header to unload and clear it.

The primary design targets are desktop and iPad. The interface also adapts to phones.

## Getting started

Use Node.js (developed with Node 24) and the pnpm version pinned in [package.json](package.json).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local address printed by Vite. Upload a score or choose one of the built-in demos: *Amazing Grace*, *Panis angelicus*, or the original SATB piece *For the Love of Cheese*. See [demo score credits](public/demos/SOURCES.md) for the historical editions. **Load test score** is also available in development for engine validation.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| Space | Play / pause |
| Left / Right | Jump measures |
| Up / Down | Adjust tempo |
| Home | Restart |
| M | Toggle Parts panel |
| + / - | Zoom in / out |
| Escape | Close Parts panel |

The keyboard icon in the practice header provides an in-app reference.

## Development

```sh
pnpm test
pnpm exec playwright install chromium webkit
pnpm test:e2e
pnpm build
```

The browser tests exercise the actual playback engine, including audio routing, synchronization, storage and the practice controls in Chromium and WebKit. Playwright starts the dev server on port 5173 if it is missing. To start it manually for testing, use `pnpm dev --host 127.0.0.1`.

The stack is TypeScript, React, Jotai, Wouter, Mantine and Vite. Verovio engraves the music and produces timing/MIDI data. SpessaSynth plays the local piano SoundFont. A production build generates static assets in `dist/`.

## Project status

The music-engine proof of concept and first visual design pass are complete. The current code is the foundation for further feature work. Representative original score fixtures and automated tests pass in both browser engines. Physical iPad Safari and broader real-world score compatibility testing remain outstanding.

Deferred features include a multi-score library, additional playback instruments, measure-range looping, and support for other file formats through MusicXML conversion.

## Documentation

- [AGENTS.md](AGENTS.md) — project conventions and instructions for future contributors and coding agents.
- [Architecture](docs/architecture.md) — music engine, voice ownership, synchronization and storage.
- [Design guidelines](docs/design.md) — visual system and approved practice interactions.
- [Validation findings](docs/validation.md) — fixtures, browser results, licensing and release considerations.
- [OpenSpec requirements](openspec/specs) — current durable capability requirements.
- [Archived music-engine change](openspec/changes/archive/2026-12-25-validate-music-engine/proposal.md) — the foundational music-engine change.

## License

Original application code is [MIT licensed](LICENSE). Engraving, audio dependencies, fonts and the bundled SoundFont have their own licenses. See [validation findings](docs/validation.md#dependencies-and-licensing) for details and [third-party notices](public/licenses/).
