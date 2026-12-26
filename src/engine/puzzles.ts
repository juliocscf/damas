import { createEmptyBoard } from './rules';
import type { Board, Player } from './types';

export interface CheckersPuzzle {
  id: string;
  title: string;
  difficulty: 'Iniciante' | 'Intermediário' | 'Avançado';
  theme: string;
  description: string;
  hint: string;
  turn: Player;
  /** Expected first move notation (or winning move prefix) */
  solutionNotations: string[];
  buildBoard: () => Board;
}

export const PUZZLES: CheckersPuzzle[] = [
  {
    id: 'puzzle-majority',
    title: 'Lei da Maioria',
    difficulty: 'Iniciante',
    theme: 'Captura Múltipla Obrigatória',
    description:
      'Nas Damas Brasileiras, quando existem dois caminhos de captura, você é obrigado a escolher o que captura mais peças.',
    hint: 'Observe a pedra em f4: ela pode iniciar uma sequência capturando 2 peças escuras!',
    turn: 'light',
    solutionNotations: ['f4xd6xb4'],
    buildBoard: () => {
      const b = createEmptyBoard();
      // f4xd6xb4 captures 2 pieces, while g1xe3 captures 1 piece
      b[4][5] = { color: 'light', isKing: false }; // f4
      b[7][6] = { color: 'light', isKing: false }; // g1
      // Dark pieces
      b[3][4] = { color: 'dark', isKing: false }; // e5
      b[3][2] = { color: 'dark', isKing: false }; // c5
      b[6][5] = { color: 'dark', isKing: false }; // f2 (1-piece decoy capture from g1)
      return b;
    },
  },
  {
    id: 'puzzle-back-capture',
    title: 'Golpe para Trás',
    difficulty: 'Iniciante',
    theme: 'Captura Reversa',
    description:
      'Pedras comuns também capturam para trás nas Damas Brasileiras! Encontre a captura dupla que limpa o centro.',
    hint: 'A peça em e5 pode capturar para frente ou começar capturando para trás em direção ao flanco.',
    turn: 'light',
    solutionNotations: ['e5xg3xe1'],
    buildBoard: () => {
      const b = createEmptyBoard();
      b[3][4] = { color: 'light', isKing: false }; // e5
      b[4][5] = { color: 'dark', isKing: false }; // f4
      b[6][5] = { color: 'dark', isKing: false }; // f2
      b[2][1] = { color: 'dark', isKing: false }; // b6
      return b;
    },
  },
  {
    id: 'puzzle-promotion-strike',
    title: 'Rumo à Dama!',
    difficulty: 'Intermediário',
    theme: 'Captura Dupla com Coroação',
    description:
      'Combine a captura dupla com a coroação imediata na última fileira para conquistar uma Dama poderosa.',
    hint: 'Use a pedra em f4 para capturar duas peças em sequência e parar em f8!',
    turn: 'light',
    solutionNotations: ['f4xd6xf8'],
    buildBoard: () => {
      const b = createEmptyBoard();
      b[4][5] = { color: 'light', isKing: false }; // f4
      b[5][0] = { color: 'light', isKing: false }; // a3
      b[3][4] = { color: 'dark', isKing: false }; // e5
      b[1][4] = { color: 'dark', isKing: false }; // e7
      b[4][1] = { color: 'dark', isKing: false }; // b4
      return b;
    },
  },
  {
    id: 'puzzle-flying-king',
    title: 'Voo da Dama',
    difficulty: 'Intermediário',
    theme: 'Dama Voadora',
    description:
      'Sua Dama em a1 domina a grande diagonal. Use o alcance total da Dama para capturar duas peças à distância!',
    hint: 'Capture a primeira peça em c3 e continue a diagonal capturando a segunda peça!',
    turn: 'light',
    solutionNotations: ['a1xd4xg7', 'a1xd4xh8', 'a1xe5xg7', 'a1xe5xh8'],
    buildBoard: () => {
      const b = createEmptyBoard();
      b[7][0] = { color: 'light', isKing: true }; // a1
      b[5][2] = { color: 'dark', isKing: false }; // c3
      b[2][5] = { color: 'dark', isKing: false }; // f6
      return b;
    },
  },
  {
    id: 'puzzle-double-trap',
    title: 'Desvio Tático',
    difficulty: 'Avançado',
    theme: 'Armadilha Posicional',
    description:
      'Sacrifique uma pedra estrategicamente para forçar a captura do oponente e abrir uma captura dupla para você.',
    hint: 'Ofereça a peça de e3 para f4 — as escuras serão obrigadas a capturar!',
    turn: 'light',
    solutionNotations: ['e3-f4'],
    buildBoard: () => {
      const b = createEmptyBoard();
      b[5][4] = { color: 'light', isKing: false }; // e3
      b[5][2] = { color: 'light', isKing: false }; // c3
      b[6][5] = { color: 'light', isKing: false }; // f2
      b[3][6] = { color: 'dark', isKing: false }; // g5
      b[1][4] = { color: 'dark', isKing: false }; // e7
      b[2][1] = { color: 'dark', isKing: false }; // b6
      return b;
    },
  },
];
