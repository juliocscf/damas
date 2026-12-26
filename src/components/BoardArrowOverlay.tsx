import React from 'react';
import type { Move, Position } from '../engine/types';

interface BoardArrowOverlayProps {
  move: Move | null;
  flipped: boolean;
  variant?: 'hint' | 'last';
}

function toPercentCoord(pos: Position, flipped: boolean): { x: number; y: number } {
  const displayRow = flipped ? 7 - pos.row : pos.row;
  const displayCol = flipped ? 7 - pos.col : pos.col;
  return {
    x: (displayCol + 0.5) * 12.5,
    y: (displayRow + 0.5) * 12.5,
  };
}

export const BoardArrowOverlay: React.FC<BoardArrowOverlayProps> = ({
  move,
  flipped,
  variant = 'hint',
}) => {
  if (!move) return null;

  const points = [move.from, ...move.path].map((p) => toPercentCoord(p, flipped));
  const pointsAttr = points.map((p) => `${p.x},${p.y}`).join(' ');
  const isHint = variant === 'hint';
  const strokeColor = isHint ? '#38bdf8' : '#f59e0b';
  const markerId = isHint ? 'arrowhead-hint' : 'arrowhead-last';

  return (
    <svg
      viewBox="0 0 100 100"
      className="absolute inset-0 w-full h-full pointer-events-none z-20"
      aria-hidden="true"
    >
      <defs>
        <marker
          id={markerId}
          markerWidth="3.6"
          markerHeight="3.6"
          refX="2.5"
          refY="1.8"
          orient="auto"
        >
          <polygon points="0 0, 3.6 1.8, 0 3.6" fill={strokeColor} />
        </marker>
        <filter id="arrow-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.9" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <polyline
        points={pointsAttr}
        fill="none"
        stroke={strokeColor}
        strokeWidth={isHint ? '2.1' : '1.4'}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={isHint ? 0.92 : 0.45}
        strokeDasharray={isHint ? undefined : '2.2 1.8'}
        markerEnd={`url(#${markerId})`}
        filter={isHint ? 'url(#arrow-glow)' : undefined}
      />

      {/* Intermediate hop dots for multi-capture hints */}
      {isHint &&
        points.slice(1, -1).map((pt, idx) => (
          <circle
            key={idx}
            cx={pt.x}
            cy={pt.y}
            r="1.9"
            fill="#0284c7"
            stroke="#e0f2fe"
            strokeWidth="0.6"
          />
        ))}
    </svg>
  );
};
