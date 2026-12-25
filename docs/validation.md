# Music engine validation

## Dependencies and licensing

The prototype directly integrates Verovio 6.5.0 (LGPL-3.0-only), SpessaSynth Lib 4.4.13 and Core 4.4.16 (Apache-2.0), with original application code under MIT. It uses a local copy of GeneralUser GS 2.0.3 SoundFont for piano; the [asset license](../public/soundfonts/LICENSE.txt) allows use in software projects and local copies, while noting uncertainties in the provenance of some samples. The bank is 31 MB. Review that provenance and consider a smaller piano-specific bank before public release.

The source for [Verovio 6.5.0](https://github.com/rism-digital/verovio/tree/version-6.5.0), [SpessaSynth Lib](https://github.com/spessasus/spessasynth_lib) and [SpessaSynth Core](https://github.com/spessasus/spessasynth_core) is available upstream. The pnpm lockfile retains the exact dependency versions. License texts are included under public/licenses. For distribution, publish the corresponding library source and application source/build instructions alongside the static build so recipients can rebuild against modified LGPL-compatible Verovio packages; preserve all applicable third-party notices. The prototype is a local validation build.

The interface uses Poppins via Fontsource ([SIL Open Font License 1.1](../public/licenses/Poppins-OFL-1.1.txt)) and Phosphor icons through React Icons ([MIT and icon notices](../public/licenses/React-Icons-MIT-and-icon-notices.txt)). A complete third-party notice review remains part of release preparation.

## Fixtures and expected results

All fixtures in public/fixtures are original practice exercises.

| File | Expected |
| --- | --- |
| satb.musicxml / satb.mxl | Four voices, 128 notes across eight measures, 16 seconds at 120 BPM. |
| shared.musicxml | Two voices on one staff, simultaneous C4 and E4 whole notes, two measures. |
| two-staff.musicxml | Explicitly distinct voices on two staves, two simultaneous notes. |
| divided.musicxml | Three independent parts (Soprano I, Soprano II, Piano). |
| ambiguous.musicxml | Mixed explicit and missing voice IDs, mixer disabled. |
| timing.musicxml | One-quarter pickup, rest, tied D4 over barline, simultaneous F4 chord, duration 4.5 seconds. |
| repeat.musicxml | Measure order 1, 2, 1, 2, 3 and tempo change from 120 to 90 BPM at final measure. |
| endings.musicxml | Measure order 1, 2, 1, 3 using first and second endings. |
| return.musicxml | D.C. al Fine with measure order 1, 2, 3, 1, 2. |

## Run

`pnpm install --frozen-lockfile`, `pnpm dev`, `pnpm test`, `pnpm exec playwright install chromium webkit`, `pnpm test:e2e`, and `pnpm build`.

The validation page loads the SATB exercise directly or accepts a local MusicXML/MXL upload. The current interface includes the bottom transport, variable jump distance, BPM input, right-side voice mixer, notation selector, zoom and keyboard shortcuts. The browser stores the most recent score in IndexedDB.

## Results

- Direct integration selected. Verovio's MIDI JSON export provides source note IDs as well as MIDI tick timings. The application uses these IDs to route notes into independent piano channels, rebuilding a MIDI sequence with SpessaSynth Core and preserving the converter's tempo map. This solves the shared-staff case without needing pitch-based identity guesses or MusicXML Player's GPL wrapper.
- Verovio's time map supplies written measure occurrences and active note/rest IDs. The fixture for first/second endings and the D.C. al Fine fixture both produced the expected playback order. The tied/chord fixture showed the expected sustained pitch and corresponding written note positions. Broader real-world scores and exporter-specific notation still need compatibility testing.
- Measured browser audio spectrum confirmed independent solo, mute and volume behavior using simultaneous pitches on a shared staff. Voice filtering independently retained only the desired notation. Ambiguous voice mappings gracefully disable affected controls.
- Browser tests exercised import, corrupt and unsafe archive rejection, tempo, variable jumps, repeated occurrence navigation, playback completion, session replacement, responsive phone layout, notation reflow, local persistence and restoration, clearing, unavailable storage, incompatible stored data and quota failure.
- Chromium and WebKit (iPad Pro viewport and touch profile) passed the full validation cases. AudioContext suspension/resumption was simulated to test interruptions and user-initiated resume. Physical iPad Safari, including actual background/foreground transitions, remains unverified because no device was available in this session.
- A static production build was served locally and successfully imported and played the SATB fixture. The browser issued no external requests or page errors. Type checking, the unit test and browser checks passed.
- The initial bundle is approximately 10.6 MB uncompressed (3.9 MB gzip), plus an 815 KB worklet and a 31 MB sound bank. These are important startup and memory considerations for the production design. Vite reports a large-chunk warning and externalizes the Node-only module branch in Verovio; the browser smoke test succeeds.

## Design-pass verification

The initial design pass is complete. The [design guidelines](design.md) record the agreed visual system and current interactions. At the end of the pnpm migration, the unit test, production build and all 28 Playwright browser cases passed (14 per browser engine). Additional cases cover zoom reflow/restoration, focus mix, keyboard shortcuts, modified parts indicator and reset state. The active SVG staff lines and stems were checked to remain black while noteheads are red.

## Outstanding release work

- Physical iPad Safari validation, particularly first playback, audio interruption, background/foreground transitions and memory use. The WebKit iPad-sized profile is a desktop browser test, not a physical iPad result.
- Broader compatibility with user-provided choral scores and different MusicXML exporters. Verify dense arrangements, scrolling, reflow, voice ownership and playback duration. The current voice-routing and notation-projection conditions are described in [architecture.md](architecture.md).
- Bundle and sound bank optimization. Review the sound asset's license/provenance, dependency distribution obligations and startup costs before public deployment. The source license and notices for the current asset are retained locally.
