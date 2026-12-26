import React from 'react';
import { AlertTriangle, Lightbulb, Undo2 } from 'lucide-react';
import type { MoveFeedback } from '../engine/coach';
import type { Move } from '../engine/types';

interface TutorWarningModalProps {
  pendingMove: Move | null;
  feedback: MoveFeedback | null;
  onUndoAndShowHint: () => void;
  onChooseAnother: () => void;
  onConfirmAnyway: () => void;
}

export const TutorWarningModal: React.FC<TutorWarningModalProps> = ({
  pendingMove,
  feedback,
  onUndoAndShowHint,
  onChooseAnother,
  onConfirmAnyway,
}) => {
  if (!pendingMove || !feedback) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#2b1810] border border-amber-500/60 rounded-3xl p-5 shadow-2xl space-y-4 animate-pop-in">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-amber-100">
              Alerta do Tutor: {feedback.label}
            </h3>
            <p className="text-xs text-stone-300 mt-1 leading-relaxed">
              Você está prestes a jogar{' '}
              <strong className="font-mono text-amber-200">{pendingMove.notation}</strong>.{' '}
              {feedback.note}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            onClick={onUndoAndShowHint}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs transition"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            Ver Melhor Lance
          </button>
          <button
            type="button"
            onClick={onChooseAnother}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-100 font-bold text-xs transition"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Escolher Outro
          </button>
          <button
            type="button"
            onClick={onConfirmAnyway}
            className="py-2.5 px-3 rounded-xl bg-stone-900/70 hover:bg-stone-800 text-stone-400 hover:text-stone-200 font-semibold text-xs transition"
          >
            Jogar assim mesmo
          </button>
        </div>
      </div>
    </div>
  );
};
