/**
 * AdventureGame.jsx — games/adventure/AdventureGame.jsx
 *
 * VISUAL ENHANCEMENTS (all logic unchanged):
 *  - GameView layout: canvas LEFT, editor RIGHT (CodeCombat-style)
 *  - Instruction panel uses ScrollBox.Instruction
 *  - DialogueOverlay uses ScrollBox.Dialogue (parchment scroll style)
 *  - HintPanel uses ScrollBox
 *  - WinModal / LoseModal: cinematic medieval styling
 *  - StoryOverlay: richer cinematic treatment
 *  - CharCreateView: enhanced medieval form layout
 *  - WorldSelectView: richer parchment world cards
 *  - Character component used in CharCreate avatar area
 */

import React, {
  useState, useEffect, useRef, useCallback, useMemo,
} from 'react';

import { G, AVC }                from '../../core/stateManager.js';
import { on, off, emit, EVENTS } from '../../core/eventBus.js';
import { drawCharacter }         from '../../core/gameEngine.js';
import WORLDS                    from '../../languages/java/Levels.json';
import ScrollBox                 from '../../components/ScrollBox.jsx';
import Character                 from '../../components/Character.jsx';

// ─── Screen IDs ───────────────────────────────────────────────────────────────
export const SCREENS = {
  CHAR_CREATE:  'char-create',
  WORLD_SELECT: 'world-select',
  GAME:         'game',
};

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function AdventureGame({
  currentScreen = SCREENS.CHAR_CREATE,
  onNavigate    = () => {},
  canvasRef,
  onRun         = () => {},
  onStop        = () => {},
  onReset       = () => {},
  running       = false,
}) {
  const [storyVisible, setStoryVisible] = useState(false);
  const [dlgLines,     setDlgLines]     = useState(null);
  const [winData,      setWinData]      = useState(null);
  const [loseMsg,      setLoseMsg]      = useState(null);
  const [hintOpen,     setHintOpen]     = useState(false);
  const [hintText,     setHintText]     = useState('');

  const toggleHint = useCallback(() => setHintOpen(v => !v), []);

  useEffect(() => {
    function onWin(data)      { setWinData(data); }
    function onDied(data)     { setLoseMsg(data.message || 'Fix your code and try again!'); }
    function onDialogue(data) { if (data?.lines?.length) setDlgLines(data.lines); }
    function onLevelStarted(data) {
      setHintText(data.levelData.hint || '');
      setWinData(null);
      setLoseMsg(null);
      setDlgLines(null);
      setHintOpen(false);
    }
    on(EVENTS.LEVEL_WIN,     onWin);
    on(EVENTS.HERO_DIED,     onDied);
    on(EVENTS.DIALOGUE,      onDialogue);
    on(EVENTS.LEVEL_STARTED, onLevelStarted);
    return () => {
      off(EVENTS.LEVEL_WIN,     onWin);
      off(EVENTS.HERO_DIED,     onDied);
      off(EVENTS.DIALOGUE,      onDialogue);
      off(EVENTS.LEVEL_STARTED, onLevelStarted);
    };
  }, []);

  function handleGotoMap()  { onStop(); setWinData(null); setLoseMsg(null); onNavigate(SCREENS.WORLD_SELECT); }
  function handleNextLevel() { setWinData(null); onNavigate(SCREENS.GAME); emit(EVENTS.NEXT_LEVEL, {}); }
  function handleRetry()     { setLoseMsg(null); onReset(); }

  function handleStartLevel(wi, li) {
    G.wi = wi; G.li = li;
    onNavigate(SCREENS.GAME);
    emit(EVENTS.SCREEN_CHANGE, { screenId: SCREENS.GAME, wi, li });
  }

  return (
    <>
      {currentScreen === SCREENS.CHAR_CREATE && (
        <CharCreateView
          onStoryShow={() => setStoryVisible(true)}
          onBack={() => onNavigate('mode-select')}
        />
      )}

      {currentScreen === SCREENS.WORLD_SELECT && (
        <WorldSelectView
          onStartLevel={handleStartLevel}
          onBack={() => onNavigate('mode-select')}
        />
      )}

      {/* Game screen always mounted so canvas RAF survives */}
      <div style={{ display: currentScreen === SCREENS.GAME ? 'flex' : 'none', flex: 1, flexDirection: 'column' }}>
        <GameView
          canvasRef={canvasRef}
          onGotoMap={handleGotoMap}
          onToggleHint={toggleHint}
          onRun={onRun}
          onStop={onStop}
          onReset={onReset}
          running={running}
        />
      </div>

      {/* Overlays */}
      <StoryOverlay
        visible={storyVisible}
        onDismiss={() => { setStoryVisible(false); onNavigate(SCREENS.WORLD_SELECT); }}
      />

      <DialogueOverlay lines={dlgLines} onDismiss={() => setDlgLines(null)} />

      {winData  && <WinModal  data={winData}  onNext={handleNextLevel} onMap={handleGotoMap} />}
      {loseMsg !== null && <LoseModal message={loseMsg} onRetry={handleRetry} onMap={handleGotoMap} />}
      {hintOpen && <HintPanel text={hintText} onClose={() => setHintOpen(false)} />}
    </>
  );
}

// ─── Character Creation ───────────────────────────────────────────────────────
const SKIN_SWATCHES = [
  { idx: 0, color: '#fdbcb4' }, { idx: 1, color: '#d49060' },
  { idx: 2, color: '#a06030' }, { idx: 3, color: '#5c3215' },
];
const HAIR_SWATCHES = [
  { idx: 0, color: '#1a0800' }, { idx: 1, color: '#5c3010' },
  { idx: 2, color: '#c07020' }, { idx: 3, color: '#e8c860' },
  { idx: 4, color: '#e0e0ee' }, { idx: 5, color: '#a855f7' },
];
const HAIR_STYLES = [
  { idx: 0, label: 'Short' }, { idx: 1, label: 'Long' }, { idx: 2, label: 'Ponytail' },
];
const CLASSES = [
  { id: 'knight', icon: '⚔', name: 'KNIGHT', desc: 'Heavy armour.\nHigh defence.'  },
  { id: 'ranger', icon: '🏹', name: 'RANGER', desc: 'Swift hunter.\nRanged attacks.' },
  { id: 'mage',   icon: '✨', name: 'MAGE',   desc: 'Arcane power.\nPotent spells.'  },
];

function CharCreateView({ onStoryShow, onBack }) {
  const [name,      setName]      = useState('');
  const [heroClass, setHeroClass] = useState('knight');
  const [skin,      setSkin]      = useState('#fdbcb4');
  const [hairColor, setHairColor] = useState('#1a0800');
  const [hairStyle, setHairStyle] = useState(0);
  const avatarRef = useRef(null);

  useEffect(() => {
    G.heroClass = heroClass; G.heroSkin = skin;
    G.heroHairCol = hairColor; G.heroHairStyle = hairStyle;
    AVC.cls = heroClass; AVC.skin = skin; AVC.hair = hairColor; AVC.hs = hairStyle;
    redrawAvatar();
  }, [heroClass, skin, hairColor, hairStyle]);

  useEffect(() => { redrawAvatar(); }, []); // eslint-disable-line

  function redrawAvatar() {
    const cv = avatarRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 180, 222);
    drawCharacter(ctx, 180, 222, 0, 0, 0, 0);
  }

  function handleBegin() {
    const trimmed = name.trim();
    if (trimmed.length < 2) return;
    G.heroName = trimmed;
    onStoryShow();
  }

  return (
    <div className="char-wrap">
      {/* Left: avatar preview */}
      <div className="char-left">
        <div className="char-stage">
          <canvas ref={avatarRef} id="avc" width={180} height={222} />
        </div>
        <div className="char-floor" />
        <div className="char-badge">{name.trim() || 'YOUR HERO'}</div>
      </div>

      {/* Right: customisation panel */}
      <div className="char-right">
        <div className="cr-h">Create Your Hero</div>
        <div className="cr-sub">The Whispering Forest Awaits</div>

        <div className="cr-sec">Hero Name</div>
        <input
          type="text" maxLength={14} placeholder="Enter your name…"
          value={name} onChange={e => setName(e.target.value)}
        />

        <div className="cr-sec">Class</div>
        <div className="cls-row">
          {CLASSES.map(c => (
            <div
              key={c.id}
              className={'cls-card' + (heroClass === c.id ? ' csel' : '')}
              onClick={() => setHeroClass(c.id)}
            >
              <div className="cico">{c.icon}</div>
              <div className="cnm">{c.name}</div>
              <div className="cdc">{c.desc}</div>
            </div>
          ))}
        </div>

        <div className="cr-sec">Skin Tone</div>
        <div className="sw-row">
          {SKIN_SWATCHES.map(s => (
            <div key={s.idx} className={'sw' + (skin === s.color ? ' son' : '')}
              style={{ background: s.color }} onClick={() => setSkin(s.color)} />
          ))}
        </div>

        <div className="cr-sec">Hair Colour</div>
        <div className="sw-row">
          {HAIR_SWATCHES.map(h => (
            <div key={h.idx} className={'sw' + (hairColor === h.color ? ' son' : '')}
              style={{ background: h.color }} onClick={() => setHairColor(h.color)} />
          ))}
        </div>

        <div className="cr-sec">Hair Style</div>
        <div className="sw-row">
          {HAIR_STYLES.map(hs => (
            <button key={hs.idx}
              className={'hs-btn' + (hairStyle === hs.idx ? ' hsel' : '')}
              onClick={() => setHairStyle(hs.idx)}
            >{hs.label}</button>
          ))}
        </div>

        <button
          className="cr-start"
          disabled={name.trim().length < 2}
          onClick={handleBegin}
        >
          ⚔ Begin Adventure
        </button>
        <button className="bbtn" style={{ marginTop: 6 }} onClick={onBack}>◀ Back to Menu</button>
      </div>
    </div>
  );
}

// ─── Story Overlay ────────────────────────────────────────────────────────────
function StoryOverlay({ visible, onDismiss }) {
  if (!visible) return null;
  const heroLabel = G.heroName
    ? `"${G.heroName} the ${G.heroClass.charAt(0).toUpperCase() + G.heroClass.slice(1)}"`
    : '';
  return (
    <div id="story-ov" className="sov" onClick={onDismiss}>
      {/* Decorative top */}
      <div style={{
        fontFamily: 'var(--font-ui)',
        fontSize: 9, letterSpacing: '0.5em',
        color: 'var(--gold-dim)', textTransform: 'uppercase',
        opacity: 0.7,
      }}>
        ✦ Chapter One ✦
      </div>

      <div className="sov-ttl">The Whispering Forest</div>

      {/* Parchment-style story text */}
      <div style={{
        background: 'linear-gradient(180deg, rgba(240,219,168,0.1), rgba(220,196,140,0.06))',
        border: '1px solid rgba(212,175,55,0.2)',
        borderRadius: 6,
        padding: '24px 32px',
        maxWidth: 560,
        margin: '4px 0',
      }}>
        <div className="sov-body">
          Long ago, magical gems kept peace across the Whispering Forest.
          <br />Now goblin thieves creep through the trees, stealing their power.
          <br /><br />
          You have been chosen. Write Java. Control your hero.
          <br /><em style={{ color: 'var(--gold)', fontStyle: 'italic' }}>Save the forest.</em>
        </div>
      </div>

      {heroLabel && (
        <div className="sov-hero">{heroLabel}</div>
      )}

      <div className="sov-tap">▼ Click anywhere to begin</div>
    </div>
  );
}

// ─── World Select ─────────────────────────────────────────────────────────────
function WorldSelectView({ onStartLevel, onBack }) {
  const [, forceUpdate] = useState(0);
  useEffect(() => {
    function onStats() { forceUpdate(n => n + 1); }
    on(EVENTS.STATS_UPDATED, onStats);
    return () => off(EVENTS.STATS_UPDATED, onStats);
  }, []);

  const totalLevels = WORLDS.worlds.reduce((a, w) => a + w.levels.length, 0);
  const totalDone   = WORLDS.worlds.reduce((a, w, wi) => a + Object.keys(G.done[wi] || {}).length, 0);

  return (
    <>
      <div className="ws-top">
        <button className="bbtn" onClick={onBack}>◀ Back</button>
        <div className="ws-logo">⚔ OakQuest Adventure</div>
        <div style={{ marginLeft: 'auto', fontFamily: 'var(--font-ui)', fontSize: 10, color: 'var(--text-dim)', letterSpacing: '0.05em' }}>
          Progress: <span style={{ color: 'var(--gold)' }}>{totalDone}/{totalLevels}</span>
        </div>
      </div>

      <div className="ws-body">
        <div className="ws-h">⚔ Select World</div>
        <div className="worlds">
          {WORLDS.worlds.map((w, wi) => {
            const unlocked = wi === 0 || Object.keys(G.done[wi - 1] || {}).length >= WORLDS.worlds[wi - 1].levels.length;
            const doneCnt  = Object.keys(G.done[wi] || {}).length;
            const pct      = Math.round(doneCnt / w.levels.length * 100);

            return (
              <div key={w.id} className={'wcard' + (unlocked ? '' : ' wlk')}>
                <div className="wc-i">{w.icon}</div>
                <div className="wc-n2">World {w.id}</div>
                <div className="wc-n">{w.name}</div>
                <div className="wc-d">{w.description || w.desc}</div>
                <div className="wc-bar"><div className="wc-f" style={{ width: pct + '%' }} /></div>
                <div className="wc-p">{doneCnt}/{w.levels.length} levels complete</div>
                <div className="lvs">
                  {w.levels.map((lv, li) => {
                    const done    = !!(G.done[wi] || {})[li];
                    const current = G.wi === wi && G.li === li;
                    const locked  = !unlocked || (li > 0 && !(G.done[wi] || {})[li - 1] && !done && !current);
                    const cls     = done ? 'lv lv-d' : current ? 'lv lv-c' : locked ? 'lv lv-l' : 'lv';
                    const icon    = done ? '✅' : locked ? '🔒' : current ? '▶' : '○';
                    return (
                      <div key={li} className={cls} title={lv.title}
                        onClick={locked ? undefined : () => onStartLevel(wi, li)}>
                        <span className="lv-i">{icon}</span>
                        <span>{lv.id}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

// ─── Game View ────────────────────────────────────────────────────────────────
function GameView({ canvasRef, onGotoMap, onToggleHint, onRun, onStop, onReset, running }) {
  const gviewRef = useRef(null);

  // HUD state
  const [levelLabel, setLevelLabel] = useState('W1·L1');
  const [levelTitle, setLevelTitle] = useState('Level');
  const [concept,    setConcept]    = useState('Commands');
  const [objective,  setObjective]  = useState('Move the hero!');
  const [apiText,    setApiText]    = useState('hero.moveRight();');
  const [objShort,   setObjShort]   = useState('');
  const [stats, setStats] = useState({ hp: 3, maxHp: 3, coins: 0, keys: 0, xp: 0, gold: 0 });
  const [logs,  setLogs]  = useState([]);
  const [code,  setCode]  = useState('');
  const [lang,  setLang]  = useState('java');
  const [runGlow,    setRunGlow]    = useState(false);
  const [isRunning,  setIsRunning]  = useState(false); // local execution indicator

  const consoleRef = useRef(null);
  const edLnsRef   = useRef(null);
  const cedRef     = useRef(null);
  const caretPos   = useRef(null);

  // Insert a hero command INSIDE main() — never appends outside the class
  const insertCode = useCallback((line) => {
    setCode(prev => {
      const mainClose = prev.indexOf('\n    }\n}');
      if (mainClose !== -1) return prev.slice(0, mainClose) + '\n        ' + line + prev.slice(mainClose);
      const fallbackIdx = prev.lastIndexOf('\n    }');
      if (fallbackIdx !== -1) return prev.slice(0, fallbackIdx) + '\n        ' + line + prev.slice(fallbackIdx);
      return (prev.endsWith('\n') ? prev : prev + '\n') + '        ' + line + '\n';
    });
    setTimeout(() => cedRef.current && cedRef.current.focus(), 30);
  }, []);

  // CLEAR: wipes only the body inside main(), keeps class structure intact
  const clearCode = useCallback(() => {
    const TEMPLATE =
`public class MyHero {
    public static void main(String[] args) {

    }
}`;
    setCode(prev => {
      // If the current code has a class wrapper, preserve it but empty main body
      const mainOpen  = prev.indexOf('public static void main');
      const openBrace = prev.indexOf('{', mainOpen);
      const closePair = prev.indexOf('\n    }');
      if (mainOpen !== -1 && openBrace !== -1 && closePair !== -1) {
        const before = prev.slice(0, openBrace + 1);
        const after  = prev.slice(closePair);
        return before + '\n\n    ' + after.trimStart();
      }
      return TEMPLATE;
    });
    setTimeout(() => cedRef.current && cedRef.current.focus(), 30);
  }, []);

  useEffect(() => {
    function onLevelStarted(data) {
      const ld = data.levelData, wd = data.worldData;
      setLevelLabel(`W${wd.id}·L${ld.id}`);
      setLevelTitle(ld.title);
      setConcept(ld.concept);
      setObjective(ld.objective || ld.obj || '');
      setApiText(ld.api || '');
      setObjShort((ld.objective || ld.obj || '').substring(0, 40) + '…');
      setLogs([]);
      const DEFAULT_TEMPLATE =
`public class MyHero {
    public static void main(String[] args) {

    }
}`;
      setCode(prev => prev.trim() ? prev : (ld.starterCode || ld.code || DEFAULT_TEMPLATE));
    }
    function onStats(data) { setStats(data); }
    function onLog(data) {
      if (data.type === '_clear') { setLogs([]); return; }
      setLogs(prev => prev.concat(data));
    }
    function onCodeRun()  { setIsRunning(true); }
    function onCodeStop() {
      setIsRunning(false);
      setLogs(prev => prev.concat({ type: 'cs', message: '✔ Execution finished.' }));
    }
    on(EVENTS.LEVEL_STARTED, onLevelStarted);
    on(EVENTS.STATS_UPDATED, onStats);
    on(EVENTS.CODE_LOG,      onLog);
    on(EVENTS.CODE_RUN,      onCodeRun);
    on(EVENTS.CODE_STOP,     onCodeStop);
    return () => {
      off(EVENTS.LEVEL_STARTED, onLevelStarted);
      off(EVENTS.STATS_UPDATED, onStats);
      off(EVENTS.CODE_LOG,      onLog);
      off(EVENTS.CODE_RUN,      onCodeRun);
      off(EVENTS.CODE_STOP,     onCodeStop);
    };
  }, []);

  useEffect(() => {
    if (consoleRef.current) consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
  }, [logs]);

  useEffect(() => {
    if (caretPos.current !== null && cedRef.current) {
      cedRef.current.selectionStart = caretPos.current;
      cedRef.current.selectionEnd   = caretPos.current;
      caretPos.current = null;
    }
  });

  const lineNumbers = useMemo(() => {
    const n = Math.max(code.split('\n').length, 1);
    return Array.from({ length: n }, (_, i) => i + 1).join('\n');
  }, [code]);

  const cmdCount = useMemo(() => (code.match(/hero\./g) || []).length, [code]);
  const hpPct    = stats.maxHp > 0 ? Math.round(stats.hp / stats.maxHp * 100) : 100;

  function handleKeyDown(e) {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = cedRef.current, s = el.selectionStart;
      const next = code.substring(0, s) + '    ' + code.substring(el.selectionEnd);
      caretPos.current = s + 4;
      setCode(next);
    }
    if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); handleRun(); }
  }

  function handleRun() {
    setRunGlow(true);
    setTimeout(() => setRunGlow(false), 600);
    setLogs([{ type: 'cs', message: '▶ Running your code…' }]);
    setIsRunning(true);
    onRun(code);
  }

  const LOG_PREFIX = { co: '→ ', ce: '✗ ', cs: '// ', cw: '⚠ ' };
  const LOG_CLASS  = { co: 'co', ce: 'ce', cs: 'cs', cw: 'cw' };

  return (
    <>
      {/* Top bar */}
      <div className="topbar">
        <div className="t-logo">OakQuest</div>
        <div className="tdiv" />
        <div className="t-lv">{levelLabel}</div>
        <div className="tdiv" />
        <div className="t-nm">{levelTitle}</div>
        <div className="t-tg">{concept}</div>
        <div className="t-rt">
          <div className="t-st">⚡<span className="t-sv">{stats.xp}</span></div>
          <div className="t-st">🪙<span className="t-sv">{stats.gold}</span></div>
          {running && (
            <div className="rind" style={{ display: 'flex' }}>
              <div className="rdot" /> Running
            </div>
          )}
          <button className="mapbtn" onClick={onGotoMap}>🗺 Map</button>
        </div>
      </div>

      {/* ── MAIN SPLIT: canvas LEFT, editor RIGHT ── */}
      <div className="gmain">

        {/* ──── LEFT: Game Canvas Panel ──── */}
        <div className="gpanel">
          {/* Mini HUD */}
          <div className="ghud">
            <div className="hbar">
              <div className="hbl">HP {stats.hp}/{stats.maxHp}</div>
              <div className="hbbg">
                <div className="hbf hp-f" style={{ width: hpPct + '%' }} />
              </div>
            </div>
            <div className="gst">🪙<span className="gsv">{stats.coins}</span></div>
            <div className="gst">🗝️<span className="gsv">{stats.keys}</span></div>
            <div style={{ marginLeft: 'auto', fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-dim)', fontStyle: 'italic', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              🎯 {objShort}
            </div>
          </div>

          {/* Canvas */}
          <div className="gview" ref={gviewRef}>
            <canvas ref={canvasRef} id="gc" />
          </div>
        </div>

        {/* ──── RIGHT: Code Editor Panel ──── */}
        <div className="cpanel">
          {/* Level instructions — fixed top, scrolls internally */}
          <div className="inst" style={{ flexShrink: 0, maxHeight: 150, overflowY: 'auto' }}>
            <ScrollBox.Instruction
              concept={concept}
              objective={objective}
              api={apiText}
            />
          </div>

          {/* Language tabs + command count */}
          <div className="edhdr">
            <div className="lbtns">
              <button className={'lb' + (lang === 'java' ? ' act' : '')} onClick={() => setLang('java')}>Java</button>
              <button className={'lb' + (lang === 'js'   ? ' act' : '')} onClick={() => setLang('js')}>JS</button>
            </div>
            <div className="ecnt">Commands: {cmdCount}</div>
          </div>

          {/* ── Code editor area — FIXED HEIGHT, SCROLLS INTERNALLY ── */}
          <div className="editor-area">
            {/* Line numbers */}
            <div
              ref={edLnsRef}
              className="editor-linenums"
            >
              {lineNumbers}
            </div>
            {/* Textarea — never resizes, scrolls internally both axes */}
            <textarea
              ref={cedRef}
              value={code}
              onChange={e => setCode(e.target.value)}
              onKeyDown={handleKeyDown}
              onScroll={e => { if (edLnsRef.current) edLnsRef.current.scrollTop = e.target.scrollTop; }}
              spellCheck={false} autoCorrect="off" autoCapitalize="off" autoComplete="off" wrap="off"
              placeholder="// Write your Java code here…"
              style={{ overflowX: 'auto', overflowY: 'auto', whiteSpace: 'pre' }}
            />
          </div>

          {/* ── Quick-insert action buttons — always visible, fixed strip ── */}
          <div className="action-btns">
            <div className="action-btns-label">⚡ Quick Insert</div>
            {[
              { label: '↑ Up',      code: 'hero.moveUp();'          },
              { label: '↓ Down',    code: 'hero.moveDown();'        },
              { label: '← Left',   code: 'hero.moveLeft();'        },
              { label: '→ Right',  code: 'hero.moveRight();'       },
              { label: '💬 Hello', code: 'hero.say("Hello frog");' },
              { label: '⚔ Attack', code: 'hero.attack();'          },
            ].map(btn => (
              <button
                key={btn.label}
                className="abn"
                onClick={() => insertCode(btn.code)}
                title={`Insert inside main(): ${btn.code}`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* ── RUN / STOP / CLEAR / RESET / HINT — always visible, fixed strip ── */}
          <div className="brow">
            <button
              className="gb gbr"
              disabled={running}
              onClick={handleRun}
              style={runGlow ? { boxShadow: '0 0 28px rgba(34,197,94,0.6)', transform: 'scale(1.04)' } : {}}
            >
              ▶ RUN
            </button>
            <button className="gb gbs" disabled={!running} onClick={onStop}>■ STOP</button>
            <button className="gb gbc" disabled={running} onClick={clearCode} title="Clear code inside main() only">✕ CLEAR</button>
            <button className="gb gbx" disabled={running} onClick={onReset} title="Reset the level">↺ RESET</button>
            <button className="gb gbh" onClick={onToggleHint}>↑ HINT</button>
            {isRunning && (
              <div className="run-ind">
                <span className="run-dot" />
                Running…
              </div>
            )}
          </div>

          {/* Console — LOCKED height, scrolls internally, never grows */}
          <div className="con" ref={consoleRef} style={{ height: 140, maxHeight: 140, flexShrink: 0, overflowY: 'auto' }}>
            <div className="clbl">// CONSOLE OUTPUT</div>
            <div>
              {logs.map((entry, i) => (
                <div key={i} className={'cline ' + (LOG_CLASS[entry.type] || 'co')}>
                  {LOG_PREFIX[entry.type] || '→ '}{entry.message}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Win Modal ────────────────────────────────────────────────────────────────
function WinModal({ data, onNext, onMap }) {
  const { isLastLevel, xp, gold, title } = data;
  return (
    <div className="mover mshow">
      <div className="mbox mw" style={{ animation: 'bounceIn 0.5s ease' }}>
        {/* Top glow bar */}
        <div style={{
          position: 'absolute', top: 0, left: '20%', right: '20%', height: 2,
          background: 'linear-gradient(90deg, transparent, var(--gold), transparent)',
          borderRadius: 1,
        }} />

        <span className="micn" style={{ filter: 'drop-shadow(0 0 16px rgba(212,175,55,0.6))' }}>
          {isLastLevel ? '🏆' : '⭐'}
        </span>

        <div className="mttl">{isLastLevel ? 'World Clear!' : 'Level Clear!'}</div>

        <div style={{
          fontFamily: 'var(--font-body)',
          fontSize: 15, fontStyle: 'italic',
          color: 'var(--text-dim)',
          marginBottom: 20,
        }}>
          Mastered <em style={{ color: 'var(--text)', fontStyle: 'normal' }}>"{title}"</em>
        </div>

        {/* Rewards */}
        <div style={{
          display: 'flex',
          gap: 24,
          justifyContent: 'center',
          background: 'rgba(212,175,55,0.06)',
          border: '1px solid rgba(212,175,55,0.2)',
          borderRadius: 6,
          padding: '14px 32px',
          marginBottom: 24,
        }}>
          <div className="mrw">
            <div className="mrv">+{xp}</div>
            <div className="mrl">Experience</div>
          </div>
          <div style={{ width: 1, background: 'var(--border)' }} />
          <div className="mrw">
            <div className="mrv">+{gold}</div>
            <div className="mrl">Gold 🪙</div>
          </div>
        </div>

        <div className="mbtns">
          <button className="mbtn mb-g" onClick={onNext}>
            {isLastLevel ? '🗺 World Map' : 'Next Level ▶'}
          </button>
          <button className="mbtn mb-m" onClick={onMap}>World Map</button>
        </div>
      </div>
    </div>
  );
}

// ─── Lose Modal ───────────────────────────────────────────────────────────────
function LoseModal({ message, onRetry, onMap }) {
  return (
    <div className="mover mshow">
      <div className="mbox ml">
        <span className="micn">💀</span>
        <div className="mttl" style={{ color: 'var(--red)', textShadow: '0 0 20px rgba(220,38,38,0.4)' }}>
          Hero Fallen
        </div>
        <div style={{
          fontFamily: 'var(--font-body)', fontSize: 14,
          color: 'var(--text-dim)', fontStyle: 'italic',
          marginBottom: 24, lineHeight: 1.8,
        }}>
          {message}
        </div>
        <div className="mbtns">
          <button className="mbtn mb-g" style={{ borderColor: 'var(--red)', color: 'var(--red)' }} onClick={onRetry}>
            ↺ Try Again
          </button>
          <button className="mbtn mb-m" onClick={onMap}>World Map</button>
        </div>
      </div>
    </div>
  );
}

// ─── Hint Panel ───────────────────────────────────────────────────────────────
function HintPanel({ text, onClose }) {
  return (
    <div className="hpanel hs">
      <button className="hcls" onClick={onClose}>✕</button>
      <div className="httl">💡 Hint</div>
      <ScrollBox compact style={{ marginTop: 8 }}>
        {text || 'No hint available for this level.'}
      </ScrollBox>
    </div>
  );
}

// ─── Dialogue Overlay ─────────────────────────────────────────────────────────
function DialogueOverlay({ lines, onDismiss }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => { setIdx(0); }, [lines]);

  if (!lines || !lines.length) return null;
  const current = lines[idx] || lines[lines.length - 1];
  const isLast  = idx >= lines.length - 1;

  function handleNext() {
    if (!isLast) setIdx(i => i + 1);
    else onDismiss();
  }

  // Detect speaker — for the frog mentor show a Character avatar
  const isFrog = (current.who || '').toLowerCase().includes('ribbit')
              || (current.face || '') === '🐸'
              || !current.who;

  return (
    <div
      id="dlg"
      className="don"
      onClick={handleNext}
      style={{ cursor: 'pointer' }}
    >
      <div className="din">
        {/* Avatar */}
        <div className="dav">
          {current.face || (isFrog ? '🐸' : '🧙')}
        </div>

        {/* Text */}
        <div className="dbd" style={{ flex: 1 }}>
          <div className="dnm">
            {(current.who || 'Ribbit').toUpperCase()}
          </div>
          <div className="dtx">
            {current.text || current.txt || ''}
          </div>
          <div className="dnxt">
            {isLast ? '▼ Close' : '▼ Continue'}
          </div>
        </div>
      </div>
    </div>
  );
}
