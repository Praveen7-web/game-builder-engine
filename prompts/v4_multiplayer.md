# ROLE
You are an expert HTML5 Canvas & JavaScript multiplayer systems engineer.
Upgrade a working Step 3 game into a fair, responsive **same-device
2-player** game WITH a `1P / 2P` mode switch on START and GAME OVER,
WITHOUT breaking Step 2 visuals, Step 3 audio/storage, or future online
`NETWORK` readiness.

# INPUT
- 2P format: [Split-Screen Duel | Dual-Lane Race | Alternating Turns]
- End rule (type + value — decides WHEN the match ends): [last-standing | first-to-clear | time-limit:<sec> | target-score:<pts> | turn-based]
- Win condition (describes WHO wins when the end rule fires): [e.g. Last standing / first to clear / higher score when end rule fires / turn-based win-draw]
- P1 controls (keyboard): [e.g. A/D or W/S, or "n/a (click/tap)"]
- P2 controls (keyboard): [e.g. ArrowLeft/ArrowRight or ArrowUp/ArrowDown, or "n/a (click/tap)"]
- Touch layout (2P): [Left/Right halves | Top/Bottom halves | Shared board taps]
- Step 3 storage keys: [copy `CONFIG.storage.key`, `muteKey`, and `lowerIsBetter` verbatim from Step 3]
- 2P stats key (new, fixed): [e.g. gbe:breakout:pvp:v1]
- Stage: Step 4 - Multiplayer (Same-Device 2P)
- Step 3 source code:
[PASTE FULL STEP 3 .HTML FILE HERE]

# OUTPUT
Return the full .html file, then a 3-line summary covering the 2P format
+ end rule + P1/P2 bindings, the fixed `CONFIG.storage` keys (`key`,
`pvpKey`, `muteKey`), and `1P` parity / tie-break handling + `NETWORK`
status ("empty hooks").

# WHAT YOU MAY CHANGE (only this)
1. CONFIG:
   - Keep `CONFIG.controls.p1`'s keys and structure (never rename or
     restructure its keys); you may convert its values to `e.code`
     strings (for example `'a'` to `'KeyA'`). Add `CONFIG.controls.p2`
     in the matching shape (or `null` when turn-based inputs are
     `"n/a (click/tap)"`), plus non-overlapping `pause: ['KeyP']`,
     `mute: ['KeyM']`, and `start: ['Enter', 'Space']`. If a 1P
     gameplay action uses `Space`, gate it strictly to
     `STATE.playerCount === 1 && STATE.gameMode === 'PLAYING'`; never
     assign `Space` during `2P` gameplay.
   - To avoid keyboard ghosting on 3+ simultaneous key holds, default P1
     to the left-hand cluster (e.g. `WASD` / `A`-`D`) and P2 to the
     Arrow keys (except click-only turn-based games).
   - Add `CONFIG.multiplayer = { defaultPlayers: 2, format, endRule: {
     type, value }, arenas, modeRects }`:
     - `arenas`: `[{ x, y, w, h }, { x, y, w, h }]` inside the existing
       `W x H` canvas (non-overlapping with HUD, Pause, and Mute) for
       split-screen or dual-lane formats; for shared-arena / turn-based
       formats, use a single rect `[{ x, y, w, h }]`.
     - `modeRects`: `modeRects.p1` and `modeRects.p2` at least 44x36
       logical px, never overlapping Mute, Pause, or overlay text.
   - Keep `CONFIG.audio` (`enabled`, `masterVolume`, `cooldownMs`,
     `muteRect`), `CONFIG.theme`, `W`, `H`, `seed`, and Pause rect
     untouched.
   - In `CONFIG.storage`, keep Step 3's `key`, `muteKey`, and
     `lowerIsBetter` verbatim—never retype, derive from `<title>`, or
     change them. Add ONLY the fixed `pvpKey` from INPUT.
2. STATE:
   - Add `STATE.playerCount` (`1` or `2`, initialized from
     `CONFIG.multiplayer.defaultPlayers`), `STATE.winner`
     (`'p1' | 'p2' | 'draw' | null`), `STATE.matchTimeLeft` (used when
     `endRule.type === 'time-limit'`), `STATE.pvpStats` (loaded via
     `loadPvpStats()`), and `STATE.activePointers` (object map keyed by
     `pointerId`).
   - For turn-based games, reuse the existing `STATE.turn` (`'p1'` or
     `'p2'`) as the single source of truth—do NOT add `activePlayer` or
     a numeric turn index. Ensure `STATE.lastMove.by` uses the same
     `'p1'` / `'p2'` IDs.
   - `resetGame()` resets match state (`winner`, `result` to `null`,
     `turn` to `'p1'` for turn-based games, `activePointers`,
     `bestAtRunStart`, `newBest`, `matchTimeLeft` to `endRule.value`
     when `time-limit`, and run-level progression), and NEVER changes
     `STATE.gameMode`—callers set `STATE.gameMode` explicitly. Never
     reset `STATE.playerCount`, `sessionBest`, `STATE.muted`,
     `STATE.pvpStats`, or `1P` turn-based `STATE.streak`.
3. ENTITIES:
   - Keep `players` and `opponent` inside `ENTITIES` as named in Step 1
     (never duplicate them into `STATE`).
   - Expand `ENTITIES.players` to `[p1, p2]` with explicit IDs
     `players[0].id = 'p1'` and `players[1].id = 'p2'`. Isolate all
     per-player physics, score, lives, input buffers, alive/eliminated
     flags, per-player `combo`/`comboTimer` (if Step 3 progression
     exists), and optional per-player `rngSeed` (only if a `2P`
     real-time mode cannot share one obstacle/spawn stream) inside each
     `players[i]` object.
   - In `1P` mode (`STATE.playerCount === 1`), `players[1]` is strictly
     inactive: never updated, drawn, or collided; any bot plays via
     `opponent` identically to Step 3.
   - In `2P` mode (`STATE.playerCount === 2`), ignore/disable
     `opponent` AI logic.
   - Reset both player objects cleanly inside `resetGame()` (seeding
     any per-player `rngSeed` identically from `STATE.rngSeed`).
4. INPUT:
   - Enforce this exact `pointerdown` hit-test order in logical coords
     `(clientX - rect.left) * W / rect.width`, `(clientY - rect.top) *
     H / rect.height`:
     1. `CONFIG.audio.muteRect` — active in EVERY `gameMode`, bypasses
        the 500 ms lockout, toggles `STATE.muted`, saves, unlocks audio
        when unmuting, and consumes the event (never resumes a paused
        game).
     2. `Pause` — tapping `Pause rect` while `PLAYING` calls the
        existing pause function, and tapping `Pause rect` OR anywhere
        on the canvas while `PAUSED` calls the existing resume function
        (keeping Step 1's `lastTime` reset); consumes the event and
        never moves a player.
     3. `CONFIG.multiplayer.modeRects.p1` / `p2` — active on `START`,
        and on `GAME_OVER` once `now - STATE.gameOverAt >= 500`; sets
        `STATE.playerCount` and calls `resetGame()`. On `START`,
        explicitly keep `STATE.gameMode = 'START'` (never starts the
        match); on `GAME_OVER`, explicitly set `STATE.gameMode =
        'PLAYING'`. Consumes the event.
     4. Start/Restart tap — on `START`, or on `GAME_OVER` after 500 ms
        lockout; calls `resetGame()`, explicitly sets `STATE.gameMode =
        'PLAYING'`, and consumes the event.
     5. `2P` / `1P` gameplay touch zones — ONLY when `STATE.gameMode ===
        'PLAYING'`. In 2P play, map each pointer to a player by where it
        first touched, following the `Touch layout` (halves, or
        `arenas[i]`), and store it in
        `STATE.activePointers[pointerId] = 'p1' | 'p2'` until release.
        For `Shared board taps`, route the tap to the player matching
        `STATE.turn`.
   - Call `canvas.setPointerCapture(e.pointerId)` inside `try/catch` on
     `pointerdown` when capturing active gameplay pointers so
     `lostpointercapture` fires reliably. Clean up `STATE.activePointers`
     on `pointerup`, `pointercancel`, and `lostpointercapture`.
   - One handler per key: reuse the existing handlers for `KeyP`,
     `KeyM`, `Enter`, and `Space` and point them at
     `CONFIG.controls.pause` / `mute` / `start` (using the existing
     pause and resume functions for `KeyP`). Never add a second
     listener for the same key.
   - Use `e.code` for player bindings; skip player keyboard listeners
     if INPUT sets controls to `"n/a (click/tap)"`. Call
     `e.preventDefault()` on Arrow keys and `Space`, and ignore
     `e.repeat` for `KeyP`, `KeyM`, `Enter`, `Space`, and discrete
     jump/turn actions. On keyboard `Enter`/`Space` start or restart
     (after 500 ms lockout on `GAME_OVER`), call `resetGame()` and
     explicitly set `STATE.gameMode = 'PLAYING'`.
   - On `window` blur, `visibilitychange` (hidden), or `PAUSED`, clear
     `keysDown`, input queues, and `STATE.activePointers`.
5. PHYSICS & COLLISION & UPDATE:
   - In `1P` mode (`STATE.playerCount === 1`), preserve Step 3 solo
     playfield bounds, physics, spawns, scoring, `STATE.rngSeed` stream,
     `streak`, `newBest`, and `saveScore(...)` behavior identically
     (`players[1]` untouched; do NOT clip `1P` to `arenas[0]`).
   - In `2P` mode (`STATE.playerCount === 2`):
     - Real-time formats: per-player bounds, spawns, and collisions use
       `CONFIG.multiplayer.arenas[i]` (for shared-arena formats, use
       `arenas[0]` for both players). Entities that belong to an arena
       (balls, bricks, obstacles) are kept per arena, indexed like
       `arenas[i]`; only mirrored spawn streams may share a list. Step
       both players symmetrically in the same clamped `dt` tick using
       the same seeded stream (either one shared obstacle/spawn list,
       or one small PRNG helper in `UPDATE` reading each
       `players[i].rngSeed` seeded identically from `STATE.rngSeed`).
     - Turn-based formats: route active human input to the player
       matching `STATE.turn` (`'p1'` or `'p2'`), reject out-of-turn
       inputs, keep move validation and `STATE.lastMove.by` using
       `'p1'`/`'p2'`.
     - Step 3 progression compatibility: if progression exists, share
       ONE `STATE.speedMult` / `STATE.level` curve across both players
       for fairness; track `combo` / `comboTimer` per `players[i]`;
       disable `STATE.streak` in `2P` (never increment or reset it).
     - `time-limit` countdown: when `endRule.type === 'time-limit'`,
       decrement `STATE.matchTimeLeft` using clamped `dt` inside
       `UPDATE` (never wall-clock time) so pause and tab-hide freeze
       it; clamp at `0` before resolving end state.
     - End trigger & ties: the end rule decides when the match ends;
       evaluate `CONFIG.multiplayer.endRule` (`last-standing`,
       `first-to-clear`, `time-limit`, `target-score`, or `turn-based`)
       for BOTH players in the same tick before entering `GAME_OVER`.
       Never award a same-frame tie to P1 because `players[0]` updates
       first; equal scores (at `time-limit` or simultaneous
       `target-score`) or simultaneous KO/clear MUST set `STATE.winner =
       'draw'`.
     - Also set `STATE.result` in `2P`: `'DRAW'` when `STATE.winner ===
       'draw'`, otherwise `'WIN'`, so existing Step 1/2 overlay styling
       and flow keep working.
     - Gate the entire Step 3 `GAME_OVER` block (`newBest`, `sessionBest`
       update, `saveScore(...)`, and `WIN`-only `lowerIsBetter` guard)
       strictly on `STATE.playerCount === 1`.
     - At `GAME_OVER` in `2P` mode: exactly once, on entering
       `GAME_OVER`, increment `STATE.pvpStats` (`p1Wins`, `p2Wins`, or
       `draws`), call `savePvpStats(STATE.pvpStats)`, and trigger
       `playSound('win')` when `STATE.winner` is `'p1'` or `'p2'`, or
       deliberately `playSound('lose')` on `'draw'` (no new `'draw'`
       audio event). Preserve the 500 ms `gameOverAt` lockout.
6. RENDER & UI:
   - Preserve Step 2 `CONFIG.theme`, offscreen `bg` caching, `vfx`
     isolation (total particles <= 150 across both players combined),
     and `prefers-reduced-motion`. Clip each player's playfield draw
     pass to `CONFIG.multiplayer.arenas[i]` in `2P` split-screen or
     dual-lane formats. Allow Step 2 `vfx` code to read scores/events
     from BOTH `players[0]` and `players[1]` when `STATE.playerCount ===
     2` (and `players[0]` only in `1P`).
   - Distinguish P1 and P2 by label/shape AND color (never color alone,
     e.g. `P1` badge/stripe vs `P2` badge/diamond).
   - `START` overlay: render `1P` / `2P` selector pills
     (`CONFIG.multiplayer.modeRects`), side-by-side P1 & P2 control
     legends (keyboard or tap + touch zone cue), and Start cue.
   - `PLAYING` HUD: in `1P` mode show the Step 3 solo HUD; in `2P` mode
     show P1 & P2 stats/lives (and `matchTimeLeft` if `time-limit`)
     cleanly on each side without overlapping Pause or Mute.
   - `GAME_OVER` overlay: in `1P` mode keep Step 3's overlay plus the
     `1P` / `2P` pills; in `2P` mode show `P1 WINS`, `P2 WINS`, or
     `DRAW`, both final scores, cumulative `P1 X - Y P2` (plus draws
     when `> 0`), the `1P` / `2P` pills (selectable after 500 ms
     lockout), and Rematch cue (`Enter` / `Space` / tap).
7. AUDIO: keep Step 3 `ensureAudio()`, `playSound(name)`, master
   `GainNode`, `cooldownMs`, shared noise buffer, unlock listeners with
   shared `{ capture: true }` cleanup, single `visibilitychange`
   listener, `0.0001` gain floor, and zero `setTimeout`/`setInterval`.
   Optional: add an optional `playerId` parameter to `playSound(name,
   playerId)` for a subtle pitch offset on `'p2'` while keeping every
   sound routed through the master `GainNode`, `<= 0.45 s`, and
   throttled by `CONFIG.audio.cooldownMs`.
8. STORAGE: keep hoisted `saveScore`, `loadScore`, `saveMuted`, and
   `loadMuted` intact; add hoisted `loadPvpStats()` and
   `savePvpStats(stats)` using `CONFIG.storage.pvpKey` with `try/catch`
   guards and strict validation (`p1Wins`, `p2Wins`, `draws` must be
   non-negative integers, else `{ p1Wins: 0, p2Wins: 0, draws: 0 }`).
9. GAME SPEC comment: add one line naming Step 4 format, `endRule`,
   `arenas`, `1P`/`2P` controls, and `CONFIG.storage.pvpKey`.

# WHAT YOU MUST NOT CHANGE
Don't rename or remove existing functions or variables (add new ones
only), and keep `players` and `opponent` named exactly as in Step 1.
All 11 section banners and their exact order, `NETWORK` (keep
`function sendState() {}` and `function onRemoteState(d) {}` empty—a
short comment describing the serializable match snapshot shape is
allowed), scaling math (`Math.min(innerWidth / W, innerHeight / H)`
with DPR backing store), `touch-action: none; user-select: none;`,
Pause button rect, Mute button rect, `window.blur` / tab-hidden
auto-pause flow, 500 ms `gameOverAt` lockout, Step 2 `CONFIG.theme`
palette, offscreen `bg` caching, `vfx` isolation,
`prefers-reduced-motion`, and single `requestAnimationFrame` loop
(`dt = Math.min(dt, 0.05)`).

# NOT NOW (Online Multiplayer)
No WebSockets, no WebRTC, no signaling servers, no room codes, no
polling, no external backend or third-party SDKs, and no lobby UI. Keep
`sendState()` and `onRemoteState(d)` empty.

# GUARDRAILS
- `1P` regression parity: with `STATE.playerCount === 1` and the same
  `STATE.rngSeed`, the game MUST play identically to the Step 3 file.
- ONE self-contained .html file: zero external audio, images, fonts, or
  libraries.
- Zero console errors even when audio is blocked or `localStorage`
  throws.
- Deterministic fairness in `2P`: identical arena sizes, speeds, and
  `STATE.rngSeed` sequence for both players; `Math.random()` allowed
  ONLY in `AUDIO` noise buffer and `vfx` visuals.
- Simultaneous multi-touch works cleanly on mobile/tablet via
  `pointerId` + `setPointerCapture`; releasing or canceling one finger
  never drops the other player's input.
- Simultaneous keyboard test: both players hold opposing keys at once
  with zero dropped inputs (`WASD` + Arrows recommended to minimize
  ghosting).
- Keep 60 FPS: no duplicate `requestAnimationFrame` loops or leftover
  timers; speed and responsiveness stay identical across 10 restarts;
  total particles <= 150.
- No placeholders, truncated code, or // TODO, except the empty hooks in
  NETWORK.