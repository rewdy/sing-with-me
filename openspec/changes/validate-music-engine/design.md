# Design

## Context

The repository contains a README and OpenSpec scaffolding. There is no application code, test suite or dependency manifest yet. The proof of concept is the first executable slice of Sing with Me. See [proposal.md](proposal.md) and the three capability specs for scope and behavior.

## Goals / Non-Goals

**Goals**

- Establish a reusable, browser-based music engine with a minimal test interface.
- Verify notation, time mapping, voice routing and browser audio behavior against representative original exercises.
- Produce concrete findings to inform the visual design session and production architecture.

**Non-Goals**

- Production visual design, final navigation controls, or a polished application shell.
- Additional input formats, instrument choices, section looping, accounts or remote score storage.

## Decisions

### Engine selection and licensing

Start with direct Verovio and SpessaSynth integration. Verovio provides MusicXML import, SVG engraving, MIDI export and a time map with note identifiers. SpessaSynth provides browser MIDI sequencing and SoundFont synthesis. The published MusicXML Player source demonstrates the feasibility of coordinating these APIs and exposes measure seeking and tempo adjustment, but its public mixer API is global. Direct integration gives us control over independent voice routing.

Evaluate current package APIs and versions in the actual prototype. Compare the results with MusicXML Player if a required feature cannot be met directly. Document the chosen engine, reasons, limitations and dependency versions. Use independent implementation for the direct integration. If adopting GPL-3.0 MusicXML Player, distribute the combined work under compatible GPL terms. The preferred MIT application license requires verifying the LGPL obligations for Verovio, including corresponding source and relinking or replacement provisions, as well as Apache-2.0 notices for SpessaSynth. Verify the license of each bundled sound asset separately. Use self-hosted dependencies and licensed piano assets, with no paid service.

### Application and ownership

Use Vite with TypeScript, React, Jotai, Wouter and Mantine for a small validation page. React owns the layout and controls; a dedicated score container receives the rendered SVG. Jotai owns serializable session state such as tempo ratio, mixer settings, selected visible voices and load status. The engine owns the toolkit, audio context, sequencer, playback clock, rendered-note mapping and lifecycle. Expose a typed interface for loading, playing, pausing, seeking, changing tempo and mix, selecting visible notation, observing positions, and disposing resources. UI controls call this interface and subscribe to state updates. An instrument identifier defaults to piano; the engine resolves it to a program or bank internally.

Use a single active engine session. Parse and initialize a candidate score before replacing the current session; release obsolete renderers, animation frames, listeners and audio resources on replacement or clear. Guard asynchronous load and render results against stale sessions. Unlock Web Audio through a user gesture, including on Safari.

### Score decoding and voice ownership

Decode XML or the root score referenced by the MXL container manifest locally. Validate the document structure and reject invalid or unsupported scores with an actionable message. Preserve the original uploaded bytes for storage. Avoid network resolution of external entities and reject unsafe archive references. Sanitize SVG or restrict inserted content to trusted renderer output with untrusted score text handled safely.

Construct a score model containing written measure identifiers, notes/rests with stable source identifiers, part/staff/voice identities and labels. Use explicit part identity, voice identifiers, and staff assignments where appropriate; account for voices that cross staves, repeated voice numbers in different parts, and multiple voice IDs within a staff. Prefer source labels, then neutral identifiers. Determine whether playback and notation mapping are reliable for each detected voice. Maintain the original ensemble render as a fallback.

Inspect Verovio's MusicXML-to-MEI identity mapping and MIDI track/channel assignments. MIDI channels alone are insufficient when voices share a channel. If the exported tracks preserve independent voice identity, route them via verified channel or track controls. Otherwise build a voice-aware conversion or remapping from the normalized score and event timing, preserving ties, durations, rests, chords, tempo changes, repeats and MIDI program assignments. Validate the mapping against source IDs rather than inferring voice identity from note pitch. Where ownership cannot be determined, disable affected controls and keep ensemble playback. Use per-voice gains/muting or verified independent MIDI channel controls; ensure score-originated MIDI volume/program messages do not undo the practice mix. Confirm simultaneous notes and overlapping pitches cannot be muted accidentally across voice boundaries.

Notation filtering uses the same stable voice identities: generate a score projection or use toolkit selection APIs, retaining relevant contextual notation, original measure identity and note identity. Rebuild rendered element mappings after changing visibility or viewport layout. Audio and timeline remain tied to the original score. If reliable filtering is unavailable for a voice, expose that limitation through the affected controls.

### Timeline and synchronization

Use a common score timeline for audio and visual state. Generate an ordered sequence of measure occurrences (written measure ID, occurrence index, start/end score time) and note events referencing stable written note IDs. Validate the conversion for repeats, alternate endings, returns, pickup measures, time signature changes, tempo changes and ties. Written measure label is display data; an occurrence index resolves repeated measures and nonnumeric labels.

The sequencer position is the authoritative playhead in unscaled score time. Derive the currently sounding note set and measure with a binary search into the event/measure map or equivalent indexed lookup. Use animation frames during playback to update the score highlight and scroll the active system into view when necessary. Clear highlights and cancel pending frame work on stop, seek, load and disposal. Ensure sustained notes and simultaneous onsets remain represented. Keep original written pages and use occurrence-to-written mapping for repeated passages.

Tempo uses a positive playback-rate multiplier on the encoded tempo map; use 120 BPM when no initial tempo is encoded. Choose a provisional validation range of 50–150% (final UI range can be reviewed during visual design). Seeking uses occurrence start times, cancels stale sounding notes, and updates the indicator immediately. Relative navigation uses signed measure occurrence offsets with clamping. Clicking a written measure selects the nearest occurrence, with an earlier-occurrence tie break. Use a numeric jump-distance input in the test harness so the final interaction remains open for design. Preserve play/pause state on seek; restart returns to the first occurrence.

### Persistence

Use an IndexedDB database with a single versioned record containing original file bytes, file metadata, format and settings (tempo multiplier, stable voice IDs with gain/mute/solo values, and selected visible IDs). Store no generated SVG or derived timeline; regenerate when restoring. Write only after successful candidate initialization and serialize subsequent settings updates, associating them with the active score identity to prevent outdated writes from overwriting a newer score. Clear the record and active session together. Handle inaccessible storage, schema mismatch, and quota failures without blocking current practice. Restoring never autoplays; use the start of the score as the initial restored position.

### Validation approach

Use short original exercises covering separate SATB parts, two staves with multiple voices, explicitly divided voices, accompaniment, ties, chords, rests, tempo changes, repeats/alternate endings, musical returns, pickup measures, and an intentionally ambiguous voice structure. Include compressed and uncompressed forms and malformed inputs. Validate expected playback occurrence ordering and note IDs with deterministic tests, verify actual audio routing and note highlighting in the browser, and compare seek behavior to expected score positions. Exercise responsive desktop, tablet and phone layouts. Use real iPad Safari when available; desktop WebKit emulation can supplement it, but device validation status must be reported separately.

## Risks / Trade-offs

- Exported MIDI voice identity may be lost → inspect and test actual converter output early; attempt reliable remapping and document ambiguous cases.
- Rendering IDs and playback IDs may diverge across layouts or imports → establish a stable crosswalk and verify it across reflow, filtering and repeats.
- Musical returns and complex notation may have converter limitations → use targeted fixtures and record unsupported markings explicitly; do not claim compliance based solely on simple repeats.
- Browser audio initialization, memory usage and timing differ on Safari → test user gesture startup, repeated imports, resize, background/resume and actual-device behavior.
- SoundFont size and license may constrain the static deployment → select a redistribution-compatible piano asset and measure load behavior.
- Local storage may be unavailable or exhausted → keep session practice available and show restoration status.

## Migration Plan

This is a greenfield project. Run the validation harness locally and confirm a production build can be served as static assets. A failed engine experiment can be replaced behind the interface without migrating existing server data. The versioned latest-score record can be cleared if a future schema is incompatible. Production UI work follows the separate visual design session.
