import React from 'react';
import { Crown } from 'lucide-react';
import type { Piece } from '../engine/types';

interface CheckerPieceProps {
  piece: Piece;
  isSelected?: boolean;
  isHintOrigin?: boolean;
  isMovable?: boolean;
  isMandatoryCapture?: boolean;
  isPendingCaptureTarget?: boolean;
}

export const CheckerPiece: React.FC<CheckerPieceProps> = ({
  piece,
  isSelected = false,
  isHintOrigin = false,
  isMovable = false,
  isMandatoryCapture = false,
  isPendingCaptureTarget = false,
}) => {
  const isLight = piece.color === 'light';

  return (
    <div
      className={[
        'relative flex items-center justify-center w-[82%] h-[82%] rounded-full select-none transition-all duration-200',
        isLight
          ? 'bg-gradient-to-b from-[#fff3d6] via-[#f0cf93] to-[#c99b52] border border-[#b68236]/80'
          : 'bg-gradient-to-b from-[#6a351c] via-[#431e0e] to-[#230e06] border border-[#1d0b04]',
        isSelected
          ? 'scale-110 -translate-y-0.5 ring-4 ring-emerald-400 shadow-[0_10px_20px_rgba(16,185,129,0.45)]'
          : isHintOrigin
            ? 'scale-105 ring-4 ring-sky-400 shadow-[0_0_18px_rgba(56,189,248,0.65)] animate-pulse-soft'
            : isMandatoryCapture
              ? 'ring-2 ring-amber-400/90 shadow-[0_6px_12px_rgba(0,0,0,0.45)]'
              : isMovable
                ? 'shadow-[0_6px_12px_rgba(0,0,0,0.4)] hover:scale-105'
                : 'shadow-[0_5px_10px_rgba(0,0,0,0.42)]',
        isPendingCaptureTarget ? 'opacity-45 scale-90 ring-2 ring-rose-500' : '',
      ].join(' ')}
    >
      {/* Outer carved wood rim */}
      <div
        className={[
          'absolute inset-[10%] rounded-full pointer-events-none',
          isLight
            ? 'border border-[#c99a50]/60 shadow-[inset_0_2px_3px_rgba(255,255,255,0.65),inset_0_-2px_4px_rgba(155,105,40,0.4)]'
            : 'border border-[#8b4d2b]/45 shadow-[inset_0_2px_3px_rgba(255,190,140,0.2),inset_0_-2px_5px_rgba(0,0,0,0.75)]',
        ].join(' ')}
      />

      {/* Inner concentric ring (matches classic carved checker disc) */}
      <div
        className={[
          'w-[60%] h-[60%] rounded-full flex items-center justify-center',
          isLight
            ? 'bg-gradient-to-b from-[#f4d79e] to-[#dfba74] border border-[#be8c42]/70 shadow-[inset_0_1px_3px_rgba(130,85,25,0.35)]'
            : 'bg-gradient-to-b from-[#4f2412] to-[#2c1208] border border-[#773c20]/50 shadow-[inset_0_2px_4px_rgba(0,0,0,0.7)]',
        ].join(' ')}
      >
        {piece.isKing ? (
          <Crown
            className={[
              'w-[68%] h-[68%] drop-shadow',
              isLight ? 'text-amber-800 fill-amber-500/80' : 'text-amber-300 fill-amber-400/90',
            ].join(' ')}
            strokeWidth={2.2}
          />
        ) : (
          <div
            className={[
              'w-[42%] h-[42%] rounded-full',
              isLight
                ? 'border border-[#b9873b]/55 bg-[#fae3b2]/50'
                : 'border border-[#8c4b2a]/40 bg-[#3a1a0d]/80',
            ].join(' ')}
          />
        )}
      </div>

      {/* Mandatory capture tiny pulse dot */}
      {isMandatoryCapture && !isSelected && (
        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 border border-stone-900 shadow animate-ping opacity-75" />
      )}
    </div>
  );
};
