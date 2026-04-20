/**
 * stateManager.js  — core/stateManager.js
 * Single source of truth for all OakQuest runtime state.
 * DATA ONLY — no logic, no rendering constants.
 *
 * STABILIZATION CHANGES:
 *  - Removed: TS, ACW, ACH, CS, CCW, CCH, SW, SH, BW, BH
 *    (rendering constants belong in gameEngine.js, not here)
 *  - Removed: currentScreen export (screenManager.js owns screen state)
 */

// ─── Adventure game state ────────────────────────────────────────────────────
export var G = {
  // Player progress (persisted to localStorage)
  xp:   0,
  gold: 0,
  done: {},        // { [worldIdx]: { [levelIdx]: true } }

  // Navigation
  wi: 0,           // world index (0-based)
  li: 0,           // level index (0-based)

  // Language
  lang: 'java',

  // Hero identity (set during character creation)
  heroName:      'Hero',
  heroClass:     'knight',
  heroSkin:      '#fdbcb4',
  heroHairCol:   '#1a0800',
  heroHairStyle: 0,
  heroColor:     '#a855f7',

  // World entities
  npcs:      {},
  obstacles: {},
  fireflies: [],
  birds:     [],
  birdT:     0,

  // Execution flags
  paused:   false,
  running:  false,
  stopFlag: false,

  // Level entities
  map:       [],
  objs:      {},
  enemies:   [],
  particles: [],

  // Hero position
  heroTX: 0,
  heroTY: 0,
  heroPX: 0,
  heroPY: 0,

  // Hero animation
  heroDir:   'right',
  heroState: 'idle',
  heroAnim:  0,

  // Hero stats
  hp:    3,
  maxHP: 3,
  coins: 0,
  keys:  0,

  // Completion flags
  goalReached: false,
  hasSaid:     false,

  // Camera
  camX: 0,
  camY: 0,

  // Animation
  atkAnim: { on: false, t: 0 },
  hurtT:   0,

  // Screen flash
  sf: { r: 0, g: 0, b: 0, a: 0 },

  // Time
  time: 0,
};

// ─── Chess state ─────────────────────────────────────────────────────────────
export var CH = {
  board:      null,
  pieces:     {},
  turn:       'white',
  moveNumber: 1,
  lastMove:   null,
  history:    [],
  capturedW:  [],
  capturedB:  [],
};

// ─── Coding Catcher state ────────────────────────────────────────────────────
export var CC = {
  running:   false,
  paused:    false,
  lang:      'c',
  lvIdx:     0,
  lives:     3,
  score:     0,
  hintsLeft: 2,
  nextIdx:   0,
  caught:    [],
  blocks:    [],
  sliderX:   0,
  keys:      { l: false, r: false },
  lastSpawn: 0,
  flashColor:'',
  flashAlpha: 0,
  particles: [],
  hintTimer: 0,
  combo:     0,
  matCols:   [],
};

// ─── Avatar preview state ────────────────────────────────────────────────────
export var AVC = {
  skin: '#fdbcb4',
  hair: '#1a0800',
  hs:   0,
  cls:  'knight',
};

// ─── Persistence ─────────────────────────────────────────────────────────────
const SAVE_KEY = 'oq7';

export function saveP() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      xp:   G.xp,
      gold: G.gold,
      done: G.done,
    }));
  } catch (e) {}
}

export function loadP() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    G.xp   = d.xp   || 0;
    G.gold = d.gold  || 0;
    G.done = d.done  || {};
  } catch (e) {}
}
