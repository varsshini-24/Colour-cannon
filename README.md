# Color Cannon

**Color Cannon** is an original single-screen 2D arcade game built with HTML, CSS, vanilla JavaScript, and HTML5 Canvas. Move your paint cannon along the bottom track, switch paint colors and shapes to match descending targets, thread shots past sliding blockers, and protect the danger line across an 8-level campaign.

## How to Run

Serve the repository folder with any static HTTP server and open `index.html` in a modern browser.

Examples:

- **VS Code Live Server:** Open the folder and click **Go Live**.
- **Python:** `python -m http.server 8080` then open `http://localhost:8080/index.html`
- **Node (`serve`):** `npx serve .` then open the printed localhost URL

## Controls & Color Symbols

Every paint color is paired with a distinct geometric shape across targets, projectiles, the cannon indicator, and touch buttons:

| Key / Button | Color & Shape |
|---|---|
| `1` | Red Circle |
| `2` | Blue Square |
| `3` | Yellow Triangle |

### Gameplay Controls

- **Move:** `Left` / `Right` arrow keys or `A` / `D`
- **Select Paint:** `1` (Red Circle), `2` (Blue Square), `3` (Yellow Triangle)
- **Fire:** `Space` (short cooldown between shots)
- **Pause / Resume:** `Escape` (or the HUD Pause button)
- **Mobile / Touch:** On-screen Left, Right, 1/2/3 Paint, Fire, and Pause buttons appear automatically on touch devices and small screens

## Rules

- Start each level with **3 lives**.
- Matching a target's color clears it and awards **100 points**.
- A wrong-color shot disappears on impact, leaves the target in play, and shows a brief feedback cue.
- Moving blockers absorb any projectile they touch.
- Any target crossing the danger line costs **1 life**.
- Win by clearing the level's target goal; lose if lives reach `0` or the countdown timer expires.
- Unlocked levels, cleared badges, best scores, and mute preference are saved in `localStorage`.

## Campaign Levels

| Level | Name | Win Goal | Time Limit | Mechanics |
|---|---|---|---|---|
| 1 | Training Bay | Clear 8 targets | None | Slow, widely spaced targets with an on-screen control hint |
| 2 | Moving Walls | Clear 10 targets | 65 seconds | One sliding blocker that absorbs shots |
| 3 | Color Shuffle | Clear 12 targets | 65 seconds | Alternating lanes with frequent color switches |
| 4 | Double Lane | Clear 14 targets | 70 seconds | Staggered pairs arriving across two lanes |
| 5 | Wave Break | Clear 15 targets | 75 seconds | Burst waves separated by breathers and `Wave incoming` cues |
| 6 | Gate Timing | Clear 16 targets | 80 seconds | Two offset sliding blockers creating timed shooting windows |
| 7 | Paint Rush | Clear 18 targets | 85 seconds | Faster descent speed with mixed-color waves |
| 8 | Final Splash | Clear 20 targets | 90 seconds | Combines waves, staggered pairs, color switching, and a sliding blocker |

### Playtest Tuning Notes

Browser playtests confirmed that all starting win goals (`8` through `20`), timers (`None`, `65s`–`90s`), and surplus target counts (`goal + 4` to `goal + 6`) give comfortable room even after two misses. During Phase 34 playtesting, wave breathers in Level 5 were tightened slightly (`3.2s` to `2.8s`) and target descent speeds in Level 7 (`64` to `68 px/s`) and the final wave of Level 8 (`68` to `72 px/s`) were nudged upward for a smoother difficulty ramp.

## Project Structure

- `index.html` — Game shell, HUD, canvas, and touch controls markup
- `css/style.css` — Dark navy arcade styling, overlays, responsive layout, and reduced-motion rules
- `js/levels.js` — All 8 campaign level definitions (`ColorCannonLevels.LEVELS`)
- `js/game.js` — Canvas render loop, input handling, collisions, blockers, waves, audio SFX, and `localStorage` persistence
- `tests/tests.html`, `tests/game.test.js`, `tests/run-tests.ps1` — Automated unit and integration tests

## Running Tests

- Open `tests/tests.html` via your static server in a browser, **or**
- On Windows with Microsoft Edge or Google Chrome installed, run:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\tests\run-tests.ps1
  ```
