# Score Import Specification

## Purpose

Allow singers to load their own MusicXML scores and resume practicing their most recent score locally in the browser.

## Requirements

### Requirement: Local MusicXML import
The application SHALL accept uncompressed MusicXML (.musicxml and .xml) and compressed MusicXML (.mxl), render the notation and lyrics, and prepare the score for playback locally without an account, payment, or server-side score processing.

#### Scenario: Import supported score
- **WHEN** a user selects a valid supported MusicXML file
- **THEN** the application displays its written notation and lyrics where present and makes playback available

#### Scenario: Import unsupported or invalid file
- **WHEN** a user selects a malformed, unreadable or unsupported file
- **THEN** the application displays an understandable error and preserves any previously loaded score and settings

### Requirement: Restore latest score
The application SHALL retain only the most recently successfully loaded score and its tempo, mixer, notation visibility and zoom settings locally on the user's device.

#### Scenario: Return to a saved score
- **WHEN** a user refreshes or revisits the application with a saved score
- **THEN** the latest score and saved settings are restored with playback paused at the beginning

#### Scenario: Replace latest score
- **WHEN** a different score is successfully loaded
- **THEN** it replaces the saved score and starts with its own default practice settings

#### Scenario: Clear saved score
- **WHEN** the user clears the saved score
- **THEN** its file and practice settings are removed and the application returns to the upload state

#### Scenario: Local storage unavailable
- **WHEN** local storage cannot be read or written
- **THEN** the application remains usable for current-session practice and indicates that restoration is unavailable

### Requirement: Browser-based practice
The application SHALL perform score processing and playback on the user's device and provide usable controls on desktop, iPad and phone-sized displays.

#### Scenario: Practice on iPad
- **WHEN** a user imports a score in supported iPad Safari and initiates playback
- **THEN** notation and practice controls remain accessible and playback responds to the user's action

### Requirement: Score upload and unload interface
The application SHALL provide a prominent centered upload action when no score is loaded. While practicing, the header SHALL display the current filename and compact, accessible upload and unload actions with tooltips.

#### Scenario: Empty practice session
- **WHEN** the application has no loaded score
- **THEN** the main content presents a centered upload hero with the supported file formats

#### Scenario: Score loaded
- **WHEN** a user successfully loads a score
- **THEN** the filename is displayed above the notation alongside actions to upload a replacement or unload the current score

#### Scenario: Unload from header
- **WHEN** the user activates the X-shaped unload action
- **THEN** the current session and latest saved score are cleared and the upload state returns
