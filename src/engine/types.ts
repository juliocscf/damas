export type Player = 'light' | 'dark';

export type RuleVariant = 'brazilian' | 'american';

export interface Piece {
  color: Player;
  isKing: boolean;
}

export type Board = (Piece | null)[][];

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  /** Landing squares for each step of the move (length 1 for normal move or single capture, >1 for multi-capture) */
  path: Position[];
  /** Positions of captured enemy pieces in sequence */
  captures: Position[];
  /** Whether a regular piece promotes to Dama at the end of this move */
  promotes: boolean;
  /** Human-readable algebraic notation, e.g. c3-d4 or c3xe5xg7 */
  notation: string;
}

export type GameStatus =
  | 'playing'
  | 'light_wins'
  | 'dark_wins'
  | 'draw';

export type GameEndReason =
  | 'no_pieces'
  | 'no_moves'
  | 'agreement'
  | 'timeout'
  | 'resign'
  | 'fifty_move_rule'
  | 'threefold_repetition';

export type MoveQuality = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export interface HistoryEntry {
  move: Move;
  player: Player;
  boardBefore: Board;
  boardAfter: Board;
  /** Evaluation from Light's perspective in centipawns/100 (e.g. +1.5 = Light up 1.5 men) */
  evalBefore?: number;
  evalAfter?: number;
  quality?: MoveQuality;
  coachNote?: string;
}

export interface GameConfig {
  mode: 'ai' | 'local' | 'puzzle';
  variant: RuleVariant;
  aiDifficulty: 'beginner' | 'intermediate' | 'advanced' | 'master';
  humanColor: Player;
  timeControlSeconds: number | null; // null = sem relógio
  incrementSeconds: number;
  tutorEnabled: boolean;
}
