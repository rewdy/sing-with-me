# Tasks

## 1. Scaffold and dependency evaluation

- [x] 1.1 Scaffold the Vite TypeScript/React application with Jotai, Wouter and Mantine, a minimal validation route and test tooling; verify development startup, type checking and a static production build.
- [x] 1.2 Install and inspect the current Verovio and SpessaSynth APIs, verify their license terms and piano SoundFont redistribution rights, and record exact versions and license obligations; verify a local browser can initialize both libraries and load the piano asset.
- [x] 1.3 Create original, short MusicXML fixtures with documented expected notes, parts, measure occurrences and tempo events for separate SATB, shared-staff voices, divided parts, accompaniment, ambiguous voices, ties, rests, chords, pickup measures, tempo changes, repeats, alternate endings and musical returns; verify fixtures parse and include both compressed and uncompressed examples.

## 2. Import and rendering

- [x] 2.1 Implement local MusicXML and MXL decoding, structural checks and safe archive handling; verify tests cover valid XML/MXL, incorrect container paths, malformed scores, unsupported formats and invalid file errors.
- [x] 2.2 Render notation and lyrics through the selected renderer, including stable written note and measure identifiers and responsive reflow; verify multi-system fixtures display correctly and identifiers still resolve after resizing.
- [x] 2.3 Implement candidate-session loading and resource disposal, including stale async results and invalid replacement handling; verify replacing, clearing and failing an import preserves the correct session without duplicate audio, listeners or rendering.

## 3. Playback timing and transport

- [x] 3.1 Construct the common score-time event map and ordered measure occurrence index using converter output; verify expected timings, IDs and occurrence order against fixtures covering pickups, repeats, endings, returns, ties and tempo changes, recording any converter limitations.
- [x] 3.2 Implement browser piano playback with user-gesture audio initialization, play/pause/restart and completion handling; verify audible fixture playback and correct transport state, including repeated play/pause and restart.
- [x] 3.3 Implement synchronized note highlighting and viewport following based on the sequencer position; verify simultaneous and sustained notes, rests, page transitions, pause and layout reflow in the browser.
- [x] 3.4 Add tempo multiplier control, respecting encoded tempo changes and the default tempo; verify pitch remains unchanged and audio/notation remain synchronized during speed adjustments.
- [x] 3.5 Implement click-to-measure seeking and arbitrary signed measure jumps with clamping, repeated-measure occurrence selection and preserved transport state; verify forward/backward jumps across repeats, boundary cases and immediate indicator updates.

## 4. Voice practice

- [x] 4.1 Parse explicit voice ownership and labels and inspect actual MIDI and engraving identity mappings for the voice fixtures; verify independent ownership where supported and record ambiguous cases without pitch-based guesses.
- [x] 4.2 Implement independent audio routing using verified native track/channel separation or voice-aware conversion/remapping; verify simultaneous and overlapping pitches, ties, volume changes and muted/solo parts produce the intended audio without cross-voice interference.
- [x] 4.3 Expose part-specific volume, mute and solo through engine state and the validation interface, with a subtle disabled-state notice where separation fails; verify default ensemble playback, isolation, relative volume, restoration and continued general playback on ambiguous scores.
- [x] 4.4 Implement independent notation visibility using stable source identifiers, preserving measure and note mapping after rendering changes; verify selecting and restoring voices does not alter the audio mix or desynchronize playback, and disable filtering where mapping is unreliable.
- [x] 4.5 Assess the direct integration against the requirements and compare MusicXML Player if a required behavior remains unresolved; record the engine choice, evidence, final licensing direction and any limitations. If the alternative is selected, adapt the engine interface and rerun the affected checks.

## 5. Latest-score persistence

- [x] 5.1 Implement a versioned single-record IndexedDB store for the original score and practice settings; verify latest successful import replacement, failed import preservation and settings updates tied to the active score identity.
- [x] 5.2 Implement restoration into a paused session and clear-current-score behavior; verify refresh restores score, tempo, mix and visibility, clear removes the file and settings, and old writes cannot restore a replaced score.
- [x] 5.3 Handle unavailable storage, incompatible records and quota errors; verify practice remains available and the user sees understandable restoration status.

## 6. Integrated validation

- [x] 6.1 Exercise the complete upload-to-practice workflow on desktop and responsive tablet/phone viewports using the representative fixtures; record expected versus observed behavior and verify static production build operation without a score-processing backend or paid service.
- [x] 6.2 Test Safari/WebKit playback after a user gesture, repeated imports, seeking, tempo changes, mixing, resize and background/resume; test on actual iPad Safari when available and explicitly record any outstanding device verification.
- [x] 6.3 Run the complete test suite, type check and production build; deliver a proof-of-concept findings summary linking fixture coverage, engine decision, licensing, browser results and remaining limitations. Identify the controls and visual questions to address in the dedicated design session.
