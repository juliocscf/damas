import { evaluateBoard, searchBestMove } from './ai';
import { applyMove, getLegalMoves, opponentOf, posToNotation } from './rules';
import type { Board, Move, MoveQuality, Player, RuleVariant } from './types';

export interface CoachAdvice {
  bestMove: Move | null;
  /** Evaluation from Light's perspective in men units (e.g. +1.45) */
  evalLight: number;
  /** Evaluation from current player's perspective in men units */
  evalPlayer: number;
  headline: string;
  reasons: string[];
  threats: string[];
  alternatives: { move: Move; scoreMen: number }[];
}

export interface MoveFeedback {
  quality: MoveQuality;
  label: string;
  deltaMen: number;
  bestMove: Move | null;
  note: string;
}

export function generateCoachAdvice(
  board: Board,
  player: Player,
  variant: RuleVariant
): CoachAdvice {
  const result = searchBestMove(board, player, variant, {
    maxDepth: 6,
    timeBudgetMs: 260,
    randomness: 0,
  });

  const bestMove = result.bestMove;
  const evalPlayer = Number((result.score / 100).toFixed(2));
  const evalLight = player === 'light' ? evalPlayer : -evalPlayer;

  if (!bestMove) {
    return {
      bestMove: null,
      evalLight,
      evalPlayer,
      headline: 'Sem lances disponíveis',
      reasons: ['Não há movimentos legais nesta posição.'],
      threats: [],
      alternatives: [],
    };
  }

  const reasons: string[] = [];
  const threats: string[] = [];

  // Explain capture & majority rule
  if (bestMove.captures.length > 1) {
    reasons.push(
      `Captura múltipla obrigatória (${bestMove.captures.length} peças)${
        variant === 'brazilian' ? ' pela Lei da Maioria' : ''
      }.`
    );
  } else if (bestMove.captures.length === 1) {
    reasons.push(
      `Captura obrigatória da peça adversária em ${posToNotation(bestMove.captures[0])}.`
    );
  }

  // Promotion check
  if (bestMove.promotes) {
    reasons.push(
      `Promove sua pedra para Dama em ${posToNotation(bestMove.to)}, ganhando grande mobilidade!`
    );
  } else if (
    !board[bestMove.from.row][bestMove.from.col]?.isKing &&
    ((player === 'light' && bestMove.to.row <= 2) ||
      (player === 'dark' && bestMove.to.row >= 5))
  ) {
    reasons.push('Aproxima a pedra da última fileira para ameaçar coroação.');
  }

  // Center control
  const entersCenter =
    bestMove.to.col >= 2 &&
    bestMove.to.col <= 5 &&
    bestMove.to.row >= 2 &&
    bestMove.to.row <= 5;
  if (entersCenter && bestMove.captures.length === 0) {
    reasons.push(
      `Ocupa a casa central ${posToNotation(bestMove.to)}, ampliando controle e opções táticas.`
    );
  }

  // Support / protection analysis
  const afterBoard = applyMove(board, bestMove);
  const backRow = player === 'light' ? bestMove.to.row + 1 : bestMove.to.row - 1;
  if (backRow >= 0 && backRow < 8) {
    const leftProt =
      bestMove.to.col - 1 >= 0 && afterBoard[backRow][bestMove.to.col - 1]?.color === player;
    const rightProt =
      bestMove.to.col + 1 < 8 && afterBoard[backRow][bestMove.to.col + 1]?.color === player;
    if (leftProt || rightProt) {
      reasons.push('Fica apoiada por uma peça aliada atrás, evitando contra-ataques.');
    }
  }

  // Check opponent threats after our best move vs current threats
  const opp = opponentOf(player);
  const oppMovesIfIgnored = getLegalMoves(board, opp, variant);
  const oppCanCaptureNow = oppMovesIfIgnored.some((m) => m.captures.length > 0);
  const oppMovesAfterBest = getLegalMoves(afterBoard, opp, variant);
  const oppCapturesAfterBest = oppMovesAfterBest.filter((m) => m.captures.length > 0);

  if (oppCanCaptureNow && oppCapturesAfterBest.length === 0) {
    reasons.push('Neutraliza uma ameaça imediata de captura do oponente.');
  } else if (oppCapturesAfterBest.length > 0) {
    const maxOppCap = Math.max(...oppCapturesAfterBest.map((m) => m.captures.length));
    threats.push(
      `Atenção: o adversário terá resposta com captura de ${maxOppCap} ${
        maxOppCap === 1 ? 'peça' : 'peças'
      } — verifique a troca.`
    );
  }

  if (reasons.length === 0) {
    reasons.push(
      `Lance sólido (${bestMove.notation}) que mantém o equilíbrio e melhora a coordenação.`
    );
  }

  let headline = `Sugestão: ${bestMove.notation}`;
  if (bestMove.captures.length > 1) {
    headline = `Golpe tático ${bestMove.notation} (${bestMove.captures.length} capturas!)`;
  } else if (bestMove.promotes) {
    headline = `Coroação para Dama: ${bestMove.notation}`;
  } else if (evalPlayer >= 1.5) {
    headline = `Vantagem clara — consolide com ${bestMove.notation}`;
  } else if (evalPlayer <= -1.5) {
    headline = `Defesa resistente — jogue ${bestMove.notation}`;
  }

  return {
    bestMove,
    evalLight,
    evalPlayer,
    headline,
    reasons: reasons.slice(0, 3),
    threats,
    alternatives: result.moveScores.slice(0, 3).map((item) => ({
      move: item.move,
      scoreMen: Number((item.score / 100).toFixed(2)),
    })),
  };
}

/**
 * Evaluates a move the player just played (or is about to play in Tutor Mode).
 */
export function evaluatePlayedMove(
  boardBefore: Board,
  movePlayed: Move,
  player: Player,
  variant: RuleVariant
): MoveFeedback {
  const legal = getLegalMoves(boardBefore, player, variant);
  if (legal.length <= 1) {
    return {
      quality: 'best',
      label: 'Lance Único',
      deltaMen: 0,
      bestMove: movePlayed,
      note: 'Era o único lance legal disponível.',
    };
  }

  const search = searchBestMove(boardBefore, player, variant, {
    maxDepth: 5,
    timeBudgetMs: 180,
    randomness: 0,
  });

  const bestScore = search.score;
  const matched = search.moveScores.find((m) => m.move.notation === movePlayed.notation);
  const playedScore = matched
    ? matched.score
    : evaluateBoard(applyMove(boardBefore, movePlayed), player, variant);

  const deltaCentipawns = Math.max(0, bestScore - playedScore);
  const deltaMen = Number((deltaCentipawns / 100).toFixed(2));
  const bestMove = search.bestMove;

  if (
    bestMove &&
    (movePlayed.notation === bestMove.notation || deltaCentipawns <= 15)
  ) {
    return {
      quality: 'best',
      label: 'Melhor Lance',
      deltaMen,
      bestMove,
      note: 'Excelente escolha! Esse é o lance mais preciso da posição.',
    };
  }

  if (deltaCentipawns <= 45) {
    return {
      quality: 'good',
      label: 'Bom Lance',
      deltaMen,
      bestMove,
      note: 'Bom lance! Mantém a posição firme e competitiva.',
    };
  }

  if (deltaCentipawns <= 105) {
    return {
      quality: 'inaccuracy',
      label: 'Imprecisão',
      deltaMen,
      bestMove,
      note: bestMove
        ? `Lance jogável, mas ${bestMove.notation} trazia um pouco mais de vantagem.`
        : 'Pequena imprecisão posicional.',
    };
  }

  if (deltaCentipawns <= 210) {
    return {
      quality: 'mistake',
      label: 'Erro',
      deltaMen,
      bestMove,
      note: bestMove
        ? `Cuidado: esse lance perde terreno. O ideal era ${bestMove.notation}.`
        : 'Esse lance enfraquece sua posição.',
    };
  }

  return {
    quality: 'blunder',
    label: 'Erro Grave',
    deltaMen,
    bestMove,
    note: bestMove
      ? `Atenção! Esse lance permite uma resposta forte do adversário. Melhor seria ${bestMove.notation}.`
      : 'Erro grave que cede vantagem material decisiva.',
  };
}
