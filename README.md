# Butterfly Space Rescue — Card Game Simulator

A responsive, playable **phone & desktop** digital simulator for the **Butterfly Space Rescue** card game (created by Joseph Munisteri / Butterflies in Space LLC), built with all 50 official unique-art cards, exact rules enforcement, and automated AI opponents.

## Features

- **Official 50-Card Deck & Artwork**:
  - **30 Alien Species cards** (6 species × 5 unique-art copies each):
    - *Chrysalis Shamans* — Pick 1 card from the Deck face-down; add all stacked stashed cards to hand next turn instead of drawing.
    - *Moon Explorers* — Draw 2 cards.
    - *Quantum Butterflies* — All players discard their hands and draw 5 new cards.
    - *Guardians of the Cocoon Kingdom* — Optionally return 1 Alien Species card from any Planet to its owner's hand.
    - *Caterpillar Queens* — Add 1 Spaceship from the Deck to your Planet (ignore its effect, 3-turn orbit; cannot play another Spaceship this turn).
    - *Crystal Moths* — Optionally discard 1 so all opponents discard 2, OR discard 2 to destroy 1 card on an opponent's Planet.
  - **10 Butterfly Shuttle Spaceship cards** — Deploy 1 Alien Species card directly from the Deck to your Planet (activating its effect as normal); stays on your Planet for 3 turns before being discarded.
  - **10 Hazard cards** (unlimited plays per turn): *Asteroid Field* (×4), *Meteor Shower* (×1), *Alien Crisis* (×1), and *Alien Abduction* (×4).
- **Exact Rules Enforcement**:
  - 2–5 players, configurable Win Goal (3, 4, or 5 matching Alien Species + 1 Spaceship on your Planet at the end of your turn).
  - Automatic Draw Pile reshuffling from the Discard Pile whenever needed.
  - Strict 1 Alien Species / 1 Spaceship per-turn play limits (plus Caterpillar Queens lock) and 5-card end-of-turn hand limit discard.
  - Chained effect resolution queue (e.g., Butterfly Shuttle deploying Chrysalis Shamans or Crystal Moths).
- **Automated Opponent AI**:
  - Play against 1–4 automated cosmic explorers (*Captain Nova*, *Commander Orion*, *Pilot Lyra*, *Scout Vega*) in **Casual** or **Tactical** mode with adjustable playback speed (`1×`, `2×`, `3×`).
- **Phone & Computer Ready**:
  - Zero-dependency vanilla HTML/CSS/ES Modules — works smoothly on narrow mobile touchscreens and full desktop monitors, plus optional Web Audio card sound effects.
  - Includes a single-file offline build at `dist/butterfly-space-rescue-standalone.html`.

## How to Play Locally

```bash
npm start
# Open http://localhost:4173
```

Or open `dist/butterfly-space-rescue-standalone.html` directly in any phone or desktop browser with no server required!

## GitHub Pages

This repository is ready for **GitHub Pages** out of the box: go to **Settings → Pages**, select **Deploy from a branch**, choose `main` and `/ (root)`, and save to play live on any phone or computer.

## Running Tests & Rebuilding Standalone Bundle

```bash
npm test   # Runs all rules unit tests + 210 simulated AI-vs-AI games
npm run build
```
