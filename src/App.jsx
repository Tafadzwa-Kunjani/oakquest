/**
 * App.jsx — Root component.
 *
 * GAMEPLAY FIX (UI unchanged):
 *
 * The previous useGameEngineBootstrap had two fatal bugs:
 *
 * Bug 1 — Canvas never initialized:
 *   useEffect(() => {...}, []) fired ONCE at App's initial mount.
 *   At that moment currentScreen='loading', isAdventure=false,
 *   AdventureGame was NOT rendered → canvasRef.current=null.
 *   The effect returned early. initAdventureCanvas + startAdvLoop were
 *   NEVER called. The [] effect won't re-run later. Result: _advCtx
 *   stays null → _advRender() returns on every frame → black canvas.
 *
 * Bug 2 — Canvas size never set:
 *   gviewRef was created inside the hook and returned, but App.jsx only
 *   destructured canvasRef.  gviewRef was never attached to any DOM node.
 *   gviewRef.current was always null → resize() returned immediately →
 *   setAdvSize never called → _advW=0, _advH=0 → _advRender returns
 *   early on !_advW || !_advH even when _advCtx is set.
 *
 * Fix — single [active] effect:
 *   When currentScreen becomes SCREENS.GAME, active=true.
 *   React commits the render BEFORE effects fire, so at that point
 *   canvasRef.current is the real <canvas> element (GameView always
 *   renders it — display:none/flex, never unmounted once AdventureGame
 *   mounts on char-create).
 *   We initialize here, start the loop, and size via canvas.parentElement.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { G, loadP }                  from './core/stateManager.js';
import { on, off, emit, EVENTS }     from './core/eventBus.js';
import {
  initAdventureCanvas,
  reinitAdventureCanvas,
  setAdvActive,
  setAdvSize,
  startAdvLoop,
}                                     from './core/gameEngine.js';
import { initLevel, runOQ, stopOQ }  from './languages/java/JavaEngine.js';
import AdventureGame, { SCREENS }    from './games/adventure/AdventureGame.jsx';
import CharacterSelectScreen         from './games/adventure/CharacterSelectScreen.jsx';
import Chess                         from './games/chess/Chess.jsx';
import CodingCatcher                 from './games/catcher/CodingCatcher.jsx';
import LoadingScreen                 from './components/LoadingScreen.jsx';
import WORLDS                        from './languages/java/Levels.json';

// ─── Bootstrap ───────────────────────────────────────────────────────────────
loadP();

// ─── Screen IDs ───────────────────────────────────────────────────────────────
const APP_SCREENS = {
  LOADING:       'loading',
  TITLE:         'title',
  MODE_SELECT:   'mode-select',
  AVATAR_SELECT: 'avatar-select',
  CHESS:         'chess',
  CATCHER:       'catcher',               // Coding Catcher — now live
  ADVENTURE:     SCREENS.CHAR_CREATE,
};

// ─── Canvas bootstrap hook (FIXED) ───────────────────────────────────────────
function useGameEngineBootstrap(currentScreen) {
  const canvasRef   = useRef(null);
  const loopStarted = useRef(false);
  const active      = currentScreen === SCREENS.GAME;

  useEffect(() => {
    // 1. Sync engine active flag on every screen change
    setAdvActive(active);

    if (!active) return;

    // 2. On EVERY activation (not just the first), refresh the canvas context.
    //    This is the black-screen fix: if user navigated away and back, the
    //    engine's internal _advCtx reference may be stale.  reinitAdventureCanvas
    //    always grabs a fresh context from the live DOM element.
    if (canvasRef.current) {
      if (!loopStarted.current) {
        // First time: full init + start the RAF loop
        loopStarted.current = true;
        initAdventureCanvas(canvasRef.current);
        startAdvLoop();
      } else {
        // Returning to game: re-acquire context (prevents black screen).
        reinitAdventureCanvas(canvasRef.current);
      }
    }

    // 3. Size the canvas to fill its container
    function resize() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth  || 0;
      const h = parent.clientHeight || 0;
      if (w > 10 && h > 10) setAdvSize(w, h);
    }

    resize();
    const t = setTimeout(resize, 120);
    window.addEventListener('resize', resize);

    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', resize);
    };
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  return { canvasRef };
}

// ─── Root App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [currentScreen, setCurrentScreen] = useState(APP_SCREENS.LOADING);
  const [running,       setRunning]        = useState(false);

  const { canvasRef } = useGameEngineBootstrap(currentScreen);
  const navigate = useCallback(id => setCurrentScreen(id), []);

  // Engine events → routing + run state
  useEffect(() => {
    function onNextLevel() {
      const wd = WORLDS.worlds[G.wi];
      if (G.li < wd.levels.length - 1) {
        G.li++;
        initLevel();
        setCurrentScreen(SCREENS.GAME);
      } else {
        setCurrentScreen(SCREENS.WORLD_SELECT);
      }
    }
    function onScreenChange(data) {
      if (!data?.screenId) return;
      setCurrentScreen(data.screenId);
      if (data.wi !== undefined) G.wi = data.wi;
      if (data.li !== undefined) G.li = data.li;
      if (data.screenId === SCREENS.GAME) setTimeout(() => initLevel(), 80);
    }
    function onRun()  { setRunning(true);  }
    function onStop() { setRunning(false); }

    on(EVENTS.NEXT_LEVEL,    onNextLevel);
    on(EVENTS.SCREEN_CHANGE, onScreenChange);
    on(EVENTS.CODE_RUN,      onRun);
    on(EVENTS.CODE_STOP,     onStop);

    return () => {
      off(EVENTS.NEXT_LEVEL,    onNextLevel);
      off(EVENTS.SCREEN_CHANGE, onScreenChange);
      off(EVENTS.CODE_RUN,      onRun);
      off(EVENTS.CODE_STOP,     onStop);
    };
  }, []);

  function handleRun(code)  { if (!running) runOQ(code); }
  function handleStop()     { stopOQ(); }
  function handleReset()    { initLevel(); }

  function handleAdventureNavigate(screenId) {
    navigate(screenId);
    if (screenId === SCREENS.GAME) setTimeout(() => initLevel(), 80);
  }

  // CHAR_CREATE is kept in the set so AdventureGame mounts early (for canvas bootstrap),
  // but routing never sends the user there — AVATAR_SELECT → WORLD_SELECT directly.
  const adventureScreens = new Set([SCREENS.CHAR_CREATE, SCREENS.WORLD_SELECT, SCREENS.GAME]);
  const isAdventure = adventureScreens.has(currentScreen);

  return (
    <div style={{ width: '100%', height: '100%', position: 'fixed', inset: 0, background: 'var(--bg-void)' }}>

      {currentScreen === APP_SCREENS.LOADING && (
        <LoadingScreen onDone={() => navigate(APP_SCREENS.TITLE)} />
      )}

      {currentScreen === APP_SCREENS.TITLE && (
        <TitleScreen onPlay={() => navigate(APP_SCREENS.MODE_SELECT)} />
      )}

      {currentScreen === APP_SCREENS.MODE_SELECT && (
        <ModeSelectScreen
          onBack={() => navigate(APP_SCREENS.TITLE)}
          onAdventure={() => navigate(APP_SCREENS.AVATAR_SELECT)}
          onChess={() => navigate(APP_SCREENS.CHESS)}
          onCatcher={() => navigate(APP_SCREENS.CATCHER)}
        />
      )}

      {/* ── Character/Avatar selection — combined with name input ── */}
      {currentScreen === APP_SCREENS.AVATAR_SELECT && (
        <CharacterSelectScreen
          onBegin={(_cls, _name) => navigate(SCREENS.WORLD_SELECT)}
          onBack={() => navigate(APP_SCREENS.MODE_SELECT)}
        />
      )}

      {currentScreen === APP_SCREENS.CHESS && (
        <Chess onBack={() => navigate(APP_SCREENS.MODE_SELECT)} />
      )}

      {currentScreen === APP_SCREENS.CATCHER && (
        <CodingCatcher onBack={() => navigate(APP_SCREENS.MODE_SELECT)} />
      )}

      {isAdventure && (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
          <AdventureGame
            currentScreen={currentScreen}
            onNavigate={handleAdventureNavigate}
            canvasRef={canvasRef}
            onRun={handleRun}
            onStop={handleStop}
            onReset={handleReset}
            running={running}
          />
        </div>
      )}
    </div>
  );
}

// ─── Title Screen (UI unchanged) ──────────────────────────────────────────────
function TitleScreen({ onPlay }) {
  const starsRef = useRef(null);
  const spawned  = useRef(false);

  useEffect(() => {
    if (spawned.current || !starsRef.current) return;
    spawned.current = true;
    for (let i = 0; i < 100; i++) {
      const el = document.createElement('div');
      const sz = 0.4 + Math.random() * 1.8;
      el.className = 'star';
      el.style.cssText = [
        `left:${Math.random() * 100}%`,
        `top:${Math.random() * 100}%`,
        `width:${sz}px`,
        `height:${sz}px`,
        `--d:${1.5 + Math.random() * 3}s`,
        `animation-delay:${Math.random() * 5}s`,
      ].join(';');
      starsRef.current.appendChild(el);
    }
  }, []);

  return (
    <div className="title-screen">
      <div id="stars" ref={starsRef} />
      <div style={{ fontFamily: 'var(--font-ui)', fontSize: 11, letterSpacing: '0.6em', color: 'var(--gold-dim)', opacity: 0.5, textTransform: 'uppercase', marginBottom: 8 }}>
        ✦ ᚷᚨᛗᛖ ✦
      </div>
      <div className="t-hero">🧙</div>
      <div className="t-oak">OAKQUEST</div>
      <div className="t-q">✦ Coding Arcade ✦</div>
      <div className="t-sub">
        Wield the power of code.<br />
        Command your hero. Conquer the realm.
      </div>
      <button className="tbtn" onClick={onPlay} style={{ marginTop: 12 }}>
        ⚔ Begin Your Quest
      </button>
      <div style={{ position: 'absolute', bottom: 24, fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-dim)', fontStyle: 'italic', opacity: 0.5, letterSpacing: '0.05em' }}>
        Write code. Watch it run. Learn to think like a hero.
      </div>
    </div>
  );
}

// ─── Mode Select (UI unchanged) ───────────────────────────────────────────────
function ModeSelectScreen({ onBack, onAdventure, onChess, onCatcher }) {
  return (
    <div style={{ width: '100%', height: '100%', background: 'radial-gradient(ellipse 60% 70% at 50% 40%, #141d35, #090c18)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28, animation: 'fadeIn 0.6s ease' }}>
      <div style={{ position: 'absolute', top: 20, left: 20 }}>
        <button className="bbtn" onClick={onBack}>◀ Back</button>
      </div>

      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontFamily: 'var(--font-ui)', fontSize: 10, letterSpacing: '0.5em', color: 'var(--gold-dim)', textTransform: 'uppercase' }}>
          Choose Your Path
        </div>
        <div className="mode-ttl">Select a Game</div>
      </div>

      <div className="mgrid">
        <div className="mcard" onClick={onAdventure}>
          <span className="mc-i">🧙</span>
          <div className="mc-n">OAKQUEST<br />ADVENTURE</div>
          <div className="mc-d">Enter the Whispering Forest. Create your hero, write Java, and watch every command come alive.</div>
          <div style={{ marginTop: 16, fontFamily: 'var(--font-ui)', fontSize: 9, letterSpacing: '0.2em', color: 'var(--gold)', textTransform: 'uppercase', opacity: 0.8 }}>⚔ Play Now</div>
        </div>

        <div className="mcard" onClick={onChess}>
          <span className="mc-i">♟️</span>
          <div className="mc-n">CHESS<br />ACADEMY</div>
          <div className="mc-d">Two players, one ancient board. No drag-and-drop — click to move. Think several steps ahead.</div>
          <div style={{ marginTop: 16, fontFamily: 'var(--font-ui)', fontSize: 9, letterSpacing: '0.2em', color: 'var(--gold)', textTransform: 'uppercase', opacity: 0.8 }}>♟ Play Now</div>
        </div>

        <div className="mcard" onClick={onCatcher}>
          <span className="mc-i">⌨️</span>
          <div className="mc-n">CODING<br />CATCHER</div>
          <div className="mc-d">Catch falling code lines in the right order to build real programs. Taught by Ribbit the Frog Mentor.</div>
          <div style={{ marginTop: 16, fontFamily: 'var(--font-ui)', fontSize: 9, letterSpacing: '0.2em', color: 'var(--gold)', textTransform: 'uppercase', opacity: 0.8 }}>⌨ Play Now</div>
        </div>
      </div>
    </div>
  );
}
