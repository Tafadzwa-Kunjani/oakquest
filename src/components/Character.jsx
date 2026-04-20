/**
 * Character.jsx — components/Character.jsx
 * React character display component for UI contexts (char creation, overlays).
 * The in-game canvas sprites are handled by gameEngine.js — this component
 * is for menus, dialogues, and any non-canvas UI context.
 *
 * Props:
 *   type       'hero' | 'npc' | 'enemy'   — character category
 *   heroClass  'knight' | 'ranger' | 'mage'  — used when type='hero'
 *   name       string                         — NPC/enemy identifier
 *   size       number                         — diameter in px (default 80)
 *   animated   bool                           — floating animation
 *   label      string                         — optional name label below
 */

import React from 'react';

// ─── Data ─────────────────────────────────────────────────────────────────────

const HERO_DATA = {
  knight: {
    emoji: '⚔️',
    bg:    'linear-gradient(135deg, #1a2840, #0e1828)',
    border:'#6080c0',
    glow:  'rgba(96,128,192,0.35)',
    label: 'Knight',
  },
  ranger: {
    emoji: '🏹',
    bg:    'linear-gradient(135deg, #102018, #081410)',
    border:'#40a060',
    glow:  'rgba(64,160,96,0.35)',
    label: 'Ranger',
  },
  mage: {
    emoji: '🔮',
    bg:    'linear-gradient(135deg, #1a0830, #100520)',
    border:'#a060c0',
    glow:  'rgba(160,96,192,0.4)',
    label: 'Mage',
  },
};

const NPC_DATA = {
  ribbit: {
    emoji: '🐸',
    bg:    'linear-gradient(135deg, #0a1810, #060e08)',
    border:'#40a840',
    glow:  'rgba(64,168,64,0.3)',
    label: 'Ribbit',
  },
  default: {
    emoji: '👤',
    bg:    'linear-gradient(135deg, #141428, #0a0a18)',
    border:'#4060a0',
    glow:  'rgba(64,96,160,0.3)',
    label: 'NPC',
  },
};

const ENEMY_DATA = {
  goblin: {
    emoji: '👺',
    bg:    'linear-gradient(135deg, #1a0808, #100404)',
    border:'#c04020',
    glow:  'rgba(192,64,32,0.35)',
    label: 'Goblin',
  },
  ogre: {
    emoji: '👹',
    bg:    'linear-gradient(135deg, #1a0c04, #100804)',
    border:'#a06030',
    glow:  'rgba(160,96,48,0.35)',
    label: 'Ogre',
  },
  default: {
    emoji: '💀',
    bg:    'linear-gradient(135deg, #140808, #0a0404)',
    border:'#804040',
    glow:  'rgba(128,64,64,0.3)',
    label: 'Enemy',
  },
};

function resolveData(type, heroClass, name) {
  if (type === 'hero') {
    return HERO_DATA[heroClass] || HERO_DATA.knight;
  }
  if (type === 'npc') {
    const key = (name || '').toLowerCase();
    return NPC_DATA[key] || NPC_DATA.default;
  }
  if (type === 'enemy') {
    const key = (name || heroClass || '').toLowerCase();
    return ENEMY_DATA[key] || ENEMY_DATA.default;
  }
  return HERO_DATA.knight;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Character({
  type      = 'hero',
  heroClass = 'knight',
  name,
  size      = 80,
  animated  = false,
  label,
}) {
  const data = resolveData(type, heroClass, name);
  const fontSize = Math.round(size * 0.5);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div
        className={animated ? 'character-float' : ''}
        style={{
          width:        size,
          height:       size,
          fontSize,
          background:   data.bg,
          border:       `2px solid ${data.border}`,
          borderRadius: '50%',
          display:      'flex',
          alignItems:   'center',
          justifyContent: 'center',
          boxShadow:    `0 0 16px ${data.glow}, 0 4px 20px rgba(0,0,0,0.5)`,
          userSelect:   'none',
          flexShrink:   0,
          transition:   'box-shadow 0.3s ease',
        }}
      >
        {data.emoji}
      </div>

      {(label || data.label) && (
        <div style={{
          fontFamily:   'var(--font-ui)',
          fontSize:     10,
          letterSpacing:'0.2em',
          color:        data.border,
          textTransform:'uppercase',
          opacity:      0.85,
        }}>
          {label || data.label}
        </div>
      )}
    </div>
  );
}

// ─── Hero avatar (larger, for char creation preview area) ─────────────────────

Character.Hero = function HeroAvatar({ heroClass = 'knight', size = 100 }) {
  return (
    <Character
      type="hero"
      heroClass={heroClass}
      size={size}
      animated
    />
  );
};

// ─── NPC portrait ─────────────────────────────────────────────────────────────

Character.NPC = function NPCAvatar({ name = 'Ribbit', size = 56 }) {
  return (
    <Character
      type="npc"
      name={name}
      size={size}
    />
  );
};
