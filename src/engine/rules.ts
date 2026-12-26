import type { Board, Move, Piece, Player, Position, RuleVariant } from './types';

export const BOARD_SIZE = 8;

const COLS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function posToNotation(pos: Position): string {
  const colChar = COLS[pos.col] ?? '?';
  const rowNum = BOARD_SIZE - pos.row;
  return `${colChar}${rowNum}`;
}

export function isPlayableSquare(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE && (row + col) % 2 === 1;
}

export function isInsideBoard(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function opponentOf(player: Player): Player {
  return player === 'light' ? 'dark' : 'light';
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (!isPlayableSquare(row, col)) continue;
      if (row < 3) {
        board[row][col] = { color: 'dark', isKing: false };
      } else if (row > 4) {
        board[row][col] = { color: 'light', isKing: false };
      }
    }
  }

  return board;
}

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );
}

export function countPieces(board: Board): {
  lightMen: number;
  lightKings: number;
  darkMen: number;
  darkKings: number;
} {
  let lightMen = 0;
  let lightKings = 0;
  let darkMen = 0;
  let darkKings = 0;

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (p.color === 'light') {
        if (p.isKing) lightKings++;
        else lightMen++;
      } else {
        if (p.isKing) darkKings++;
        else darkMen++;
      }
    }
  }

  return { lightMen, lightKings, darkMen, darkKings };
}

export function boardSignature(board: Board, turn: Player): string {
  let sig = turn === 'light' ? 'L:' : 'D:';
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if ((r + c) % 2 !== 1) continue;
      const p = board[r][c];
      if (!p) sig += '.';
      else if (p.color === 'light') sig += p.isKing ? 'W' : 'w';
      else sig += p.isKing ? 'B' : 'b';
    }
  }
  return sig;
}

const ALL_DIAGONALS: [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

function forwardDir(player: Player): number {
  return player === 'light' ? -1 : 1;
}

function isPromotionRow(row: number, player: Player): boolean {
  return player === 'light' ? row === 0 : row === BOARD_SIZE - 1;
}

function posKey(pos: Position): string {
  return `${pos.row},${pos.col}`;
}

function buildNotation(from: Position, path: Position[], captures: Position[]): string {
  const sep = captures.length > 0 ? 'x' : '-';
  return [from, ...path].map(posToNotation).join(sep);
}

/**
 * Generates all capture sequences starting from `pos` for `piece`.
 * Note: During a multi-capture, the starting square is considered vacated and
 * already-captured pieces remain as non-jumpable obstacles until the sequence completes.
 */
function findCaptureSequences(
  board: Board,
  startPos: Position,
  piece: Piece,
  variant: RuleVariant
): Move[] {
  const results: Move[] = [];
  const enemy = opponentOf(piece.color);

  function dfs(
    curPos: Position,
    path: Position[],
    captures: Position[],
    capturedSet: Set<string>,
    isCurrentlyKing: boolean
  ) {
    let foundExtension = false;

    const dirs: [number, number][] =
      !isCurrentlyKing && variant === 'american'
        ? [
            [forwardDir(piece.color), -1],
            [forwardDir(piece.color), 1],
          ]
        : ALL_DIAGONALS;

    if (!isCurrentlyKing || variant === 'american') {
      // Single-step jump (Men in both variants, Kings in American)
      for (const [dr, dc] of dirs) {
        const midR = curPos.row + dr;
        const midC = curPos.col + dc;
        const landR = curPos.row + dr * 2;
        const landC = curPos.col + dc * 2;

        if (!isInsideBoard(landR, landC)) continue;

        const midPiece = board[midR][midC];
        if (!midPiece || midPiece.color !== enemy) continue;
        const midKey = `${midR},${midC}`;
        if (capturedSet.has(midKey)) continue;

        // Landing square must be empty OR be the original starting square (vacated)
        const landPiece = board[landR][landC];
        const isStartSquare = landR === startPos.row && landC === startPos.col;
        if (landPiece !== null && !isStartSquare) continue;

        foundExtension = true;
        const nextPos = { row: landR, col: landC };
        const nextCaptures = [...captures, { row: midR, col: midC }];
        const nextPath = [...path, nextPos];
        capturedSet.add(midKey);

        // In American checkers, reaching promotion row as a man ends the capture turn immediately
        const stopsForAmericanPromo =
          variant === 'american' && !isCurrentlyKing && isPromotionRow(landR, piece.color);

        if (stopsForAmericanPromo) {
          results.push({
            from: startPos,
            to: nextPos,
            path: nextPath,
            captures: nextCaptures,
            promotes: true,
            notation: buildNotation(startPos, nextPath, nextCaptures),
          });
        } else {
          dfs(nextPos, nextPath, nextCaptures, capturedSet, isCurrentlyKing);
        }

        capturedSet.delete(midKey);
      }
    } else {
      // Brazilian Flying King capture: scan any distance along each diagonal
      for (const [dr, dc] of ALL_DIAGONALS) {
        let r = curPos.row + dr;
        let c = curPos.col + dc;

        // Slide over empty squares until hitting a piece
        while (isInsideBoard(r, c)) {
          const occupant = board[r][c];
          const isStartSquare = r === startPos.row && c === startPos.col;
          if (occupant !== null && !isStartSquare) {
            break;
          }
          r += dr;
          c += dc;
        }

        if (!isInsideBoard(r, c)) continue;

        const hitPiece = board[r][c];
        const hitKey = `${r},${c}`;
        if (!hitPiece || hitPiece.color !== enemy || capturedSet.has(hitKey)) {
          continue;
        }

        // Now scan empty landing squares beyond the captured piece
        let landR = r + dr;
        let landC = c + dc;
        while (isInsideBoard(landR, landC)) {
          const landOccupant = board[landR][landC];
          const isStartSquare = landR === startPos.row && landC === startPos.col;
          if (landOccupant !== null && !isStartSquare) {
            break;
          }

          foundExtension = true;
          const nextPos = { row: landR, col: landC };
          const nextCaptures = [...captures, { row: r, col: c }];
          const nextPath = [...path, nextPos];
          capturedSet.add(hitKey);

          dfs(nextPos, nextPath, nextCaptures, capturedSet, true);

          capturedSet.delete(hitKey);
          landR += dr;
          landC += dc;
        }
      }
    }

    if (!foundExtension && captures.length > 0) {
      const finalPos = path[path.length - 1];
      const promotes = !piece.isKing && isPromotionRow(finalPos.row, piece.color);
      results.push({
        from: startPos,
        to: finalPos,
        path,
        captures,
        promotes,
        notation: buildNotation(startPos, path, captures),
      });
    }
  }

  dfs(startPos, [], [], new Set<string>(), piece.isKing);

  // Deduplicate identical paths if any
  const seen = new Set<string>();
  return results.filter((m) => {
    const key = `${posKey(m.from)}->${m.path.map(posKey).join('->')}|${m.captures.map(posKey).join(',')}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function findSimpleMoves(
  board: Board,
  pos: Position,
  piece: Piece,
  variant: RuleVariant
): Move[] {
  const moves: Move[] = [];

  if (!piece.isKing) {
    const dr = forwardDir(piece.color);
    for (const dc of [-1, 1]) {
      const nr = pos.row + dr;
      const nc = pos.col + dc;
      if (!isInsideBoard(nr, nc) || board[nr][nc] !== null) continue;
      const to = { row: nr, col: nc };
      moves.push({
        from: pos,
        to,
        path: [to],
        captures: [],
        promotes: isPromotionRow(nr, piece.color),
        notation: buildNotation(pos, [to], []),
      });
    }
    return moves;
  }

  if (variant === 'american') {
    for (const [dr, dc] of ALL_DIAGONALS) {
      const nr = pos.row + dr;
      const nc = pos.col + dc;
      if (!isInsideBoard(nr, nc) || board[nr][nc] !== null) continue;
      const to = { row: nr, col: nc };
      moves.push({
        from: pos,
        to,
        path: [to],
        captures: [],
        promotes: false,
        notation: buildNotation(pos, [to], []),
      });
    }
    return moves;
  }

  // Brazilian Flying King simple slide
  for (const [dr, dc] of ALL_DIAGONALS) {
    let nr = pos.row + dr;
    let nc = pos.col + dc;
    while (isInsideBoard(nr, nc) && board[nr][nc] === null) {
      const to = { row: nr, col: nc };
      moves.push({
        from: pos,
        to,
        path: [to],
        captures: [],
        promotes: false,
        notation: buildNotation(pos, [to], []),
      });
      nr += dr;
      nc += dc;
    }
  }

  return moves;
}

/**
 * Returns all legal moves for `player` under the chosen `variant`.
 * Captures are mandatory. Under Brazilian rules, the Majority Rule (Lei da Maioria)
 * restricts legal captures to those capturing the maximum number of pieces.
 */
export function getLegalMoves(
  board: Board,
  player: Player,
  variant: RuleVariant = 'brazilian'
): Move[] {
  const captureMoves: Move[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== player) continue;
      const seqs = findCaptureSequences(board, { row: r, col: c }, piece, variant);
      captureMoves.push(...seqs);
    }
  }

  if (captureMoves.length > 0) {
    if (variant === 'brazilian') {
      let maxCaptures = 0;
      for (const m of captureMoves) {
        if (m.captures.length > maxCaptures) maxCaptures = m.captures.length;
      }
      return captureMoves.filter((m) => m.captures.length === maxCaptures);
    }
    return captureMoves;
  }

  const simpleMoves: Move[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== player) continue;
      simpleMoves.push(...findSimpleMoves(board, { row: r, col: c }, piece, variant));
    }
  }

  return simpleMoves;
}

/**
 * Applies a legal move onto a cloned board and returns the resulting board.
 */
export function applyMove(board: Board, move: Move): Board {
  const next = cloneBoard(board);
  const movingPiece = next[move.from.row][move.from.col];
  if (!movingPiece) return next;

  next[move.from.row][move.from.col] = null;

  for (const cap of move.captures) {
    next[cap.row][cap.col] = null;
  }

  next[move.to.row][move.to.col] = {
    color: movingPiece.color,
    isKing: movingPiece.isKing || move.promotes,
  };

  return next;
}

export function hasMandatoryCapture(
  board: Board,
  player: Player,
  variant: RuleVariant = 'brazilian'
): boolean {
  const moves = getLegalMoves(board, player, variant);
  return moves.length > 0 && moves[0].captures.length > 0;
}

export function checkGameOutcome(
  board: Board,
  nextPlayer: Player,
  variant: RuleVariant = 'brazilian',
  quietPlies = 0,
  repetitionCount = 1
): { finished: boolean; winner: Player | 'draw' | null; reason?: string } {
  const counts = countPieces(board);
  if (counts.lightMen + counts.lightKings === 0) {
    return { finished: true, winner: 'dark', reason: 'no_pieces' };
  }
  if (counts.darkMen + counts.darkKings === 0) {
    return { finished: true, winner: 'light', reason: 'no_pieces' };
  }

  const legal = getLegalMoves(board, nextPlayer, variant);
  if (legal.length === 0) {
    return { finished: true, winner: opponentOf(nextPlayer), reason: 'no_moves' };
  }

  // 25 moves per side (50 plies) of only king moves without capture -> draw
  if (quietPlies >= 50) {
    return { finished: true, winner: 'draw', reason: 'fifty_move_rule' };
  }

  if (repetitionCount >= 3) {
    return { finished: true, winner: 'draw', reason: 'threefold_repetition' };
  }

  return { finished: false, winner: null };
}
