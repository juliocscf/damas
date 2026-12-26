import { describe, expect, it } from 'vitest';
import {
  applyMove,
  countPieces,
  createEmptyBoard,
  createInitialBoard,
  getLegalMoves,
  isPlayableSquare,
} from './rules';

describe('Regras de Damas Brasileiras', () => {
  it('configura corretamente o tabuleiro inicial 8x8 com a1 escura', () => {
    const board = createInitialBoard();
    const counts = countPieces(board);
    expect(counts).toEqual({ lightMen: 12, lightKings: 0, darkMen: 12, darkKings: 0 });
    // a1 is row 7, col 0 -> playable dark square with light piece
    expect(isPlayableSquare(7, 0)).toBe(true);
    expect(board[7][0]?.color).toBe('light');
    // h8 is row 0, col 7 -> playable dark square with dark piece
    expect(isPlayableSquare(0, 7)).toBe(true);
    expect(board[0][7]?.color).toBe('dark');
    // a8 (0,0) and h1 (7,7) are light squares -> empty
    expect(isPlayableSquare(0, 0)).toBe(false);
    expect(isPlayableSquare(7, 7)).toBe(false);
  });

  it('gera exatamente 7 lances iniciais para as Brancas', () => {
    const board = createInitialBoard();
    const moves = getLegalMoves(board, 'light', 'brazilian');
    expect(moves).toHaveLength(7);
  });

  it('permite captura para trás para pedra comum nas Damas Brasileiras', () => {
    const board = createEmptyBoard();
    board[3][4] = { color: 'light', isKing: false };
    board[4][3] = { color: 'dark', isKing: false };

    const brMoves = getLegalMoves(board, 'light', 'brazilian');
    expect(brMoves).toHaveLength(1);
    expect(brMoves[0].captures).toEqual([{ row: 4, col: 3 }]);
    expect(brMoves[0].to).toEqual({ row: 5, col: 2 });

    const usMoves = getLegalMoves(board, 'light', 'american');
    // Cannot capture backward in American rules; must do simple forward move
    expect(usMoves.every((m) => m.captures.length === 0)).toBe(true);
  });

  it('aplica a Lei da Maioria escolhendo a captura com maior número de peças', () => {
    const board = createEmptyBoard();
    // Piece A at (5,0) can capture 1 piece at (4,1) -> (3,2)
    board[5][0] = { color: 'light', isKing: false };
    board[4][1] = { color: 'dark', isKing: false };

    // Piece B at (5,4) can capture 2 pieces: (4,5)->(3,6) and (2,5)->(1,4)
    board[5][4] = { color: 'light', isKing: false };
    board[4][5] = { color: 'dark', isKing: false };
    board[2][5] = { color: 'dark', isKing: false };

    const moves = getLegalMoves(board, 'light', 'brazilian');
    expect(moves).toHaveLength(1);
    expect(moves[0].from).toEqual({ row: 5, col: 4 });
    expect(moves[0].captures).toHaveLength(2);
    expect(moves[0].to).toEqual({ row: 1, col: 4 });
  });

  it('permite Dama voadora capturar à distância e escolher casa de pouso', () => {
    const board = createEmptyBoard();
    board[6][1] = { color: 'light', isKing: true };
    board[3][4] = { color: 'dark', isKing: false };

    const moves = getLegalMoves(board, 'light', 'brazilian');
    // Can land on (2,5), (1,6), (0,7)
    expect(moves).toHaveLength(3);
    expect(moves.map((m) => m.to)).toEqual([
      { row: 2, col: 5 },
      { row: 1, col: 6 },
      { row: 0, col: 7 },
    ]);
  });

  it('não promove pedra que apenas passa pela última fileira durante captura múltipla', () => {
    const board = createEmptyBoard();
    board[2][3] = { color: 'light', isKing: false };
    board[1][4] = { color: 'dark', isKing: false }; // lands on (0,5) - last rank!
    board[1][6] = { color: 'dark', isKing: false }; // continues to (2,7)

    const moves = getLegalMoves(board, 'light', 'brazilian');
    expect(moves).toHaveLength(1);
    expect(moves[0].to).toEqual({ row: 2, col: 7 });
    expect(moves[0].promotes).toBe(false);

    const nextBoard = applyMove(board, moves[0]);
    expect(nextBoard[2][7]?.isKing).toBe(false);
  });

  it('promove pedra que termina o lance na última fileira', () => {
    const board = createEmptyBoard();
    board[1][2] = { color: 'light', isKing: false };

    const moves = getLegalMoves(board, 'light', 'brazilian');
    expect(moves.some((m) => m.to.row === 0 && m.promotes)).toBe(true);
    const nextBoard = applyMove(board, moves[0]);
    expect(nextBoard[0][moves[0].to.col]?.isKing).toBe(true);
  });
});
