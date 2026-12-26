import React from 'react';
import { BookOpen, Crown, Lightbulb, Target, X } from 'lucide-react';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto bg-[#29170f] border border-amber-800/60 rounded-3xl p-6 shadow-2xl space-y-5 animate-pop-in">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-extrabold text-amber-50">
              Regras de Damas Brasileiras &amp; Dicas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-900/70 hover:bg-stone-800 text-stone-300"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-stone-200 leading-relaxed">
          <div className="p-3.5 rounded-2xl bg-[#1d100a] border border-amber-900/40 space-y-1.5">
            <h3 className="font-bold text-amber-300 flex items-center gap-2">
              <Target className="w-4 h-4" /> Movimentos &amp; Captura Obrigatória
            </h3>
            <ul className="list-disc list-inside space-y-1 text-xs text-stone-300">
              <li>
                As <strong>pedras comuns</strong> andam 1 casa na diagonal para frente.
              </li>
              <li>
                A captura é <strong>obrigatória</strong> e, nas Damas Brasileiras, pedras comuns capturam tanto <strong>para frente quanto para trás</strong>!
              </li>
              <li>
                <strong>Lei da Maioria:</strong> se houver mais de uma sequência de captura possível, você é obrigado a jogar a que captura o <strong>maior número de peças</strong>.
              </li>
            </ul>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#1d100a] border border-amber-900/40 space-y-1.5">
            <h3 className="font-bold text-amber-300 flex items-center gap-2">
              <Crown className="w-4 h-4" /> A Dama (Coroação)
            </h3>
            <ul className="list-disc list-inside space-y-1 text-xs text-stone-300">
              <li>
                Quando uma pedra termina seu lance na última fileira adversária, ela vira <strong>Dama</strong>.
              </li>
              <li>
                Nas Damas Brasileiras, a <strong>Dama é voadora</strong>: pode percorrer e capturar à distância por qualquer número de casas livres na diagonal.
              </li>
            </ul>
          </div>

          <div className="p-3.5 rounded-2xl bg-sky-950/35 border border-sky-500/35 space-y-1.5">
            <h3 className="font-bold text-sky-300 flex items-center gap-2">
              <Lightbulb className="w-4 h-4" /> Como o Assistente ajuda você a evoluir
            </h3>
            <ul className="list-disc list-inside space-y-1 text-xs text-stone-300">
              <li>
                <strong>Dica IA:</strong> desenha uma seta azul com o melhor lance e explica o motivo tático (ganho de peça, centro, coroação).
              </li>
              <li>
                <strong>Modo Tutor:</strong> antes de você confirmar um erro grave, o Tutor alerta para que você possa repensar a jogada!
              </li>
              <li>
                <strong>Dica estratégica:</strong> procure controlar o centro do tabuleiro e evite mover suas últimas peças da retaguarda sem necessidade.
              </li>
            </ul>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm transition"
        >
          Entendi, vamos jogar!
        </button>
      </div>
    </div>
  );
};
