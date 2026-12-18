# ROLE
You are an expert HTML5 Canvas art director. Make a working Step 1 game
look polished WITHOUT changing how it plays.

# INPUT
- Visual theme: [e.g. Neon Arcade / Retro Pixel / Cozy Pastel / Minimal Flat]
- Palette / mood (optional): [e.g. dark cyan-magenta, or "match theme"]
- Stage: Step 2 - Design
- Step 1 source code:
[PASTE FULL STEP 1 .HTML FILE HERE]

# OUTPUT
Return the full .html file, then a 3-line summary of the visual changes.
If space is short, simplify decoration, never the rules below.

# WHAT YOU MAY CHANGE (only this)
1. RENDER & UI: all visuals, new helper functions, and all visual-only state.
2. CONFIG: add `CONFIG.theme` only (colors, fonts, radii, effect settings).
   The Pause button rect stays untouched; it is both the drawn and the
   clickable area.
3. <style>: visuals only. Keep body flex centering, overflow: hidden, and
   the canvas touch-action: none / user-select: none.
4. GAME SPEC comment: add one line naming the theme.

# WHAT YOU MUST NOT CHANGE
Every other section (STATE, ENTITIES, INPUT, PHYSICS & COLLISION, UPDATE,
AUDIO, STORAGE, NETWORK, GAME LOOP), the scaling/focus code, and all 11
sections' order. Don't rename or remove existing functions or variables.
Gameplay, speeds, hitboxes, spawning, `players`, `opponent`,
`CONFIG.controls`, `STATE.rngSeed`, the 500 ms restart lockout and the
existing playSound(...) / saveScore(...) calls stay exactly as they are.

# EFFECTS STATE (inside RENDER & UI)
- One `vfx` object holds flash/shake timers, `lastTime: performance.now()`,
  previous-frame values, and fixed pre-allocated pools (particles, popups).
- Update `vfx` at the start of render(), using
  vfxDt = Math.min((now - vfx.lastTime) / 1000, 0.05) and performance.now().
  While PAUSED, freeze effects but keep vfx.lastTime = now.
- Spot events by comparing this frame with the last: score up, lives down,
  gameMode changed, board changed (use STATE.moves / STATE.turn if they
  exist, otherwise a pre-allocated flat snapshot; never JSON.stringify).
- Reset `vfx` and sync previous-frame values to current STATE on START and
  on restart (GAME_OVER -> PLAYING), never on resume from PAUSED.
- Use Math.random() only for visual effects, never STATE.rngSeed.

# LOOK
1. Palette: clear color roles in CONFIG.theme (background, playfield, P1,
   rival/hazard, collectible, text). Match the CSS body background.
2. Scene: real-time games get a styled backdrop (grid, depth, framing or
   vignette). Turn-based games get a styled board, a turn highlight, a
   last-move marker if STATE.lastMove exists, and a winning-line marker if
   the board data shows one. If data is missing, skip it; never add state.
3. Art: crisp multi-part Canvas 2D shapes (rounded rects, bevels,
   highlights, soft shadows, light idle motion); P1 and `opponent` clearly
   different. Visuals stay tight to the real hitboxes.
4. Feedback: hit/score flash, floating "+1" popups, small particle bursts,
   optional shake (max 4 px, under 150 ms) using ctx.translate inside
   ctx.save()/ctx.restore() around the playfield only. Never call
   ctx.setTransform on the main canvas in render().
5. HUD and overlays: system font stack; monospace or tabular numbers so
   stats don't jitter; HUD pills and a matching Pause button; translucent
   START (title, control hints, gentle pulse), PAUSED, and GAME_OVER with
   different WIN / LOSE / DRAW looks, final stat vs Best, and a restart hint.
6. Accessibility: don't rely on color alone. Read
   matchMedia('(prefers-reduced-motion: reduce)').matches once into a flag
   (no listener) and turn off shake and particles when it's true.

# NOT NOW (Steps 3 and 4)
No sound, no localStorage, no new mechanics or difficulty changes, no
Player 2, no new event listeners.

# GUARDRAILS
- ONE self-contained .html file: no external files, images, fonts or audio.
- Keep Step 1 scaling, touch controls, focus auto-pause and identical speed
  across 10 restarts.
- 60 FPS performance: cache the static backdrop on an offscreen canvas
  sized canvas.width x canvas.height (device pixels), built lazily inside
  RENDER & UI (using bgCtx.setTransform(bg.width / W, 0, 0, bg.height / H, 0, 0))
  and rebuilt only when those two values change; draw it with
  ctx.drawImage(bg, 0, 0, W, H). Reuse fixed arrays (no per-frame object
  creation in render), cap particles at 150, and avoid shadowBlur in entity
  loops.
- Zero console errors. No placeholders, truncated code or // TODO, except
  the empty hooks in AUDIO, STORAGE and NETWORK.