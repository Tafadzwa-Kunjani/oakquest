/**
 * Chess.jsx — games/chess/Chess.jsx
 * Two-player chess game with full legal move validation.
 * Medieval fantasy theme matching OakQuest UI.
 *
 * Features:
 *  - Click-to-move interface
 *  - Legal move highlighting (dots for empty, ring for captures)
 *  - All piece types: Pawn, Knight, Bishop, Rook, Queen, King
 *  - Pawn promotion (auto-promotes to Queen)
 *  - Check detection and display
 *  - Checkmate / stalemate detection
 *  - Move history display
 *  - Captured pieces tray
 *  - New game / Back to menu
 *
 * Props:
 *   onBack  fn() — navigate back to mode select
 */

import React, { useState, useEffect, useCallback } from 'react';

// ─── Piece Data ───────────────────────────────────────────────────────────────

const UNICODE = {
  K: { w: '♔', b: '♚' },
  Q: { w: '♕', b: '♛' },
  R: { w: '♖', b: '♜' },
  B: { w: '♗', b: '♝' },
  N: { w: '♘', b: '♞' },
  P: { w: '♙', b: '♟' },
};

const INITIAL_ORDER = ['R','N','B','Q','K','B','N','R'];

function createBoard() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let c = 0; c < 8; c++) {
    b[0][c] = { type: INITIAL_ORDER[c], color: 'b', moved: false };
    b[1][c] = { type: 'P', color: 'b', moved: false };
    b[6][c] = { type: 'P', color: 'w', moved: false };
    b[7][c] = { type: INITIAL_ORDER[c], color: 'w', moved: false };
  }
  return b;
}

// ─── Move Generation ──────────────────────────────────────────────────────────

function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

function getLegalMoves(board, row, col, enPassant) {
  const piece = board[row]?.[col];
  if (!piece) return [];
  const { type, color } = piece;
  const enemy = color === 'w' ? 'b' : 'w';
  const moves = [];

  const isEmpty  = (r, c) => inBounds(r, c) && !board[r][c];
  const isEnemy  = (r, c) => inBounds(r, c) && board[r][c]?.color === enemy;
  const canLand  = (r, c) => isEmpty(r, c) || isEnemy(r, c);

  const slide = (dr, dc) => {
    let r = row + dr, c = col + dc;
    while (inBounds(r, c)) {
      if (board[r][c]) {
        if (board[r][c].color !== color) moves.push([r, c]);
        break;
      }
      moves.push([r, c]);
      r += dr; c += dc;
    }
  };

  if (type === 'P') {
    const dir      = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    if (isEmpty(row + dir, col)) {
      moves.push([row + dir, col]);
      if (row === startRow && isEmpty(row + 2 * dir, col)) {
        moves.push([row + 2 * dir, col]);
      }
    }
    if (isEnemy(row + dir, col - 1)) moves.push([row + dir, col - 1]);
    if (isEnemy(row + dir, col + 1)) moves.push([row + dir, col + 1]);
    // En passant
    if (enPassant) {
      const [epr, epc] = enPassant;
      if (row + dir === epr && Math.abs(col - epc) === 1) {
        moves.push([epr, epc]);
      }
    }
  }

  if (type === 'R' || type === 'Q') {
    slide(-1, 0); slide(1, 0); slide(0, -1); slide(0, 1);
  }

  if (type === 'B' || type === 'Q') {
    slide(-1, -1); slide(-1, 1); slide(1, -1); slide(1, 1);
  }

  if (type === 'N') {
    [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr, dc]) => {
      if (canLand(row + dr, col + dc)) moves.push([row + dr, col + dc]);
    });
  }

  if (type === 'K') {
    [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr, dc]) => {
      if (canLand(row + dr, col + dc)) moves.push([row + dr, col + dc]);
    });
  }

  // Filter moves that would leave own king in check
  return moves.filter(([tr, tc]) => {
    const next = applyMove(board, row, col, tr, tc);
    return !isKingInCheck(next, color);
  });
}

function applyMove(board, fromR, fromC, toR, toC) {
  const next = board.map(row => [...row]);
  const piece = { ...next[fromR][fromC], moved: true };
  // Pawn promotion
  if (piece.type === 'P' && (toR === 0 || toR === 7)) piece.type = 'Q';
  next[toR][toC] = piece;
  next[fromR][fromC] = null;
  return next;
}

function findKing(board, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.type === 'K' && board[r][c]?.color === color) return [r, c];
    }
  }
  return null;
}

function isSquareAttacked(board, row, col, byColor) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== byColor) continue;
      const rawMoves = getRawMoves(board, r, c);
      if (rawMoves.some(([mr, mc]) => mr === row && mc === col)) return true;
    }
  }
  return false;
}

function getRawMoves(board, row, col) {
  const piece = board[row]?.[col];
  if (!piece) return [];
  const { type, color } = piece;
  const enemy = color === 'w' ? 'b' : 'w';
  const moves = [];
  const isEmpty  = (r, c) => inBounds(r, c) && !board[r][c];
  const isEnemy  = (r, c) => inBounds(r, c) && board[r][c]?.color === enemy;
  const canLand  = (r, c) => isEmpty(r, c) || isEnemy(r, c);
  const slide = (dr, dc) => {
    let r = row + dr, c = col + dc;
    while (inBounds(r, c)) {
      if (board[r][c]) { if (board[r][c].color !== color) moves.push([r,c]); break; }
      moves.push([r, c]); r += dr; c += dc;
    }
  };
  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1;
    if (isEnemy(row + dir, col - 1)) moves.push([row + dir, col - 1]);
    if (isEnemy(row + dir, col + 1)) moves.push([row + dir, col + 1]);
    if (isEmpty(row + dir, col)) moves.push([row + dir, col]);
  }
  if (type === 'R' || type === 'Q') { slide(-1,0); slide(1,0); slide(0,-1); slide(0,1); }
  if (type === 'B' || type === 'Q') { slide(-1,-1); slide(-1,1); slide(1,-1); slide(1,1); }
  if (type === 'N') {
    [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr,dc]) => {
      if (canLand(row+dr, col+dc)) moves.push([row+dr, col+dc]);
    });
  }
  if (type === 'K') {
    [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc]) => {
      if (canLand(row+dr, col+dc)) moves.push([row+dr, col+dc]);
    });
  }
  return moves;
}

function isKingInCheck(board, color) {
  const king = findKing(board, color);
  if (!king) return false;
  const enemy = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, king[0], king[1], enemy);
}

function hasAnyLegalMove(board, color, enPassant) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === color) {
        if (getLegalMoves(board, r, c, enPassant).length > 0) return true;
      }
    }
  }
  return false;
}

function colToFile(c) { return String.fromCharCode(97 + c); }
function rowToRank(r) { return String(8 - r); }
function moveToAN(piece, fromR, fromC, toR, toC, captured) {
  const p = piece.type !== 'P' ? piece.type : '';
  const cap = captured ? 'x' : '';
  const file = piece.type === 'P' && captured ? colToFile(fromC) : '';
  return `${p}${file}${cap}${colToFile(toC)}${rowToRank(toR)}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

const INIT = {
  board:      createBoard(),
  turn:       'w',
  selected:   null,  // [r,c]
  legalMoves: [],
  lastMove:   null,  // { from, to }
  enPassant:  null,  // [r,c] target square
  check:      false,
  mate:       false, // checkmate
  stale:      false, // stalemate
  history:    [],
  captured:   { w: [], b: [] },
  winner:     null,
};

export default function Chess({ onBack }) {
  const [state,      setState]    = useState(INIT);
  const [chessMode,  setChessMode]  = useState('click'); // 'click' | 'code'
  const [gameMode,   setGameMode]   = useState('pvp');   // 'pvp' | 'ai'
  const [codeInput,  setCodeInput]  = useState('');
  const [codeMsg,    setCodeMsg]    = useState('');
  const [aiThinking, setAiThinking] = useState(false);   // "AI thinking…" indicator

  const handleNewGame = useCallback(() => {
    setState(INIT);
    setCodeInput('');
    setCodeMsg('');
    setAiThinking(false);
  }, []);

  // ── AI move engine ────────────────────────────────────────────────────────
  // Strategy: prefer captures, fall back to random legal move.
  const makeAIMove = useCallback(() => {
    setState(prev => {
      // Safety guards — never crash the board
      if (!prev || !prev.board || prev.mate || prev.stale || prev.turn !== 'b') return prev;
      try {
      const { board, enPassant } = prev;

      // Gather every legal move for black
      const allMoves = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = board[r]?.[c];
          if (piece && piece.color === 'b') {
            getLegalMoves(board, r, c, enPassant).forEach(([tr, tc]) =>
              allMoves.push({ fromR: r, fromC: c, toR: tr, toC: tc })
            );
          }
        }
      }
      if (!allMoves.length) return prev;

      // Prioritise captures
      const captures = allMoves.filter(m => board[m.toR]?.[m.toC] !== null);
      const chosen   = captures.length
        ? captures[Math.floor(Math.random() * captures.length)]
        : allMoves[Math.floor(Math.random() * allMoves.length)];

      const movingPiece   = board[chosen.fromR][chosen.fromC];
      const capturedPiece = board[chosen.toR][chosen.toC];
      const nextBoard     = applyMove(board, chosen.fromR, chosen.fromC, chosen.toR, chosen.toC);

      let nextEnPassant = null;
      if (movingPiece.type === 'P' && Math.abs(chosen.fromR - chosen.toR) === 2)
        nextEnPassant = [(chosen.fromR + chosen.toR) / 2, chosen.toC];

      const newCaptured = { ...prev.captured };
      if (capturedPiece) newCaptured['b'] = [...newCaptured['b'], capturedPiece.type];

      const nextTurn = 'w';
      const inCheck  = isKingInCheck(nextBoard, nextTurn);
      const hasMove  = hasAnyLegalMove(nextBoard, nextTurn, nextEnPassant);
      const isMate   = inCheck && !hasMove;
      const isStale  = !inCheck && !hasMove;

      // Build notation in assembly format: MOV E2,E4 style shown in history
      const colToFileCap = c => String.fromCharCode(65 + c); // A-H uppercase
      const assemblyStr  = `MOV ${colToFileCap(chosen.fromC)}${8 - chosen.fromR},${colToFileCap(chosen.toC)}${8 - chosen.toR}`;
      const notation     = moveToAN(movingPiece, chosen.fromR, chosen.fromC, chosen.toR, chosen.toC, capturedPiece);

      return {
        ...prev,
        board:      nextBoard,
        turn:       nextTurn,
        selected:   null,
        legalMoves: [],
        lastMove:   { from: [chosen.fromR, chosen.fromC], to: [chosen.toR, chosen.toC] },
        enPassant:  nextEnPassant,
        check:      inCheck,
        mate:       isMate,
        stale:      isStale,
        history:    [...prev.history, { turn: 'b', notation, assembly: assemblyStr }],
        captured:   newCaptured,
        winner:     isMate ? 'b' : null,
      };
      } catch (err) {
        console.error('[Chess] AI move failed:', err);
        return prev;
      }
    });
    setAiThinking(false);
  }, []);

  // ── Trigger AI after every white move ────────────────────────────────────
  useEffect(() => {
    if (gameMode !== 'ai') return;
    if (state.turn !== 'b') return;
    if (state.mate || state.stale) return;
    setAiThinking(true);
    const t = setTimeout(makeAIMove, 500); // 500ms delay for UX
    return () => clearTimeout(t);
  }, [gameMode, state.turn, state.mate, state.stale, makeAIMove]);

  // ── Code Mode: parse "MOV A2,A4" ─────────────────────────────────────────
  const parseChessCode = useCallback((input) => {
    const clean = input.trim().toUpperCase().replace(/\s+/g, '');
    // Accept: MOV A2,A4  or  MOVE A2,A4  (comma separator)
    const m = clean.match(/^MOV(?:E)?([A-H][1-8]),([A-H][1-8])$/);
    if (!m) {
      setCodeMsg('❌ Syntax: MOV A2,A4  (comma between squares, columns A-H, rows 1-8)');
      return null;
    }
    const fromFile = m[1].charCodeAt(0) - 65;   // A=0 … H=7
    const fromRank = 8 - parseInt(m[1][1]);      // rank 1=row7, rank 8=row0
    const toFile   = m[2].charCodeAt(0) - 65;
    const toRank   = 8 - parseInt(m[2][1]);
    return { fromR: fromRank, fromC: fromFile, toR: toRank, toC: toFile };
  }, []);

  const handleCodeSubmit = useCallback(() => {
    const move = parseChessCode(codeInput);
    if (!move) return;

    setState(prev => {
      if (prev.mate || prev.stale) {
        setCodeMsg('⚠ Game over. Start a new game.');
        return prev;
      }
      const { board, turn, enPassant } = prev;
      const piece = board[move.fromR]?.[move.fromC];

      if (!piece) {
        const fromSq = codeInput.trim().toUpperCase().replace(/\s+/g,'').replace(/^MOV(?:E)?/,'').split(',')[0] || '?';
        setCodeMsg(`❌ No piece at ${fromSq}`);
        return prev;
      }
      if (piece.color !== turn) {
        setCodeMsg(`❌ That's ${piece.color === 'w' ? 'White' : 'Black'}'s piece — it's ${turn === 'w' ? 'White' : 'Black'}'s turn.`);
        return prev;
      }
      const legalMoves = getLegalMoves(board, move.fromR, move.fromC, enPassant);
      const isLegal    = legalMoves.some(([r, c]) => r === move.toR && c === move.toC);
      if (!isLegal) {
        setCodeMsg(`❌ Illegal move for ${piece.type} at that square.`);
        return prev;
      }

      // Execute the move
      const movingPiece  = board[move.fromR][move.fromC];
      const captured     = board[move.toR][move.toC];
      const nextBoard    = applyMove(board, move.fromR, move.fromC, move.toR, move.toC);
      let   nextEnPassant = null;
      if (movingPiece.type === 'P' && Math.abs(move.fromR - move.toR) === 2) {
        nextEnPassant = [(move.fromR + move.toR) / 2, move.toC];
      }
      const newCaptured = { ...prev.captured };
      if (captured) newCaptured[turn] = [...newCaptured[turn], captured.type];
      const nextTurn  = turn === 'w' ? 'b' : 'w';
      const inCheck   = isKingInCheck(nextBoard, nextTurn);
      const hasMove   = hasAnyLegalMove(nextBoard, nextTurn, nextEnPassant);
      const isMate    = inCheck && !hasMove;
      const isStale   = !inCheck && !hasMove;
      const notation  = moveToAN(movingPiece, move.fromR, move.fromC, move.toR, move.toC, captured);
      const newHistory = [...prev.history, { turn, notation }];

      setCodeMsg(`✅ ${notation} — ${inCheck ? '⚠ Check!' : isMate ? '♟ Checkmate!' : 'OK'}`);
      setCodeInput('');
      return {
        ...prev,
        board:      nextBoard,
        turn:       nextTurn,
        selected:   null,
        legalMoves: [],
        lastMove:   { from: [move.fromR, move.fromC], to: [move.toR, move.toC] },
        enPassant:  nextEnPassant,
        check:      inCheck,
        mate:       isMate,
        stale:      isStale,
        history:    newHistory,
        captured:   newCaptured,
        winner:     isMate ? turn : null,
      };
    });
  }, [codeInput, parseChessCode]);

  const handleCellClick = useCallback((row, col) => {
    if (chessMode !== 'click') return;  // disabled in code mode
    if (gameMode === 'ai' && state.turn === 'b') return; // AI's turn — no human clicks
    setState(prev => {
      if (prev.mate || prev.stale) return prev;

      const { board, turn, selected, legalMoves, enPassant } = prev;
      const piece = board[row][col];

      // Clicking a legal move destination → execute move
      if (selected && legalMoves.some(([mr, mc]) => mr === row && mc === col)) {
        const [fromR, fromC] = selected;
        const movingPiece    = board[fromR][fromC];
        const captured       = board[row][col];

        const nextBoard = applyMove(board, fromR, fromC, row, col);

        // En passant capture
        let nextEnPassant = null;
        if (movingPiece.type === 'P' && Math.abs(fromR - row) === 2) {
          nextEnPassant = [(fromR + row) / 2, col];
        }

        const newCaptured = { ...prev.captured };
        if (captured) {
          newCaptured[turn] = [...newCaptured[turn], captured.type];
        }

        const nextTurn  = turn === 'w' ? 'b' : 'w';
        const inCheck   = isKingInCheck(nextBoard, nextTurn);
        const hasMove   = hasAnyLegalMove(nextBoard, nextTurn, nextEnPassant);
        const isMate    = inCheck && !hasMove;
        const isStale   = !inCheck && !hasMove;

        const notation  = moveToAN(movingPiece, fromR, fromC, row, col, captured);
        const newHistory = [...prev.history, { turn, notation }];

        return {
          ...prev,
          board:      nextBoard,
          turn:       nextTurn,
          selected:   null,
          legalMoves: [],
          lastMove:   { from: [fromR, fromC], to: [row, col] },
          enPassant:  nextEnPassant,
          check:      inCheck,
          mate:       isMate,
          stale:      isStale,
          history:    newHistory,
          captured:   newCaptured,
          winner:     isMate ? turn : null,
        };
      }

      // Clicking own piece → select it
      if (piece && piece.color === turn) {
        const moves = getLegalMoves(board, row, col, enPassant);
        return { ...prev, selected: [row, col], legalMoves: moves };
      }

      // Clicking empty / enemy → deselect
      return { ...prev, selected: null, legalMoves: [] };
    });
  }, [chessMode, gameMode, state.turn]);

  const { board, turn, selected, legalMoves, lastMove, check, mate, stale, history, captured, winner } = state;

  // Fallback: if board somehow isn't ready, show a loading state instead of blank screen
  if (!board || board.length !== 8) {
    return (
      <div className="chess-screen" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontFamily: 'var(--font-ui)', fontSize: 14, color: 'var(--text-dim)', letterSpacing: '0.2em' }}>
          ♟ Loading Chess…
        </div>
      </div>
    );
  }

  const isSelected   = (r, c) => chessMode === 'click' && selected?.[0] === r && selected?.[1] === c;
  const isLegal      = (r, c) => chessMode === 'click' && legalMoves.some(([mr, mc]) => mr === r && mc === c);
  const isLastMove   = (r, c) => lastMove && (
    (lastMove.from[0] === r && lastMove.from[1] === c) ||
    (lastMove.to[0]   === r && lastMove.to[1]   === c)
  );
  const isCaptureMove = (r, c) => isLegal(r, c) && board[r][c] !== null;

  return (
    <div className="chess-screen">
      {/* Topbar */}
      <div className="chess-topbar">
        <button className="bbtn" onClick={onBack}>◀ BACK</button>
        <div className="chess-logo">♟ Chess Academy</div>

        {/* Game mode toggle: PvP ↔ AI */}
        <div style={{ display: 'flex', gap: 6, marginLeft: 20 }}>
          {[
            { id: 'pvp', label: '👥 PvP', title: 'Player vs Player' },
            { id: 'ai',  label: '🤖 AI',  title: 'Player vs Computer' },
          ].map(m => (
            <button
              key={m.id}
              title={m.title}
              onClick={() => { setGameMode(m.id); handleNewGame(); }}
              style={{
                fontFamily: 'var(--font-ui)', fontSize: 9, letterSpacing: '0.1em',
                padding: '4px 10px', borderRadius: 4, cursor: 'pointer',
                textTransform: 'uppercase',
                background: gameMode === m.id ? 'rgba(212,175,55,0.22)' : 'rgba(255,255,255,0.04)',
                border: gameMode === m.id ? '1px solid rgba(212,175,55,0.55)' : '1px solid var(--border)',
                color: gameMode === m.id ? 'var(--gold)' : 'var(--text-dim)',
                transition: 'all 0.14s',
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div style={{ marginLeft: 'auto', fontFamily: 'var(--font-ui)', fontSize: 10, color: 'var(--text-dim)', letterSpacing: '0.15em' }}>
          {aiThinking
            ? <span style={{ color: '#a78bfa', animation: 'runPulse 1s ease-in-out infinite' }}>🤖 AI thinking…</span>
            : gameMode === 'ai' ? 'YOU ARE WHITE' : 'TWO PLAYERS — ONE BOARD'}
        </div>
      </div>

      {/* Body */}
      <div className="chess-body">

        {/* Board */}
        <div className="chess-board-wrap">
          {/* Rank labels top */}
          <div style={{ display: 'flex', width: 'min(64vmin, 560px)', justifyContent: 'space-around', paddingLeft: 4 }}>
            {'abcdefgh'.split('').map(f => (
              <div key={f} style={{ fontFamily: 'var(--font-ui)', fontSize: 10, color: 'var(--text-dim)', width: 0, textAlign: 'center' }}>{f}</div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 0 }}>
            {/* File labels left */}
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-around', width: 16, alignItems: 'center' }}>
              {[8,7,6,5,4,3,2,1].map(n => (
                <div key={n} style={{ fontFamily: 'var(--font-ui)', fontSize: 10, color: 'var(--text-dim)' }}>{n}</div>
              ))}
            </div>

            <div className="chess-board">
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const light    = (r + c) % 2 === 0;
                  const sel      = isSelected(r, c);
                  const legal    = isLegal(r, c);
                  const capMove  = isCaptureMove(r, c);
                  const lm       = isLastMove(r, c);

                  let cellClass = `chess-cell ${light ? 'light' : 'dark'}`;
                  if (sel)     cellClass += ' selected';
                  if (lm && !sel) cellClass += ' last-move';
                  if (legal && !capMove) cellClass += ' legal';
                  if (capMove) cellClass += ' legal-capture';

                  return (
                    <div
                      key={`${r}-${c}`}
                      className={cellClass}
                      onClick={() => handleCellClick(r, c)}
                    >
                      {cell && (
                        <span className={`chess-piece ${cell.color}`}>
                          {UNICODE[cell.type][cell.color]}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="chess-sidebar">

          {/* Mode toggle */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
            {['click', 'code'].map(m => (
              <button
                key={m}
                onClick={() => setChessMode(m)}
                style={{
                  flex: 1,
                  fontFamily: 'var(--font-ui)', fontSize: 10, letterSpacing: '0.12em',
                  padding: '6px 0', borderRadius: 4, cursor: 'pointer',
                  textTransform: 'uppercase',
                  background: chessMode === m ? 'rgba(212,175,55,0.2)' : 'rgba(255,255,255,0.04)',
                  border: chessMode === m ? '1px solid rgba(212,175,55,0.5)' : '1px solid var(--border)',
                  color: chessMode === m ? 'var(--gold)' : 'var(--text-dim)',
                  transition: 'all 0.15s',
                }}
              >
                {m === 'click' ? '🖱 Click' : '💻 Code'}
              </button>
            ))}
          </div>

          {/* Code Mode input */}
          {chessMode === 'code' && (
            <div style={{
              background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(212,175,55,0.2)',
              borderRadius: 6, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8,
            }}>
              <div style={{ fontFamily: 'var(--font-ui)', fontSize: 9, color: 'var(--text-dim)', letterSpacing: '0.2em', textTransform: 'uppercase' }}>
                Assembly Move Command
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-dim)', fontStyle: 'italic' }}>
                Format: <span style={{ color: 'var(--gold)', fontFamily: 'var(--font-code)' }}>MOV A2,A4</span>
              </div>
              {/* Input + button: grid so input always wins space, button never expands */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto',
                gap: 8,
                alignItems: 'center',
              }}>
                <input
                  value={codeInput}
                  onChange={e => setCodeInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleCodeSubmit(); }}
                  placeholder="MOV A2,A4"
                  style={{
                    width: '100%',
                    minWidth: 0,           /* grid child: shrinks gracefully */
                    background: '#020406', border: '1px solid var(--border)',
                    borderRadius: 4, color: 'var(--gold)', fontFamily: 'var(--font-code)',
                    fontSize: 13, padding: '7px 8px', outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  autoFocus
                />
                <button
                  className="chess-btn primary"
                  onClick={handleCodeSubmit}
                  title="Execute move"
                  style={{
                    padding: '7px 10px',
                    fontSize: 14,
                    whiteSpace: 'nowrap',
                    lineHeight: 1,
                    maxWidth: 52,          /* hard cap — never wider than icon needs */
                  }}
                >
                  ▶
                </button>
              </div>
              {codeMsg && (
                <div style={{
                  fontFamily: 'var(--font-body)', fontSize: 11,
                  color: codeMsg.startsWith('✅') ? '#4ade80' : codeMsg.startsWith('⚠') ? '#facc15' : '#f87171',
                  background: 'rgba(0,0,0,0.3)', borderRadius: 3, padding: '4px 8px',
                }}>
                  {codeMsg}
                </div>
              )}
              <div style={{ fontFamily: 'var(--font-ui)', fontSize: 9, color: 'var(--text-dim)', letterSpacing: '0.1em' }}>
                Columns: A-H (left→right) | Rows: 1-8 (bottom→top)
              </div>
            </div>
          )}

          {/* Status */}
          <div className="chess-status">
            {mate ? (
              <>
                <div className="chess-mate">
                  {winner === 'w' ? '♔' : '♚'} Checkmate!
                </div>
                <div style={{ fontFamily: 'var(--font-ui)', fontSize: 11, color: 'var(--gold)', textAlign: 'center', marginTop: 8, letterSpacing: '0.15em' }}>
                  {winner === 'w' ? 'WHITE' : 'BLACK'} WINS
                  {gameMode === 'ai' && winner === 'w' && ' 🎉'}
                  {gameMode === 'ai' && winner === 'b' && ' — try again!'}
                </div>
              </>
            ) : stale ? (
              <div className="chess-mate" style={{ color: 'var(--text-dim)' }}>Stalemate — Draw</div>
            ) : (
              <>
                <div className="chess-turn">
                  {gameMode === 'ai'
                    ? (turn === 'w' ? 'Your Turn (White)' : aiThinking ? '🤖 AI is thinking…' : 'AI Turn (Black)')
                    : (turn === 'w' ? "White's Turn" : "Black's Turn")}
                </div>
                <div className="chess-turn-indicator">
                  {turn === 'w' ? '♔' : '♚'}
                </div>
                {check && (
                  <div className="chess-check">⚠ Check!</div>
                )}
              </>
            )}
          </div>

          {/* Captured pieces */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontFamily: 'var(--font-ui)', fontSize: 9, letterSpacing: '0.2em', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
              Captured
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {['w', 'b'].map(color => (
                <div key={color} className="chess-captured">
                  {captured[color].length === 0
                    ? <span style={{ fontSize: 11, color: 'var(--text-dim)', fontStyle: 'italic', fontFamily: 'var(--font-body)' }}>none</span>
                    : captured[color].map((type, i) => (
                        <span key={i}>{UNICODE[type][color === 'w' ? 'b' : 'w']}</span>
                      ))
                  }
                </div>
              ))}
            </div>
          </div>

          {/* Move history */}
          <div className="chess-history">
            <div className="chess-history-title">Move History</div>
            {history.length === 0
              ? <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-dim)', fontStyle: 'italic' }}>No moves yet</div>
              : history.reduce((acc, move, i) => {
                  if (move.turn === 'w') {
                    acc.push({ num: Math.floor(i / 2) + 1, w: move.notation, b: null, bAsm: null });
                  } else {
                    acc[acc.length - 1].b    = move.notation;
                    acc[acc.length - 1].bAsm = move.assembly || null;
                  }
                  return acc;
                }, []).map(({ num, w, b, bAsm }) => (
                  <div key={num} className="chess-move">
                    <span>{num}.</span>
                    <span>{w}</span>
                    <span title={bAsm || ''} style={{ color: bAsm ? 'var(--cyan)' : 'inherit' }}>
                      {bAsm ? bAsm : (b || '')}
                    </span>
                  </div>
                ))
            }
          </div>

          {/* Buttons — sticky so always visible even when history is long */}
          <div className="chess-btn-bar">
            <button className="chess-btn primary" onClick={handleNewGame}>
              ⟳ New Game
            </button>
            <button className="chess-btn" onClick={onBack}>
              ◀ Back to Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
