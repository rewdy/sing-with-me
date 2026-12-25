# Voice Practice

## Purpose

Help singers learn independently identifiable vocal lines while retaining the ability to hear and view the complete ensemble.

## ADDED Requirements

### Requirement: Best-effort voice identification
The application SHALL use explicit MusicXML structure and labels to identify independently playable parts and voices where their identities can be established reliably. It SHALL avoid guessing voice identity from pitch alone.

#### Scenario: Separate vocal parts
- **WHEN** an arrangement contains independently identified soprano, alto, tenor and bass parts
- **THEN** each part is available as an independent mixer control

#### Scenario: Shared staff voices or divided parts
- **WHEN** explicitly distinct voices share a staff or a named part is divided
- **THEN** independently identifiable voices can be controlled separately using their labels or neutral identifiers

#### Scenario: Ambiguous assignment
- **WHEN** the application cannot reliably establish independent voice assignments
- **THEN** affected voice controls are disabled with a subtle notice and full-score playback, tempo adjustment and seeking remain available

### Requirement: Independent audio mix
The application SHALL expose individual volume, mute and solo controls for reliably separated parts. The default mix SHALL play the complete ensemble.

#### Scenario: Solo a voice
- **WHEN** the user solos an identifiable voice
- **THEN** only that voice is audible while the full notation remains visible by default

#### Scenario: Emphasize a voice
- **WHEN** the user increases one voice's volume relative to others
- **THEN** that voice becomes louder relative to other audible parts without altering their settings or timing

#### Scenario: Return to full ensemble
- **WHEN** the user removes solo and mute selections
- **THEN** all parts are audible at their configured volumes

### Requirement: Independent notation visibility
The application SHALL allow users to display selected independently identifiable voices while maintaining the audio mix separately.

#### Scenario: Filter notation
- **WHEN** a user chooses to view only their selected voice
- **THEN** the notation shows the selected voice with its musical context and the audio mix continues as configured

#### Scenario: Restore full notation
- **WHEN** the user restores the full score during isolated playback
- **THEN** the ensemble notation returns and audio isolation remains active
