# HTML5 Game Builder Engine

A 4-stage prompt system for generating single-file, zero-dependency HTML5 Canvas browser games. Instead of asking an LLM to build rules, art, audio, and multiplayer in one fragile pass, each stage upgrades one self-contained `.html` file inside strict architectural boundaries.

- **Live Showcase:** https://praveen7-web.github.io/game-builder-engine/
- **Repository:** https://github.com/Praveen7-web/game-builder-engine

---

## Core Design: What Makes Something a Game?

Before designing the prompts, every browser game was broken down into six essential building blocks:

1. **Goal & Rules** — Clear win, lose, or draw conditions and valid move constraints.
2. **State Machine** — Predictable transitions (`START` → `PLAYING` ↔ `PAUSED` → `GAME_OVER`).
3. **Input Pipeline** — Responsive keyboard, mouse, and touch/pointer input with buffering, reversal protection, and clean consumption on overlays.
4. **Simulation Engine** — Deterministic delta-time physics and collisions (Real-Time) or board validation and turn management (Turn-Based).
5. **Feedback & Visuals** — Clear hierarchy, readable live HUD, and immediate player feedback aligned to real hitboxes.
6. **Extensibility** — Empty, isolated hooks for audio, persistence, and multiplayer so later stages never rewrite core gameplay.

---

## 4-Stage Roadmap

- [x] **Step 1 — Solo MVP (`prompts/v1_solo.md`)**  
  Generates playable 1-player Real-Time and Turn-Based games with an 11-section architecture, seeded RNG, high-DPI scaling, touch controls, focus auto-pause, 500 ms restart lockout, and empty Step 3/4 hooks.
- [x] **Step 2 — Design & Visual Polish (`prompts/v2_design.md`)**  
  Upgrades any Step 1 game with a cohesive theme palette, high-DPI cached backdrop, procedural Canvas 2D art, polished HUD/overlays, and isolated cosmetic VFX while keeping Step 1 gameplay untouched.
- [ ] **Step 3 — Dynamics, Audio & Storage (`prompts/v3_dynamics.md`)**  
  Wires up Web Audio synth effects (`AUDIO`), saved high scores (`STORAGE`), difficulty curves, and power-ups.
- [ ] **Step 4 — 2-Player Multiplayer (`prompts/v4_multiplayer.md`)**  
  Adds local 2-player controls (`CONFIG.controls.p2`) or replaces the isolated `opponent` controller with network sync via `NETWORK`.

---

## The 11-Section Modular Contract

Every generated game `.html` file keeps these 11 sections in exact order:

| # | Section | Responsibility | Changed In |
|---|---------|----------------|------------|
| 1 | `CONFIG` | Logical dimensions, speeds, seed, `controls.p1`, Pause rect, `theme` | V1 (+ `theme` only in V2) |
| 2 | `STATE` | `gameMode`, `result`, `score`, `sessionBest`, `rngSeed`, `gameOverAt` | V1 (locked in V2) |
| 3 | `ENTITIES` | `players[]`, separate `opponent`, hazards/items/board | V1 (locked in V2) |
| 4 | `INPUT` | `keysDown`, tap queue, logical pointer mapping, touch support | V1 (locked in V2) |
| 5 | `PHYSICS & COLLISION` | Delta-time movement, swept checks, or board validation | V1 (locked in V2) |
| 6 | `UPDATE` | Game rules, spawning, scoring, win/lose/draw, bot moves | V1 (locked in V2) |
| 7 | `RENDER & UI` | Canvas 2D art, HUD, overlays, isolated `vfx` object & backdrop cache | V1 → upgraded in V2 |
| 8 | `AUDIO` | Empty `playSound(name)` hook wired to gameplay events | Filled in V3 |
| 9 | `STORAGE` | Empty `saveScore(s)` / `loadScore()` hooks | Filled in V3 |
| 10 | `NETWORK` | Empty `sendState()` / `onRemoteState(d)` hooks | Filled in V4 |
| 11 | `GAME LOOP` | Single `requestAnimationFrame` loop with clamped `dt <= 0.05` | V1 (locked in V2) |

### Key Step 2 Guardrails

- **Zero gameplay regression:** `STATE`, `ENTITIES`, `INPUT`, `PHYSICS & COLLISION`, `UPDATE`, `AUDIO`, `STORAGE`, `NETWORK`, and `GAME LOOP` stay locked; the Pause button rect stays both the draw and click hitbox.
- **Deterministic RNG separation:** Gameplay keeps using `STATE.rngSeed`; cosmetic VFX use `Math.random()` exclusively.
- **Safe VFX lifecycle:** Single `vfx` object inside `RENDER & UI` with pre-allocated pools (capped at 150 particles), clamped `vfxDt <= 0.05`, frozen while `PAUSED`, and reset/synced only on `START` and `GAME_OVER → PLAYING`.
- **High-DPI 60 FPS caching:** Static backdrops are rendered lazily once onto an offscreen canvas at device pixel size (`canvas.width × canvas.height`) and rebuilt only on resize; no `shadowBlur` inside entity loops.
- **Accessibility & polish:** `prefers-reduced-motion` is checked once to disable shake and particles; visuals never rely on color alone.

---

## Repository Structure

```text
game-builder-engine/
├── index.html              # Live V1 vs. V2 showcase hub & prompt viewer
├── README.md               # Architecture, roadmap & usage guide
├── prompts/
│   ├── v1_solo.md          # Step 1: Solo MVP prompt
│   └── v2_design.md        # Step 2: Design & VFX prompt
└── demos/
    ├── breakout/
    │   ├── v1.html         # Breakout — Core MVP
    │   └── v2.html         # Breakout — Neon Arcade upgrade
    ├── dino/
    │   ├── v1.html         # Dino Runner — Core MVP
    │   └── v2.html         # Dino Runner — Design upgrade
    └── snake/
        └── v1.html         # Snake — Core MVP (v2.html coming soon)
```

---

## Demo Status

| Game | Mode | V2 Theme | Status | Files |
|------|------|----------|--------|-------|
| Breakout | Real-Time | Neon Arcade | V1 & V2 ready | `demos/breakout/v1.html`, `demos/breakout/v2.html` |
| Dino Runner | Real-Time | — | V1 & V2 ready | `demos/dino/v1.html`, `demos/dino/v2.html` |
| Snake | Real-Time | — | V1 ready, V2 coming soon | `demos/snake/v1.html` (`v2.html` pending) |

---

## How to Run the Prompt Chain

1. **Generate V1:** Open `prompts/v1_solo.md`, enter the game idea (and optional twist), run it, and save the full output as `demos/<game>/v1.html`.
2. **Verify V1:** Test keyboard/mouse/touch input, Pause (`P` + button), 10 consecutive restarts (speed stays constant), focus auto-pause, and zero console errors.
3. **Upgrade to V2:** Open `prompts/v2_design.md`, choose a visual theme, paste the entire `v1.html` file into the input block, run it, and save as `demos/<game>/v2.html`.
4. **Publish to Hub:** Add the entry in the `GAMES` array inside `index.html`, then flip `v1Ready` / `v2Ready` to `true` as each file is added (and fill in `theme` for V2).

---

## Local Preview

The prompt modal fetches `.md` files over HTTP, so preview with a local server instead of double-clicking `index.html`:

```bash
python -m http.server 8000
```

*(macOS/Linux: use `python3 -m http.server 8000` if `python` isn't available.)*

Then open `http://localhost:8000` in your browser.

---

## QA Checklist (Run Per Game)

- [ ] Identical controls, hitboxes, and physics between V1 and V2
- [ ] Consistent speed across 10 consecutive restarts
- [ ] Mobile touch / pointer controls responsive with no page scrolling
- [ ] Tab switch auto-pauses cleanly; resuming does not jump timers or VFX
- [ ] Zero browser console errors
- [ ] All showcase buttons and prompt previews load without 404s

---

Built by **Praveen Pandi P** (`@Praveen7-web`).