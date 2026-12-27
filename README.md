# Butterfly Space Rescue — Card Game Simulator

A vibrant, responsive **phone & computer** digital simulator for the **Butterfly Space Rescue** card game (created by Joseph Munisteri / Butterflies in Space LLC), featuring all 50 official unique-art cards, exact rules enforcement, procedural cosmic music & SFX, spring-physics card animations, an interactive 7-step tutorial mode, and career progression.

## Features

- **Official 50-Card Deck & Artwork**:
  - **30 Alien Species cards** (6 species × 5 unique-art copies each): *Chrysalis Shamans*, *Moon Explorers*, *Quantum Butterflies*, *Guardians of the Cocoon Kingdom*, *Caterpillar Queens*, and *Crystal Moths*.
  - **10 Butterfly Shuttle Spaceship cards** — Deploy 1 Alien Species card directly from the Deck to your Planet (activating its effect as normal); stays on your Planet for 3 turns before being discarded.
  - **10 Hazard cards** (unlimited plays per turn): *Asteroid Field* (×4), *Meteor Shower* (×1), *Alien Crisis* (×1), and *Alien Abduction* (×4).
- **Interactive 7-Step Guided Tutorial Mode (Mission Academy)**:
  - Hands-on starter mission teaching draw step, playing Alien Species & effects, launching Butterfly Shuttles & deck combos, 5-card hand limit discard, watching opponent turns, unleashing Hazards, and winning.
- **Procedural Cosmic Music & Rich Tactile SFX**:
  - Zero-dependency Web Audio API celestial synth soundtrack + card draw swooshes, shuttle thrusters, alien chimes, abduction beams, hazard impacts, and victory fanfare — with independent Music & SFX toggles.
- **Spring-Physics Card Movement & Bright Nebula UI**:
  - Real parabolic flying-card animations with 3D card-flip, velocity banking, arrival spring bounce, desktop 3D cursor-tilt hand fan, and victory confetti.
- **Readable Automated Opponent AI**:
  - Play against 1–4 automated cosmic explorers (*Captain Nova*, *Commander Orion*, *Pilot Lyra*, *Scout Vega*) in **Casual** or **Tactical** mode with relaxed default pacing (`1×` / `2×` / `3×`) and an unobstructed inline **Action Spotlight**.
- **Career Progression & Retention**:
  - Persistent Explorer Ranks (*Star Cadet* → *Butterfly Legend*), XP progression bar, Win Streaks, Fastest Win tracking, and 8 unlockable Mission Badges.

## Play Online (Free GitHub Pages Web App)

Play directly on any phone or computer at:
**https://butterfliesinspacejoe.github.io/butterfly-space-rescue-card-game-simulator/**

On mobile (iOS Safari or Android Chrome), tap **Share / Menu → Add to Home Screen** to install it like a standalone app.

## How to Play Locally

```bash
npm start
# Open http://localhost:4173
```

Or open `dist/butterfly-space-rescue-standalone.html` directly in any phone or desktop browser with no server required!

## Running Tests & Building Standalone Bundle

```bash
npm test   # Runs all rules & tutorial unit tests + 210 simulated AI-vs-AI games
npm run build
```
