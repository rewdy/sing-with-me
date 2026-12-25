# Score Playback

## Purpose

Enable choir singers to hear their uploaded scores at a comfortable speed while following the corresponding written music and navigating rehearsal passages.

## ADDED Requirements

### Requirement: Playback transport and piano
The application SHALL provide play, pause and restart controls and use piano as the playback instrument for all independently playable parts by default.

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
The application SHALL indicate currently sounding positions in the notation, including simultaneous notes and sustained notes, and automatically bring the active region into view throughout playback.

#### Scenario: Advance across systems
- **WHEN** playback advances to notes in another system or page
- **THEN** the highlight and visible score follow playback without manual scrolling

#### Scenario: Pause or seek
- **WHEN** playback is paused or the user seeks
- **THEN** the indicator reflects the resulting position without retaining stale active notes

### Requirement: Tempo adjustment
The application SHALL play the score at its encoded tempo by default and allow slower or faster playback without changing the note pitches or losing synchronization.

#### Scenario: Change speed during playback
- **WHEN** a user changes the tempo during playback
- **THEN** the playback rate changes, pitches stay the same and the indicator remains synchronized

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
