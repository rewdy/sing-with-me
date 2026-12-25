# Score Playback Specification

## Purpose

Enable choir singers to hear their uploaded scores at a comfortable speed while following the corresponding written music and navigating rehearsal passages.

## Requirements

### Requirement: Playback transport and piano
The application SHALL provide play, pause and restart controls and use piano as the playback instrument for all independently playable parts by default. The transport SHALL remain accessible along the bottom of the loaded practice view while the score scrolls. It SHALL display the current written measure and playback time.

#### Scenario: Playback and pause
- **WHEN** the user starts and then pauses a loaded score
- **THEN** audio starts, stops on pause, and can resume from the paused position

#### Scenario: Restart
- **WHEN** the user restarts the score
- **THEN** playback position returns to the beginning and the indicator follows it

#### Scenario: End of score
- **WHEN** playback reaches the last musical event
- **THEN** playback stops and the transport reflects completion

### Requirement: Synchronized score following
The application SHALL indicate currently sounding positions in the notation, including simultaneous notes and sustained notes, and automatically bring the active region into view throughout playback. Active noteheads, lyrics and measure indications in the score SHALL use the red playback accent while staff lines, ledger lines, stems and beams retain standard black notation. The transport measure label SHALL use the default interface text color.

#### Scenario: Advance across systems
- **WHEN** playback advances to notes in another system or page
- **THEN** the highlight and visible score follow playback without manual scrolling

#### Scenario: Pause or seek
- **WHEN** playback is paused or the user seeks
- **THEN** the indicator reflects the resulting position without retaining stale active notes

### Requirement: Tempo adjustment
The application SHALL play the score at its encoded tempo by default and allow slower or faster playback between 50% and 150% of the written tempo without changing note pitches or losing synchronization. The transport SHALL display the current effective tempo in BPM and provide increment, decrement, direct BPM entry and a reset to the written tempo.

#### Scenario: Change speed during playback
- **WHEN** a user changes the tempo during playback
- **THEN** the playback rate changes, pitches stay the same and the indicator remains synchronized

#### Scenario: Reset tempo
- **WHEN** a user resets an adjusted tempo
- **THEN** playback returns to the written tempo and the displayed BPM reflects the current tempo marking

#### Scenario: Encoded tempo change
- **WHEN** playback passes a tempo marking while a speed multiplier has been applied
- **THEN** the displayed BPM and audio playback rate reflect that marking multiplied by the selected rate

#### Scenario: Missing tempo
- **WHEN** the score supplies no initial tempo
- **THEN** playback uses a 120 BPM default

### Requirement: Musical navigation
The application SHALL follow encoded repeats and musical returns while retaining the original written score layout. It SHALL support seeking by clicking a visible measure and jumping forward or backward by a variable positive integer number of measures in playback order.

#### Scenario: Repeat a passage
- **WHEN** playback reaches an encoded repeat or supported return
- **THEN** audio and the visible indicator return to the appropriate written passage

#### Scenario: Relative jump across a repeat
- **WHEN** the user requests a relative measure jump
- **THEN** the position moves by that number of measure occurrences in actual playback order, including repeats

#### Scenario: Jump outside score
- **WHEN** the requested jump extends beyond the first or last measure occurrence
- **THEN** the position is clamped to the first or last measure occurrence

#### Scenario: Seek by score
- **WHEN** the user selects a written measure with multiple playback occurrences
- **THEN** the application seeks to the occurrence nearest the current playback position, preferring the earlier occurrence on a tie

### Requirement: Independent notation zoom
The application SHALL provide zoom controls above the score from 50% to 150% in 10% increments, with a reset to 100%. Zoom SHALL reflow the notation and preserve the current musical position and playback settings.

#### Scenario: Zoom during practice
- **WHEN** a user increases or decreases notation zoom
- **THEN** the score is re-engraved at the selected scale and the current measure and highlight remain synchronized with playback

#### Scenario: Restore default zoom
- **WHEN** the user resets zoom
- **THEN** notation returns to 100% scale without changing the playback position or tempo

### Requirement: Practice keyboard shortcuts
The application SHALL offer keyboard shortcut help in the loaded-score header and support Space for play/pause, Left and Right for variable-distance measure jumps, Up and Down for tempo adjustment, Home for restart, M for toggling the Parts panel, Plus or Equals and Minus for notation zoom, and Escape for closing the Parts panel. Shortcuts SHALL preserve native editable field, slider, focused-button and browser modifier-key interactions.

#### Scenario: Navigate and play with keyboard
- **WHEN** a user has a loaded score and keyboard focus outside editable controls
- **THEN** pressing Space toggles playback, Left or Right performs the configured measure jump, and Home restarts the score

#### Scenario: Keyboard adjustments
- **WHEN** a user invokes the tempo, zoom or Parts panel shortcuts outside editable controls
- **THEN** the corresponding practice controls update consistently with their on-screen equivalents

#### Scenario: Keyboard input within a control
- **WHEN** a user types or navigates within an editable text or numeric field, slider or selection control
- **THEN** the application preserves the control's native keyboard behavior
