/**
 * ScrollBox.jsx — components/ScrollBox.jsx
 * Medieval parchment scroll UI container.
 * Used for: level instructions, NPC dialogue hints, game lore.
 *
 * Props:
 *   title?     string  — label shown above the scroll content
 *   className? string  — extra CSS classes
 *   style?     object  — extra inline styles
 *   children   node    — scroll body content
 *   compact?   bool    — tighter padding variant
 */

import React from 'react';

export default function ScrollBox({ title, children, className = '', style = {}, compact = false }) {
  return (
    <div
      className={`scroll-box ${className}`}
      style={{
        padding: compact ? '14px 16px' : '20px 22px',
        margin: compact ? '0' : '2px 0',
        ...style,
      }}
    >
      {title && (
        <div className="scroll-title">
          {title}
        </div>
      )}
      <div className="scroll-content">
        {children}
      </div>
    </div>
  );
}

/**
 * ScrollBox.Instruction — specialised variant for level instructions.
 * Renders concept label, objective text, and API snippet inside a scroll.
 */
ScrollBox.Instruction = function ScrollInstruction({ concept, objective, api }) {
  return (
    <ScrollBox title={`📖 ${concept || 'Commands'}`} compact>
      {objective && (
        <p style={{ marginBottom: api ? 10 : 0, fontSize: 13, lineHeight: 1.8 }}>
          {objective}
        </p>
      )}
      {api && (
        <code style={{
          display: 'block',
          fontFamily: 'var(--font-code)',
          fontSize: 11,
          background: 'rgba(0,0,0,0.12)',
          padding: '6px 10px',
          borderRadius: 3,
          color: '#2a4018',
          whiteSpace: 'pre',
          overflowX: 'auto',
          borderLeft: '3px solid rgba(107,64,16,0.4)',
          lineHeight: 1.7,
        }}>
          {api}
        </code>
      )}
    </ScrollBox>
  );
};

/**
 * ScrollBox.Dialogue — compact variant for NPC speech overlay.
 */
ScrollBox.Dialogue = function ScrollDialogue({ speaker, text, isLast, onNext }) {
  return (
    <div
      onClick={onNext}
      style={{
        background: 'linear-gradient(180deg, #f0dba8 0%, #e8cd90 100%)',
        border: '2px solid #c8a860',
        borderRadius: 4,
        padding: '16px 20px',
        cursor: 'pointer',
        maxWidth: 640,
        boxShadow: '2px 4px 20px rgba(0,0,0,0.4)',
      }}
    >
      {speaker && (
        <div style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 10,
          letterSpacing: '0.25em',
          color: '#6b4010',
          textTransform: 'uppercase',
          marginBottom: 8,
          paddingBottom: 6,
          borderBottom: '1px solid rgba(107,64,16,0.25)',
        }}>
          {speaker}
        </div>
      )}
      <p style={{
        fontFamily: 'var(--font-body)',
        fontSize: 15,
        color: '#2c1a0e',
        lineHeight: 1.8,
        fontStyle: 'italic',
        margin: 0,
      }}>
        {text}
      </p>
      <div style={{
        fontFamily: 'var(--font-ui)',
        fontSize: 9,
        letterSpacing: '0.2em',
        color: '#8a6030',
        textTransform: 'uppercase',
        marginTop: 10,
        textAlign: 'right',
        animation: 'breathe 1.5s ease-in-out infinite',
      }}>
        {isLast ? '▼ Close' : '▼ Continue'}
      </div>
    </div>
  );
};
