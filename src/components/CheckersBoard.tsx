import React, { useEffect, useMemo, useState } from 'react';
import type { Board, Move, Piece, Position } from '../engine/types';
import { BOARD_SIZE, isPlayableSquare } from '../engine/rules';
import { CheckerPiece } from './CheckerPiece';
import { BoardArrowOverlay } from './BoardArrowOverlay';

export type BoardTheme = 'classic' | 'walnut' | 'emerald';

export interface AIAnimState {
  activeMove: Move;
  /** -1 = origin highlighted before first hop; >= 0 = landed on path[currentStep] */
  currentStep: number;
}

interface CheckersBoardProps {
  board: Board;
  legalMoves: Move[];
  interactive: boolean;
  flipped?: boolean;
  theme?: BoardTheme;
  showCoordinates?: boolean;
  highlightMovable?: boolean;
  showLastMoveArrow?: boolean;
  hintMove?: Move | null;
  lastMove?: Move | null;
  aiAnimState?: AIAnimState | null;
  onExecuteMove: (move: Move) => void;
}

const COLS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

function samePos(a: Position | null, b: Position | null): boolean {
  return !!a && !!b && a.row === b.row && a.col === b.col;
}

function posKey(p: Position): string {
  return `${p.row},${p.col}`;
}

export const CheckersBoard: React.FC<CheckersBoardProps> = ({
  board,
  legalMoves,
  interactive,
  flipped = false,
  theme = 'classic',
  showCoordinates = true,
  highlightMovable = true,
  showLastMoveArrow = true,
  hintMove = null,
  lastMove = null,
  aiAnimState = null,
  onExecuteMove,
}) => {
  const [selectedPos, setSelectedPos] = useState<Position | null>(null);
  const [pendingHops, setPendingHops] = useState<Position[]>([]);

  // Reset selection whenever board or turn changes
  useEffect(() => {
    setSelectedPos(null);
    setPendingHops([]);
  }, [board, legalMoves]);

  const isMandatoryCapture = legalMoves.length > 0 && legalMoves[0].captures.length > 0;

  const movableOriginKeys = useMemo(() => {
    const set = new Set<string>();
    if (!interactive) return set;
    for (const m of legalMoves) {
      set.add(posKey(m.from));
    }
    return set;
  }, [legalMoves, interactive]);

  // Candidate moves matching selectedPos + pendingHops
  const candidateMoves = useMemo(() => {
    if (!selectedPos) return [];
    return legalMoves.filter((m) => {
      if (!samePos(m.from, selectedPos)) return false;
      for (let i = 0; i < pendingHops.length; i++) {
        if (!m.path[i] || !samePos(m.path[i], pendingHops[i])) return false;
      }
      return true;
    });
  }, [legalMoves, selectedPos, pendingHops]);

  const nextHopIndex = pendingHops.length;

  // Next immediate hops from current step
  const nextHopMap = useMemo(() => {
    const map = new Map<string, Move[]>();
    for (const m of candidateMoves) {
      const hop = m.path[nextHopIndex];
      if (!hop) continue;
      const key = posKey(hop);
      const list = map.get(key) ?? [];
      list.push(m);
      map.set(key, list);
    }
    return map;
  }, [candidateMoves, nextHopIndex]);

  // Also allow clicking the final destination directly if it corresponds to a unique candidate move
  const directFinalMoveMap = useMemo(() => {
    const map = new Map<string, Move>();
    const counts = new Map<string, number>();
    for (const m of candidateMoves) {
      const key = posKey(m.to);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      map.set(key, m);
    }
    const unique = new Map<string, Move>();
    for (const [k, m] of map.entries()) {
      if (counts.get(k) === 1 && !nextHopMap.has(k)) {
        unique.set(k, m);
      }
    }
    return unique;
  }, [candidateMoves, nextHopMap]);

  // Pieces already jumped during pending multi-capture or AI animation
  const pendingCapturedKeys = useMemo(() => {
    const set = new Set<string>();
    if (aiAnimState && aiAnimState.currentStep >= 0) {
      for (let i = 0; i <= aiAnimState.currentStep; i++) {
        const cap = aiAnimState.activeMove.captures[i];
        if (cap) set.add(posKey(cap));
      }
      return set;
    }
    if (pendingHops.length === 0 || candidateMoves.length === 0) return set;
    const sample = candidateMoves[0];
    for (let i = 0; i < pendingHops.length; i++) {
      const cap = sample.captures[i];
      if (cap) set.add(posKey(cap));
    }
    return set;
  }, [aiAnimState, pendingHops, candidateMoves]);

  // Ghost markers for pieces captured in the most recent completed move
  const lastCapturedKeys = useMemo(() => {
    const set = new Set<string>();
    if (!lastMove || aiAnimState) return set;
    for (const cap of lastMove.captures) {
      set.add(posKey(cap));
    }
    return set;
  }, [lastMove, aiAnimState]);

  // Enemy pieces that would be captured on next hop
  const upcomingCaptureTargetKeys = useMemo(() => {
    const set = new Set<string>();
    for (const m of candidateMoves) {
      const cap = m.captures[nextHopIndex];
      if (cap) set.add(posKey(cap));
    }
    return set;
  }, [candidateMoves, nextHopIndex]);

  const currentGhostPos =
    pendingHops.length > 0 ? pendingHops[pendingHops.length - 1] : selectedPos;

  const selectedPiece: Piece | null = selectedPos
    ? board[selectedPos.row]?.[selectedPos.col] ?? null
    : null;

  const handleSquareClick = (row: number, col: number) => {
    if (!interactive) return;
    const clicked: Position = { row, col };
    const clickedKey = posKey(clicked);

    // 1. Check if clicked is a valid next hop
    const hopMatches = nextHopMap.get(clickedKey);
    if (hopMatches && hopMatches.length > 0) {
      // Check if all matches finish at this hop
      const finishedHere = hopMatches.filter((m) => m.path.length === nextHopIndex + 1);
      if (finishedHere.length === 1 && hopMatches.length === 1) {
        onExecuteMove(finishedHere[0]);
        setSelectedPos(null);
        setPendingHops([]);
        return;
      }
      // Otherwise advance pending hop
      setPendingHops((prev) => [...prev, clicked]);
      return;
    }

    // 2. Check if clicked is a unique direct final destination for a multi-capture
    const directMove = directFinalMoveMap.get(clickedKey);
    if (directMove) {
      onExecuteMove(directMove);
      setSelectedPos(null);
      setPendingHops([]);
      return;
    }

    // 3. Check if clicked is a movable friendly piece
    if (movableOriginKeys.has(clickedKey)) {
      if (samePos(selectedPos, clicked) && pendingHops.length === 0) {
        setSelectedPos(null);
      } else {
        setSelectedPos(clicked);
        setPendingHops([]);
      }
      return;
    }

    // 4. Otherwise clear selection
    setSelectedPos(null);
    setPendingHops([]);
  };

  const getCellStyle = (playable: boolean) => {
    if (theme === 'walnut') {
      return playable ? 'bg-[#6c462e]' : 'bg-[#e9d8c0]';
    }
    if (theme === 'emerald') {
      return playable ? 'bg-[#3c6e47]' : 'bg-[#ede9d5]';
    }
    return playable ? 'wood-cell-dark-classic' : 'wood-cell-light-classic';
  };

  const indices = [0, 1, 2, 3, 4, 5, 6, 7];
  const displayRows = flipped ? [...indices].reverse() : indices;
  const displayCols = flipped ? [...indices].reverse() : indices;

  return (
    <div className="relative w-full max-w-[540px] mx-auto select-none">
      <div className="wood-board-frame p-2 sm:p-3 rounded-2xl border border-amber-900/60">
        <div className="relative aspect-square w-full rounded-lg overflow-hidden ring-1 ring-black/40 shadow-inner">
          <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
            {displayRows.map((row) =>
              displayCols.map((col) => {
                const pos: Position = { row, col };
                const key = posKey(pos);
                const playable = isPlayableSquare(row, col);

                // Display piece: handle ghost position during mid-capture or AI animation
                let displayPiece = board[row][col];
                if (aiAnimState) {
                  const animMove = aiAnimState.activeMove;
                  const origPiece = board[animMove.from.row]?.[animMove.from.col] ?? null;
                  if (aiAnimState.currentStep >= 0 && origPiece) {
                    const animPos = animMove.path[aiAnimState.currentStep];
                    if (samePos(pos, animMove.from)) {
                      displayPiece = null;
                    } else if (animPos && samePos(pos, animPos)) {
                      const isFinalStep = aiAnimState.currentStep === animMove.path.length - 1;
                      displayPiece = {
                        ...origPiece,
                        isKing: origPiece.isKing || (isFinalStep && animMove.promotes),
                      };
                    }
                  }
                } else if (pendingHops.length > 0 && selectedPiece) {
                  if (samePos(pos, selectedPos)) {
                    displayPiece = null;
                  } else if (samePos(pos, currentGhostPos)) {
                    displayPiece = selectedPiece;
                  }
                }

                const isAIAnimCurrent =
                  !!aiAnimState &&
                  samePos(
                    pos,
                    aiAnimState.currentStep >= 0
                      ? aiAnimState.activeMove.path[aiAnimState.currentStep]
                      : aiAnimState.activeMove.from
                  );
                const isAIUpcomingCap =
                  !!aiAnimState &&
                  samePos(pos, aiAnimState.activeMove.captures[aiAnimState.currentStep + 1] ?? null);

                const isSelected =
                  (samePos(pos, currentGhostPos) && selectedPos !== null) || isAIAnimCurrent;
                const isMovableOrigin =
                  interactive && pendingHops.length === 0 && movableOriginKeys.has(key);
                const isNextTarget = nextHopMap.has(key) || directFinalMoveMap.has(key);
                const isLastMoveFrom = !aiAnimState && lastMove && samePos(pos, lastMove.from);
                const isLastMoveTo = !aiAnimState && lastMove && samePos(pos, lastMove.to);
                const isLastCaptured = lastCapturedKeys.has(key) && !displayPiece;
                const isHintFrom = hintMove && samePos(pos, hintMove.from);
                const isHintTo = hintMove && samePos(pos, hintMove.to);
                const isPendingCap = pendingCapturedKeys.has(key);
                const isUpcomingCapTarget =
                  (upcomingCaptureTargetKeys.has(key) && !isPendingCap) || isAIUpcomingCap;

                // Show coordinate hints on outer edge squares
                const isBottomDisplayRow = row === (flipped ? 0 : BOARD_SIZE - 1);
                const isLeftDisplayCol = col === (flipped ? BOARD_SIZE - 1 : 0);

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSquareClick(row, col)}
                    aria-label={`Casa ${COLS[col]}${BOARD_SIZE - row}`}
                    className={[
                      'relative flex items-center justify-center w-full h-full focus:outline-none transition-colors duration-150',
                      getCellStyle(playable),
                      playable && interactive ? 'cursor-pointer' : 'cursor-default',
                    ].join(' ')}
                  >
                    {/* Subtle highlight overlays */}
                    {isLastMoveFrom && (
                      <div className="absolute inset-1 rounded-lg border-2 border-dashed border-orange-300/75 bg-orange-400/20 pointer-events-none" />
                    )}
                    {isLastMoveTo && (
                      <div className="absolute inset-0 bg-orange-400/25 ring-2 ring-inset ring-orange-300/70 pointer-events-none" />
                    )}
                    {isLastCaptured && (
                      <div
                        className="absolute inset-0 flex items-center justify-center bg-rose-500/20 pointer-events-none z-10"
                        title="Peça capturada no último lance"
                      >
                        <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-rose-600/80 border border-rose-200/80 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center shadow">
                          ✕
                        </span>
                      </div>
                    )}
                    {isHintFrom && (
                      <div className="absolute inset-0 bg-sky-400/30 pointer-events-none" />
                    )}
                    {isHintTo && (
                      <div className="absolute inset-0 bg-sky-400/30 ring-2 ring-inset ring-sky-300 pointer-events-none" />
                    )}
                    {highlightMovable && isMovableOrigin && !isSelected && (
                      <div
                        className={[
                          'absolute inset-0 pointer-events-none',
                          isMandatoryCapture ? 'bg-amber-500/35' : 'bg-amber-400/22',
                        ].join(' ')}
                      />
                    )}
                    {isSelected && (
                      <div className="absolute inset-0 bg-emerald-500/35 pointer-events-none" />
                    )}
                    {isNextTarget && (
                      <div className="absolute inset-0 bg-emerald-400/25 hover:bg-emerald-400/40 transition-colors pointer-events-none" />
                    )}
                    {isUpcomingCapTarget && !isPendingCap && (
                      <div className="absolute inset-1 rounded-full border-2 border-dashed border-rose-400/90 pointer-events-none z-10 animate-pulse" />
                    )}

                    {/* Piece */}
                    {displayPiece && (
                      <CheckerPiece
                        piece={displayPiece}
                        isSelected={isSelected}
                        isHintOrigin={!!isHintFrom && !isSelected}
                        isMovable={isMovableOrigin}
                        isMandatoryCapture={isMovableOrigin && isMandatoryCapture}
                        isPendingCaptureTarget={isPendingCap}
                      />
                    )}

                    {/* Valid target dot / ring */}
                    {isNextTarget && !displayPiece && (
                      <span
                        className={[
                          'z-10 rounded-full transition-transform duration-150',
                          nextHopMap.has(key)
                            ? 'w-[34%] h-[34%] bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)] ring-4 ring-emerald-200/40'
                            : 'w-[28%] h-[28%] bg-emerald-300/75 ring-2 ring-emerald-200/50',
                        ].join(' ')}
                      />
                    )}

                    {/* Coordinates */}
                    {showCoordinates && isLeftDisplayCol && (
                      <span
                        className={[
                          'absolute top-0.5 left-1 text-[9px] sm:text-[10px] font-mono font-bold leading-none pointer-events-none opacity-65',
                          playable ? 'text-amber-100' : 'text-stone-800',
                        ].join(' ')}
                      >
                        {BOARD_SIZE - row}
                      </span>
                    )}
                    {showCoordinates && isBottomDisplayRow && (
                      <span
                        className={[
                          'absolute bottom-0.5 right-1 text-[9px] sm:text-[10px] font-mono font-bold leading-none pointer-events-none opacity-65',
                          playable ? 'text-amber-100' : 'text-stone-800',
                        ].join(' ')}
                      >
                        {COLS[col]}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Directional SVG Arrow Overlay for Coach Hint / AI Animation / Last Move */}
          {aiAnimState ? (
            <BoardArrowOverlay move={aiAnimState.activeMove} flipped={flipped} variant="last" />
          ) : hintMove ? (
            <BoardArrowOverlay move={hintMove} flipped={flipped} variant="hint" />
          ) : showLastMoveArrow && lastMove ? (
            <BoardArrowOverlay move={lastMove} flipped={flipped} variant="last" />
          ) : null}
        </div>
      </div>

      {/* Multi-capture active banner */}
      {pendingHops.length > 0 && (
        <div className="mt-2 flex items-center justify-center gap-2 text-xs font-medium text-emerald-300 bg-emerald-950/70 border border-emerald-700/50 rounded-full py-1 px-3 w-fit mx-auto animate-pop-in">
          <span>Continue a captura múltipla ({pendingHops.length} feita)...</span>
          <button
            type="button"
            onClick={() => {
              setSelectedPos(null);
              setPendingHops([]);
            }}
            className="underline text-amber-300 hover:text-amber-200 ml-1"
          >
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
};
