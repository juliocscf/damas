import React from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  ChevronRight,
  Eye,
  GraduationCap,
  History,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import type { CoachAdvice } from '../engine/coach';
import type { HistoryEntry, Move, MoveQuality } from '../engine/types';
import { EvalBar } from './EvalBar';

interface CoachPanelProps {
  advice: CoachAdvice | null;
  evalLight: number;
  isThinkingAdvice: boolean;
  hintActive: boolean;
  tutorEnabled: boolean;
  highlightMovable: boolean;
  mandatoryCapture: boolean;
  history: HistoryEntry[];
  reviewIndex: number | null;
  onRequestHint: () => void;
  onToggleTutor: () => void;
  onToggleHighlightMovable: () => void;
  onSelectHistoryIndex: (idx: number | null) => void;
  onApplyBestHintMove: (move: Move) => void;
}

const QUALITY_META: Record<
  MoveQuality,
  { label: string; colorClass: string; badgeClass: string }
> = {
  best: {
    label: 'Melhor',
    colorClass: 'text-emerald-300',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  good: {
    label: 'Bom',
    colorClass: 'text-sky-300',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  },
  inaccuracy: {
    label: 'Imprecisão',
    colorClass: 'text-amber-300',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  mistake: {
    label: 'Erro',
    colorClass: 'text-orange-300',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  },
  blunder: {
    label: 'Erro Grave',
    colorClass: 'text-rose-300',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
};

export const CoachPanel: React.FC<CoachPanelProps> = ({
  advice,
  evalLight,
  isThinkingAdvice,
  hintActive,
  tutorEnabled,
  highlightMovable,
  mandatoryCapture,
  history,
  reviewIndex,
  onRequestHint,
  onToggleTutor,
  onToggleHighlightMovable,
  onSelectHistoryIndex,
  onApplyBestHintMove,
}) => {
  const lastEntry = history.length > 0 ? history[history.length - 1] : null;
  const lastQuality = lastEntry?.quality ? QUALITY_META[lastEntry.quality] : null;

  return (
    <aside className="flex flex-col gap-3 bg-[#28170f]/95 border border-amber-900/50 rounded-2xl p-4 shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow">
            <Brain className="w-4 h-4 text-stone-950" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-amber-50 leading-tight">
              Assistente de Jogo
            </h2>
            <p className="text-[11px] text-amber-200/65">
              Dicas em tempo real e análise tática
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRequestHint}
          disabled={isThinkingAdvice}
          className={[
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow',
            hintActive
              ? 'bg-sky-500 text-stone-950 ring-2 ring-sky-300/60'
              : 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-stone-950',
          ].join(' ')}
        >
          <Lightbulb className="w-3.5 h-3.5" />
          {isThinkingAdvice ? 'Analisando...' : hintActive ? 'Ocultar Dica' : 'Ver Dica'}
        </button>
      </div>

      {/* Live Evaluation */}
      <div className="bg-[#1d100a]/80 rounded-xl p-3 border border-amber-900/35">
        <EvalBar evalLight={evalLight} orientation="horizontal" />
      </div>

      {/* Mandatory Capture Alert */}
      {mandatoryCapture && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs animate-pop-in">
          <Target className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Captura Obrigatória!</strong> Escolha uma das peças destacadas em âmbar.
          </span>
        </div>
      )}

      {/* Coach Hint Box */}
      {hintActive && advice && advice.bestMove ? (
        <div className="bg-sky-950/40 border border-sky-500/40 rounded-xl p-3.5 space-y-2.5 animate-pop-in">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-sky-300 font-bold text-xs uppercase tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{advice.headline}</span>
            </div>
            <button
              type="button"
              onClick={() => advice.bestMove && onApplyBestHintMove(advice.bestMove)}
              className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 border border-sky-400/40 transition"
            >
              Executar <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          <ul className="space-y-1.5 text-xs text-stone-200">
            {advice.reasons.map((r, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                <span>{r}</span>
              </li>
            ))}
          </ul>

          {advice.threats.map((t, i) => (
            <div
              key={i}
              className="flex items-start gap-2 text-xs text-amber-200 bg-amber-950/40 border border-amber-700/40 rounded-lg p-2"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span>{t}</span>
            </div>
          ))}

          {advice.alternatives.length > 1 && (
            <div className="pt-1.5 border-t border-sky-500/20">
              <p className="text-[11px] text-sky-200/70 mb-1.5">Melhores opções:</p>
              <div className="flex flex-wrap gap-1.5">
                {advice.alternatives.map((alt) => (
                  <span
                    key={alt.move.notation}
                    className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-stone-900/70 border border-sky-500/25 text-sky-200"
                  >
                    {alt.move.notation}{' '}
                    <span className="text-sky-400">
                      ({alt.scoreMen >= 0 ? '+' : ''}
                      {alt.scoreMen.toFixed(1)})
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Last Move Coach Feedback when hint isn't open */
        lastEntry &&
        lastQuality && (
          <div className="bg-[#1e110b]/80 border border-amber-900/40 rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-stone-400">
                Último lance ({lastEntry.player === 'light' ? 'Brancas' : 'Escuras'}):{' '}
                <strong className="font-mono text-stone-200">{lastEntry.move.notation}</strong>
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${lastQuality.badgeClass}`}
              >
                {lastQuality.label}
              </span>
            </div>
            {lastEntry.coachNote && (
              <p className="text-xs text-stone-300 leading-relaxed">{lastEntry.coachNote}</p>
            )}
          </div>
        )
      )}

      {/* Assistant Toggles */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onToggleTutor}
          className={[
            'flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition',
            tutorEnabled
              ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-200'
              : 'bg-[#1e110b]/60 border-amber-900/35 text-stone-400 hover:text-stone-200',
          ].join(' ')}
        >
          <GraduationCap className="w-4 h-4 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate">Modo Tutor</div>
            <div className="text-[10px] opacity-75 truncate">
              {tutorEnabled ? 'Avisa erros' : 'Desativado'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onToggleHighlightMovable}
          className={[
            'flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition',
            highlightMovable
              ? 'bg-amber-500/15 border-amber-500/45 text-amber-200'
              : 'bg-[#1e110b]/60 border-amber-900/35 text-stone-400 hover:text-stone-200',
          ].join(' ')}
        >
          <Eye className="w-4 h-4 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate">Guias Visuais</div>
            <div className="text-[10px] opacity-75 truncate">
              {highlightMovable ? 'Peças livres' : 'Ocultas'}
            </div>
          </div>
        </button>
      </div>

      {/* Move History */}
      <div className="bg-[#1b100a]/80 border border-amber-900/35 rounded-xl p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200/85">
            <History className="w-3.5 h-3.5" />
            <span>Histórico de Lances ({history.length})</span>
          </div>
          {reviewIndex !== null && (
            <button
              type="button"
              onClick={() => onSelectHistoryIndex(null)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:text-amber-300"
            >
              <RotateCcw className="w-3 h-3" />
              Voltar ao vivo
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-stone-500 italic py-2 text-center">
            Faça o primeiro lance para iniciar a análise.
          </p>
        ) : (
          <div className="max-h-36 overflow-y-auto pr-1 grid grid-cols-2 gap-1 text-xs">
            {history.map((entry, idx) => {
              const isSelected = reviewIndex === idx;
              const qMeta = entry.quality ? QUALITY_META[entry.quality] : null;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectHistoryIndex(isSelected ? null : idx)}
                  className={[
                    'flex items-center justify-between px-2 py-1 rounded-lg font-mono text-left transition border',
                    isSelected
                      ? 'bg-amber-500/25 border-amber-400/60 text-amber-100'
                      : 'bg-stone-900/45 border-transparent hover:border-amber-800/50 text-stone-300',
                  ].join(' ')}
                >
                  <span className="truncate">
                    <span className="text-stone-500 mr-1">{idx + 1}.</span>
                    <span className={entry.player === 'light' ? 'text-amber-100' : 'text-amber-400/90'}>
                      {entry.move.notation}
                    </span>
                  </span>
                  {qMeta && entry.quality !== 'good' && entry.quality !== 'best' && (
                    <span className={`text-[10px] font-sans font-bold ${qMeta.colorClass}`}>
                      {entry.quality === 'blunder' ? '??' : entry.quality === 'mistake' ? '?' : '?!'}
                    </span>
                  )}
                  {entry.quality === 'best' && (
                    <span className="text-[10px] text-emerald-400">★</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
