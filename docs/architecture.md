# Application architecture

## Overview

Sing with Me runs entirely in the browser. A Vite-built React application imports a user's score, uses Verovio to engrave the written notation and derive musical timing, and uses SpessaSynth to play a piano rendition. The application reads and writes a single recent-score record in IndexedDB.

The project started with a music-engine proof of concept and completed its initial visual design pass in December 2026. The direct Verovio/SpessaSynth integration was selected after evaluating [MusicXML Player](https://github.com/infojunkie/musicxml-player). It gives the application control over voice-specific MIDI routing, especially when multiple voices share a staff. MusicXML Player was useful as a reference architecture. The implementation uses its underlying libraries directly, with original application code under MIT.

```text
Local MusicXML / MXL
        |
        v
Decode, validate, normalize, index (Score)
        |
        v
Verovio
   |          |                 |
   v          v                 v
SVG       Time map          MIDI JSON
   |          |                 |
   |          |        Voice-aware MIDIBuilder
   |          |                 |
   |          |                 v
   |          |        SpessaSynth sequencer
   |          |                 |
   |          +------<----------+
   v                  |
Score viewport     Playhead (Player)
        |             |
        +------+------+
               v
       React practice controls
               |
        Settings (Jotai)
               |
         IndexedDB latest
```

## Repository map

| Path | Responsibility |
| --- | --- |
| [src/main.tsx](../src/main.tsx) | App entry point, Wouter route, React session lifecycle, Jotai settings, import/restore, transport, mixer, score viewport and shortcuts |
| [src/music/score.ts](../src/music/score.ts) | MusicXML decoding, score index, Verovio toolkit, MIDI rebuilding, timeline, note ownership, notation projections |
| [src/music/player.ts](../src/music/player.ts) | Web Audio and SpessaSynth lifecycle, play/pause/seek, rate and mix, playhead callback |
| [src/music/storage.ts](../src/music/storage.ts) | Versioned recent-score record and queued IndexedDB operations |
| [src/theme.ts](../src/theme.ts) | Mantine fonts, colors, tokens and component defaults |
| [src/style.css](../src/style.css) | Responsive workspace, score SVG and other scoped layout rules |
| [public/fixtures/](../public/fixtures) | Original short MusicXML/MXL exercises for engine and UI validation |
| [tests/practice.spec.ts](../tests/practice.spec.ts) | Browser integration and audio-spectrum checks |
| [openspec/](../openspec) | Change requirements, design and verified task history |

## Import and score conversion

`Score.load(name, bytes)` decodes the source, normalizes score-timewise XML to score-partwise, indexes written notes and measures, and initializes a Verovio toolkit. The decoder accepts `.musicxml`, `.xml` and `.mxl`. An MXL container is opened in memory with fflate, and its score path comes from `META-INF/container.xml`. Archive paths and file sizes are checked. The current guard is 40,000,000 bytes for uploads and aggregate expanded MXL content. XML entity declarations are rejected and DOCTYPE is removed before parsing. DOMPurify sanitizes the generated SVG before insertion into the page.

The source file bytes remain available for persistence. The normalized XML assigns deterministic note IDs (`swm-n-*`) and measure IDs (`swm-m-*`, with part suffixes as appropriate). These IDs are regenerated from the same source on reload. They form the bridge between the input, rendered notation, Verovio's MEI conversion and MIDI output. Retain this relationship when adding new import, editing, display or playback features.

An invalid import must leave the previous valid score and its settings intact. A candidate score is loaded and its initial render checked before the existing player is disposed. Generation counters reject stale asynchronous import results.

## Playback and musical time

Verovio supplies a time map including measure starts, note on/off information, rests and tempo events. Its times are in milliseconds. The application derives frames and measure occurrences in seconds. It maps expanded repeat IDs back to written IDs with `getNotatedIdForElement`.

Two distinct concepts are needed for navigation:

- A written measure has one engraving ID and a potentially nonnumeric display label.
- A measure occurrence has a written ID and a start time in the actual performance order. A repeated written measure may have several occurrences.

`Score.frameAt`, `occurrenceAt` and `tempoAt` use indexed lookup by score time. `Player.time` reads the sequencer position while playing and holds the paused/seek position otherwise. The UI responds to the engine's change callback, updates note/measure classes on the SVG, and automatically scrolls the current measure into view. Render the original written order, even though audio follows repeats and jumps.

The MIDI sequence is rebuilt using SpessaSynth Core's `MIDIBuilder` from Verovio's MIDI JSON. It retains MIDI ticks, tempo events, note pitch, durations and velocities, and assigns piano program 0 to output tracks. The score duration covers the generated timeline and sequence. SpessaSynth Lib's `WorkletSynthesizer` and `Sequencer` perform playback using a locally hosted GeneralUser GS SoundFont.

Important behavior:

- Playback starts after a user action initializes/resumes the Web Audio context. The first Play also loads the worklet and SoundFont.
- A disabled or interrupted audio context pauses playback. Resuming requires a user action when necessary.
- Tempo is stored as a playback-rate multiplier. The UI displays the current written BPM multiplied by this rate, so it follows encoded tempo changes. Default rate is 1, with a current range of 0.5–1.5. The default initial tempo is 120 BPM when missing.
- Relative jumps use the occurrence index and clamp to the first or last occurrence. Clicking a written measure selects the occurrence nearest the current time, with earlier occurrence preferred on a tie.
- Seeking stops stale sounding notes and reapplies the mix. Restart seeks to zero. Playback completion stops the transport, and a subsequent Play restarts.
- On unload or replacement, cancel animation frames and pending audio setup, pause the sequencer, destroy the synth and Verovio toolkit/projection, and close the audio context.

## Voice detection and the mixer

MusicXML part names, part IDs and explicit `voice` values supply voice identity. The current voice key is `partId:voiceId`. Repeated voice IDs within different parts are distinct. Explicitly labeled voices may cross staves. When a part has several voice IDs, the UI uses the part name and a neutral voice-number label. Avoid relying on pitch to infer soprano, alto, tenor or bass.

Verovio's MIDI JSON note IDs map to the indexed voice ownership. When all mappings are trustworthy, the application assigns an independent MIDI channel to each identified voice. This works for voices on a shared staff because source IDs are available even when original MIDI tracks would combine them. Fifteen non-percussion MIDI channels are currently available, with channel 9 reserved.

`Score.separable` is the current score-wide audio capability flag. Mixed explicit and missing voice values, unclear overlapping structures, more than fifteen voices or missing MIDI note ownership may disable independent mixing. The ensemble still plays through a track-based fallback. This is a best-effort policy and does not claim support for arbitrary exporter-specific or ambiguous notation.

`Player.applyMix` applies mute/solo as channel system parameters and volume using MIDI controller 7. The controller is temporarily unlocked for a user update and then locked so playback does not reset the user's practice mix. The stored percentages map to MIDI controller values, not calibrated acoustic loudness.

The notation filter uses a MEI projection with a verified staff/layer-to-voice mapping. `Score.filterable` is a separate capability flag and can be false even when audio is separable. Rendering a selected voice removes unrelated layers/staff definitions in the projection, while the original score, MIDI data, playback clock and measure sequence remain the source of truth. Zoom changes engraving scale and page dimensions to reflow the notation. Neither operation should change the audio mix or playhead.

## Session persistence

The existing storage schema is version 1:

- IndexedDB database `sing-with-me`, store `scores`, key `latest`.
- One `SavedScore` record with `version`, `id`, `name`, raw file `bytes` and `settings`.
- Settings contain tempo multiplier, zoom percentage, the voice-keyed volume/mute/solo mix, and visible voice IDs (`null` means full score).

`Score.defaults()` defines initial values. The load path merges restored settings with defaults, including mixer entries, to retain compatibility when a new setting is added. The user returns to the last successful score with playback paused at the start. The latest score is replaced only after successful import. Unload clears the record. The present model does not persist the playhead, jump distance or drawer visibility.

`storage.ts` serializes transactions through a promise queue. The UI tracks save revisions and provides saving/error feedback. Preserve the order of writes and clear operations when changing the persistence layer so outdated records do not overwrite a newer score or restore one that was explicitly cleared. On quota, read or schema errors, keep current-session practice available.

## Working on the engine

See [validation findings](validation.md) for the fixture matrix, measured audio tests and known limits. For conversion changes, validate actual note IDs, expected repeat order, note timing, pitch/voice ownership and audible channel behavior together. For render changes, verify notehead highlighting and measure seeking after reflow, zoom and filtering. A screenshot alone cannot establish synchronization or voice isolation.
