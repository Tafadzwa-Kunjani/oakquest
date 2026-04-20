/**
 * CharacterSelectScreen.jsx
 * Combined avatar selection + hero name screen.
 * Replaces both the old CharacterSelectScreen AND CharCreateView.
 *
 * Props:
 *   onBegin(selectedClass, heroName) — called when Begin Adventure clicked
 *   onBack()                         — back to mode select
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { G, AVC }        from '../../core/stateManager.js';
import { drawCharacter } from '../../core/gameEngine.js';

const CLASSES = [
  { id: 'knight', name: 'KNIGHT', desc: 'Sword & Shield',  color: '#60a8e8', glow: 'rgba(96,168,232,0.55)',  skin: '#e8c8a0', hair: '#2a1400', hs: 0 },
  { id: 'rogue',  name: 'ROGUE',  desc: 'Dual Daggers',    color: '#c084fc', glow: 'rgba(192,132,252,0.50)', skin: '#d4a878', hair: '#0a0408', hs: 2 },
  { id: 'mage',   name: 'MAGE',   desc: 'Magic Staff',     color: '#a78bfa', glow: 'rgba(167,139,250,0.55)', skin: '#d0bce8', hair: '#4a0080', hs: 1 },
  { id: 'orc',    name: 'ORC',    desc: 'War Hammer',      color: '#4ade80', glow: 'rgba(74,222,128,0.50)',  skin: '#4a7a1e', hair: '#1a2800', hs: 0 },
  { id: 'ranger', name: 'RANGER', desc: 'Swift Bow',       color: '#86efac', glow: 'rgba(134,239,172,0.50)', skin: '#c8a870', hair: '#3a2000', hs: 2 },
];

const _PARTS = Array.from({ length: 55 }, (_, i) => ({
  x: Math.random() * 100, y: Math.random() * 100,
  r: 0.8 + Math.random() * 2, vx: (Math.random() - 0.5) * 0.016,
  vy: -(0.01 + Math.random() * 0.022), ph: Math.random() * Math.PI * 2,
  color: ['#a0e870','#f0e060','#80d0f8','#c080f0','#f0b060'][i % 5],
}));

export default function CharacterSelectScreen({ onBegin, onBack }) {
  const [selected, setSelected] = useState(null);
  const [hovered,  setHovered]  = useState(null);
  const [name,     setName]     = useState('');

  const nameRef    = useRef(null);
  const bgRef      = useRef(null);
  const partsRef   = useRef(_PARTS.map(p => ({ ...p })));
  const canvasRefs = useRef(CLASSES.map(() => React.createRef()));

  const canBegin    = selected !== null && name.trim().length >= 2;
  const activeClass = CLASSES.find(c => c.id === selected);

  useEffect(() => {
    let raf;
    function frame(ts) {
      const bg = bgRef.current;
      if (bg) {
        const ctx = bg.getContext('2d');
        ctx.clearRect(0, 0, bg.width, bg.height);
        partsRef.current.forEach(p => {
          p.x += p.vx; p.y += p.vy; p.ph += 0.022;
          if (p.y < -2) p.y = 102;
          if (p.x < -2) p.x = 102;
          if (p.x > 102) p.x = -2;
          const a = (Math.sin(p.ph) * 0.35 + 0.55) * 0.65;
          const sx = (p.x / 100) * bg.width;
          const sy = (p.y / 100) * bg.height;
          ctx.save();
          ctx.globalAlpha = a; ctx.fillStyle = p.color;
          ctx.shadowColor = p.color; ctx.shadowBlur = p.r * 3;
          ctx.beginPath(); ctx.arc(sx, sy, p.r, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
      }
      CLASSES.forEach((cls, i) => {
        const cv = canvasRefs.current[i]?.current;
        if (!cv) return;
        const ctx = cv.getContext('2d');
        ctx.clearRect(0, 0, cv.width, cv.height);
        const sv = { cls: G.heroClass, skin: G.heroSkin, hair: G.heroHairCol, hs: G.heroHairStyle, time: G.time, state: G.heroState };
        G.heroClass = cls.id; G.heroSkin = cls.skin; G.heroHairCol = cls.hair; G.heroHairStyle = cls.hs;
        G.heroState = 'idle'; G.time = ts;
        drawCharacter(ctx, cv.width, cv.height, 0, -10, 0, 'right');
        G.heroClass = sv.cls; G.heroSkin = sv.skin; G.heroHairCol = sv.hair; G.heroHairStyle = sv.hs;
        G.time = sv.time; G.heroState = sv.state;
      });
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handlePick = useCallback((cls) => {
    setSelected(cls.id);
    G.heroClass = cls.id; G.heroSkin = cls.skin; G.heroHairCol = cls.hair; G.heroHairStyle = cls.hs;
    AVC.cls = cls.id; AVC.skin = cls.skin; AVC.hair = cls.hair; AVC.hs = cls.hs;
    setTimeout(() => nameRef.current?.focus(), 60);
  }, []);

  const handleBegin = useCallback(() => {
    if (!canBegin) return;
    const trimmed = name.trim();
    G.heroName = trimmed;
    if (activeClass) {
      G.heroClass = activeClass.id; G.heroSkin = activeClass.skin;
      G.heroHairCol = activeClass.hair; G.heroHairStyle = activeClass.hs;
    }
    onBegin(selected, trimmed);
  }, [canBegin, name, selected, activeClass, onBegin]);

  const onKeyDown = useCallback((e) => {
    if (e.key === 'Enter' && canBegin) handleBegin();
  }, [canBegin, handleBegin]);

  return (
    <div style={S.screen}>
      <canvas ref={bgRef} width={window.innerWidth} height={window.innerHeight} style={S.bgCanvas} />
      <button style={S.backBtn} onClick={onBack}>◀ Back</button>

      <div style={S.titleBlock}>
        <div style={S.eyebrow}>✦ OakQuest Adventure ✦</div>
        <h1 style={S.title}>SELECT YOUR AVATAR</h1>
        <p style={S.subtitle}>Choose your champion, then name your hero</p>
      </div>

      <div style={S.row}>
        {CLASSES.map((cls, i) => {
          const isSel = selected === cls.id;
          const isHov = hovered  === cls.id;
          return (
            <div
              key={cls.id}
              style={{
                ...S.card,
                ...(isSel ? S.cardSel(cls.color, cls.glow) : isHov ? S.cardHov(cls.color) : {}),
                transform: isSel ? 'translateY(-14px) scale(1.06)' : isHov ? 'translateY(-5px) scale(1.02)' : 'none',
              }}
              onClick={() => handlePick(cls)}
              onMouseEnter={() => setHovered(cls.id)}
              onMouseLeave={() => setHovered(null)}
            >
              <div style={{
                ...S.glowDisc,
                background: (isSel || isHov)
                  ? `radial-gradient(ellipse 70% 40% at 50% 100%, ${cls.glow}, transparent)`
                  : 'transparent',
              }} />
              <canvas ref={canvasRefs.current[i]} width={110} height={140} style={S.charCanvas} />
              <div style={{ ...S.pedestal, borderColor: isSel ? cls.color : 'rgba(255,255,255,0.1)', background: isSel ? `linear-gradient(180deg, ${cls.color}33, transparent)` : 'linear-gradient(180deg, rgba(255,255,255,0.05), transparent)' }} />
              <div style={{ ...S.charName, color: isSel ? cls.color : '#c8d8f0' }}>{cls.name}</div>
              <div style={S.charDesc}>{cls.desc}</div>
              {isSel && <div style={{ ...S.tick, borderColor: cls.color, color: cls.color }}>✓</div>}
            </div>
          );
        })}
      </div>

      <div style={S.bottomArea}>
        <div style={S.nameRow}>
          <input
            ref={nameRef}
            type="text" maxLength={14}
            placeholder="Enter your hero name…"
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={onKeyDown}
            style={{
              ...S.nameInput,
              borderColor: name.trim().length >= 2 ? (activeClass?.color || '#22c55e') : 'rgba(255,255,255,0.12)',
              boxShadow: name.trim().length >= 2 && activeClass ? `0 0 12px ${activeClass.color}40` : 'none',
            }}
          />
          <button
            style={{ ...S.beginBtn, ...(canBegin ? S.beginActive(activeClass?.color) : S.beginDisabled) }}
            disabled={!canBegin}
            onClick={handleBegin}
          >
            {canBegin ? `⚔ Begin as ${activeClass?.name}` : selected ? '— Enter a name —' : '— Choose a champion —'}
          </button>
        </div>
        {canBegin && <div style={S.hint}>Press Enter or click to start your adventure</div>}
      </div>
    </div>
  );
}

const S = {
  screen: { position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, background: 'radial-gradient(ellipse 80% 80% at 50% 30%, #0e1d30, #060b14 70%, #030608)', overflow: 'hidden', animation: 'fadeIn 0.45s ease' },
  bgCanvas: { position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.65 },
  backBtn: { position: 'absolute', top: 18, left: 20, zIndex: 10, fontFamily: "'Cinzel',serif", fontSize: 10, letterSpacing: '0.1em', color: 'rgba(200,216,240,0.5)', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, padding: '5px 12px', cursor: 'pointer' },
  titleBlock: { textAlign: 'center', zIndex: 2 },
  eyebrow: { fontFamily: "'Cinzel',serif", fontSize: 10, letterSpacing: '0.5em', color: 'rgba(212,175,55,0.5)', textTransform: 'uppercase', marginBottom: 5 },
  title: { fontFamily: "'Cinzel Decorative','Cinzel',serif", fontSize: 24, color: '#e8f0ff', letterSpacing: '0.15em', margin: 0, textShadow: '0 0 40px rgba(100,160,255,0.3)' },
  subtitle: { fontFamily: "'EB Garamond',serif", fontSize: 14, fontStyle: 'italic', color: 'rgba(180,200,230,0.45)', margin: '3px 0 0' },
  row: { display: 'flex', gap: 14, alignItems: 'flex-end', zIndex: 2, padding: '0 16px', flexWrap: 'nowrap' },
  card: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: 124, padding: '10px 8px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(10,16,30,0.7)', cursor: 'pointer', transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease', position: 'relative', userSelect: 'none' },
  cardSel: (color, glow) => ({ border: `1px solid ${color}`, background: 'rgba(10,16,30,0.92)', boxShadow: `0 0 28px ${glow}, 0 10px 36px rgba(0,0,0,0.6)` }),
  cardHov: (color) => ({ border: `1px solid ${color}50`, boxShadow: `0 0 14px ${color}25` }),
  glowDisc: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 54, borderRadius: '0 0 10px 10px', pointerEvents: 'none', transition: 'background 0.2s' },
  charCanvas: { display: 'block', imageRendering: 'pixelated', zIndex: 2, position: 'relative' },
  pedestal: { width: '76%', height: 7, borderRadius: '50%', border: '1px solid', marginTop: 3, marginBottom: 8, transition: 'all 0.2s' },
  charName: { fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', transition: 'color 0.18s', marginBottom: 3 },
  charDesc: { fontFamily: "'EB Garamond',serif", fontSize: 12, fontStyle: 'italic', color: 'rgba(160,180,210,0.6)', textAlign: 'center' },
  tick: { position: 'absolute', top: 7, right: 8, width: 18, height: 18, borderRadius: '50%', border: '1.5px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, fontFamily: 'monospace' },
  bottomArea: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 2, width: '100%', maxWidth: 700, padding: '0 16px', boxSizing: 'border-box' },
  nameRow: { display: 'flex', gap: 10, alignItems: 'stretch', width: '100%' },
  nameInput: { flex: 1, fontFamily: "'Fira Code','Courier New',monospace", fontSize: 14, background: 'rgba(5,10,20,0.88)', color: '#d6e2ff', border: '2px solid', borderRadius: 8, padding: '10px 16px', outline: 'none', transition: 'border-color 0.18s, box-shadow 0.18s', caretColor: '#22c55e' },
  beginBtn: { fontFamily: "'Cinzel',serif", fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', padding: '10px 22px', borderRadius: 8, border: '2px solid', cursor: 'pointer', transition: 'all 0.18s ease', whiteSpace: 'nowrap', textTransform: 'uppercase' },
  beginActive: (color) => ({ background: 'rgba(34,197,94,0.1)', borderColor: color || '#22c55e', color: color || '#22c55e', boxShadow: `0 0 20px ${color ? color + '55' : 'rgba(34,197,94,0.35)'}` }),
  beginDisabled: { background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.1)', color: 'rgba(180,200,230,0.28)', cursor: 'default' },
  hint: { fontFamily: "'EB Garamond',serif", fontSize: 12, fontStyle: 'italic', color: 'rgba(160,180,210,0.38)' },
};
