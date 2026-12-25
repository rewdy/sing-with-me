# Proposal

## Why

Sing with Me will provide a free, browser-based choir practice experience using uploaded MusicXML scores. A technical proof of concept will establish whether the rendering and playback engine can meet the requirements for synchronized notation, independent voice mixing, and musical navigation before the production interface is designed.

## What Changes

- Evaluate a direct Verovio and SpessaSynth integration as the preferred approach, with MusicXML Player as an alternative if it better satisfies the requirements. Establish licensing compatibility and choose the engine based on the findings. MIT is preferred; GPL-3.0 is acceptable. Use free dependencies and audio assets with suitable redistribution licenses.
- Validate importing uncompressed MusicXML (`.musicxml`, `.xml`) and compressed MusicXML (`.mxl`), rendering notation and lyrics, and playing the uploaded score in the browser. Other input formats are deferred and may eventually be converted to MusicXML.
- Synchronize note highlighting and automatic viewport following with playback. Keep the original written score layout when playing repeats and returns.
- Provide piano playback, with an instrument selection model that can later accommodate a limited set of sounds such as synthesized choir and electric piano.
- Identify independently playable voices using explicit MusicXML part, staff and voice information, including SATB, divided voices and accompaniment where possible. Avoid inferring voice identities solely from pitch. When separation is ambiguous, keep general playback available, disable affected per-voice features, and present a subtle notice.
- Validate independent voice volume, mute and solo controls. Default to the full score and ensemble. Keep the full notation visible during audio isolation by default, with an optional independently controlled view of selected voice notation.
- Validate play, pause, restart, adjustable tempo with preserved pitch, score-click seeking, and forward/backward jumps by a variable number of measures. Follow written repeats and playback order for relative measure jumps. Determine the jump control and increments during visual design.
- Retain only the most recently successfully loaded score in local browser storage (prefer IndexedDB), together with its tempo, mixer and notation visibility settings. Restore it paused on refresh or return, replace it on successful import, and provide a way to clear the saved score.
- Validate desktop and iPad Safari as the primary targets while maintaining responsive phone support. Use an entirely client-side architecture with no account, backend, or server-side score storage.
- Use TypeScript, React, Jotai, Wouter and Mantine for the frontend. Keep playback logic behind a well-defined interface to allow engine selection and later UI development.
- Use a minimal functional validation interface and document the engine choice, tested score structures, browser findings and unresolved compatibility limitations. Hold a dedicated visual design session with the project owner before implementing the production UI. Defer measure-range selection and looping, additional instruments, and a multi-score library.

## Capabilities

### New Capabilities

- `score-import`: Load, render and locally restore the latest MusicXML score and its practice settings.
- `score-playback`: Play a score with synchronized notation, viewport following, tempo control and measure navigation in musical playback order.
- `voice-practice`: Identify independently playable voices and support part-specific listening, mixer settings and optional notation filtering with graceful handling of ambiguous scores.

### Modified Capabilities

None. This is a new project.

## Impact

The change introduces a client-side technical validation environment and score/playback interfaces, with potential dependencies on Verovio, SpessaSynth or MusicXML Player, a licensed piano SoundFont, MusicXML parsing and browser persistence. Validation will inform the subsequent production application architecture and visual design. Confirm actual dependency and asset licenses before choosing the final distribution license. Use original test exercises or appropriately authorized score fixtures for validation.
