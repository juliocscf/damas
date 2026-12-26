import React from 'react';
import { Eye, Home, RotateCcw, Trophy } from 'lucide-react';
import type { Player } from '../engine/types';

interface GameOverModalProps {
  open: boolean;
  winner: Player | 'draw' | null;
  reason?: string;
  humanColor: Player;
  mode: 'ai' | 'local' | 'puzzle';
  onRematch: () => void;
  onInspectBoard: () => void;
  onBackToLobby: () => void;
}

const REASON_TEXT: Record<string, string> = {
  no_pieces: 'Todas as peças adversárias foram capturadas.',
  no_moves: 'O adversário ficou sem movimentos legais.',
  timeout: 'O tempo do relógio se esgotou.',
  resign: 'Partida encerrada por desistência.',
  agreement: 'Empate por comum acordo.',
  fifty_move_rule: 'Empate pela regra de 25 lances sem captura ou avanço.',
  threefold_repetition: 'Empate por repetição de posição (3x).',
};

export const GameOverModal: React.FC<GameOverModalProps> = ({
  open,
  winner,
  reason,
  humanColor,
  mode,
  onRematch,
  onInspectBoard,
  onBackToLobby,
}) => {
  if (!open || !winner) return null;

  const isDraw = winner === 'draw';
  const humanWon = mode === 'ai' ? winner === humanColor : true;

  let title = 'Empate!';
  if (!isDraw) {
    if (mode === 'ai') {
      title = humanWon ? 'Vitória Brilhante!' : 'O Computador Venceu';
    } else {
      title = winner === 'light' ? 'Peças Claras Venceram!' : 'Peças Escuras Venceram!';
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-[#29170f] border border-amber-700/60 rounded-3xl p-6 text-center shadow-2xl space-y-5 animate-pop-in">
        <div
          className={[
            'w-16 h-16 mx-auto rounded-2xl flex items-center justify-center shadow-lg',
            isDraw
              ? 'bg-stone-700 text-stone-100'
              : humanWon
                ? 'bg-gradient-to-br from-amber-300 to-orange-500 text-stone-950'
                : 'bg-rose-950/80 border border-rose-500/40 text-rose-200',
          ].join(' ')}
        >
          <Trophy className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl font-extrabold text-amber-50">{title}</h2>
          <p className="text-xs text-stone-300">
            {reason ? REASON_TEXT[reason] ?? reason : 'Fim de jogo.'}
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onRematch}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-stone-950 font-extrabold text-sm shadow transition"
          >
            <RotateCcw className="w-4 h-4" />
            Jogar Novamente
          </button>

          <button
            type="button"
            onClick={onInspectBoard}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#1d100a] hover:bg-[#24140d] border border-amber-800/50 text-amber-100 font-semibold text-xs transition"
          >
            <Eye className="w-4 h-4" />
            Analisar Tabuleiro &amp; Lances
          </button>

          <button
            type="button"
            onClick={onBackToLobby}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-stone-400 hover:text-stone-200 font-semibold text-xs transition"
          >
            <Home className="w-4 h-4" />
            Voltar ao Menu Inicial
          </button>
        </div>
      </div>
    </div>
  );
};
