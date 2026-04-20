/**
 * CodeEditor.jsx  — editor/CodeEditor.jsx
 * Controlled textarea-based code editor.
 *
 * STABILIZATION CHANGES:
 *  - Fixed import: './CodeRunner' (was './codeRunner' — wrong case)
 *  - Removed: import from screenManager (screenManager doesn't exist in project)
 *  - Tab key now works via caretPosRef (React-safe pattern)
 *  - All props have safe defaults so it renders even if parent passes nothing
 */

import React, { useRef, useEffect, useMemo } from 'react';
import { parse } from './CodeRunner.js';

// ─── Language tab definitions ─────────────────────────────────────────────────
export const JAVA_LANGUAGES = [
  { id: 'java', label: 'JAVA' },
  { id: 'js',   label: 'JS'  },
];

// ─── Default button row ───────────────────────────────────────────────────────
export function defaultButtons({ onRun, onStop, onReset, onHint, running }) {
  return [
    { key: 'run',   label: '▶ RUN',    className: 'gb gbr', onClick: onRun,   disabled: !!running },
    { key: 'stop',  label: '■ STOP',   className: 'gb gbs', onClick: onStop,  disabled: !running  },
    { key: 'reset', label: '↺ RESET',  className: 'gb gbx', onClick: onReset, disabled: false     },
    { key: 'hint',  label: '💡 HINT',  className: 'gb gbh', onClick: onHint,  disabled: false     },
  ];
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function CodeEditor({
  code            = '',
  onChange,
  onRun,
  onStop,
  onReset,
  onHint,
  onParsed,
  running         = false,
  language        = 'java',
  onLanguageChange,
  languages       = JAVA_LANGUAGES,
  logs            = [],
  consoleLabel    = '// CONSOLE OUTPUT',
  consoleHeight   = 100,
  buttons,
  minHeight       = 200,
  fontSize        = 12,
  lineHeight      = 1.65,
  metricPattern   = /hero\./g,
  metricLabel     = 'Commands',
  placeholder     = '// Write your Java code here...',
}) {
  const textareaRef = useRef(null);
  const lineNumsRef = useRef(null);
  const consoleRef  = useRef(null);
  const caretPos    = useRef(null);   // for Tab key caret restoration

  // Parse on code change, forward to parent
  useEffect(() => {
    if (!onParsed) return;
    try { onParsed(parse(code)); } catch (_) {}
  }, [code, onParsed]);

  // Restore caret after Tab re-render
  useEffect(() => {
    if (caretPos.current !== null && textareaRef.current) {
      textareaRef.current.selectionStart = caretPos.current;
      textareaRef.current.selectionEnd   = caretPos.current;
      caretPos.current = null;
    }
  });

  // Auto-scroll console
  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [logs]);

  // Line numbers string
  const lineNumbers = useMemo(() => {
    const n = Math.max(code.split('\n').length, 1);
    return Array.from({ length: n }, (_, i) => i + 1).join('\n');
  }, [code]);

  // Command count
  const metricCount = useMemo(() =>
    (code.match(metricPattern) || []).length,
  [code, metricPattern]);

  // Resolve button row
  const resolvedButtons = useMemo(() => {
    if (buttons) return buttons;
    return defaultButtons({
      onRun:   handleRun,
      onStop:  onStop  || (() => {}),
      onReset: onReset || (() => {}),
      onHint:  onHint  || (() => {}),
      running,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buttons, running]);

  function handleRun() {
    if (running || !onRun) return;
    let actions = [];
    try { actions = parse(code); } catch (_) {}
    onRun(code, actions);
  }

  function handleChange(e) {
    if (onChange) onChange(e.target.value);
  }

  function handleKeyDown(e) {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el    = textareaRef.current;
      const start = el.selectionStart;
      const next  = code.substring(0, start) + '    ' + code.substring(el.selectionEnd);
      caretPos.current = start + 4;
      if (onChange) onChange(next);
    }
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
    }
  }

  function handleScroll(e) {
    if (lineNumsRef.current) {
      lineNumsRef.current.scrollTop = e.target.scrollTop;
    }
  }

  const LOG_PREFIX = { co: '→ ', ce: '✗ ', cs: '// ', cw: '⚠ ' };
  const LOG_CLASS  = { co: 'co', ce: 'ce', cs: 'cs', cw: 'cw' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>

      {/* Header: language tabs + metric */}
      <div className="edhdr">
        <div className="lbtns">
          {languages.map(lang => (
            <button
              key={lang.id}
              className={'lb' + (lang.id === language ? ' act' : '')}
              onClick={() => { if (onLanguageChange) onLanguageChange(lang.id); }}
            >
              {lang.label}
            </button>
          ))}
        </div>
        <div className="ecnt">{metricLabel}: {metricCount}</div>
      </div>

      {/* Editor: line numbers + textarea */}
      <div style={{
  display: 'flex',
  height: 300,        // ✅ FIXED HEIGHT
  minHeight: 300,
  maxHeight: 300,
  overflow: 'hidden',
  background: '#030608'
}}>
        <div
          ref={lineNumsRef}
          className="edlns"
          aria-hidden="true"
          style={{
            background: '#030608', color: '#1e3a5a', fontFamily: 'monospace',
            fontSize, lineHeight, padding: '10px 6px', borderRight: '1px solid #1a1a2e',
            userSelect: 'none', minWidth: 40, textAlign: 'right',
            overflow: 'hidden', whiteSpace: 'pre', flexShrink: 0,
          }}
        >
          {lineNumbers}
        </div>
        <textarea
          ref={textareaRef}
          id="ced"
          style={{
            flex: 1, background: '#030608', color: '#c8ddf5', fontFamily: 'monospace',
            fontSize, lineHeight, padding: '10px 12px', border: 'none', outline: 'none',
            resize: 'none', tabSize: 2, overflowY: 'auto', caretColor: '#f5c518',
            display: 'block', width: '100%', height: '100%', boxSizing: 'border-box',
          }}
          value={code}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onScroll={handleScroll}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          autoComplete="off"
          wrap="off"
          placeholder={placeholder}
        />
      </div>

      {/* Button row */}
      <div className="brow" style={{
  flexShrink: 0,
  display: 'flex',
  gap: '10px',
  padding: '10px',
  background: '#0b1220',
  borderTop: '1px solid #1a1a2e',
  position: 'relative',
  zIndex: 2
}}>
        {resolvedButtons.map(btn => (
          <button
            key={btn.key}
            className={btn.className}
            disabled={!!btn.disabled}
            onClick={btn.onClick || (() => {})}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Console */}
      <div
  className="con"
  ref={consoleRef}
  style={{
    height: 120,
    maxHeight: 120,
    overflowY: 'auto',
    overflowX: 'hidden',
    flexShrink: 0,
    background: '#02050a',
    borderTop: '1px solid #1a1a2e',
    padding: '8px'
  }}
>
        <div className="clbl">{consoleLabel}</div>
        <div id="cout" style={{
  fontFamily: 'monospace',
  fontSize: '12px',
  lineHeight: '1.4',
  overflowWrap: 'break-word'
}}>
          {logs.map((entry, i) => (
            <div key={i} className={'cline ' + (LOG_CLASS[entry.type] || 'co')}>
              {LOG_PREFIX[entry.type] || '→ '}{entry.message}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
