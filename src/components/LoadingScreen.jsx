/**
 * LoadingScreen.jsx — components/LoadingScreen.jsx
 * Cinematic opening screen. Shows for ~2.5s then fades out.
 * Calls onDone() when ready to show the title screen.
 */

import React, { useEffect, useState } from 'react';

export default function LoadingScreen({ onDone }) {
  const [phase, setPhase] = useState('show'); // 'show' | 'fade'

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('fade'), 2200);
    const t2 = setTimeout(() => onDone(),         3000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onDone]);

  return (
    <div
      className={`loading-screen${phase === 'fade' ? ' loading-fade' : ''}`}
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        background: 'radial-gradient(ellipse 70% 60% at 50% 40%, #0d1a3a, #05070f)',
        zIndex: 1000,
        opacity: 1,
        transition: 'opacity 0.8s ease',
      }}
      style2={phase === 'fade' ? { opacity: 0, pointerEvents: 'none' } : {}}
    >
      {/* Rune ring */}
      <div style={{
        fontSize: 64,
        color: '#d4af37',
        animation: 'runeRotate 3s linear infinite',
        textShadow: '0 0 30px rgba(212,175,55,0.5), 0 0 60px rgba(212,175,55,0.2)',
        filter: 'drop-shadow(0 0 20px #d4af37)',
        lineHeight: 1,
        marginBottom: 8,
      }}>
        ⬡
      </div>

      {/* Title */}
      <div style={{
        fontFamily: 'var(--font-title)',
        fontSize: 'clamp(42px, 6vw, 72px)',
        fontWeight: 900,
        color: '#d4af37',
        letterSpacing: '0.14em',
        textShadow: '0 0 40px rgba(212,175,55,0.4), 0 0 80px rgba(212,175,55,0.15), 0 2px 8px rgba(0,0,0,0.9)',
        animation: 'shimmer 2s ease-in-out infinite',
      }}>
        OakQuest
      </div>

      {/* Subtitle */}
      <div style={{
        fontFamily: 'var(--font-ui)',
        fontSize: 12,
        letterSpacing: '0.45em',
        color: 'var(--text-dim)',
        textTransform: 'uppercase',
      }}>
        Coding Arcade
      </div>

      {/* Animated dots */}
      <div style={{ display: 'flex', gap: 8, marginTop: 32 }}>
        {[0, 0.2, 0.4].map((delay, i) => (
          <div
            key={i}
            style={{
              width: 6, height: 6,
              borderRadius: '50%',
              background: '#d4af37',
              animation: `dotPulse 1.4s ${delay}s ease-in-out infinite`,
              opacity: 0.4,
            }}
          />
        ))}
      </div>

      {/* Fade overlay */}
      {phase === 'fade' && (
        <div style={{
          position: 'absolute',
          inset: 0,
          background: '#05070f',
          animation: 'fadeIn 0.8s ease forwards',
          pointerEvents: 'none',
        }} />
      )}
    </div>
  );
}
