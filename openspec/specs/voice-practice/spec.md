# Voice Practice Specification

## Purpose

Help singers learn independently identifiable vocal lines while retaining the ability to hear and view the complete ensemble.

## Requirements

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
The application SHALL expose individual volume, mute, solo and Focus controls for reliably separated parts. The default mix SHALL play the complete ensemble at 85% per voice without mute or solo selected.

#### Scenario: Solo a voice
- **WHEN** the user solos an identifiable voice
- **THEN** only that voice is audible while the full notation remains visible by default

#### Scenario: Emphasize a voice
- **WHEN** the user increases one voice's volume relative to others
- **THEN** that voice becomes louder relative to other audible parts without altering their settings or timing

#### Scenario: Focus a voice
- **WHEN** the user activates Focus on an identifiable voice
- **THEN** that voice is set to 85%, all other voices are set to 60%, and mute and solo selections are cleared so the ensemble remains audible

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

### Requirement: Parts panel and modified state
The application SHALL provide a right-hand slide-out Parts panel that can be toggled from the transport. It SHALL include voice mixing and notation visibility controls. The Parts button SHALL show a subtle inset amber dot with an accessible modified-state description when either the audio mix or notation visibility differs from its defaults. Reset mix SHALL restore default volumes and clear mute and solo selections, and SHALL be disabled when audio mixing is unavailable or already at its defaults.

#### Scenario: Modify practice settings
- **WHEN** the user changes a voice volume, mute, solo, Focus or notation visibility setting from its default
- **THEN** the Parts button indicates that settings have been modified, including while the panel is closed

#### Scenario: Reset the audio mix
- **WHEN** the user activates Reset mix after an audio mix change
- **THEN** all voice volumes return to 85%, mute and solo are cleared, and Reset mix becomes disabled

#### Scenario: Notation-only modification
- **WHEN** the user selects a voice-only notation view while the audio mix is at its defaults
- **THEN** the Parts button indicates a modified state and Reset mix remains disabled

#### Scenario: Restore all defaults
- **WHEN** the audio mix and notation visibility both return to default settings
- **THEN** the modified-state indication disappears
