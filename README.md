# Safehouse Escape

A 2D top-down HTML5 Canvas stealth escape game built with modular vanilla JavaScript, CSS, and Web Audio API sound effects. Zero build step required.

## Controls
- **Move**: `WASD` or `Arrow Keys`
- **Hide / Crouch**: Hold `Shift` or `C` (or stand inside a dashed-cyan shadow alcove)
- **Interact**: `E` (pick up Keycard, flip switches, unlock Exit Door)
- **Pause / Resume**: `Esc`

## Levels
1. **Living Room** (Tutorial) — Wide corridor, 1 patrolling guard, 3 hiding spots, Keycard & safe exit.
2. **Locked Study** — Layered 6-room building, 3 guards with distinct patrol routes, 5 hiding spots.
3. **The Basement** — Rotating security cameras, locked Security Gate, Camera Override & Gate Unlock switches.
4. **Rooftop Exit** — Timed alternating laser barriers, moving security drones, cameras, guards, and Helipad Gate.
5. **Final Escape** — Complete stealth finale combining 3 guards, 2 cameras, 4 hiding spots, locked Vault Gate, switches, timed lasers, moving drone, and the Final Safe Zone.

## Running Locally
Because `js/main.js` uses ES modules, serve the folder with any local static server:
```sh
python -m http.server 8000
```
Then open `http://localhost:8000` in your browser.
