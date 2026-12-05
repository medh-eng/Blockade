# OBELISK — Art, motion, sound, music and haptics spec

Agents implement against this file. The values are starting points, so tune them on a real phone. When you change a value, update it here.

## 1. Art direction: "Stone & Light"

The board is a carved slab of dark stone. Pawns are crystal obelisks that hold light. Walls are heavy stone bars that drop into grooves with weight. Light comes from the pawns and from good moves, never from decoration.

- **Near top-down 2.5D.** Depth comes from shadows, bevels and a 2–4 px "lip" under each cell. No camera tilt: touch targets must map exactly to what you see.
- **Everything is drawn in code first** (Pixi Graphics, gradients, filters, particles). Agents cannot paint bitmap art, and code-drawn art scales to any screen. Bitmap or texture art can replace it later through the theme system without code changes.
- **Shape before colour.** Ember's pawn is a pentagonal crystal and Tide's is a hexagonal crystal (as in the prototype). Wall owners differ by colour _and_ end-cap shape (Ember: angled caps; Tide: rounded caps). Phantom = translucent with a dashed inner line and its turn pips. Gate = a bar with a keyhole mark that closes when it locks.

### 1.1 Themes (launch = 2)

Themes are data: `packages/client/src/theme/*.ts` exports a `Theme` object of tokens. No colour literals are allowed outside theme files.
The first run follows the device’s light or dark appearance. An explicit choice in Settings or the match menu is saved on that device and updates the board immediately. The screenshot harness can select a palette with `?theme=obsidian` or `?theme=sandstone`. Sandstone uses darker accent text than its pawn colors to preserve contrast in bright layouts.

**Obsidian (hero, default)**

| Token                    | Value                                       | Note                                                                                                                |
| ------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `bg`                     | `#0c1013`                                   | app background                                                                                                      |
| `slab`                   | `#111b1f`                                   | board base                                                                                                          |
| `cellA` / `cellB`        | `#28363a` / `#253237`                       | subtle checker                                                                                                      |
| `cellLip`                | `#05090b`                                   | the 2–4 px depth under each cell                                                                                    |
| `grooveGlow`             | `#c3d9d7` @ 11%                             | highlight on the top edge of each cell                                                                              |
| `ember`                  | `#f5ac63` (light `#ffd398`, dark `#9b4c2e`) | side 0                                                                                                              |
| `tide`                   | `#78e1ce` (light `#b0f8e8`, dark `#2a827a`) | side 1                                                                                                              |
| `goalEmber` / `goalTide` | `#47362a` / `#29443f`                       | each goal row is tinted in the colour of the side racing to it (Ember → rank 9, Tide → rank 1), as in the prototype |
| `danger`                 | `#ec747b`                                   | invalid placement                                                                                                   |
| `text` / `textQuiet`     | `#edf0ea` / `#a2b1b2`                       |                                                                                                                     |

**Sandstone (light, for daytime and bright sunlight)**

| Token                | Value                 |
| -------------------- | --------------------- |
| `bg`                 | `#efe6d6`             |
| `slab`               | `#dccbb0`             |
| `cellA` / `cellB`    | `#eadfcb` / `#e5d8c1` |
| `cellLip`            | `#b8a283`             |
| `ember`              | `#d9622b`             |
| `tide`               | `#1f8a7a`             |
| `danger`             | `#c0392b`             |
| `text` / `textQuiet` | `#2a2118` / `#6d604f` |

Both themes must pass a WCAG AA contrast check for text, and pawn and wall colours must stay distinguishable under protanopia and deuteranopia simulation (check with a simulator screenshot).

### 1.2 Typography

Barlow Condensed 700 for display and numbers (clocks, the race meter); Space Grotesk 400/500/700 for UI. Both are already installed through @fontsource. Clocks use tabular numerals.

### 1.3 Match screen layout (portrait phone, 360–430 px wide)

```
┌───────────────────────────────┐ safe-area top
│ Rival bar: avatar·name·flag   │  56 px
│ walls pips ·········· clock   │
├───────────────────────────────┤
│ Race meter  You 6 ◀━━━▶ 8 Rival│  28 px (Path Sight)
├───────────────────────────────┤
│                               │
│          BOARD (square)       │  width = screen − 16 px
│                               │
├───────────────────────────────┤
│ Your bar: walls pips · clock  │  56 px
├───────────────────────────────┤
│ Wall tray: [Stone 8][Ph 1][Gt 1] │ 72 px; drag from here
│ ⟲ rotate      ☰ menu    ⚑ resign │ 48 px
└───────────────────────────────┘ safe-area bottom
```

Nothing scrolls during a match. On tall phones, the extra space goes above the rival bar. On landscape or desktop, the board sits on the left and the panels on the right.

## 2. Motion

All motion uses the Pixi ticker. Input is never blocked: a new action may start while the previous animation finishes. If `prefers-reduced-motion` or the in-app setting is on, durations are ×0.3 and there is no screen shake and no slow-motion.

| Event                       | Animation                                                                                                                                               | Duration / easing        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Pawn step                   | lift 6 px, arc to target, squash 0.9 on landing, then a dust puff (6 particles)                                                                         | 180 ms, easeOutBack(1.2) |
| Pawn jump                   | higher arc (14 px), a brief ghost trail                                                                                                                 | 240 ms                   |
| Wall drag                   | the wall floats 48 px **above** the finger (so the finger doesn't hide it), snaps to the nearest legal groove within 0.6 cell, with a legal-groove glow | snap 70 ms               |
| Wall drop                   | drops from a scale of 1.08 to 1, overshoots 6% into the groove, 10 stone-chip particles, 2 px board shake                                               | 220 ms                   |
| Invalid drop                | red pulse plus a horizontal shake of ±4 px ×3, then the wall returns to the tray                                                                        | 260 ms                   |
| Key Wall (rival +4 or more) | a light sweep along the wall, a 0.9 s shimmer along the rival's new route                                                                               | 600 ms                   |
| Phantom ageing              | one pip cracks off                                                                                                                                      | 300 ms                   |
| Phantom expires             | the wall fractures into 12 glass shards that fade                                                                                                       | 450 ms                   |
| Gate crossing               | the keyhole glows as the pawn passes through, the bar slides shut, then it locks                                                                        | 350 ms                   |
| Turn change                 | the active player's bar glows; the rival's dims to 70%                                                                                                  | 150 ms                   |
| Win                         | the final step plays at 0.35× speed, the loser's pawn shatters into 24 shards, a crown drops on the winner, and the result card rises                   | 1.6 s total              |
| Low time (<20 s)            | the clock pulses at 1 Hz, and at 2 Hz under 10 s                                                                                                        | —                        |

**Performance budget:** 60 fps on a 2022 mid-range Android phone (e.g. Redmi Note 11). No more than 150 live particles. A "Battery saver" setting turns off particles and shake.

## 3. Sound effects

A single `AudioEngine` with buses: `master → { sfx, ui, music }`. Each cue first tries a file (`public/audio/sfx/<cue>.ogg` or `.mp3`). If the file is missing, it falls back to the built-in synth recipe, so the game always has sound. Pon can drop in Pixabay or commissioned files later without code changes.

| Cue             | Trigger                                    | Synth fallback recipe (current prototype values where they exist)             | Max voices |
| --------------- | ------------------------------------------ | ----------------------------------------------------------------------------- | ---------- |
| `step`          | pawn lands                                 | triangle 218→124 Hz 95 ms + sine 634→375 Hz 30 ms                             | 2          |
| `jump`          | jump lands                                 | the step recipe, pitched up 3 semitones, + a 40 ms noise tick                 | 2          |
| `wallPick`      | wall lifted from the tray                  | noise burst through a 2 kHz bandpass, 40 ms, quiet                            | 1          |
| `grooveTick`    | the dragged wall crosses a groove          | sine 1.8 kHz, 12 ms, very quiet; throttled to 1 per 45 ms                     | 1          |
| `wallDrop`      | wall placed                                | triangle 121→56 Hz 160 ms + triangle 726→265 Hz 54 ms + noise "clack" 30 ms   | 2          |
| `detour`        | wall adds ≥4 to the rival's route          | `wallDrop`, then sine 440 Hz + 659 Hz (from 60 ms, 0.5 s) + a 55 Hz sub thump | 1          |
| `invalid`       | refused action                             | triangle 110→83 Hz 78 ms                                                      | 1          |
| `phantomExpire` | Phantom removed                            | 4 random high sines (2–4 kHz), 20 ms apart, plus a decaying noise "shatter"   | 1          |
| `gateLock`      | Gate locks                                 | a low "chunk" (sine 90 Hz 80 ms) + a metallic ping at 1.2 kHz                 | 1          |
| `turnReady`     | it becomes your turn (online and bots)     | two soft sine blips, 880 Hz and 1175 Hz                                       | 1          |
| `clockLow`      | each second under 10 s, on your clock only | a 40 ms tick at 1 kHz                                                         | 1          |
| `victory`       | you win                                    | arpeggio 261.6 → 329.6 → 392 → 523.3 Hz, triangle, 74 ms apart                | 1          |
| `defeat`        | you lose                                   | sine 392 → 311 → 262 Hz, slow and soft                                        | 1          |
| `uiTap`         | any button                                 | 8 ms click                                                                    | 2          |

Rules: there is no cue on every frame, the sfx bus is ducked by 4 dB while `victory` or `defeat` plays, and the AudioContext is resumed on the first user gesture. Sound works with the phone's media volume. Sound, music and haptics are three separate toggles.

## 4. Music: adaptive and three-layered

- **Layers** (looped, tempo-locked, 84 BPM, D minor pentatonic):
  1. `calm`: a soft pad and sparse bells. Always on during a match.
  2. `pulse`: a muted plucked ostinato and a light kick on beats 1 and 3.
  3. `edge`: higher strings or a synth arpeggio, a tom roll, and a rising filter.
- **Tension** `t ∈ [0,1]`, recomputed after every action:
  `t = max( 1 − min(dEmber, dTide)/8 , clockPressure )`, where `d` = route length and `clockPressure = 1 − myClockSeconds/30` (clamped 0–1; 0 when untimed).
  Layer gains: `calm = 1`, `pulse = smoothstep(0.35, 0.6, t)`, `edge = smoothstep(0.7, 0.9, t)`, crossfading over 1.5 s.
- **Menus** play a separate, gentler loop at 70 BPM.
- **Source:** the first version is procedural (Web Audio oscillators, a simple step sequencer). The engine also accepts stems at `public/audio/music/{menu,calm,pulse,edge}.ogg` with matching loop lengths. Pon can source these from Pixabay or commission them. Before using a Pixabay track in a trailer, check that it carries no Content ID claim.

## 5. Haptics (Android via `@capacitor/haptics`; web via `navigator.vibrate` where supported)

| Moment                               | Haptic                                          |
| ------------------------------------ | ----------------------------------------------- |
| Wall crosses a groove while dragging | `impact Light`, throttled to 1 per 45 ms        |
| Wall placed                          | `impact Medium`                                 |
| Key Wall (detour ≥4)                 | `impact Heavy`, then `impact Light` 80 ms later |
| Invalid action                       | `notification Warning`                          |
| Your turn begins (online or bot)     | `selectionChanged`                              |
| Win                                  | `impact Heavy` ×2, 120 ms apart                 |
| Loss                                 | `impact Light`                                  |

Haptics are on by default and can be turned off in Settings.

## 6. App icon and store look

The icon is a single crystal obelisk (Ember amber) casting a teal shadow across a stone groove, on Obsidian black. It must still read clearly at 48 px. Store screenshots are generated from the app's scenario mode (task P4-06). Never use rivals' icons, colours or layout styles.

The Android source artwork is `packages/client/assets/icon.svg`. Run `npm run android:assets -w @obelisk/client` to regenerate the launcher icons and splash resources. The Android launch window and the initial WebView both use the Obsidian background.
