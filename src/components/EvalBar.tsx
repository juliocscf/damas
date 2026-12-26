import React from 'react';

interface EvalBarProps {
  /** Evaluation from Light's perspective in men units (e.g. +1.5 = Light ahead 1.5 men) */
  evalLight: number;
  orientation?: 'vertical' | 'horizontal';
  flipped?: boolean;
}

export const EvalBar: React.FC<EvalBarProps> = ({
  evalLight,
  orientation = 'horizontal',
  flipped = false,
}) => {
  // Clamp [-8, +8] -> percentage [6%, 94%]
  const clamped = Math.max(-8, Math.min(8, evalLight));
  const lightPct = Math.round(50 + (clamped / 8) * 44);
  const formatted =
    Math.abs(evalLight) < 0.15
      ? 'Igual'
      : `${evalLight > 0 ? '+' : ''}${evalLight.toFixed(1)}`;

  const advantageLabel =
    Math.abs(evalLight) < 0.15
      ? 'Posição equilibrada'
      : evalLight > 0
        ? 'Vantagem das Brancas'
        : 'Vantagem das Escuras';

  if (orientation === 'vertical') {
    return (
      <div
        className="flex flex-col items-center gap-1.5 h-full select-none"
        title={`${advantageLabel} (${formatted})`}
      >
        <div className="relative w-3.5 flex-1 min-h-[260px] rounded-full overflow-hidden bg-[#2b170e] border border-amber-900/50 shadow-inner flex flex-col">
          {flipped ? (
            <>
              <div
                className="w-full bg-gradient-to-b from-[#f5deb3] to-[#d9b26f] transition-all duration-500"
                style={{ height: `${lightPct}%` }}
              />
              <div className="w-full flex-1 bg-[#361b0f]" />
            </>
          ) : (
            <>
              <div className="w-full flex-1 bg-[#361b0f]" />
              <div
                className="w-full bg-gradient-to-t from-[#f5deb3] to-[#d9b26f] transition-all duration-500"
                style={{ height: `${lightPct}%` }}
              />
            </>
          )}
        </div>
        <span className="text-[11px] font-mono font-bold text-amber-200/90 tabular-nums">
          {formatted}
        </span>
      </div>
    );
  }

  return (
    <div className="w-full space-y-1 select-none" title={`${advantageLabel} (${formatted})`}>
      <div className="flex items-center justify-between text-[11px] text-stone-300/90">
        <span className="font-medium">{advantageLabel}</span>
        <span className="font-mono font-bold text-amber-300 tabular-nums">{formatted}</span>
      </div>
      <div className="w-full h-2.5 rounded-full overflow-hidden bg-[#32190e] border border-amber-900/50 flex">
        <div
          className="h-full bg-gradient-to-r from-[#f5deb3] to-[#dbb26e] transition-all duration-500"
          style={{ width: `${lightPct}%` }}
        />
      </div>
    </div>
  );
};
