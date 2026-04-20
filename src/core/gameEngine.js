/**
 * gameEngine.js  — core/gameEngine.js
 * Canvas rendering and RAF loop for the adventure game.
 *
 * VISUAL ENHANCEMENTS:
 *  - Rich fantasy tile palette (forest, desert, dungeon themes)
 *  - Better hero rendering (larger, class-specific colours, glow)
 *  - Better enemy goblins (detailed with HP bar)
 *  - Atmospheric objects (treasure glow, key shimmer, door arch)
 *  - Subtle vignette + ambient overlay
 *  - Particle text floats with glow
 *  - All exports and signatures unchanged
 */

import { G } from './stateManager.js';

// ─── Constants ────────────────────────────────────────────────────────────────
export const TS  = 96;
export const CS  = 68;
export const SW  = 170;
export const SH  = 16;
export const BW  = 295;
export const BH  = 48;

// ─── Private canvas state ─────────────────────────────────────────────────────
var _advCtx      = null;
var _advW        = 0;
var _advH        = 0;
var _advActive   = false;
var _advLast     = 0;
var _loopRunning = false;

// ─── Public init API ──────────────────────────────────────────────────────────
export function initAdventureCanvas(canvas) {
  if (!canvas) return;
  _advCtx = canvas.getContext('2d');
  _advW   = canvas.width  || 0;
  _advH   = canvas.height || 0;
}

/**
 * reinitAdventureCanvas — call this when navigating BACK into the game
 * after having left (e.g. world select → game, or character change).
 * Forces the context to be re-read from the live canvas element even
 * if the RAF loop is already running, preventing black screens.
 */
export function reinitAdventureCanvas(canvas) {
  if (!canvas) return;
  // Always grab a fresh context reference — the old one may be stale
  // if the canvas element was re-mounted or its size changed.
  _advCtx = canvas.getContext('2d');
  _advW   = canvas.width  || 0;
  _advH   = canvas.height || 0;
  // Clear any leftover frame so first render isn't composite garbage
  try {
    _advCtx.globalAlpha = 1;
    _advCtx.globalCompositeOperation = 'source-over';
    _advCtx.shadowBlur = 0;
    _advCtx.setTransform(1, 0, 0, 1, 0, 0);
    _advCtx.clearRect(0, 0, _advW, _advH);
  } catch (_) { /* ignore if context not yet ready */ }
  _advLast = 0; // reset dt so first frame doesn't get a huge delta
}

export function setAdvSize(w, h) {
  _advW = w; _advH = h;
  if (_advCtx) { _advCtx.canvas.width = w; _advCtx.canvas.height = h; }
}

export function setAdvActive(bool) { _advActive = bool; }

export function startAdvLoop() {
  if (_loopRunning) return;
  _loopRunning = true;
  requestAnimationFrame(_advTick);
}

// ─── RAF loop ─────────────────────────────────────────────────────────────────
function _advTick(ts) {
  requestAnimationFrame(_advTick);
  if (!_advActive || !_advCtx) return;
  var dt   = Math.min((ts - (_advLast || ts)) / 1000, 0.05);
  _advLast = ts;
  G.time  += dt * 1000;
  _advUpdate(dt);
  _advRender();
}

function _advUpdate(dt) {
  var targetPX = G.heroTX * TS;
  var targetPY = G.heroTY * TS;
  G.heroPX += (targetPX - G.heroPX) * Math.min(1, dt * 12);
  G.heroPY += (targetPY - G.heroPY) * Math.min(1, dt * 12);

  G.camX = G.heroPX - _advW / 2 + TS / 2;
  G.camY = G.heroPY - _advH / 2 + TS / 2;

  var mapW = G.map[0] ? G.map[0].length * TS : _advW;
  var mapH = G.map.length * TS || _advH;
  G.camX = Math.max(0, Math.min(G.camX, mapW - _advW));
  G.camY = Math.max(0, Math.min(G.camY, mapH - _advH));

  G.particles = G.particles.filter(p => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
    return p.life > 0;
  });

  // Animate fireflies
  if (G.fireflies && G.fireflies.length) {
    const worldW = G.map[0] ? G.map[0].length * TS : 1600;
    const worldH = G.map.length * TS || 600;
    G.fireflies.forEach(f => {
      f.ph += dt * (0.4 + f.sz * 0.15);
      f.wx += Math.sin(f.ph * 1.1) * 0.35 + f.vx * dt * 0.4;
      f.wy += Math.cos(f.ph * 0.9) * 0.25 + f.vy * dt * 0.4;
      // Wrap at world boundaries
      if (f.wx < -20)      f.wx = worldW + 10;
      if (f.wx > worldW + 20) f.wx = -10;
      if (f.wy < -20)      f.wy = worldH + 10;
      if (f.wy > worldH + 20) f.wy = -10;
    });
  }

  if (G.sf && G.sf.a > 0) G.sf.a = Math.max(0, G.sf.a - dt * 2.5);
  if (G.hurtT > 0)         G.hurtT = Math.max(0, G.hurtT - dt);
  if (G.heroState !== 'idle') G.heroAnim += dt;
}

function _advRender() {
  if (!_advCtx || !_advW || !_advH) return;
  // Guard: if canvas has been replaced or context was lost, bail cleanly
  if (_advCtx.canvas && (_advCtx.canvas.width === 0 || _advCtx.canvas.height === 0)) return;
  const ctx = _advCtx;

  // SAFETY: always reset canvas state before rendering
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const cx  = Math.round(G.camX);
  const cy  = Math.round(G.camY);
  const t   = G.time * 0.001;

  // Background
  const theme = _worldTheme();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, _advW, _advH);

  _drawParallaxTrees(ctx, cx, cy, t, theme);
  _drawMap(ctx, cx, cy, theme, t);
  _drawSunlight(ctx);
  _drawRiver(ctx, cx, cy, t, theme);
  _drawObjects(ctx, cx, cy, t);
  _drawObstacles(ctx, cx, cy, t);
  _drawNPCs(ctx, cx, cy, t);
  _drawEnemies(ctx, cx, cy, t);
  _drawHero(ctx, cx, cy, t);
  _drawParticles(ctx, cx, cy);
  _drawAmbientParticles(ctx, cx, cy, t);
  _drawFireflies(ctx, cx, cy, t);
  _drawAttackVfx(ctx, cx, cy, t);
  _drawFog(ctx, t);
  _drawVignette(ctx);

  if (G.sf && G.sf.a > 0) {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(${G.sf.r},${G.sf.g},${G.sf.b},${G.sf.a})`;
    ctx.fillRect(0, 0, _advW, _advH);
    ctx.restore();
  }

  // Reset after full frame
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

// ─── World themes ─────────────────────────────────────────────────────────────
function _worldTheme() {
  const themes = [
    // Forest — bright natural daylight greens
    {
      bg:      '#112418',
      ground:  '#2a4e28',
      path:    '#3a3218',
      wall:    '#0a1a0c',
      water:   '#1a3860',
      wallAcc: '#183020',
      treeTop: '#3a8830',
      treeDark:'#2a5c20',
      trunk:   '#6a3a12',
    },
    // Desert — warm sandy daylight
    {
      bg:      '#281e08',
      ground:  '#4a3a18',
      path:    '#3c2e10',
      wall:    '#2a1a06',
      water:   '#1a2e48',
      wallAcc: '#381a08',
      treeTop: '#5a7018',
      treeDark:'#3e5010',
      trunk:   '#7a4e18',
    },
    // Dungeon — slightly brighter stone
    {
      bg:      '#0a0c1a',
      ground:  '#181a2e',
      path:    '#121428',
      wall:    '#080a14',
      water:   '#080e1c',
      wallAcc: '#10123a',
      treeTop: '#283060',
      treeDark:'#1c2248',
      trunk:   '#403860',
    },
  ];
  return themes[G.wi] || themes[0];
}

// ─── Tile palette ─────────────────────────────────────────────────────────────
function _tileColor(ch, theme) {
  switch (ch) {
    case '.': return theme.ground;
    case 'p': return theme.path;
    case 'f': return '#0e0e18';
    case 'S': return '#2a2010';
    case 't': return '#051508';  // tree wall
    case 'R': return '#1a0a04';  // rock wall
    case 'F': return '#050510';  // dungeon wall
    case 'w': return '#06101e';  // water
    case 'L': return '#3a0800';  // lava
    case 'X': return '#120420';  // spike
    case 'D': return '#101028';  // door cell
    default:  return '#050508';
  }
}

// ─── Map rendering ────────────────────────────────────────────────────────────
function _drawMap(ctx, cx, cy, theme, t) {
  if (!G.map || !G.map.length) return;

  const startR = Math.max(0, Math.floor(cy / TS) - 1);
  const endR   = Math.min(G.map.length, startR + Math.ceil(_advH / TS) + 2);

  // Two passes: ground first, then raised objects (trees) for correct shadow order
  const treeTiles = [];

  for (var r = startR; r < endR; r++) {
    const row    = G.map[r] || '';
    const startC = Math.max(0, Math.floor(cx / TS) - 1);
    const endC   = Math.min(row.length, startC + Math.ceil(_advW / TS) + 2);

    for (var c = startC; c < endC; c++) {
      const ch = row[c] || ' ';
      const px = c * TS - cx;
      const py = r * TS - cy;

      // ── Base tile colour ──
      ctx.fillStyle = _tileColor(ch, theme);
      ctx.fillRect(px, py, TS, TS);

      // ── Ground variation: soft noise pattern using deterministic hash ──
      if (ch === '.' || ch === 'p' || ch === 'S' || ch === 'f') {
        // Blend two noise layers for natural feel
        const n1 = ((r * 23 + c * 41) % 11) - 5;
        const n2 = ((r * 7  + c * 19) % 7)  - 3;
        const va = 0.025 + Math.abs(n1) * 0.008 + Math.abs(n2) * 0.005;
        ctx.fillStyle = (n1 + n2 >= 0) ? `rgba(255,255,255,${va})` : `rgba(0,0,0,${va})`;
        ctx.fillRect(px, py, TS, TS);

        // Occasional small grass tuft accent
        if ((r * 13 + c * 29) % 17 === 0) {
          ctx.fillStyle = 'rgba(50,180,40,0.12)';
          ctx.fillRect(px + 18, py + 20, 8, 14);
          ctx.fillRect(px + 28, py + 16, 6, 18);
        }
      }

      // ── Water: darker base + shimmer (handled in _drawRiver) ──
      if (ch === 'w') {
        ctx.fillStyle = 'rgba(30,80,180,0.25)';
        ctx.fillRect(px, py, TS, TS);
      }

      // ── Lava glow ──
      if (ch === 'L') {
        const glow = Math.sin(t * 2 + r * 0.8 + c * 0.5) * 0.5 + 0.5;
        const g = ctx.createRadialGradient(px+TS/2, py+TS/2, 0, px+TS/2, py+TS/2, TS * 0.7);
        g.addColorStop(0, `rgba(255,100,20,${0.3 + glow * 0.25})`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(px, py, TS, TS);
      }

      // ── Wall caps ──
      if (ch === 'R' || ch === 'F' || ch === '#' || ch === 'w') {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(px, py, TS, 3);
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(px, py + 3, TS, 1);
      }

      // ── Tree tile: queue for second pass ──
      if (ch === 't') {
        treeTiles.push({ r, c, px, py });
      }

      // ── Subtle tile border ──
      ctx.strokeStyle = 'rgba(0,0,0,0.14)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(px + 0.5, py + 0.5, TS - 1, TS - 1);
    }
  }

  // Second pass: draw trees on top of ground with shadows
  treeTiles.forEach(({ r, c, px, py }) => _drawTreeTile(ctx, px, py, r, c, theme, t));
}

// ─── Tree tile renderer (called for 't' tiles) ────────────────────────────────
function _drawTreeTile(ctx, px, py, r, c, theme, t) {
  ctx.save();
  const cx = px + TS / 2;
  const cy = py + TS / 2;

  // Deterministic variance per tile
  const vx = ((r * 17 + c * 31) % 11) - 5;
  const vy = ((r * 29 + c * 13) % 9)  - 4;
  const sz = 0.85 + ((r * 7 + c * 11) % 7) * 0.04;

  const tx = cx + vx * 3;          // trunk x
  const ty = cy + vy * 2 + 12;     // trunk bottom y
  const tH = 28 * sz;               // trunk height
  const cr = 22 * sz;               // canopy radius

  const canopyY = ty - tH - cr * 0.6;

  // Ground shadow (soft ellipse)
  ctx.save();
  const sg = ctx.createRadialGradient(tx, ty, 0, tx, ty, cr * 1.1);
  sg.addColorStop(0, 'rgba(0,0,0,0.32)');
  sg.addColorStop(1, 'transparent');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.ellipse(tx, ty, cr * 1.2, cr * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Trunk
  ctx.fillStyle = theme.trunk || '#4a2a0e';
  ctx.beginPath();
  ctx.roundRect(tx - 5 * sz, ty - tH, 10 * sz, tH, 3);
  ctx.fill();

  // Dark canopy back circle
  ctx.fillStyle = theme.treeDark || '#123a10';
  ctx.beginPath(); ctx.arc(tx + 3, canopyY + 4, cr, 0, Math.PI * 2); ctx.fill();

  // Main canopy circle
  ctx.fillStyle = theme.treeTop || '#1e5c18';
  ctx.beginPath(); ctx.arc(tx, canopyY, cr, 0, Math.PI * 2); ctx.fill();

  // Canopy highlight (top-left rim)
  const hg = ctx.createRadialGradient(tx - cr * 0.4, canopyY - cr * 0.4, 0, tx, canopyY, cr);
  hg.addColorStop(0, 'rgba(120,220,80,0.28)');
  hg.addColorStop(0.6, 'rgba(80,180,40,0.08)');
  hg.addColorStop(1, 'transparent');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(tx, canopyY, cr, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}

// ─── Objects ──────────────────────────────────────────────────────────────────
function _drawObjects(ctx, cx, cy, t) {
  Object.values(G.objs || {}).forEach(obj => {
    if (!obj || !obj.alive) return;
    const px = obj.col * TS - cx + TS / 2;
    const py = obj.row * TS - cy + TS / 2;

    // Soft ground shadow under every object
    ctx.save();
    const sg = ctx.createRadialGradient(px, py + 28, 0, px, py + 28, 30);
    sg.addColorStop(0, 'rgba(0,0,0,0.35)');
    sg.addColorStop(1, 'transparent');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.ellipse(px, py + 28, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (obj.type === 'T') _drawTreasure(ctx, px, py, t);
    else if (obj.type === 'C') _drawCoin(ctx, px, py, t);
    else if (obj.type === 'K') _drawKey(ctx, px, py, t);
    else if (obj.type === 'D') _drawDoor(ctx, px, py);
  });
}

function _drawTreasure(ctx, px, py, t) {
  const bob = Math.sin(t * 2) * 3;
  // Glow
  const g = ctx.createRadialGradient(px, py + bob, 0, px, py + bob, 40);
  g.addColorStop(0, 'rgba(212,175,55,0.35)');
  g.addColorStop(1, 'transparent');
  ctx.fillStyle = g;
  ctx.fillRect(px - 40, py - 40 + bob, 80, 80);
  // Chest body
  ctx.fillStyle = '#7a4520';
  ctx.beginPath(); ctx.roundRect(px - 20, py - 14 + bob, 40, 28, 4); ctx.fill();
  // Lid
  ctx.fillStyle = '#a05828';
  ctx.beginPath(); ctx.roundRect(px - 20, py - 24 + bob, 40, 14, [4,4,0,0]); ctx.fill();
  // Gold band
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(px - 20, py - 8 + bob, 40, 4);
  // Lock
  ctx.fillStyle = '#f5c518';
  ctx.beginPath(); ctx.arc(px, py - 4 + bob, 5, 0, Math.PI * 2); ctx.fill();
  // Shimmer sparkles
  const sparkPulse = Math.sin(t * 4) * 0.5 + 0.5;
  ctx.fillStyle = `rgba(255,240,150,${sparkPulse * 0.9})`;
  ctx.fillRect(px - 2, py - 36 + bob, 4, 4);
  ctx.fillRect(px + 16, py - 28 + bob, 3, 3);
  ctx.fillRect(px - 18, py - 30 + bob, 3, 3);
}

function _drawCoin(ctx, px, py, t) {
  const bob  = Math.sin(t * 3 + px * 0.1) * 4;
  const glow = Math.sin(t * 4) * 0.3 + 0.7;
  // Glow
  ctx.shadowColor = '#f5c518';
  ctx.shadowBlur  = 12 * glow;
  ctx.fillStyle = '#d4af37';
  ctx.beginPath(); ctx.arc(px, py + bob, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f5d060';
  ctx.beginPath(); ctx.arc(px - 2, py - 2 + bob, 5, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
}

function _drawKey(ctx, px, py, t) {
  const bob  = Math.sin(t * 2.5 + py * 0.08) * 3;
  const glow = Math.sin(t * 3) * 0.3 + 0.7;
  ctx.shadowColor = '#60c0ff';
  ctx.shadowBlur  = 10 * glow;
  ctx.fillStyle = '#80d0ff';
  // Head
  ctx.beginPath(); ctx.arc(px - 4, py - 6 + bob, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#04060e';
  ctx.beginPath(); ctx.arc(px - 4, py - 6 + bob, 5, 0, Math.PI * 2); ctx.fill();
  // Shaft
  ctx.fillStyle = '#80d0ff';
  ctx.fillRect(px - 2, py - 6 + bob, 4, 22);
  // Teeth
  ctx.fillRect(px + 2, py + 6 + bob, 6, 4);
  ctx.fillRect(px + 2, py + 12 + bob, 4, 4);
  ctx.shadowBlur = 0;
}

function _drawDoor(ctx, px, py) {
  // Stone arch
  ctx.fillStyle = '#1c2240';
  ctx.beginPath(); ctx.roundRect(px - 20, py - 36, 40, 72, [12, 12, 0, 0]); ctx.fill();
  ctx.fillStyle = '#101828';
  ctx.beginPath(); ctx.roundRect(px - 14, py - 30, 28, 60, [8, 8, 0, 0]); ctx.fill();
  // Keyhole
  ctx.fillStyle = 'rgba(100,160,255,0.3)';
  ctx.beginPath(); ctx.arc(px, py - 8, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(100,160,255,0.2)';
  ctx.fillRect(px - 3, py - 4, 6, 8);
  // Stone border
  ctx.strokeStyle = '#2a3458';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(px - 20, py - 36, 40, 72, [12, 12, 0, 0]); ctx.stroke();
}

// ─── Enemies ──────────────────────────────────────────────────────────────────
function _drawEnemies(ctx, cx, cy, t) {
  (G.enemies || []).forEach(e => {
    if (!e || !e.alive) return;
    const px = e.col * TS - cx + TS / 2;
    const py = e.row * TS - cy + TS / 2;
    const bob = Math.sin(t * 2.5 + e.id * 1.3) * 2.5;

    const hurt = e.hurtT > 0;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(px, py + 28, 16, 5, 0, 0, Math.PI * 2); ctx.fill();

    // Body
    ctx.fillStyle = hurt ? '#ff8844' : '#3a8822';
    ctx.beginPath(); ctx.ellipse(px, py + 8 + bob, 18, 22, 0, 0, Math.PI * 2); ctx.fill();

    // Head
    ctx.fillStyle = hurt ? '#ffaa66' : '#44aa28';
    ctx.beginPath(); ctx.arc(px, py - 12 + bob, 16, 0, Math.PI * 2); ctx.fill();

    // Eyes (red and menacing)
    ctx.fillStyle = '#ff2200';
    ctx.beginPath(); ctx.arc(px - 5, py - 14 + bob, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 5, py - 14 + bob, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#220000';
    ctx.beginPath(); ctx.arc(px - 4, py - 14 + bob, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 6, py - 14 + bob, 2, 0, Math.PI * 2); ctx.fill();

    // Horns
    ctx.fillStyle = '#1e6010';
    ctx.beginPath(); ctx.moveTo(px - 10, py - 22 + bob); ctx.lineTo(px - 14, py - 34 + bob); ctx.lineTo(px - 6, py - 22 + bob); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px + 10, py - 22 + bob); ctx.lineTo(px + 14, py - 34 + bob); ctx.lineTo(px + 6, py - 22 + bob); ctx.fill();

    // Weapon (club)
    ctx.fillStyle = '#5a3010';
    ctx.save();
    ctx.translate(px + 20, py + bob);
    ctx.rotate(Math.sin(t * 2) * 0.2);
    ctx.fillRect(-4, -20, 8, 32);
    ctx.fillStyle = '#2a1a08';
    ctx.fillRect(-6, -24, 12, 10);
    ctx.restore();

    // HP bar
    const pct = e.hp / (e.maxHP || 2);
    const bw  = 44;
    const bx  = px - bw / 2;
    const by  = py - 42 + bob;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 9);
    ctx.fillStyle = '#440000';
    ctx.fillRect(bx, by, bw, 7);
    ctx.fillStyle = pct > 0.6 ? '#22cc44' : pct > 0.3 ? '#ccaa22' : '#cc2222';
    ctx.fillRect(bx, by, bw * pct, 7);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(bx, by, bw, 7);
  });
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function _drawHero(ctx, cx, cy, t) {
  const px = G.heroPX - cx + TS / 2;
  const py = G.heroPY - cy + TS / 2;
  ctx.save();
  try {
    drawCharacter(ctx, 0, 0, px - 0, py - 8, G.heroAnim, G.heroDir);
  } catch (e) {
    // Fallback: draw a simple circle so the game never black-screens
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#a855f7';
    ctx.beginPath(); ctx.arc(px, py, 18, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Always reset after hero draw
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

// ─── Character renderer (exported — used by CharCreateView canvas) ─────────────
export function drawCharacter(ctx, W, H, offsetX, offsetY, _animFrame, _dir) {
  // SAFETY: wrap entire character draw so canvas state can never leak
  ctx.save();
  ctx.globalAlpha  = 1;
  ctx.shadowBlur   = 0;
  ctx.shadowColor  = 'transparent';
  try {
    _drawCharacterInner(ctx, W, H, offsetX, offsetY, _animFrame, _dir);
  } catch (e) {
    // Silent fallback — game loop must never stop
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.shadowBlur  = 0;
}

function _drawCharacterInner(ctx, W, H, offsetX, offsetY, _animFrame, _dir) {
  const skin      = G.heroSkin      || '#fdbcb4';
  const hairCol   = G.heroHairCol   || '#1a0800';
  const hairStyle = G.heroHairStyle || 0;
  const cls       = G.heroClass     || 'knight';

  const cx = W > 0 ? W / 2 + offsetX : offsetX;
  const cy = H > 0 ? H / 2 + offsetY + 24 : offsetY + 24;

  // Idle bob
  const bob  = Math.sin((G.time || 0) * 0.002) * 2.2;

  // Walk animation: leg swing when G.heroState is 'walk'
  const isWalking = G.heroState === 'walk';
  const walkPhase = isWalking ? Math.sin((G.heroAnim || 0) * 7) : 0;
  const bodySwayX = isWalking ? Math.sin((G.heroAnim || 0) * 7) * 1.5 : 0;

  // Orc uses green skin regardless of player customisation
  const actualSkin = cls === 'orc' ? (G.heroSkin === '#fdbcb4' ? '#4a7a1e' : G.heroSkin) : skin;

  // ── Drop shadow ──
  ctx.save();
  const sg = ctx.createRadialGradient(cx, cy + 34 + bob, 0, cx, cy + 34 + bob, 28);
  sg.addColorStop(0, 'rgba(0,0,0,0.4)');
  sg.addColorStop(1, 'transparent');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.ellipse(cx + bodySwayX, cy + 34 + bob, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // ── Class-specific rendering ──
  if (cls === 'knight') _drawKnight(ctx, cx + bodySwayX, cy, bob, walkPhase, actualSkin, hairCol, hairStyle);
  else if (cls === 'rogue')  _drawRogue(ctx, cx + bodySwayX, cy, bob, walkPhase, actualSkin, hairCol, hairStyle);
  else if (cls === 'mage')   _drawMage(ctx, cx + bodySwayX, cy, bob, walkPhase, actualSkin, hairCol, hairStyle);
  else if (cls === 'orc')    _drawOrc(ctx, cx + bodySwayX, cy, bob, walkPhase, actualSkin);
  else if (cls === 'ranger') _drawRanger(ctx, cx + bodySwayX, cy, bob, walkPhase, actualSkin, hairCol, hairStyle);
  else _drawKnight(ctx, cx + bodySwayX, cy, bob, walkPhase, actualSkin, hairCol, hairStyle); // default
}

// ─── Helper: draw hair ────────────────────────────────────────────────────────
function _drawHair(ctx, cx, cy, bob, hairCol, hairStyle) {
  ctx.fillStyle = hairCol;
  if (hairStyle === 0) {
    ctx.beginPath(); ctx.arc(cx, cy - 34 + bob, 18, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 18, cy - 34 + bob, 36, 10);
  } else if (hairStyle === 1) {
    ctx.beginPath(); ctx.arc(cx, cy - 34 + bob, 18, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 18, cy - 34 + bob, 36, 14);
    ctx.beginPath(); ctx.roundRect(cx - 18, cy - 24 + bob, 7, 32, [0,0,4,4]); ctx.fill();
    ctx.beginPath(); ctx.roundRect(cx + 11, cy - 24 + bob, 7, 32, [0,0,4,4]); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(cx, cy - 34 + bob, 18, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 18, cy - 34 + bob, 36, 10);
    ctx.beginPath(); ctx.ellipse(cx + 18, cy - 20 + bob, 6, 16, 0.4, 0, Math.PI * 2); ctx.fill();
  }
}

// ─── Knight ───────────────────────────────────────────────────────────────────
function _drawKnight(ctx, cx, cy, bob, walk, skin, hairCol, hairStyle) {
  // Legs with walk swing
  ctx.fillStyle = '#4a5e7a';
  ctx.beginPath(); ctx.roundRect(cx - 14, cy + 12 + bob - walk * 10, 11, 22, 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 3,  cy + 12 + bob + walk * 10, 11, 22, 2); ctx.fill();
  // Boots
  ctx.fillStyle = '#1a1a2a';
  ctx.beginPath(); ctx.roundRect(cx - 16, cy + 30 + bob - walk * 10, 14, 8, [0,0,3,3]); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 2,  cy + 30 + bob + walk * 10, 14, 8, [0,0,3,3]); ctx.fill();
  // Body armour
  ctx.fillStyle = '#6a88b8';
  ctx.beginPath(); ctx.roundRect(cx - 17, cy - 10 + bob, 34, 28, 4); ctx.fill();
  // Chest plate detail
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(cx - 11, cy - 6 + bob, 22, 16, 3); ctx.fill();
  // Gold trim
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 17, cy - 10 + bob, 34, 28);
  // Pauldrons (shoulder guards)
  ctx.fillStyle = '#7a98c8';
  ctx.beginPath(); ctx.ellipse(cx - 20, cy - 4 + bob, 9, 7, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 20, cy - 4 + bob, 9, 7, 0.3, 0, Math.PI * 2); ctx.fill();
  // Shield (left)
  ctx.fillStyle = '#4a5e88';
  ctx.beginPath(); ctx.roundRect(cx - 38, cy - 10 + bob, 16, 24, [2,2,6,6]); ctx.fill();
  ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 38, cy - 10 + bob, 16, 24);
  ctx.fillStyle = '#d4af37';
  ctx.beginPath(); ctx.arc(cx - 30, cy - 2 + bob, 3, 0, Math.PI * 2); ctx.fill();
  // Sword (right)
  ctx.fillStyle = '#c0c8d8';
  ctx.fillRect(cx + 24, cy - 22 + bob, 5, 38);
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(cx + 18, cy - 8 + bob, 17, 5); // crossguard
  ctx.fillStyle = '#8090a8';
  ctx.beginPath(); ctx.arc(cx + 26, cy - 22 + bob, 4, 0, Math.PI * 2); ctx.fill();
  // Head
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(cx, cy - 26 + bob, 17, 0, Math.PI * 2); ctx.fill();
  // Eyes
  ctx.fillStyle = '#1a0e00';
  ctx.beginPath(); ctx.arc(cx - 6, cy - 28 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 6, cy - 28 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath(); ctx.arc(cx - 5, cy - 29 + bob, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 7, cy - 29 + bob, 1.2, 0, Math.PI * 2); ctx.fill();
  // Hair
  _drawHair(ctx, cx, cy, bob, hairCol, hairStyle);
  // Helmet
  ctx.fillStyle = '#7a90b8';
  ctx.beginPath(); ctx.arc(cx, cy - 34 + bob, 20, Math.PI, 0); ctx.fill();
  ctx.fillRect(cx - 20, cy - 34 + bob, 40, 10);
  ctx.fillStyle = '#d4af37'; ctx.fillRect(cx - 20, cy - 36 + bob, 40, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(cx - 12, cy - 28 + bob, 24, 5);
  // Nasal guard
  ctx.fillStyle = '#8090b0';
  ctx.fillRect(cx - 2, cy - 28 + bob, 4, 8);
}

// ─── Rogue ────────────────────────────────────────────────────────────────────
function _drawRogue(ctx, cx, cy, bob, walk, skin, hairCol, hairStyle) {
  // Legs
  ctx.fillStyle = '#1e1428';
  ctx.beginPath(); ctx.roundRect(cx - 13, cy + 12 + bob - walk * 12, 10, 22, 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 3,  cy + 12 + bob + walk * 12, 10, 22, 2); ctx.fill();
  // Boots — tall
  ctx.fillStyle = '#0a0810';
  ctx.beginPath(); ctx.roundRect(cx - 15, cy + 22 + bob - walk * 12, 13, 16, [1,1,3,3]); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 2,  cy + 22 + bob + walk * 12, 13, 16, [1,1,3,3]); ctx.fill();
  // Body — slim leather
  ctx.fillStyle = '#2a1e38';
  ctx.beginPath(); ctx.roundRect(cx - 14, cy - 9 + bob, 28, 25, 3); ctx.fill();
  // Leather strap details
  ctx.strokeStyle = '#3a2848'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cx - 7, cy - 9 + bob); ctx.lineTo(cx - 7, cy + 16 + bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 14, cy + 2 + bob); ctx.lineTo(cx + 14, cy + 2 + bob); ctx.stroke();
  // Arms
  ctx.fillStyle = '#2a1e38';
  ctx.fillRect(cx - 22, cy - 5 + bob, 9, 20);
  ctx.fillRect(cx + 13, cy - 5 + bob, 9, 20);
  // Left dagger
  ctx.fillStyle = '#c0b8c8';
  ctx.fillRect(cx - 36, cy - 14 + bob, 4, 26);
  ctx.fillStyle = '#6a3a80'; ctx.fillRect(cx - 38, cy - 4 + bob, 8, 4); // crossguard
  // Right dagger (raised, attack ready)
  ctx.fillStyle = '#c0b8c8';
  ctx.save();
  ctx.translate(cx + 28, cy - 8 + bob);
  ctx.rotate(-0.4);
  ctx.fillRect(-2, -14, 4, 28);
  ctx.fillStyle = '#6a3a80'; ctx.fillRect(-5, -4, 10, 4);
  ctx.restore();
  // Head
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(cx, cy - 26 + bob, 16, 0, Math.PI * 2); ctx.fill();
  // Sly eyes
  ctx.fillStyle = '#1a0e10';
  ctx.beginPath(); ctx.arc(cx - 5, cy - 28 + bob, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 5, cy - 28 + bob, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#800020'; // red iris
  ctx.beginPath(); ctx.arc(cx - 5, cy - 28 + bob, 1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 5, cy - 28 + bob, 1, 0, Math.PI * 2); ctx.fill();
  // Smirk
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx + 2, cy - 23 + bob, 5, 0.3, Math.PI - 0.6); ctx.stroke();
  // Hair
  _drawHair(ctx, cx, cy, bob, hairCol, hairStyle);
  // Dark hood
  ctx.fillStyle = '#18102a';
  ctx.beginPath(); ctx.arc(cx, cy - 36 + bob, 22, Math.PI, 0); ctx.fill();
  ctx.fillRect(cx - 22, cy - 36 + bob, 44, 14);
  // Hood shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.arc(cx, cy - 26 + bob, 16, Math.PI, 0); ctx.fill();
  // Hood point
  ctx.fillStyle = '#18102a';
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy - 54 + bob);
  ctx.lineTo(cx + 4, cy - 36 + bob);
  ctx.lineTo(cx + 18, cy - 36 + bob);
  ctx.closePath(); ctx.fill();
}

// ─── Mage ─────────────────────────────────────────────────────────────────────
function _drawMage(ctx, cx, cy, bob, walk, skin, hairCol, hairStyle) {
  // Flowing robe (wider at bottom)
  ctx.fillStyle = '#5a1890';
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy - 8 + bob);
  ctx.lineTo(cx - 22, cy + 36 + bob);
  ctx.lineTo(cx + 22, cy + 36 + bob);
  ctx.lineTo(cx + 18, cy - 8 + bob);
  ctx.closePath(); ctx.fill();
  // Robe shimmer
  ctx.fillStyle = 'rgba(180,80,255,0.18)';
  ctx.beginPath(); ctx.roundRect(cx - 14, cy - 8 + bob, 28, 34, 3); ctx.fill();
  // Robe belt
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(cx - 18, cy + 6 + bob, 36, 4);
  // Robe hem (walk sway)
  ctx.fillStyle = '#4a1070';
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy + 30 + bob);
  ctx.quadraticCurveTo(cx + walk * 6, cy + 40 + bob, cx + 22, cy + 30 + bob);
  ctx.lineTo(cx + 22, cy + 36 + bob);
  ctx.lineTo(cx - 22, cy + 36 + bob);
  ctx.closePath(); ctx.fill();
  // Staff
  ctx.fillStyle = '#6a40c0';
  ctx.fillRect(cx + 20, cy - 32 + bob, 5, 56);
  // Orb on staff
  const glow = Math.sin((G.time || 0) * 0.003) * 0.5 + 0.5;
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur  = 20 * glow;
  // Outer glow ring
  ctx.strokeStyle = `rgba(168,85,247,${0.3 + glow * 0.4})`;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx + 22, cy - 32 + bob, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#7c3aed';
  ctx.beginPath(); ctx.arc(cx + 22, cy - 32 + bob, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c084fc';
  ctx.beginPath(); ctx.arc(cx + 22, cy - 32 + bob, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9d5ff';
  ctx.beginPath(); ctx.arc(cx + 19, cy - 35 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // Sleeve arms
  ctx.fillStyle = '#5a1890';
  ctx.fillRect(cx - 26, cy - 5 + bob, 10, 22);
  ctx.fillRect(cx + 16, cy - 5 + bob, 10, 22);
  // Head
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(cx, cy - 26 + bob, 17, 0, Math.PI * 2); ctx.fill();
  // Eyes
  ctx.fillStyle = '#1a0e00';
  ctx.beginPath(); ctx.arc(cx - 6, cy - 28 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 6, cy - 28 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4040c0';
  ctx.beginPath(); ctx.arc(cx - 6, cy - 28 + bob, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 6, cy - 28 + bob, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(cx - 5, cy - 29 + bob, 1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 7, cy - 29 + bob, 1, 0, Math.PI * 2); ctx.fill();
  // Smile
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy - 24 + bob, 5, 0.2, Math.PI - 0.2); ctx.stroke();
  // Hair
  _drawHair(ctx, cx, cy, bob, hairCol, hairStyle);
  // Wizard hat
  ctx.fillStyle = '#3a0e70';
  ctx.beginPath();
  ctx.moveTo(cx - 24, cy - 36 + bob);
  ctx.lineTo(cx + 2, cy - 74 + bob);
  ctx.lineTo(cx + 24, cy - 36 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5020a0';
  ctx.beginPath(); ctx.ellipse(cx, cy - 36 + bob, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
  // Star on hat
  ctx.fillStyle = '#f5d060';
  ctx.font = 'bold 11px serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦', cx + 8, cy - 53 + bob);
  ctx.textAlign = 'left';
}

// ─── Orc ──────────────────────────────────────────────────────────────────────
function _drawOrc(ctx, cx, cy, bob, walk, skin) {
  const orcSkin = skin.startsWith('#4a') ? skin : '#4a7a1e'; // force green
  // Heavy legs
  ctx.fillStyle = '#5a6070';
  ctx.beginPath(); ctx.roundRect(cx - 16, cy + 10 + bob - walk * 9, 13, 24, 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 3,  cy + 10 + bob + walk * 9, 13, 24, 2); ctx.fill();
  // Iron boots
  ctx.fillStyle = '#303540';
  ctx.beginPath(); ctx.roundRect(cx - 18, cy + 29 + bob - walk * 9, 16, 10, [1,1,4,4]); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 2,  cy + 29 + bob + walk * 9, 16, 10, [1,1,4,4]); ctx.fill();
  // Broad torso
  ctx.fillStyle = '#5a6070';
  ctx.beginPath(); ctx.roundRect(cx - 20, cy - 12 + bob, 40, 30, 4); ctx.fill();
  // Chest scar / battle marks
  ctx.strokeStyle = '#3a4050'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 6, cy - 8 + bob); ctx.lineTo(cx + 4, cy + 8 + bob); ctx.stroke();
  // Pauldrons
  ctx.fillStyle = '#484f60';
  ctx.beginPath(); ctx.ellipse(cx - 22, cy - 6 + bob, 11, 9, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 22, cy - 6 + bob, 11, 9, 0.2, 0, Math.PI * 2); ctx.fill();
  // Massive hammer
  ctx.fillStyle = '#7a6050';
  ctx.fillRect(cx + 22, cy - 28 + bob, 7, 54); // handle
  ctx.fillStyle = '#5a5a6a';
  ctx.beginPath(); ctx.roundRect(cx + 16, cy - 32 + bob, 20, 18, 3); ctx.fill(); // head
  ctx.fillStyle = '#8a8a9a';
  ctx.fillRect(cx + 17, cy - 30 + bob, 18, 3); // top highlight
  // Arms (meaty)
  ctx.fillStyle = orcSkin;
  ctx.beginPath(); ctx.roundRect(cx - 32, cy - 8 + bob, 14, 26, 6); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 18, cy - 8 + bob, 14, 26, 6); ctx.fill();
  // Head (big jaw)
  ctx.fillStyle = orcSkin;
  ctx.beginPath(); ctx.arc(cx, cy - 24 + bob, 20, 0, Math.PI * 2); ctx.fill();
  // Jaw
  ctx.fillStyle = orcSkin;
  ctx.beginPath(); ctx.roundRect(cx - 14, cy - 22 + bob, 28, 14, [0,0,6,6]); ctx.fill();
  // Tusks
  ctx.fillStyle = '#f0e8c0';
  ctx.beginPath(); ctx.moveTo(cx - 8, cy - 16 + bob); ctx.lineTo(cx - 6, cy - 7 + bob); ctx.lineTo(cx - 2, cy - 16 + bob); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx + 8, cy - 16 + bob); ctx.lineTo(cx + 6, cy - 7 + bob); ctx.lineTo(cx + 2, cy - 16 + bob); ctx.closePath(); ctx.fill();
  // Sunken eyes (small)
  ctx.fillStyle = '#0a1a00';
  ctx.beginPath(); ctx.arc(cx - 7, cy - 28 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 7, cy - 28 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff4400';
  ctx.beginPath(); ctx.arc(cx - 7, cy - 28 + bob, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 7, cy - 28 + bob, 1.8, 0, Math.PI * 2); ctx.fill();
  // Brow ridges
  ctx.fillStyle = '#3a6010';
  ctx.beginPath(); ctx.roundRect(cx - 12, cy - 32 + bob, 10, 5, 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 2,  cy - 32 + bob, 10, 5, 2); ctx.fill();
  // Rough hair / mohawk
  ctx.fillStyle = '#1a2800';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(cx + i * 5 - 2, cy - 44 + bob - Math.abs(i) * 4, 4, 12 - Math.abs(i) * 2);
  }
}

// ─── Ranger ───────────────────────────────────────────────────────────────────
function _drawRanger(ctx, cx, cy, bob, walk, skin, hairCol, hairStyle) {
  // Legs — forest leggings
  ctx.fillStyle = '#3a5428';
  ctx.beginPath(); ctx.roundRect(cx - 13, cy + 12 + bob - walk * 11, 10, 22, 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 3,  cy + 12 + bob + walk * 11, 10, 22, 2); ctx.fill();
  // Boots
  ctx.fillStyle = '#4a3010';
  ctx.beginPath(); ctx.roundRect(cx - 15, cy + 26 + bob - walk * 11, 13, 10, [1,1,4,4]); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 2,  cy + 26 + bob + walk * 11, 13, 10, [1,1,4,4]); ctx.fill();
  // Body — leather tunic
  ctx.fillStyle = '#4a5c38';
  ctx.beginPath(); ctx.roundRect(cx - 15, cy - 8 + bob, 30, 25, 3); ctx.fill();
  // Quiver on back
  ctx.fillStyle = '#5a3a18';
  ctx.beginPath(); ctx.roundRect(cx - 24, cy - 12 + bob, 8, 22, 3); ctx.fill();
  ctx.strokeStyle = '#7a5030'; ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(cx - 22, cy - 10 + bob + i * 5); ctx.lineTo(cx - 18, cy - 10 + bob + i * 5); ctx.stroke();
  }
  // Arrow shafts in quiver
  ctx.strokeStyle = '#c8a060'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - 21 + i, cy - 16 + bob);
    ctx.lineTo(cx - 21 + i, cy - 10 + bob);
    ctx.stroke();
  }
  // Bow
  ctx.strokeStyle = '#8a5c28'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(cx + 28, cy + 2 + bob, 22, -0.75, 0.75, false); ctx.stroke();
  // Bowstring
  ctx.strokeStyle = 'rgba(255,255,200,0.6)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(cx + 7, cy - 14 + bob); ctx.lineTo(cx + 7, cy + 18 + bob); ctx.stroke();
  // Arms
  ctx.fillStyle = '#4a5c38';
  ctx.fillRect(cx - 23, cy - 5 + bob, 10, 20);
  ctx.fillRect(cx + 13, cy - 5 + bob, 10, 20);
  // Head
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(cx, cy - 26 + bob, 17, 0, Math.PI * 2); ctx.fill();
  // Alert eyes
  ctx.fillStyle = '#1a0e00';
  ctx.beginPath(); ctx.arc(cx - 6, cy - 28 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 6, cy - 28 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#206030';
  ctx.beginPath(); ctx.arc(cx - 6, cy - 28 + bob, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 6, cy - 28 + bob, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(cx - 5, cy - 29 + bob, 1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 7, cy - 29 + bob, 1, 0, Math.PI * 2); ctx.fill();
  // Focused expression
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cx - 4, cy - 24 + bob); ctx.lineTo(cx + 4, cy - 24 + bob); ctx.stroke();
  // Hair
  _drawHair(ctx, cx, cy, bob, hairCol, hairStyle);
  // Ranger hood / cloak
  ctx.fillStyle = '#2e4220';
  ctx.beginPath(); ctx.arc(cx, cy - 36 + bob, 22, Math.PI, 0); ctx.fill();
  ctx.fillRect(cx - 22, cy - 36 + bob, 44, 14);
  // Hood point
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy - 58 + bob);
  ctx.lineTo(cx + 8, cy - 36 + bob);
  ctx.lineTo(cx + 20, cy - 36 + bob);
  ctx.closePath(); ctx.fill();
  // Hood shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(cx, cy - 22 + bob, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
}

// ─── Particles ────────────────────────────────────────────────────────────────
function _drawParticles(ctx, cx, cy) {
  (G.particles || []).forEach(p => {
    const px    = p.x - cx;
    const py    = p.y - cy;
    const alpha = Math.min(1, p.life * 2.5);

    if (p.label) {
      ctx.globalAlpha = alpha;
      ctx.shadowColor = p.color;
      ctx.shadowBlur  = 10;
      ctx.fillStyle   = p.color;
      ctx.font = 'bold 13px "Cinzel", serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, px, py);
      ctx.textAlign = 'left';
      ctx.shadowBlur  = 0;
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = alpha;
      ctx.shadowColor = p.color;
      ctx.shadowBlur  = 6;
      ctx.fillStyle   = p.color;
      ctx.beginPath(); ctx.arc(px, py, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur  = 0;
      ctx.globalAlpha = 1;
    }
  });
}

// ─── Sunlight gradient overlay ────────────────────────────────────────────────
function _drawSunlight(ctx) {
  // Soft top-center brightness, darker edges
  const sg = ctx.createRadialGradient(
    _advW * 0.5, _advH * 0.1, 0,
    _advW * 0.5, _advH * 0.5, _advH * 0.9,
  );
  sg.addColorStop(0,   'rgba(255,240,180,0.06)');
  sg.addColorStop(0.4, 'rgba(200,220,180,0.03)');
  sg.addColorStop(1,   'transparent');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, _advW, _advH);
}

// ─── Parallax background trees (circle tops) ─────────────────────────────────
function _drawParallaxTrees(ctx, cx, cy, t, theme) {
  if (!G.map || !G.map.length) return;
  ctx.save();

  const treeColor  = theme.treeTop  || '#1e5c18';
  const treeDark   = theme.treeDark || '#123a10';
  const trunkColor = theme.trunk    || '#4a2a0e';

  // Back layer (slow, smaller, dimmer)
  for (let i = 0; i < 14; i++) {
    const seed  = i * 137.508 + 50;
    const baseX = (seed * 43) % (_advW + 200);
    const baseY = _advH * 0.05 + ((seed * 17) % (_advH * 0.55));
    const bx    = ((baseX - cx * 0.12) % (_advW + 220) + _advW + 220) % (_advW + 220) - 110;
    const cr    = 18 + (seed % 10);
    const ty    = baseY + cr * 0.5;

    ctx.globalAlpha = 0.22;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(bx, ty + 12, cr * 1.1, cr * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    // Trunk
    ctx.fillStyle = trunkColor;
    ctx.fillRect(bx - 3, ty - 14, 6, 16);
    // Canopy back
    ctx.fillStyle = treeDark;
    ctx.beginPath(); ctx.arc(bx + 3, baseY + 3, cr, 0, Math.PI * 2); ctx.fill();
    // Canopy
    ctx.fillStyle = treeColor;
    ctx.beginPath(); ctx.arc(bx, baseY, cr, 0, Math.PI * 2); ctx.fill();
  }

  // Front layer (faster, larger, slightly brighter)
  for (let i = 0; i < 10; i++) {
    const seed  = i * 211.3 + 9;
    const baseX = (seed * 61) % (_advW + 240);
    const baseY = _advH * 0.70 + ((seed * 23) % (_advH * 0.22));
    const bx    = ((baseX - cx * 0.28) % (_advW + 260) + _advW + 260) % (_advW + 260) - 130;
    const cr    = 24 + (seed % 14);
    const ty    = baseY + cr * 0.5;

    ctx.globalAlpha = 0.30;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(bx, ty + 14, cr * 1.2, cr * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    // Trunk
    ctx.fillStyle = trunkColor;
    ctx.fillRect(bx - 4, ty - 16, 8, 18);
    // Canopy back
    ctx.fillStyle = treeDark;
    ctx.beginPath(); ctx.arc(bx + 4, baseY + 4, cr, 0, Math.PI * 2); ctx.fill();
    // Canopy
    ctx.fillStyle = treeColor;
    ctx.beginPath(); ctx.arc(bx, baseY, cr, 0, Math.PI * 2); ctx.fill();
    // Highlight
    ctx.fillStyle = 'rgba(120,220,80,0.14)';
    ctx.beginPath(); ctx.arc(bx - cr * 0.3, baseY - cr * 0.3, cr * 0.55, 0, Math.PI * 2); ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.restore();
}

// ─── River shimmer ────────────────────────────────────────────────────────────
function _drawRiver(ctx, cx, cy, t, theme) {
  if (!G.map) return;
  ctx.save();
  G.map.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === 'w') {
        const px = c * TS - cx;
        const py = r * TS - cy;
        if (px < -TS || px > _advW + TS || py < -TS || py > _advH + TS) continue;

        // Base water color (brighter than the tile base)
        ctx.fillStyle = 'rgba(40,100,220,0.30)';
        ctx.fillRect(px, py, TS, TS);

        // Animated shimmer lines
        for (let s = 0; s < 4; s++) {
          const phase  = t * 55 * (0.7 + s * 0.25) + c * 24 + s * 22;
          const sx     = (phase % (TS + 24)) - 12;
          const alpha  = 0.18 + Math.sin(t * 1.8 + s * 1.1) * 0.08;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#80c8ff';
          ctx.fillRect(px + sx, py + 10 + s * 12, 20 + s * 4, 3);
        }

        // Subtle surface highlight
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = '#a0e0ff';
        ctx.fillRect(px + 4, py + 4, TS - 8, 6);
      }
    }
  });
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ─── Fog overlay ──────────────────────────────────────────────────────────────
function _drawFog(ctx, t) {
  ctx.save();
  ctx.globalAlpha = 0.03 + Math.sin(t * 0.4) * 0.015;   // very subtle (was 0.055)
  const fx = (Math.sin(t * 0.15) * 0.12 + 0.5) * _advW;
  const fy = (Math.cos(t * 0.1) * 0.12 + 0.5) * _advH;
  const fogG = ctx.createRadialGradient(fx, fy, 0, fx, fy, _advW * 0.9);
  fogG.addColorStop(0, 'rgba(140,200,160,0.5)');
  fogG.addColorStop(0.5, 'rgba(100,160,120,0.2)');
  fogG.addColorStop(1, 'transparent');
  ctx.fillStyle = fogG;
  ctx.fillRect(0, 0, _advW, _advH);
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ─── NPC drawing ──────────────────────────────────────────────────────────────
function _drawNPCs(ctx, cx, cy, t) {
  if (!G.npcs) return;
  Object.values(G.npcs).forEach(npc => {
    if (!npc || !npc.alive) return;
    ctx.save();
    const px = npc.col * TS - cx + TS / 2;
    const py = npc.row * TS - cy + TS / 2;
    _drawFrog(ctx, px, py, t, npc);
    ctx.restore();
  });
}

function _drawFrog(ctx, px, py, t, npc) {
  const bob  = Math.sin(t * 1.8 + (npc.col || 0)) * 3;
  const idle = npc.talked;

  // Soft glow halo so frog is visible on any background
  ctx.save();
  const halo = ctx.createRadialGradient(px, py + bob, 0, px, py + bob, 44);
  halo.addColorStop(0, 'rgba(50,200,80,0.22)');
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  ctx.fillRect(px - 48, py - 48 + bob, 96, 96);
  ctx.restore();

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(px, py + 28 + bob, 18, 6, 0, 0, Math.PI * 2); ctx.fill();

  // Body
  ctx.fillStyle = idle ? '#3a8822' : '#4caa2e';
  ctx.beginPath(); ctx.ellipse(px, py + 10 + bob, 20, 16, 0, 0, Math.PI * 2); ctx.fill();

  // Head
  ctx.fillStyle = idle ? '#44aa28' : '#58cc38';
  ctx.beginPath(); ctx.arc(px, py - 6 + bob, 18, 0, Math.PI * 2); ctx.fill();

  // Eyes (big frog eyes)
  ctx.fillStyle = '#fffde0';
  ctx.beginPath(); ctx.arc(px - 7, py - 12 + bob, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 7, py - 12 + bob, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a2800';
  ctx.beginPath(); ctx.arc(px - 7, py - 12 + bob, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 7, py - 12 + bob, 4, 0, Math.PI * 2); ctx.fill();
  // Eye glint
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px - 5, py - 14 + bob, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 9, py - 14 + bob, 1.5, 0, Math.PI * 2); ctx.fill();

  // Mouth / smile
  ctx.strokeStyle = 'rgba(0,60,0,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py - 2 + bob, 8, 0.15, Math.PI - 0.15); ctx.stroke();

  // Legs
  ctx.fillStyle = idle ? '#3a8822' : '#4caa2e';
  ctx.beginPath(); ctx.ellipse(px - 22, py + 18 + bob, 10, 6, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(px + 22, py + 18 + bob, 10, 6, 0.4, 0, Math.PI * 2); ctx.fill();

  // Name label
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath(); ctx.roundRect(px - 24, py - 40 + bob, 48, 16, 3); ctx.fill();
  ctx.fillStyle = '#a0f060';
  ctx.font = 'bold 10px "Cinzel", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(npc.name || 'NPC', px, py - 32 + bob);
  ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = 1;
  ctx.restore();

  // Interaction prompt if not yet talked
  if (!npc.talked) {
    const pulse = Math.sin(t * 3) * 0.3 + 0.7;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#f5c518';
    ctx.font = 'bold 13px serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', px, py - 48 + bob);
    ctx.globalAlpha = 1;
  }
}

// ─── Obstacle rendering ───────────────────────────────────────────────────────
function _drawObstacles(ctx, cx, cy, t) {
  if (!G.obstacles) return;
  Object.values(G.obstacles).forEach(obs => {
    if (!obs || !obs.alive) return;
    ctx.save();
    const px = obs.col * TS - cx + TS / 2;
    const py = obs.row * TS - cy + TS / 2;
    if (obs.type === 'slime') {
      // Green slime blob
      const bob = Math.sin(t * 2 + obs.col) * 2;
      const glow = ctx.createRadialGradient(px, py + bob, 0, px, py + bob, 28);
      glow.addColorStop(0, 'rgba(80,220,40,0.4)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(px - 30, py - 30 + bob, 60, 60);
      ctx.fillStyle = '#4edc1e';
      ctx.beginPath(); ctx.ellipse(px, py + 8 + bob, 22, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#88ff44';
      ctx.beginPath(); ctx.ellipse(px - 4, py + 4 + bob, 10, 8, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(px - 6, py + 6 + bob, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + 4, py + 5 + bob, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      // Generic block obstacle
      ctx.fillStyle = '#4a3828';
      ctx.beginPath(); ctx.roundRect(px - 20, py - 20, 40, 40, 4); ctx.fill();
      ctx.strokeStyle = '#6a5848';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(px - 20, py - 20, 40, 40, 4); ctx.stroke();
    }
    ctx.restore();
  });
}

// ─── Fireflies ────────────────────────────────────────────────────────────────
function _drawFireflies(ctx, cx, cy, t) {
  if (!G.fireflies || !G.fireflies.length) return;
  ctx.save();
  G.fireflies.forEach(f => {
    const sx = f.wx - cx;
    const sy = f.wy - cy;
    if (sx < -10 || sx > _advW + 10 || sy < -10 || sy > _advH + 10) return;

    // Pulse glow
    const pulse = (Math.sin(f.ph * 2.8) * 0.5 + 0.5);
    const alpha = 0.4 + pulse * 0.55;
    const gsize = f.sz * (1.4 + pulse * 0.9);

    // Outer glow halo
    ctx.globalAlpha = alpha * 0.35;
    ctx.fillStyle = '#c8f840';
    ctx.beginPath(); ctx.arc(sx, sy, gsize * 2.8, 0, Math.PI * 2); ctx.fill();

    // Core dot
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pulse > 0.6 ? '#eeff80' : '#a8e820';
    ctx.beginPath(); ctx.arc(sx, sy, gsize, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ─── Attack VFX ───────────────────────────────────────────────────────────────
// Uses G.atkAnim.on + G.heroClass + G.heroDir to draw class-specific effects
function _drawAttackVfx(ctx, cx, cy, t) {
  if (!G.atkAnim || !G.atkAnim.on) return;

  const px   = G.heroPX - cx + TS / 2;
  const py   = G.heroPY - cy + TS / 2;
  const dir  = G.heroDir || 'right';
  const cls  = G.heroClass || 'knight';

  // Direction deltas for positioning the effect
  const dx = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
  const dy = dir === 'down'  ? 1 : dir === 'up'   ? -1 : 0;

  // Angle from direction
  const angle = Math.atan2(dy, dx);

  // Attack progress 0→1 (atkAnim has no t so we drive by G.time)
  G.atkAnim.t = (G.atkAnim.t || 0);
  const prog  = Math.min(1, (G.atkAnim.t += 0.04));

  ctx.save();

  if (cls === 'knight') {
    // ── Slash arc ──
    const arcX = px + dx * TS * 0.7;
    const arcY = py + dy * TS * 0.7;
    const radius = 36 * prog;
    const alpha  = (1 - prog) * 0.9;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#e8f0ff';
    ctx.lineWidth = 5 - prog * 3;
    ctx.shadowColor = '#a0c8ff';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(arcX, arcY, radius, angle - 0.9, angle + 0.9);
    ctx.stroke();
    // Second thinner arc
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#d4af37';
    ctx.beginPath();
    ctx.arc(arcX, arcY, radius * 0.6, angle - 1.1, angle + 1.1);
    ctx.stroke();

  } else if (cls === 'ranger') {
    // ── Arrow projectile ──
    const dist   = prog * TS * 3.5;
    const ax     = px + dx * dist;
    const ay     = py + dy * dist;
    const alpha  = prog < 0.8 ? 1 : (1 - prog) * 5;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#c8a040';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#f5c518';
    ctx.shadowBlur = 8;
    // Shaft
    ctx.beginPath();
    ctx.moveTo(ax - dx * 18, ay - dy * 18);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    // Arrowhead
    ctx.fillStyle = '#f0d060';
    ctx.beginPath();
    ctx.moveTo(ax + dx * 8, ay + dy * 8);
    ctx.lineTo(ax + dy * 6 - dx * 4, ay - dx * 6 - dy * 4);
    ctx.lineTo(ax - dy * 6 - dx * 4, ay + dx * 6 - dy * 4);
    ctx.closePath(); ctx.fill();
    // Trail
    ctx.globalAlpha = alpha * 0.3;
    ctx.strokeStyle = '#f5c518';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(ax - dx * 12, ay - dy * 12);
    ctx.stroke();

  } else {
    // ── Mage orb ──
    const dist  = prog * TS * 3.2;
    const ox    = px + dx * dist;
    const oy    = py + dy * dist;
    const alpha = prog < 0.75 ? 1 : (1 - prog) * 4;
    const orb   = 10 + Math.sin(t * 12) * 3;

    ctx.globalAlpha = alpha * 0.25;
    ctx.fillStyle = '#c084fc';
    ctx.beginPath(); ctx.arc(ox, oy, orb * 2.5, 0, Math.PI * 2); ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath(); ctx.arc(ox, oy, orb, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ox - orb * 0.3, oy - orb * 0.3, orb * 0.35, 0, Math.PI * 2); ctx.fill();

    // Trail dots
    for (let i = 1; i <= 4; i++) {
      const td = dist * (1 - i * 0.18);
      ctx.globalAlpha = alpha * (0.12 + i * 0.04);
      ctx.fillStyle = '#a855f7';
      ctx.beginPath(); ctx.arc(px + dx * td, py + dy * td, 4 - i * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.shadowBlur  = 0;
}


// ─── Vignette overlay ────────────────────────────────────────────────────────
function _drawVignette(ctx) {
  const g = ctx.createRadialGradient(
    _advW / 2, _advH / 2, _advH * 0.38,
    _advW / 2, _advH / 2, _advH * 0.88,
  );
  g.addColorStop(0, 'transparent');
  g.addColorStop(1, 'rgba(0,0,0,0.38)');   // lighter than before (was 0.52)
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, _advW, _advH);
}

// ─── Ambient floating particles ───────────────────────────────────────────────
// Tiny drifting dots — no state needed, purely time-driven
const _AMBIENT_SEEDS = Array.from({ length: 48 }, (_, i) => i * 137.508);
const _AMBIENT_COLORS = ['#a0f060', '#d4f870', '#80e8a0', '#f0e060', '#c0f8d0', '#88d890'];

function _drawAmbientParticles(ctx, cx, cy, t) {
  if (!G.map || !G.map.length) return;
  const worldW = (G.map[0] ? G.map[0].length : 12) * TS;
  const worldH = G.map.length * TS;

  ctx.save();
  for (let i = 0; i < _AMBIENT_SEEDS.length; i++) {
    const seed  = _AMBIENT_SEEDS[i];
    const baseX = (seed * 47.3) % worldW;
    const baseY = (seed * 71.9) % worldH;

    // Slow upward drift that loops seamlessly
    const driftSpeed = 10 + (i % 6) * 4;
    const wx = baseX + Math.sin(t * 0.65 + seed * 0.11) * 16;
    const wy = ((baseY - t * driftSpeed + worldH * 10) % worldH);

    // Gentle side-to-side sway
    const sx = wx - cx + Math.cos(t * 0.45 + seed * 0.07) * 8;
    const sy = wy - cy;

    if (sx < -6 || sx > _advW + 6 || sy < -6 || sy > _advH + 6) continue;

    // Pulse: fade in/out
    const pulse = Math.sin(t * 1.8 + seed * 0.38) * 0.4 + 0.6;
    const alpha = pulse * (0.3 + (i % 4) * 0.07);
    const size  = 0.9 + (i % 5) * 0.28;

    ctx.globalAlpha = alpha;
    ctx.fillStyle   = _AMBIENT_COLORS[i % _AMBIENT_COLORS.length];
    ctx.beginPath();
    ctx.arc(sx, sy, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ─── Tile / walkability helpers (used by JavaEngine) ─────────────────────────
export function advCell(r, c) {
  if (!G.map[r]) return '#';
  return G.map[r][c] || '#';
}

export function advIsWall(ch) {
  return ch === 't' || ch === 'R' || ch === 'F' || ch === 'f'
      || ch === '#' || ch === ' ' || ch === 'w';
}

export function advIsDead(ch) { return ch === 'L' || ch === 'X'; }

export function advIsWalkable(ch) {
  return !advIsWall(ch) && !advIsDead(ch) && ch !== ' ' && ch !== 'w';
}

// ─── Particle helpers (used by JavaEngine) ────────────────────────────────────
export function spawnAdvParts(x, y, type, count) {
  for (var i = 0; i < (count || 8); i++) {
    var angle = Math.random() * Math.PI * 2;
    var speed = 60 + Math.random() * 130;
    G.particles.push({
      x, y,
      vx:    Math.cos(angle) * speed,
      vy:    Math.sin(angle) * speed - 90,
      life:  0.5 + Math.random() * 0.6,
      color: type === 'get' ? '#f5c518' : type === 'hit' ? '#ef4444' : type === 'magic' ? '#c084fc' : '#a855f7',
      size:  2 + Math.random() * 3.5,
    });
  }
}

export function spawnAdvTxt(x, y, text, color) {
  G.particles.push({
    x, y,
    vx:    0,
    vy:   -55,
    life:  1.4,
    color: color || '#f5c518',
    size:  0,
    label: text,
  });
}
