/**
 * JavaEngine.js  — languages/java/JavaEngine.js
 * Java-style gameplay logic for OakQuest Adventure.
 *
 * STABILIZATION CHANGES:
 *  - FIXED: import WORLDS from './Levels.json' (was a global variable — fatal crash)
 *  - FIXED: import { parse } from '../../editor/CodeRunner.js' (static import, not require())
 *  - FIXED: import paths all use correct relative paths (../../core/...)
 *  - FIXED: removed duplicate NPC proximity loop (monolith bug)
 *  - FIXED: emitDialogue reads ln.text || ln.txt (handles both field names)
 *  - FIXED: initLevel reads ld.dialogue.before || ld.storyBefore (both JSON formats)
 *  - REMOVED: all document.getElementById / DOM writes
 *  - All UI side-effects emitted via eventBus
 */

import { G, saveP }       from '../../core/stateManager.js';
import { emit, EVENTS }   from '../../core/eventBus.js';
import {
  spawnAdvParts,
  spawnAdvTxt,
  advCell,
  advIsWalkable,
  TS,
}                          from '../../core/gameEngine.js';
import { parse }           from '../../editor/CodeRunner.js';
import WORLDS              from './Levels.json';

// ─── Constants ────────────────────────────────────────────────────────────────
const MOVE_MS = 270;
const ATK_MS  = 320;

// ─── Utilities ────────────────────────────────────────────────────────────────

const advSleep = ms => new Promise(r => setTimeout(r, ms));

export function dirDelta(d) {
  return { right: [0, 1], left: [0, -1], up: [-1, 0], down: [1, 0] }[d] || [0, 1];
}

function advAnimProp(ms, fn) {
  return new Promise(res => {
    const s = performance.now();
    function fr(now) {
      const t = Math.min((now - s) / ms, 1);
      const e = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      fn(e);
      if (t < 1) requestAnimationFrame(fr); else res();
    }
    requestAnimationFrame(fr);
  });
}

function log(message, type) {
  emit(EVENTS.CODE_LOG, { message, type: type || 'co' });
}

function emitStats() {
  emit(EVENTS.STATS_UPDATED, {
    hp: G.hp, maxHp: G.maxHP, coins: G.coins,
    keys: G.keys, xp: G.xp, gold: G.gold,
  });
}

function emitDialogue(lines, cb) {
  if (lines && lines.length) {
    lines.forEach(ln => {
      const msg = ln && (ln.text || ln.txt);   // accept both field names
      if (msg) log((ln.who ? ln.who + ': ' : '') + msg, 'cs');
    });
  }
  emit(EVENTS.DIALOGUE, { lines: lines || [] });
  if (cb) setTimeout(cb, 400);
}

// ─── Data accessors ───────────────────────────────────────────────────────────

export function wdData() { return WORLDS.worlds[G.wi]; }
export function ldData() { return WORLDS.worlds[G.wi].levels[G.li]; }

function advFloor() {
  const theme = WORLDS.worlds[G.wi].theme;
  return theme === 'forest' ? '.' : theme === 'desert' ? 'S' : 'f';
}

// ─── Map movement check ───────────────────────────────────────────────────────

export function canAdvMove(r, c) {
  if (r < 0 || c < 0 || r >= G.map.length || c >= (G.map[r] || '').length) return false;
  const ch = advCell(r, c);
  if (!advIsWalkable(ch)) return false;
  const obj = G.objs[r + ',' + c];
  if (obj && obj.alive && obj.type === 'D' && G.keys === 0) return false;
  if (G.enemies.some(e => e.alive && e.row === r && e.col === c)) return false;
  const obs = G.obstacles[r + ',' + c];
  if (obs && obs.alive) return false;
  return true;
}

// ─── Level init ───────────────────────────────────────────────────────────────

export function initLevel(cw, ch) {
  stopOQ();

  const ld = ldData();
  const wd = wdData();

  G.paused = false; G.running = false; G.stopFlag = false;
  G.map         = (ld.map || []).map(r => r);
  G.objs        = {};
  G.enemies     = [];
  G.obstacles   = {};
  G.particles   = [];
  G.heroTX = 0; G.heroTY = 0; G.heroPX = 0; G.heroPY = 0;
  G.heroDir = 'right'; G.heroState = 'idle'; G.heroAnim = 0;
  G.hp = 3; G.coins = 0; G.keys = 0;
  G.goalReached = false; G.hasSaid = false;
  G.atkAnim = { on: false, t: 0 }; G.hurtT = 0;
  G.sf = { r: 0, g: 0, b: 0, a: 0 };
  G.npcs = {};

  if (G.wi === 0 && !G.fireflies.length) {
    G.fireflies = [];
    for (let fi = 0; fi < 22; fi++) {
      G.fireflies.push({
        wx: Math.random() * 2200 - 100, wy: Math.random() * 540 - 60,
        vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 10,
        ph: Math.random() * Math.PI * 2, sz: 1.4 + Math.random() * 2.2,
      });
    }
    G.birds = []; G.birdT = 0;
  }

  const fc = advFloor();
  G.map.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const chr = row[c];
      if (chr === 'H') {
        G.heroTX = c; G.heroTY = r;
        G.heroPX = c * TS; G.heroPY = r * TS;
        G.map[r] = G.map[r].substring(0, c) + fc + G.map[r].substring(c + 1);
      } else if (chr === 'E' || chr === 'O') {
        G.enemies.push({
          id: G.enemies.length, row: r, col: c, px: c * TS, py: r * TS,
          hp: chr === 'O' ? 4 : 2, maxHP: chr === 'O' ? 4 : 2,
          alive: true, hurtT: 0, dieT: 0,
        });
        G.map[r] = G.map[r].substring(0, c) + fc + G.map[r].substring(c + 1);
      } else if (chr === 'N') {
        // Accept both levels.json format (dialogue.before) and old format (storyBefore)
        const dlgBefore = (ld.dialogue && ld.dialogue.before) || ld.storyBefore || [];
        const dlgWin    = (ld.dialogue && ld.dialogue.win)    || ld.storyWin    || [];
        G.npcs[r + ',' + c] = {
          name: 'Ribbit', alive: true, row: r, col: c, talked: false,
          face: dlgBefore[0] ? dlgBefore[0].face : '🐸',
          greet: dlgBefore, win: dlgWin,
        };
        G.map[r] = G.map[r].substring(0, c) + 'p' + G.map[r].substring(c + 1);
      } else if ('CKTDX'.indexOf(chr) >= 0) {
        G.objs[r + ',' + c] = { type: chr, alive: true, row: r, col: c };
        G.map[r] = G.map[r].substring(0, c) + fc + G.map[r].substring(c + 1);
      } else if (chr === 'M') {
        // Obstacle (slime) — can be destroyed by attack
        G.obstacles[r + ',' + c] = { type: 'slime', alive: true, row: r, col: c };
        G.map[r] = G.map[r].substring(0, c) + fc + G.map[r].substring(c + 1);
      }
    }
  });

  const cw_ = cw || 800, ch_ = ch || 500;
  G.camX = Math.max(0, G.heroTX * TS - cw_ / 2 + TS / 2);
  G.camY = Math.max(0, G.heroTY * TS - ch_ / 2 + TS / 2);

  emit(EVENTS.LEVEL_STARTED, { wi: G.wi, li: G.li, levelData: ld, worldData: wd });
  emitStats();

  const dlgBefore = (ld.dialogue && ld.dialogue.before) || ld.storyBefore || [];
  if (dlgBefore.length && !(G.done[G.wi] && G.done[G.wi][G.li])) {
    setTimeout(() => emitDialogue(dlgBefore, null), 350);
  }
}

// ─── Win check ────────────────────────────────────────────────────────────────

function checkAdvWin() {
  const ld = ldData();
  const wc = ld.winCondition || {};
  let passed = G.goalReached;
  if (wc.requiresSay)   passed = passed && G.hasSaid;
  if (wc.coinsRequired) passed = passed && G.coins >= wc.coinsRequired;

  if (!passed) { log('Objective not fully met!', 'ce'); return; }

  function doWin() {
    setTimeout(() => {
      const wi = G.wi, li = G.li, wd = wdData();
      if (!G.done[wi]) G.done[wi] = {};
      if (!G.done[wi][li]) {
        G.done[wi][li] = true;
        G.xp   += ld.xp   || (ld.rewards && ld.rewards.xp)   || 0;
        G.gold += ld.gold  || (ld.rewards && ld.rewards.gold) || 0;
      }
      saveP(); emitStats();
      emit(EVENTS.LEVEL_WIN, {
        xp:          ld.xp   || (ld.rewards && ld.rewards.xp)   || 0,
        gold:        ld.gold  || (ld.rewards && ld.rewards.gold) || 0,
        isLastLevel: li >= wd.levels.length - 1,
        title:       ld.title,
      });
    }, 600);
  }

  const winLines = (ld.dialogue && ld.dialogue.win) || ld.storyWin || [];
  if (winLines.length && !(G.done[G.wi] && G.done[G.wi][G.li])) {
    emitDialogue(winLines, doWin);
  } else {
    doWin();
  }
}

// ─── Hero hurt ────────────────────────────────────────────────────────────────

async function heroHurt(amount, msg) {
  G.hp = Math.max(0, G.hp - (amount || 1));
  G.hurtT = 0.4; G.sf = { r: 255, g: 0, b: 0, a: 0.6 };
  emitStats(); log('💔 ' + (msg || 'Ouch!'), 'ce');
  await advSleep(400);
  if (G.hp <= 0) {
    log('💀 Your hero has fallen!', 'ce');
    G.stopFlag = true;
    emit(EVENTS.HERO_DIED, { message: msg || 'Fix your code and try again!' });
  }
}

// ─── Tile arrival ─────────────────────────────────────────────────────────────

async function advOnTile(r, c) {
  const ch = advCell(r, c);

  // NPC proximity (single loop — monolith duplicate removed)
  [[0,0],[0,1],[0,-1],[1,0],[-1,0]].forEach(([dr, dc]) => {
    const nk = (r+dr)+','+(c+dc), npc = G.npcs[nk];
    if (npc && npc.alive && !npc.talked && npc.greet && npc.greet.length) {
      npc.talked = true;
      emitDialogue(npc.greet, null);
    }
  });

  if (ch === 'L' || ch === 'X') {
    log(ch === 'L' ? '🔥 Lava!' : '⚡ Spike trap!', 'ce');
    G.sf = { r: 255, g: 40, b: 40, a: 1 };
    await heroHurt(999, 'Watch where you step!');
    return;
  }

  const obj = G.objs[r + ',' + c];
  if (obj && obj.alive) {
    if (obj.type === 'T') {
      G.goalReached = true;
      spawnAdvParts(c*TS+TS/2, r*TS+TS/2, 'get', 12);
      spawnAdvTxt(c*TS+TS/2, r*TS, 'VICTORY! ⭐', '#f5c518');
      log('💎 Treasure!', 'co');
      G.sf = { r: 245, g: 197, b: 24, a: 0.5 };
      checkAdvWin();
    } else if (obj.type === 'D') {
      if (G.keys > 0) {
        G.keys--; obj.alive = false;
        log('🔓 Door unlocked!', 'co'); emitStats();
      } else {
        log('🔒 Need a key!', 'ce');
      }
    }
  }
}

// ─── Movement ─────────────────────────────────────────────────────────────────

async function heroMove(dr, dc, dirName) {
  if (G.stopFlag) return;
  const nr = G.heroTY + dr, nc = G.heroTX + dc;
  G.heroDir = dirName; G.heroState = 'walk';
  if (!canAdvMove(nr, nc)) { await advBump(dr, dc); G.heroState = 'idle'; return; }
  const sPX = G.heroPX, sPY = G.heroPY;
  await advAnimProp(MOVE_MS, e => {
    G.heroPX = sPX + dc * TS * e;
    G.heroPY = sPY + dr * TS * e;
  });
  G.heroTX = nc; G.heroTY = nr;
  G.heroPX = nc * TS; G.heroPY = nr * TS;
  G.heroState = 'idle';
  await advOnTile(nr, nc);
}

async function advBump(dr, dc) {
  const sPX = G.heroPX, sPY = G.heroPY;
  await advAnimProp(130, e => {
    const p = Math.sin(e * Math.PI);
    G.heroPX = sPX + dc * 12 * p;
    G.heroPY = sPY + dr * 12 * p;
  });
  G.heroPX = sPX; G.heroPY = sPY;
}

// ─── Attack ───────────────────────────────────────────────────────────────────

async function heroAtk(dir) {
  if (G.stopFlag) return;
  const [dr, dc] = dirDelta(dir || G.heroDir);
  G.heroState = 'attack';
  const cls = G.heroClass || 'knight';

  // ── ORC: adjacent only, instant slam, big impact ──────────────────────────
  if (cls === 'orc') {
    G.atkAnim = { on: true, t: 0, type: 'slam' };
    const tr = G.heroTY + dr, tc = G.heroTX + dc;
    const obsKey = tr + ',' + tc;
    const obs = G.obstacles && G.obstacles[obsKey];
    const enemy = G.enemies.find(e => e.alive && e.row === tr && e.col === tc);

    // Screen shake flash for slam feel
    G.sf = { r: 180, g: 80, b: 20, a: 0.35 };

    if (obs && obs.alive) {
      obs.alive = false;
      spawnAdvParts(tc * TS + TS / 2, tr * TS + TS / 2, 'hit', 14);
      spawnAdvTxt(tc * TS + TS / 2, tr * TS, '💥 CRUSHED!', '#f97316');
      log('💥 Orc SLAMS the obstacle to dust!', 'co');
    } else if (enemy) {
      // Orc one-shots anything adjacent
      enemy.hp = 0; enemy.alive = false; enemy.hurtT = 0.3;
      spawnAdvParts(tc * TS + TS / 2, tr * TS + TS / 2, 'hit', 12);
      spawnAdvTxt(tc * TS + TS / 2, tr * TS, '💥 OBLITERATED!', '#ef4444');
      log('💥 Orc SMASHES the enemy!', 'co');
    } else {
      spawnAdvParts(tc * TS + TS / 2, tr * TS + TS / 2, 'hit', 5);
      spawnAdvTxt(tc * TS + TS / 2, tr * TS, 'WHOOSH!', '#f97316');
      log('💥 Ground-shaking slam... misses!', 'co');
    }
    await advSleep(ATK_MS + 80);
    G.heroState = 'idle'; G.atkAnim = { on: false, t: 0 };
    return;
  }

  // ── ROGUE: dual slash — 2 quick purple hits across 1–2 tiles ─────────────
  if (cls === 'rogue') {
    G.atkAnim = { on: true, t: 0, type: 'slash_left' };
    let hit = false;

    for (let slash = 0; slash < 2; slash++) {
      if (G.stopFlag) break;
      // Second slash: can reach tile 2
      for (let step = 1; step <= (slash === 1 ? 2 : 1); step++) {
        const tr = G.heroTY + dr * step, tc = G.heroTX + dc * step;

        // Spawn quick purple spark
        spawnAdvParts(tc * TS + TS / 2, tr * TS + TS / 2, 'magic', 4);

        const obsKey = tr + ',' + tc;
        const obs = G.obstacles && G.obstacles[obsKey];
        const enemy = G.enemies.find(e => e.alive && e.row === tr && e.col === tc);

        if (obs && obs.alive) {
          obs.alive = false;
          spawnAdvParts(tc * TS + TS / 2, tr * TS + TS / 2, 'hit', 7);
          spawnAdvTxt(tc * TS + TS / 2, tr * TS, `${slash === 0 ? '✦ SLASH!' : '✦✦ SLICE!'}`, '#c084fc');
          log(`✦ Rogue ${slash === 0 ? 'slashes' : 'slices'} through the obstacle!`, 'co');
          hit = true; break;
        }
        if (enemy) {
          enemy.hp--; enemy.hurtT = 0.3;
          if (enemy.hp <= 0) {
            enemy.alive = false;
            spawnAdvParts(tc * TS + TS / 2, tr * TS + TS / 2, 'hit', 8);
            spawnAdvTxt(tc * TS + TS / 2, tr * TS, '✦✦ ELIMINATED!', '#c084fc');
            log('✦ Rogue eliminates the enemy!', 'co');
          } else {
            spawnAdvTxt(tc * TS + TS / 2, tr * TS, `✦ HIT! (${enemy.hp}HP)`, '#c084fc');
            log(`✦ Rogue strikes! ${enemy.hp} HP left`, 'co');
          }
          hit = true; break;
        }
      }

      // Switch to second slash animation after short delay
      G.atkAnim = { on: true, t: 0, type: slash === 0 ? 'slash_right' : 'slash_left' };
      await advSleep(105);  // ~100ms gap between slashes
    }

    if (!hit) log('✦ Rogue dual-slashes... nothing there!', 'co');
    await advSleep(ATK_MS - 105);
    G.heroState = 'idle'; G.atkAnim = { on: false, t: 0 };
    return;
  }

  // ── KNIGHT / RANGER / MAGE: existing range logic ──────────────────────────
  G.atkAnim = { on: true, t: 0 };
  const range = cls === 'knight' ? 1 : 3;
  let hit = false;

  for (let step = 1; step <= range && !G.stopFlag; step++) {
    const tr = G.heroTY + dr * step;
    const tc = G.heroTX + dc * step;

    if (cls === 'mage' && step > 1) {
      spawnAdvParts(tc * TS + TS / 2, tr * TS + TS / 2, 'magic', 3);
    }

    const obsKey = tr + ',' + tc;
    const obs = G.obstacles && G.obstacles[obsKey];
    if (obs && obs.alive) {
      obs.alive = false;
      spawnAdvParts(tc * TS + TS / 2, tr * TS + TS / 2, 'hit', 8);
      spawnAdvTxt(tc * TS + TS / 2, tr * TS,
        cls === 'mage' ? '✨ BLASTED!' : cls === 'ranger' ? '🏹 PINNED!' : 'SMASHED!',
        cls === 'mage' ? '#a855f7' : '#f5c518');
      log(cls === 'mage' ? '✨ Obstacle blasted!' : cls === 'ranger' ? '🏹 Obstacle pinned!' : '⚔ Obstacle destroyed!', 'co');
      hit = true; break;
    }

    const enemy = G.enemies.find(e => e.alive && e.row === tr && e.col === tc);
    if (enemy) {
      enemy.hp--; enemy.hurtT = 0.3;
      spawnAdvParts(tc * TS + TS / 2, tr * TS + TS / 2, 'hit', 6);
      if (enemy.hp <= 0) {
        enemy.alive = false;
        spawnAdvTxt(tc * TS + TS / 2, tr * TS, 'DEFEATED!', '#ef4444');
        log('⚔ Enemy defeated!', 'co');
      } else {
        log(`⚔ Hit! ${enemy.hp} HP remaining`, 'co');
      }
      hit = true; break;
    }

    if (step < range) {
      const ch = advCell(tr, tc);
      if (!advIsWalkable(ch)) break;
    }
  }

  if (!hit) {
    log(cls === 'mage' ? '✨ Spell fizzles…' : cls === 'ranger' ? '🏹 Arrow flies wide…' : '⚔ Swing!', 'co');
  }

  await advSleep(ATK_MS);
  G.heroState = 'idle'; G.atkAnim = { on: false, t: 0 };
}

// ─── Condition evaluator ──────────────────────────────────────────────────────

function evalCond(cond) {
  if (!cond) return false;
  if (cond.type === 'NOT') return !evalCond(cond.condition);
  const [dr, dc] = dirDelta(cond.dir || 'right');
  switch (cond.type) {
    case 'CAN_MOVE':    return canAdvMove(G.heroTY + dr, G.heroTX + dc);
    case 'ENEMY_AHEAD': {
      const tr = G.heroTY + dr, tc = G.heroTX + dc;
      return G.enemies.some(e => e.alive && e.row === tr && e.col === tc);
    }
    case 'IS_DANGEROUS': {
      const ch = advCell(G.heroTY + dr, G.heroTX + dc);
      return ch === 'L' || ch === 'X';
    }
    case 'ON_ITEM': {
      const obj = G.objs[G.heroTY + ',' + G.heroTX];
      if (!obj || !obj.alive) return false;
      if (!cond.item) return true;
      return (cond.item === 'coin' && obj.type === 'C') ||
             (cond.item === 'key'  && obj.type === 'K');
    }
    case 'HAS_KEY': return G.keys > 0;
    default:        return false;
  }
}

// ─── Action executor ──────────────────────────────────────────────────────────

async function execActions(actions) {
  for (const action of actions) {
    if (G.stopFlag) break;
    switch (action.type) {
      case 'MOVE_RIGHT': await heroMove( 0,  1, 'right'); break;
      case 'MOVE_LEFT':  await heroMove( 0, -1, 'left');  break;
      case 'MOVE_UP':    await heroMove(-1,  0, 'up');    break;
      case 'MOVE_DOWN':  await heroMove( 1,  0, 'down');  break;
      case 'ATTACK':     await heroAtk(action.dir);       break;
      case 'COLLECT': {
        const obj = G.objs[G.heroTY + ',' + G.heroTX];
        if (obj && obj.alive) {
          obj.alive = false;
          if (obj.type === 'C')      { G.coins++; log('🪙 Coin!', 'co'); }
          else if (obj.type === 'K') { G.keys++;  log('🗝 Key!',  'co'); }
          emitStats();
          spawnAdvParts(G.heroTX*TS+TS/2, G.heroTY*TS+TS/2, 'get', 5);
        } else { log('Nothing here.', 'cw'); }
        break;
      }
      case 'SAY':
        log(`💬 "${action.value || ''}"`, 'cs');
        G.hasSaid = true;
        break;
      case 'FOR': {
        const { from, comparator, to, body } = action;
        const test = i =>
          comparator === '<'  ? i < to  : comparator === '<=' ? i <= to :
          comparator === '>'  ? i > to  : comparator === '>=' ? i >= to : false;
        let i = from;
        while (test(i) && !G.stopFlag) { await execActions(body); i++; }
        break;
      }
      case 'WHILE': {
        let guard = 0;
        while (!G.stopFlag && guard++ < 500 && evalCond(action.condition)) {
          await execActions(action.body);
        }
        break;
      }
      case 'IF':
        if (evalCond(action.condition)) await execActions(action.body);
        else if (action.elseBody && action.elseBody.length) await execActions(action.elseBody);
        break;
      default:
        if (action.type && action.type !== 'UNKNOWN_STMT') log('Unknown: ' + action.type, 'cw');
    }
    if (!G.stopFlag) await advSleep(10);
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function runOQ(code) {
  if (G.running) return;
  G.running = true; G.stopFlag = false; G.paused = false;
  emit(EVENTS.CODE_LOG, { message: '', type: '_clear' });
  emit(EVENTS.CODE_RUN, {});
  log('▶ Running...', 'cs');

  let actions = [];
  try { actions = parse(code); }
  catch (e) { log('Parse error: ' + e.message, 'ce'); }

  execActions(actions).then(() => {
    G.running = false; G.stopFlag = false; G.paused = false;
    emit(EVENTS.CODE_STOP, {});
    log('■ Done.', 'cs');
  }).catch(err => {
    G.running = false; G.stopFlag = false;
    emit(EVENTS.CODE_STOP, {});
    log('Error: ' + err.message, 'ce');
  });
}

export function stopOQ() {
  G.stopFlag = true; G.running = false; G.paused = false;
  emit(EVENTS.CODE_STOP, {});
}
