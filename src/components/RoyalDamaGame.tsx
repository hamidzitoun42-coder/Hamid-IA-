import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crown, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
type Player = 'gold' | 'onyx';
type Difficulty = 'easy' | 'balanced' | 'sharp';

interface Piece {
  player: Player;
  king: boolean;
}

type Board = Array<Array<Piece | null>>;

interface Coord {
  r: number;
  c: number;
}

interface Move {
  from: Coord;
  to: Coord;
  capture?: Coord;
}

function createInitialBoard(): Board {
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) board[r][c] = { player: 'onyx', king: false };
        else if (r > 4) board[r][c] = { player: 'gold', king: false };
      }
    }
  }
  return board;
}

function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function getPieceMoves(board: Board, r: number, c: number, capturesOnly = false): Move[] {
  const piece = board[r][c];
  if (!piece) return [];

  const dirs: Array<[number, number]> = piece.king
    ? [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]
    : piece.player === 'gold'
    ? [
        [-1, -1],
        [-1, 1],
      ]
    : [
        [1, -1],
        [1, 1],
      ];

  const captures: Move[] = [];
  const simples: Move[] = [];

  for (const [dr, dc] of dirs) {
    const mr = r + dr;
    const mc = c + dc;
    const jr = r + dr * 2;
    const jc = c + dc * 2;

    if (
      jr >= 0 &&
      jr < 8 &&
      jc >= 0 &&
      jc < 8 &&
      board[mr]?.[mc] &&
      board[mr][mc]!.player !== piece.player &&
      !board[jr][jc]
    ) {
      captures.push({ from: { r, c }, to: { r: jr, c: jc }, capture: { r: mr, c: mc } });
    } else if (!capturesOnly && mr >= 0 && mr < 8 && mc >= 0 && mc < 8 && !board[mr][mc]) {
      simples.push({ from: { r, c }, to: { r: mr, c: mc } });
    }
  }

  return capturesOnly ? captures : captures.length > 0 ? captures : simples;
}

function getAllValidMoves(board: Board, player: Player, forcedFrom?: Coord | null): Move[] {
  if (forcedFrom) {
    return getPieceMoves(board, forcedFrom.r, forcedFrom.c, true);
  }
  const captures: Move[] = [];
  const simples: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.player === player) {
        const pieceCaptures = getPieceMoves(board, r, c, true);
        if (pieceCaptures.length > 0) {
          captures.push(...pieceCaptures);
        } else {
          simples.push(...getPieceMoves(board, r, c, false));
        }
      }
    }
  }
  return captures.length > 0 ? captures : simples;
}

function applyMove(board: Board, move: Move): { next: Board; promoted: boolean } {
  const next = cloneBoard(board);
  const piece = next[move.from.r][move.from.c]!;
  next[move.from.r][move.from.c] = null;
  if (move.capture) {
    next[move.capture.r][move.capture.c] = null;
  }
  let promoted = false;
  if (!piece.king && ((piece.player === 'gold' && move.to.r === 0) || (piece.player === 'onyx' && move.to.r === 7))) {
    piece.king = true;
    promoted = true;
  }
  next[move.to.r][move.to.c] = piece;
  return { next, promoted };
}

function countPieces(board: Board): { gold: number; onyx: number; goldKings: number; onyxKings: number } {
  let gold = 0;
  let onyx = 0;
  let goldKings = 0;
  let onyxKings = 0;
  for (const row of board) {
    for (const cell of row) {
      if (!cell) continue;
      if (cell.player === 'gold') {
        gold++;
        if (cell.king) goldKings++;
      } else {
        onyx++;
        if (cell.king) onyxKings++;
      }
    }
  }
  return { gold, onyx, goldKings, onyxKings };
}

function evaluateBoard(board: Board): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const centerBonus = (3.5 - Math.abs(c - 3.5)) * 0.15;
      const val = (p.king ? 5.2 : 3.0) + (p.player === 'onyx' ? r * 0.12 : (7 - r) * 0.12) + centerBonus;
      score += p.player === 'onyx' ? val : -val;
    }
  }
  return score;
}

function pickAiMove(board: Board, difficulty: Difficulty, forcedFrom?: Coord | null): Move | null {
  const moves = getAllValidMoves(board, 'onyx', forcedFrom);
  if (moves.length === 0) return null;
  if (difficulty === 'easy') {
    const caps = moves.filter((m) => m.capture);
    const pool = caps.length > 0 ? caps : moves;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const depth = difficulty === 'sharp' ? 3 : 2;
  const minimax = (b: Board, d: number, maximizing: boolean, alpha: number, beta: number): number => {
    const player: Player = maximizing ? 'onyx' : 'gold';
    const nextMoves = getAllValidMoves(b, player);
    if (d === 0 || nextMoves.length === 0) {
      if (nextMoves.length === 0) return maximizing ? -1000 : 1000;
      return evaluateBoard(b);
    }
    if (maximizing) {
      let best = -Infinity;
      for (const m of nextMoves) {
        const { next } = applyMove(b, m);
        best = Math.max(best, minimax(next, d - 1, false, alpha, beta));
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const m of nextMoves) {
        const { next } = applyMove(b, m);
        best = Math.min(best, minimax(next, d - 1, true, alpha, beta));
        beta = Math.min(beta, best);
        if (beta <= alpha) break;
      }
      return best;
    }
  };

  let bestScore = -Infinity;
  let bestMoves: Move[] = [];
  for (const m of moves) {
    const { next } = applyMove(board, m);
    const score = minimax(next, depth - 1, false, -Infinity, Infinity) + Math.random() * 0.1;
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [m];
    } else if (Math.abs(score - bestScore) < 0.05) {
      bestMoves.push(m);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)] || moves[0];
}

function playSynth(kind: 'move' | 'capture' | 'king' | 'win' | 'loss', muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (kind === 'move') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (kind === 'capture') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (kind === 'king') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.09);
      osc.frequency.setValueAtTime(784, now + 0.18);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (kind === 'win') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.12);
      osc.frequency.setValueAtTime(784, now + 0.24);
      osc.frequency.setValueAtTime(1046, now + 0.36);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.start(now);
      osc.stop(now + 0.66);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.35);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.start(now);
      osc.stop(now + 0.39);
    }
    setTimeout(() => ctx.close().catch(() => {}), 800);
  } catch {
    // ignore audio block
  }
}

export function RoyalDamaGame() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [board, setBoard] = useState<Board>(() => createInitialBoard());
  const [turn, setTurn] = useState<Player>('gold');
  const [selected, setSelected] = useState<Coord | null>(null);
  const [forcedFrom, setForcedFrom] = useState<Coord | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('balanced');
  const [winner, setWinner] = useState<Player | null>(null);
  const [movesCount, setMovesCount] = useState(0);
  const [muted, setMuted] = useState(false);
  const [surfaceFailed, setSurfaceFailed] = useState(false);
  const botTimerRef = useRef<number | null>(null);

  const validMoves = turn === 'gold' && gameState === 'PLAYING' ? getAllValidMoves(board, 'gold', forcedFrom) : [];
  const selectedMoves = selected
    ? validMoves.filter((m) => m.from.r === selected.r && m.from.c === selected.c)
    : [];

  const counts = countPieces(board);

  const startGame = useCallback(() => {
    if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    setBoard(createInitialBoard());
    setTurn('gold');
    setSelected(null);
    setForcedFrom(null);
    setWinner(null);
    setMovesCount(0);
    setGameState('PLAYING');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (gameState === 'TITLE_MENU' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
      } else if (e.key === 'Escape' && (gameState === 'PLAYING' || gameState === 'PAUSED')) {
        e.preventDefault();
        setGameState((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameState, startGame]);

  // Check end-of-game & run AI turn
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const moves = getAllValidMoves(board, turn, forcedFrom);
    if (moves.length === 0) {
      const wonBy: Player = turn === 'gold' ? 'onyx' : 'gold';
      setWinner(wonBy);
      setGameState('GAME_OVER');
      playSynth(wonBy === 'gold' ? 'win' : 'loss', muted);
      return;
    }

    if (turn === 'onyx') {
      botTimerRef.current = window.setTimeout(() => {
        const aiMove = pickAiMove(board, difficulty, forcedFrom);
        if (!aiMove) return;
        const { next, promoted } = applyMove(board, aiMove);
        setBoard(next);
        setMovesCount((m) => m + 1);

        if (aiMove.capture && !promoted) {
          const further = getPieceMoves(next, aiMove.to.r, aiMove.to.c, true);
          if (further.length > 0) {
            playSynth('capture', muted);
            setForcedFrom(aiMove.to);
            return;
          }
        }
        playSynth(promoted ? 'king' : aiMove.capture ? 'capture' : 'move', muted);
        setForcedFrom(null);
        setTurn('gold');
      }, 550);
    }

    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    };
  }, [board, turn, forcedFrom, gameState, difficulty, muted]);

  const handleCellClick = (r: number, c: number) => {
    if (gameState !== 'PLAYING' || turn !== 'gold') return;

    const matchingMove = selectedMoves.find((m) => m.to.r === r && m.to.c === c);
    if (matchingMove) {
      const { next, promoted } = applyMove(board, matchingMove);
      setBoard(next);
      setMovesCount((m) => m + 1);
      if (matchingMove.capture && !promoted) {
        const chain = getPieceMoves(next, matchingMove.to.r, matchingMove.to.c, true);
        if (chain.length > 0) {
          playSynth('capture', muted);
          setForcedFrom(matchingMove.to);
          setSelected(matchingMove.to);
          return;
        }
      }
      playSynth(promoted ? 'king' : matchingMove.capture ? 'capture' : 'move', muted);
      setForcedFrom(null);
      setSelected(null);
      setTurn('onyx');
      return;
    }

    const piece = board[r][c];
    if (piece?.player === 'gold') {
      const canMove = validMoves.some((m) => m.from.r === r && m.from.c === c);
      if (canMove) {
        setSelected({ r, c });
      }
    }
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="relative min-h-[calc(100dvh-56px-64px)] lg:min-h-[100dvh] flex items-center justify-center overflow-hidden bg-[#0A0A0B] text-[#F4F1EA]">
        {!surfaceFailed && (
          <img
            src="/src/assets/images/hamyd_dama_board_surface_1798054004231.jpg"
            alt="Obsidian marble and satin brass surface"
            referrerPolicy="no-referrer"
            onError={() => setSurfaceFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-70"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(10,10,11,0.45) 0%, rgba(10,10,11,0.92) 85%)',
          }}
        />

        <div className="relative z-10 text-center space-y-6 px-6 py-12 max-w-lg">
          {/* Bespoke inline SVG Title Lockup */}
          <svg viewBox="0 0 360 110" className="w-full max-w-[340px] mx-auto" role="img" aria-label="Royal Dama">
            <rect x="164" y="8" width="32" height="32" stroke="#D4AF37" strokeWidth="1.5" transform="rotate(45 180 24)" fill="none" />
            <circle cx="180" cy="24" r="4" fill="#D4AF37" />
            <text
              x="180"
              y="76"
              textAnchor="middle"
              fill="#F4F1EA"
              fontFamily="Outfit, Cairo, sans-serif"
              fontSize="38"
              fontWeight="600"
              letterSpacing="6"
            >
              ROYAL DAMA
            </text>
            <line x1="80" y1="92" x2="280" y2="92" stroke="#D4AF37" strokeWidth="1" strokeOpacity="0.6" />
          </svg>

          <p className="text-xs sm:text-sm text-[#C7BFA9]">
            Offline Moroccan checkers · Gold moves first · Mandatory captures
          </p>

          <div className="flex items-center justify-center gap-2">
            {(['easy', 'balanced', 'sharp'] as Difficulty[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficulty(level)}
                className={`px-4 py-2 rounded-lg text-xs capitalize border transition-colors cursor-pointer min-h-[40px] ${
                  difficulty === level
                    ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#E8C96A] font-semibold'
                    : 'bg-black/40 border-white/15 text-[#B4AEA0]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={startGame}
            className="min-h-[50px] px-10 rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm tracking-wide hover:bg-[#E4C358] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Game</span>
          </button>

          <p className="text-xs text-[#8E8779]">
            Click / Tap to move · Enter Start · Esc Pause
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-[calc(100dvh-56px-64px)] lg:min-h-[100dvh] flex flex-col items-center justify-between py-4 px-3 sm:px-6 bg-[#0A0A0B] text-[#F4F1EA]">
      {/* Compact Perimeter HUD */}
      <div className="w-full max-w-[560px] flex items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-3 tabular-nums">
          <span className={turn === 'gold' ? 'text-[#D4AF37] font-semibold' : 'text-[#A8A295]'}>
            Gold: {counts.gold}
          </span>
          <span aria-hidden="true" className="text-[#5C564B]">·</span>
          <span className={turn === 'onyx' ? 'text-[#F4F1EA] font-semibold' : 'text-[#A8A295]'}>
            Onyx: {counts.onyx}
          </span>
          <span aria-hidden="true" className="text-[#5C564B]">·</span>
          <span className="text-[#8E8779]">Moves {movesCount}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-white/10 text-[#C7BFA9] hover:text-[#D4AF37] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setGameState('PAUSED')}
            aria-label="Pause"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-white/10 text-[#C7BFA9] hover:text-[#D4AF37] cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={startGame}
            aria-label="Restart"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-white/10 text-[#C7BFA9] hover:text-[#D4AF37] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive 8x8 Board */}
      <div className="my-auto py-3 w-full flex flex-col items-center gap-3">
        <div
          dir="ltr"
          className="grid grid-cols-8 w-full max-w-[min(92vw,520px)] aspect-square rounded-xl overflow-hidden border border-[#D4AF37]/50 shadow-2xl"
        >
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isDark = (r + c) % 2 === 1;
              const isSelected = selected?.r === r && selected?.c === c;
              const isTarget = selectedMoves.some((m) => m.to.r === r && m.to.c === c);
              const isSelectable =
                turn === 'gold' &&
                !selected &&
                validMoves.some((m) => m.from.r === r && m.from.c === c);

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleCellClick(r, c)}
                  className={`relative aspect-square flex items-center justify-center transition-colors cursor-pointer ${
                    isDark
                      ? isSelected
                        ? 'bg-[#3D3114]'
                        : 'bg-[#171614]'
                      : 'bg-[#262420]'
                  }`}
                  aria-label={`Square ${r + 1},${c + 1}`}
                >
                  {isTarget && (
                    <span className="absolute w-3.5 h-3.5 rounded-full bg-[#D4AF37]/80 ring-4 ring-[#D4AF37]/25" />
                  )}
                  {cell && (
                    <span
                      className={`relative w-[74%] h-[74%] rounded-full flex items-center justify-center transition-transform duration-150 ${
                        isSelected ? 'scale-105' : isSelectable ? 'ring-2 ring-[#D4AF37]/60' : ''
                      }`}
                      style={
                        cell.player === 'gold'
                          ? {
                              background: 'radial-gradient(circle at 35% 30%, #F2DC88 0%, #C99E2C 55%, #7D5E12 100%)',
                              boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.35), 0 4px 10px rgba(0,0,0,0.65)',
                            }
                          : {
                              background: 'radial-gradient(circle at 35% 30%, #4A4A52 0%, #1F1F24 58%, #09090B 100%)',
                              border: '1px solid rgba(255,255,255,0.18)',
                              boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.15), 0 4px 10px rgba(0,0,0,0.8)',
                            }
                      }
                    >
                      {cell.king && (
                        <Crown
                          className={`w-1/2 h-1/2 ${
                            cell.player === 'gold' ? 'text-[#0A0A0B]' : 'text-[#D4AF37]'
                          }`}
                        />
                      )}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <p className="text-xs text-[#A8A295]">
          {turn === 'gold'
            ? forcedFrom
              ? 'Chain capture available — continue jumping'
              : 'Your turn (Gold)'
            : 'Onyx AI is thinking...'}
        </p>
      </div>

      <div className="h-2" />

      {/* Pause / Game Over Modal */}
      {(gameState === 'PAUSED' || gameState === 'GAME_OVER') && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#131315] border border-[#D4AF37]/50 p-6 text-center space-y-5 text-[#F4F1EA]">
            <h2 className="text-2xl font-semibold">
              {gameState === 'PAUSED'
                ? 'Paused'
                : winner === 'gold'
                ? 'Victory'
                : 'Defeat'}
            </h2>
            <p className="text-sm text-[#B4AEA0] tabular-nums">
              Gold {counts.gold} · Onyx {counts.onyx} · Moves {movesCount}
            </p>
            <div className="flex flex-col gap-2.5">
              {gameState === 'PAUSED' ? (
                <button
                  type="button"
                  onClick={() => setGameState('PLAYING')}
                  className="min-h-[46px] rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm cursor-pointer"
                >
                  Resume
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startGame}
                  className="min-h-[46px] rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm cursor-pointer"
                >
                  Play Again
                </button>
              )}
              <button
                type="button"
                onClick={() => setGameState('TITLE_MENU')}
                className="min-h-[44px] rounded-xl border border-white/15 text-sm text-[#D4CEC0] cursor-pointer"
              >
                Title Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
