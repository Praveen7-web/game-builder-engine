# HTML5 Game Builder Engine

A 4-stage prompt system for generating single-file, zero-dependency HTML5 Canvas browser games. Instead of asking an LLM to build rules, art, audio, and multiplayer in one fragile pass, each stage upgrades one self-contained `.html` file inside strict architectural boundaries.

- **Live Showcase:** https://praveen7-web.github.io/game-builder-engine/
- **Repository:** https://github.com/Praveen7-web/game-builder-engine
- **Current Release:** `v4.0` (All 4 stages complete — V1, V2, V3, and same-device 2P V4 live)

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
- [x] **Step 3 — Dynamics, Audio & Storage (`prompts/v3_dynamics.md`)** (`v3.0`)  
  Wires up procedural Web Audio synth effects (`AUDIO`), strict `localStorage` best-score & mute persistence (`STORAGE`), a `>= 32×32` mute button + `M` key toggle, and optional progression while keeping Step 2 visuals and `NETWORK` hooks untouched.
- [x] **Step 4 — Same-Device 2-Player Multiplayer (`prompts/v4_multiplayer.md`)** (`v4.0`)  
  Adds a `1P / 2P` mode switch on `START` and `GAME_OVER`, Dual-Lane Race arenas, `pointerId` + `setPointerCapture` multi-touch, simultaneous tie-safe end evaluation, persistent PvP stats (`pvpKey`), and keeps `NETWORK` hooks empty for future online play.

---

## The 11-Section Modular Contract

Every generated game `.html` file keeps these 11 sections in exact order:

| # | Section | Responsibility | Changed In |
|---|---------|----------------|------------|
| 1 | `CONFIG` | Logical dimensions, speeds, seed, `controls.p1`, Pause rect, `theme`, `audio`, `storage` | V1 (+ `theme` in V2; + `audio`/`storage` in V3) |
| 2 | `STATE` | `gameMode`, `result`, `score`, `sessionBest`, `muted`, `bestAtRunStart`, `newBest`, `rngSeed`, `gameOverAt` | V1 (locked in V2; + persistence flags in V3) |
| 3 | `ENTITIES` | `players[]`, separate `opponent`, hazards/items/board | V1 (locked in V2 & V3) |
| 4 | `INPUT` | `keysDown`, tap queue, logical pointer mapping, touch support, mute toggle | V1 (locked in V2; + mute in V3) |
| 5 | `PHYSICS & COLLISION` | Delta-time movement, swept checks, or board validation | V1 (locked in V2 & V3) |
| 6 | `UPDATE` | Game rules, spawning, scoring, win/lose/draw, bot moves | V1 (locked in V2; + `newBest` in V3) |
| 7 | `RENDER & UI` | Canvas 2D art, HUD, mute icon, overlays, isolated `vfx` object & backdrop cache | V1 → V2 (+ mute button in V3) |
| 8 | `AUDIO` | Procedural Web Audio `playSound(name)`, cooldown throttling, gesture unlock & `visibilitychange` | Filled in V3 |
| 9 | `STORAGE` | Strict `saveScore(s)` / `loadScore()` / `saveMuted(m)` / `loadMuted()` with fixed keys | Filled in V3 |
| 10 | `NETWORK` | Empty `sendState()` / `onRemoteState(d)` hooks | Filled in V4 |
| 11 | `GAME LOOP` | Single `requestAnimationFrame` loop with clamped `dt <= 0.05` | V1 (locked in V2 & V3) |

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
├── index.html              # Live V1 → V2 → V3 → V4 showcase hub & prompt viewer
├── README.md               # Architecture, roadmap & usage guide
├── prompts/
│   ├── v1_solo.md          # Step 1: Solo MVP prompt
│   ├── v2_design.md        # Step 2: Design & VFX prompt
│   ├── v3_dynamics.md      # Step 3: Audio & Persistence prompt
│   └── v4_multiplayer.md   # Step 4: Same-Device 2P prompt
└── demos/
    ├── breakout/
    │   ├── v1.html         # Breakout — Core MVP
    │   ├── v2.html         # Breakout — Neon Arcade upgrade
    │   ├── v3.html         # Breakout — Audio & Persistence (v3.0)
    │   └── v4.html         # Breakout — 2P Dual-Lane Race (v4.0)
    └── dino/
        ├── v1.html         # Dino Runner — Core MVP
        ├── v2.html         # Dino Runner — Dusk Synthwave upgrade
        ├── v3.html         # Dino Runner — Audio & Persistence (v3.0)
        └── v4.html         # Dino Runner — 2P Dual-Lane Race (v4.0)
```

---

## Demo Status

| Game | V2 Theme | V4 2P Format & End Rule | P1 / P2 Controls & Touch | Storage Keys (`localStorage`) | Status |
|------|----------|-------------------------|--------------------------|-------------------------------|--------|
| Breakout | Neon Arcade | Dual-Lane Race · `first-to-clear` (also KO) | P1: `A`/`D` (Left half) · P2: `←`/`→` (Right half) | `gbe:breakout:best:v1`, `gbe:breakout:muted:v1`, `gbe:breakout:pvp:v1` | V1–V4 ready (`v4.0`) |
| Dino Runner | Dusk Synthwave | Dual-Lane Race · `last-standing` | P1: `W`/`S` (Top half) · P2: `↑`/`↓` (Bottom half) | `gbe:dino:best:v1`, `gbe:dino:muted:v1`, `gbe:dino:pvp:v1` | V1–V4 ready (`v4.0`) |

---

## How to Run the Prompt Chain

1. **Generate V1:** Open `prompts/v1_solo.md`, enter the game idea (and optional twist), run it, and save the full output as `demos/<game>/v1.html`.
2. **Verify V1:** Test keyboard/mouse/touch input, Pause (`P` + button), 10 consecutive restarts (speed stays constant), focus auto-pause, and zero console errors.
3. **Upgrade to V2:** Open `prompts/v2_design.md`, choose a visual theme, paste the entire `v1.html` file into the input block, run it, and save as `demos/<game>/v2.html`.
4. **Upgrade to V3:** Open `prompts/v3_dynamics.md`, set the dynamics scope and fixed `CONFIG.storage` keys, paste the entire `v2.html` file into the input block, run it, and save as `demos/<game>/v3.html`.
5. **Upgrade to V4:** Open `prompts/v4_multiplayer.md`, choose the 2P format, end rule, controls, touch layout, and fixed `pvpKey`, paste the entire `v3.html` file into the input block, run it, and save as `demos/<game>/v4.html`.
6. **Publish to Hub:** Add the entry in the `GAMES` array inside `index.html`, then flip `v1Ready` / `v2Ready` / `v3Ready` / `v4Ready` to `true` as each file is added (and fill in `theme` for V2).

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