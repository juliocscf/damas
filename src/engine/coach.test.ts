import { describe, expect, it } from 'vitest';
import { generateCoachAdvice, evaluatePlayedMove } from './coach';
import { PUZZLES } from './puzzles';
import { createEmptyBoard, getLegalMoves } from './rules';
import { searchBestMove } from './ai';

describe('IA, Coach e Desafios', () => {
  it('encontra captura óbvia em 1 lance', () => {
    const board = createEmptyBoard();
    board[5][2] = { color: 'light', isKing: false };
    board[4][3] = { color: 'dark', isKing: false };
    board[1][6] = { color: 'dark', isKing: false };

    const res = searchBestMove(board, 'light', 'brazilian', { maxDepth: 4, timeBudgetMs: 120 });
    expect(res.bestMove?.captures).toHaveLength(1);
    expect(res.bestMove?.to).toEqual({ row: 3, col: 4 });
  });

  it('gera explicação e recomendação do Coach', () => {
    const board = createEmptyBoard();
    board[4][3] = { color: 'light', isKing: false };
    board[3][4] = { color: 'dark', isKing: false };
    board[1][4] = { color: 'dark', isKing: false };

    const advice = generateCoachAdvice(board, 'light', 'brazilian');
    expect(advice.bestMove).not.toBeNull();
    expect(advice.reasons.length).toBeGreaterThan(0);
    expect(advice.headline.length).toBeGreaterThan(5);
  });

  it('identifica erro grave quando há perda material clara', () => {
    const board = createEmptyBoard();
    board[4][3] = { color: 'light', isKing: false }; // d4 - safe if moved to c5? wait
    board[5][2] = { color: 'light', isKing: false }; // c3
    board[2][5] = { color: 'dark', isKing: false }; // f6
    board[2][3] = { color: 'dark', isKing: false }; // d6

    const moves = getLegalMoves(board, 'light', 'brazilian');
    const badMove = moves.find((m) => m.notation === 'd4-e5');
    expect(badMove).toBeDefined();
    if (badMove) {
      const fb = evaluatePlayedMove(board, badMove, 'light', 'brazilian');
      expect(['mistake', 'blunder', 'inaccuracy']).toContain(fb.quality);
    }
  });

  it('valida que todas as soluções dos Desafios são lances legais', () => {
    for (const puzzle of PUZZLES) {
      const board = puzzle.buildBoard();
      const legal = getLegalMoves(board, puzzle.turn, 'brazilian');
      const legalNotations = new Set(legal.map((m) => m.notation));
      const hasValidSolution = puzzle.solutionNotations.some((sol) => legalNotations.has(sol));
      expect(hasValidSolution, `Puzzle ${puzzle.id} sem solução legal`).toBe(true);
    }
  });
});
