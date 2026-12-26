import React from 'react';
import { Bot, Clock, Crown, User } from 'lucide-react';
import type { Player } from '../engine/types';

interface PlayerBarProps {
  name: string;
  subtitle?: string;
  color: Player;
  isAI?: boolean;
  isActive: boolean;
  isThinking?: boolean;
  piecesLeft: number;
  kingsLeft: number;
  capturedCount: number;
  timeRemainingSeconds: number | null;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  name,
  subtitle,
  color,
  isAI = false,
  isActive,
  isThinking = false,
  piecesLeft,
  kingsLeft,
  capturedCount,
  timeRemainingSeconds,
}) => {
  const isLight = color === 'light';
  const lowTime = timeRemainingSeconds !== null && timeRemainingSeconds <= 20;

  return (
    <div
      className={[
        'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border transition-all duration-200',
        isActive
          ? 'bg-[#351f14] border-amber-400/65 shadow-[0_0_20px_rgba(245,158,11,0.16)]'
          : 'bg-[#23140d]/90 border-amber-900/40 opacity-85',
      ].join(' ')}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Piece-colored Avatar */}
        <div
          className={[
            'relative w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-inner',
            isLight
              ? 'bg-gradient-to-br from-[#fae3b2] to-[#c99b52] text-stone-900 border-amber-200/70'
              : 'bg-gradient-to-br from-[#5d2d16] to-[#281006] text-amber-100 border-amber-800/60',
          ].join(' ')}
        >
          {isAI ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
          {isActive && (
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#23140d]" />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-stone-100 truncate">{name}</span>
            {isThinking && (
              <span className="text-[11px] font-medium text-amber-300 animate-pulse">
                pensando...
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5 text-[11px] text-amber-200/70">
            <span>{subtitle ?? (isLight ? 'Peças Claras' : 'Peças Escuras')}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <span>{piecesLeft} peças</span>
              {kingsLeft > 0 && (
                <span className="inline-flex items-center gap-0.5 text-amber-300 font-semibold">
                  (<Crown className="w-3 h-3 inline" />
                  {kingsLeft})
                </span>
              )}
            </span>
            {capturedCount > 0 && (
              <span className="text-emerald-300 font-semibold">+{capturedCount}</span>
            )}
          </div>
        </div>
      </div>

      {/* Clock or Turn Pill */}
      {timeRemainingSeconds !== null ? (
        <div
          className={[
            'flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono text-sm font-bold tabular-nums border shrink-0',
            isActive
              ? lowTime
                ? 'bg-rose-500/20 border-rose-400/60 text-rose-200 animate-pulse'
                : 'bg-amber-400/15 border-amber-400/50 text-amber-100'
              : 'bg-stone-950/50 border-stone-800 text-stone-400',
          ].join(' ')}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{formatClock(timeRemainingSeconds)}</span>
        </div>
      ) : (
        <div
          className={[
            'text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0',
            isActive
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'bg-stone-900/60 text-stone-500',
          ].join(' ')}
        >
          {isActive ? 'Sua vez' : 'Aguardando'}
        </div>
      )}
    </div>
  );
};
