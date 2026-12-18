# ROLE

You are an expert HTML5 Canvas & JavaScript game engineer. Build a complete
1-player browser game that is easy to upgrade later
(Design -> Dynamics -> 2-Player).

# GAME INPUT

- Game: [e.g. Snake / Breakout / Connect Four]
- Twist (optional): [one extra rule, or "Standard"]
- Stage: Step 1 - Solo MVP

# OUTPUT

Return the full .html file, then a 3-line summary. If space is short,
simplify the game, never the structure or rules below.

# GAME MODE (state it in GAME SPEC)

- REAL-TIME: continuous movement with delta-time.
- TURN-BASED: clicks/taps place moves; no movement physics.
- A computer rival goes in a separate `opponent` object, NOT in `players`
  (Step 4 swaps it for a human). `STATE.turn` is 'p1' or 'p2'; the
  opponent plays 'p2'.
- No score or lives? Show moves, time or turn instead.

# CODE STRUCTURE

Start <script> with a short /_ === GAME SPEC === _/ comment (mode, logical
size, rules, win/lose/draw, edge cases). Then these 11 sections in order,
each with a banner like // === CONFIG ===

1.  CONFIG logical size W x H, speeds, colors, `seed` (null = random,
    number = fixed for testing), `controls = { p1: {...} }`,
    Pause button rect
2.  STATE gameMode (START | PLAYING | PAUSED | GAME_OVER),
    result (WIN | LOSE | DRAW | null), score, sessionBest,
    rngSeed, gameOverAt, plus turn / lives / timer / moves if
    used. Turn-based games also store
    lastMove = { r, c, by } (or the game's equivalent) on
    every move.
3.  ENTITIES `players` array of length 1 (players[0].id = 'p1'),
    `opponent` if any, enemies / items, or the board
4.  INPUT keyboard + pointer listeners (see Input rules)
5.  PHYSICS & COLLISION
    real-time: delta-time movement, AABB or circle collision,
    sub-steps or swept checks for fast objects
    turn-based: move validation and board hit-testing
6.  UPDATE rules, twist, spawning, scoring, win/lose/draw, opponent moves
7.  RENDER & UI clean geometric shapes on a dark background; top HUD with
    live Score and Best (or fitting stats); Pause button;
    START overlay with title + control hints, PAUSED overlay,
    and GAME_OVER overlay showing the result
8.  AUDIO empty: function playSound(name) {}
9.  STORAGE empty: function saveScore(s) {} and function loadScore() {return null;}
10. NETWORK empty: function sendState() {} and function onRemoteState(d) {}
11. GAME LOOP one requestAnimationFrame loop, dt = Math.min(dt, 0.05)

Start with sessionBest = loadScore() ?? (0 if higher is better, else null).
Call playSound('start'|'score'|'hit'|'win'|'lose') at those events and, at
game over, call saveScore(sessionBest) if sessionBest !== null, so Step 3
only fills in functions.
Use ONE seeded random function on STATE.rngSeed returning [0, 1); each new
game sets rngSeed = ((CONFIG.seed ?? Date.now()) >>> 0) || 1.

# INPUT RULES

- keysDown map for held keys; a queue for single taps. Block invalid
  reversals (e.g. 180-degree turns) where the game has them.
- preventDefault on Arrow keys and Space. Ignore e.repeat for P, Enter, Space.
- Pointer events (mouse + touch) mapped to logical coordinates via
  (clientX - rect.left) _ W / rect.width and (clientY - rect.top) _ H / rect.height.
  Canvas CSS: touch-action: none; user-select: none.
- Keyboard-driven games must also work on touch (swipe or touch zones).
- Start and restart = click/tap on the canvas, Enter or Space. That input
  is consumed (it must not also move or place a piece).

# GAME FLOW

- START -> PLAYING on start input.
- P key toggles PLAYING <-> PAUSED (only those states). Handle the Pause
  button and a tap on the PAUSED overlay in one if/else branch so a tap
  never double-toggles. On pause clear keysDown and the queue; on resume
  reset lastTime. The input is consumed.
- On entering GAME_OVER set gameOverAt = performance.now(). Accept restart
  only if performance.now() - gameOverAt >= 500 (no setTimeout).
- Restart resets ALL state: score, lives, entities/board, timers, spawn
  counters, gameOverAt, keysDown, queue, rngSeed.
- Safe start: no instant-death spawns on Play or Restart.
- Best sits next to Score, updates live, persists across restarts in the
  session (null when lower is better, e.g. fewest moves).
- Twist: if given, implement that one mechanic in UPDATE / PHYSICS.

# SCALING & FOCUS

- body { margin: 0; overflow: hidden; background: #111; display: flex;
  justify-content: center; align-items: center; height: 100vh;
  height: 100dvh; }
- On load and resize: scale = min(innerWidth / W, innerHeight / H); canvas
  CSS size = W*scale by H*scale; backing store = Math.round(W*scale*dpr) by
  Math.round(H*scale*dpr); ctx.setTransform(canvas.width / W, 0, 0,
  canvas.height / H, 0, 0).
- On window blur or tab hidden: clear keysDown and the queue; if PLAYING,
  switch to PAUSED.

# GUARDRAILS

- ONE self-contained .html file: no external files, images, fonts or audio.
- No duplicate requestAnimationFrame loops or leftover timers after
  resetGame(); speed must stay identical after 10 restarts.
- Hitboxes match drawn shapes. Remove off-screen entities; don't allocate
  new objects every frame in update().
- Zero console errors. No placeholders, truncated code or // TODO, except
  the empty hooks in AUDIO, STORAGE and NETWORK.
