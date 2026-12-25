# Visual design and practice interactions

The initial design pass established a clean, Swiss-inspired interface, with typography, a clear grid, restrained borders and a small color palette. Desktop and iPad are the primary targets. The phone layout adapts the same controls to narrower space.

## Design system

Use [src/theme.ts](../src/theme.ts) as the source of truth for the visual system. Mantine's theme configuration and component defaults are the preferred way to establish styles. Use Mantine style props and component styles where appropriate. Add custom CSS only when needed for aspects the theme cannot express, such as responsive workspace constraints and generated score SVG markup. Keep that CSS scoped.

| Token | Value | Use |
| --- | --- | --- |
| Poppins | Bundled via `@fontsource/poppins` | All interface typography |
| `inkBlue.6` | `#2855B5` | Primary actions, selected controls and upload hero |
| `accentRed.6` | `#C83C35` | Playback highlights, muted/destructive actions, accent |
| `amber.6` | `#D99A21` | Parts settings modified indicator |
| Body | `#F7F6F2` | Warm off-white background |
| Text | `#191919` | Default dark interface text |

Use filled Phosphor icons from `react-icons/pi` (`Pi*Fill`). Icon-only buttons require accessible names and tooltips. Favor compact, clear controls, consistent spacing and small radii. Preserve standard sheet music engraving typography from Verovio.

## Empty state

The prominent centered blue upload hero is the primary action. It has a short title, accepted formats, and a large **Load sheet music** button. The red accent is decorative and restrained. A compact grid below the hero offers demo scores with title and composer/voicing information. Selecting a title loads the score locally through the normal import and persistence flow. The small **Load test score** button is also available in development for quick verification.

## Loaded state

```text
+-------------------------------------------------------------------+
| sing with me.                 Zoom  Shortcuts  Filename  Upload X |
+-------------------------------------------------------------------+
|                                                | Parts (if open) |
|                   Sheet music                  |                  |
|                                                | Voice sliders   |
|                                                | Mute Solo Focus  |
|                                                | Visible notation |
+-------------------------------------------------------------------+
| Play  Restart  Back [N] Next    Measure N       Parts     - BPM +  |
+-------------------------------------------------------------------+
```

- The header shows the filename near the right edge above the score. Upload replaces a score. The X action unloads and clears the latest saved score. Both have tooltips. A full score library is deferred.
- Sheet music occupies the main viewport and scrolls independently of the persistent bottom transport. The header and transport remain accessible while following playback.
- The bottom transport prioritizes Play/Pause, then restart and backward/forward measure navigation. The jump field is variable and defaults to one measure rather than a fixed set of increments. The current measure and elapsed time are centered. The Parts toggle sits immediately left of the BPM controls.
- The tempo can be changed using plus/minus (one BPM per click) or by entering a BPM. Clicking the BPM label resets to the written tempo. The multiplier under the hood preserves the relative changes in the written tempo map.
- Zoom controls sit in the header. The current range is 50–150% in 10% increments. Reset returns to 100%. Reflow the score at the new scale, preserving the current musical position and note synchronization. Zoom is retained with the saved score.

## Parts panel

The right-hand slide-out panel contains the voice mixer, reset action and notation visibility selector. On desktop and larger iPad layouts it shares the workspace with the score. On narrower displays it overlays the score area while the transport remains accessible.

| Control | Behavior |
| --- | --- |
| Volume | Default 85% per voice, individually adjustable |
| Mute | Silences a voice |
| Solo | Plays selected solo voices, subject to mute |
| Focus | Sets the chosen voice to 85% and other voices to 60%, clearing all mute/solo selections so the ensemble remains audible |
| Reset mix | Restores default volumes and mute/solo values. Disabled when the mix already matches defaults or voice mapping is unavailable |
| Visible notation | Defaults to full score, can display an identifiable voice independently of the audio mix |

The Parts button shows a small inset amber dot when either the audio mix or notation visibility differs from the defaults. It disappears when both return to defaults. Reset mix applies to the audio mix, so a notation-only modification leaves the dot visible and Reset mix disabled. The modified state is also exposed as an accessible description.

When voices cannot be reliably mapped, disable the affected controls and show a subtle notice. Full-score playback, tempo and navigation remain available.

## Active notation

Use accent red for active noteheads, lyrics and the active measure indicators in the score. Keep staff lines, ledger lines, stems and beams in standard black. The transport's **Measure N** text stays in the default text color. Highlighting must follow the sequencer's position through scrolling, seeking, repeats, filtering and zoom.

## Keyboard shortcuts

A keyboard icon in the header opens a reference.

| Key | Action |
| --- | --- |
| Space | Play / pause |
| Left / Right | Jump backward / forward by the configured number of measures |
| Up / Down | Increase / decrease tempo by one BPM |
| Home | Restart |
| M | Toggle Parts panel |
| + / = | Zoom in |
| - | Zoom out |
| Escape | Close Parts panel |

Shortcuts apply to the loaded practice session. Preserve native input and slider interaction, browser/platform modifier shortcuts, and keyboard activation of focused buttons. Avoid handling repeated Space and M keydowns as repeated toggle actions.

## Scope after this design pass

The current design is the agreed baseline. Multiple saved scores, selectable additional playback instruments, import conversion from other formats and measure-range looping are deferred. Future designs should work with the established visual system and leave the score and frequently used transport actions easy to reach. Test dense and long scores on a physical iPad before release.
