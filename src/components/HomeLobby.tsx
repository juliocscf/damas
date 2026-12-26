import React, { useState } from 'react';
import {
  BookOpen,
  Bot,
  CheckCircle2,
  Cpu,
  GraduationCap,
  Play,
  Puzzle,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import type { GameConfig, Player, RuleVariant } from '../engine/types';
import { PUZZLES } from '../engine/puzzles';

export interface PlayerStats {
  gamesPlayed: number;
  wins: number;
  puzzlesSolved: string[];
}

interface HomeLobbyProps {
  stats: PlayerStats;
  onStartGame: (config: GameConfig) => void;
  onStartPuzzle: (puzzleIndex: number) => void;
  onOpenRules: () => void;
}

const TIME_PRESETS = [
  { label: 'Livre', seconds: null, inc: 0 },
  { label: 'Blitz 3+2', seconds: 180, inc: 2 },
  { label: 'Rápida 5+0', seconds: 300, inc: 0 },
  { label: 'Clássica 10+0', seconds: 600, inc: 0 },
];

export const HomeLobby: React.FC<HomeLobbyProps> = ({
  stats,
  onStartGame,
  onStartPuzzle,
  onOpenRules,
}) => {
  const [difficulty, setDifficulty] = useState<GameConfig['aiDifficulty']>('intermediate');
  const [humanColor, setHumanColor] = useState<Player>('light');
  const [variant, setVariant] = useState<RuleVariant>('brazilian');
  const [timePresetIdx, setTimePresetIdx] = useState<number>(1); // Blitz 3+2 default like screenshot!
  const [tutorEnabled, setTutorEnabled] = useState<boolean>(true);
  const [showPuzzleList, setShowPuzzleList] = useState<boolean>(false);

  const selectedTime = TIME_PRESETS[timePresetIdx];

  const handlePlayAI = () => {
    onStartGame({
      mode: 'ai',
      variant,
      aiDifficulty: difficulty,
      humanColor,
      timeControlSeconds: selectedTime.seconds,
      incrementSeconds: selectedTime.inc,
      tutorEnabled,
    });
  };

  const handlePlayLocal = () => {
    onStartGame({
      mode: 'local',
      variant,
      aiDifficulty: difficulty,
      humanColor: 'light',
      timeControlSeconds: selectedTime.seconds,
      incrementSeconds: selectedTime.inc,
      tutorEnabled,
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-4xl space-y-6">
        {/* Hero Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-br from-[#351f14] to-[#23130c] border border-amber-800/50 rounded-3xl p-6 shadow-2xl">
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-500 to-orange-700 flex items-center justify-center shadow-lg shrink-0">
              <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#fff3d6] to-[#c99b52] border-2 border-[#7c4422] flex items-center justify-center shadow-inner">
                <div className="w-4 h-4 rounded-full border border-[#8d5a20]" />
              </div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-0.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Damas Brasileiras &amp; Coach IA</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-amber-50 tracking-tight">
                Damas Mestre
              </h1>
              <p className="text-sm text-amber-100/75">
                Jogue, receba dicas inteligentes em tempo real e domine a Lei da Maioria.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center">
            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900/70 hover:bg-stone-800 border border-amber-800/50 text-amber-100 text-xs font-semibold transition"
            >
              <BookOpen className="w-4 h-4 text-amber-400" />
              Regras &amp; Táticas
            </button>
          </div>
        </header>

        {/* Quick Stats Bar */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-[#27160e]/90 border border-amber-900/45 rounded-2xl p-3.5 flex items-center gap-3">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <div className="text-lg font-extrabold text-stone-100 leading-none">
                {stats.wins}
              </div>
              <div className="text-[11px] text-amber-200/65 mt-1">Vitórias</div>
            </div>
          </div>
          <div className="bg-[#27160e]/90 border border-amber-900/45 rounded-2xl p-3.5 flex items-center gap-3">
            <Play className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <div className="text-lg font-extrabold text-stone-100 leading-none">
                {stats.gamesPlayed}
              </div>
              <div className="text-[11px] text-amber-200/65 mt-1">Partidas</div>
            </div>
          </div>
          <div className="bg-[#27160e]/90 border border-amber-900/45 rounded-2xl p-3.5 flex items-center gap-3">
            <Puzzle className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <div className="text-lg font-extrabold text-stone-100 leading-none">
                {stats.puzzlesSolved.length}/{PUZZLES.length}
              </div>
              <div className="text-[11px] text-amber-200/65 mt-1">Desafios</div>
            </div>
          </div>
        </div>

        {/* Main Grid: Setup + Game Modes */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Match Setup Card */}
          <div className="lg:col-span-7 bg-[#29170f]/95 border border-amber-900/50 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-amber-50 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-amber-400" />
                Configurar Partida
              </h2>

              {/* Ruleset Toggle */}
              <div className="inline-flex rounded-xl bg-[#1a0e08] p-1 border border-amber-900/40 text-xs">
                <button
                  type="button"
                  onClick={() => setVariant('brazilian')}
                  className={[
                    'px-2.5 py-1 rounded-lg font-semibold transition',
                    variant === 'brazilian'
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-400 hover:text-stone-200',
                  ].join(' ')}
                >
                  Brasileiras
                </button>
                <button
                  type="button"
                  onClick={() => setVariant('american')}
                  className={[
                    'px-2.5 py-1 rounded-lg font-semibold transition',
                    variant === 'american'
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-400 hover:text-stone-200',
                  ].join(' ')}
                >
                  Clássicas
                </button>
              </div>
            </div>

            {/* Difficulty */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-amber-200/80 block">
                Nível do Computador
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'beginner', label: 'Iniciante' },
                  { id: 'intermediate', label: 'Médio' },
                  { id: 'advanced', label: 'Avançado' },
                  { id: 'master', label: 'Mestre' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setDifficulty(lvl.id as GameConfig['aiDifficulty'])}
                    className={[
                      'py-2 px-3 rounded-xl text-xs font-bold border transition',
                      difficulty === lvl.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-inner'
                        : 'bg-[#1c100a] border-amber-900/40 text-stone-400 hover:text-stone-200',
                    ].join(' ')}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color & Time Control */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-amber-200/80 block">
                  Suas Peças (vs IA)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setHumanColor('light')}
                    className={[
                      'flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold border transition',
                      humanColor === 'light'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-[#1c100a] border-amber-900/40 text-stone-400',
                    ].join(' ')}
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-[#f0cf93] border border-amber-700" />
                    Claras (1º)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHumanColor('dark')}
                    className={[
                      'flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold border transition',
                      humanColor === 'dark'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-[#1c100a] border-amber-900/40 text-stone-400',
                    ].join(' ')}
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-[#5b2c16] border border-amber-700" />
                    Escuras
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-amber-200/80 block">
                  Relógio
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {TIME_PRESETS.map((preset, idx) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setTimePresetIdx(idx)}
                      className={[
                        'py-1.5 px-2 rounded-lg text-[11px] font-bold border transition',
                        timePresetIdx === idx
                          ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                          : 'bg-[#1c100a] border-amber-900/40 text-stone-400',
                      ].join(' ')}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Coach / Tutor Toggle */}
            <button
              type="button"
              onClick={() => setTutorEnabled((v) => !v)}
              className={[
                'w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition text-left',
                tutorEnabled
                  ? 'bg-emerald-500/12 border-emerald-500/45 text-emerald-100'
                  : 'bg-[#1c100a] border-amber-900/40 text-stone-400',
              ].join(' ')}
            >
              <div className="flex items-center gap-3">
                <GraduationCap
                  className={`w-5 h-5 shrink-0 ${
                    tutorEnabled ? 'text-emerald-400' : 'text-stone-500'
                  }`}
                />
                <div>
                  <div className="text-xs font-bold">
                    Modo Tutor Inteligente ({tutorEnabled ? 'Ativado' : 'Desativado'})
                  </div>
                  <div className="text-[11px] opacity-75">
                    Avisa antes de você cometer um erro grave e explica o melhor lance.
                  </div>
                </div>
              </div>
              <div
                className={[
                  'w-10 h-5 rounded-full p-0.5 transition-colors shrink-0',
                  tutorEnabled ? 'bg-emerald-500' : 'bg-stone-700',
                ].join(' ')}
              >
                <div
                  className={[
                    'w-4 h-4 rounded-full bg-white transition-transform',
                    tutorEnabled ? 'translate-x-5' : 'translate-x-0',
                  ].join(' ')}
                />
              </div>
            </button>
          </div>

          {/* Right: Play Action Buttons (inspired by screenshot 2!) */}
          <div className="lg:col-span-5 flex flex-col gap-3.5">
            <button
              type="button"
              onClick={handlePlayAI}
              className="group relative flex items-center justify-between p-5 rounded-3xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-stone-950 shadow-xl transition-all active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5 text-left">
                <div className="w-11 h-11 rounded-2xl bg-stone-950/15 flex items-center justify-center">
                  <Bot className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-base font-extrabold leading-tight">
                    Jogue com Computador
                  </div>
                  <div className="text-xs font-semibold opacity-80 mt-0.5">
                    Com Dicas IA e Barra de Avaliação
                  </div>
                </div>
              </div>
              <Play className="w-5 h-5 fill-current opacity-85 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              type="button"
              onClick={handlePlayLocal}
              className="group flex items-center justify-between p-5 rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white shadow-xl transition-all active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5 text-left">
                <div className="w-11 h-11 rounded-2xl bg-black/20 flex items-center justify-center">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-base font-extrabold leading-tight">
                    2 Jogadores Offline
                  </div>
                  <div className="text-xs font-medium text-emerald-100/85 mt-0.5">
                    Mesmo aparelho • Passe e jogue
                  </div>
                </div>
              </div>
              <Play className="w-5 h-5 fill-current opacity-85 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              type="button"
              onClick={() => setShowPuzzleList((v) => !v)}
              className="group flex items-center justify-between p-5 rounded-3xl bg-gradient-to-r from-sky-600 to-indigo-700 hover:from-sky-500 hover:to-indigo-600 text-white shadow-xl transition-all active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5 text-left">
                <div className="w-11 h-11 rounded-2xl bg-black/20 flex items-center justify-center">
                  <Puzzle className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold leading-tight">
                      Desafios Táticos
                    </span>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-400 text-stone-950">
                      Treino
                    </span>
                  </div>
                  <div className="text-xs font-medium text-sky-100/85 mt-0.5">
                    Pratique golpes, sacrifícios e Lei da Maioria
                  </div>
                </div>
              </div>
              <Play className="w-5 h-5 fill-current opacity-85 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        {/* Expandable Puzzle Selector */}
        {showPuzzleList && (
          <section className="bg-[#29170f]/95 border border-sky-500/40 rounded-3xl p-5 space-y-3 animate-pop-in">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-sky-200 flex items-center gap-2">
                <Puzzle className="w-4 h-4 text-sky-400" />
                Escolha um Desafio Tático
              </h3>
              <span className="text-xs text-stone-400">
                {stats.puzzlesSolved.length} de {PUZZLES.length} concluídos
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {PUZZLES.map((p, idx) => {
                const solved = stats.puzzlesSolved.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onStartPuzzle(idx)}
                    className="flex items-start justify-between gap-2 p-3.5 rounded-2xl bg-[#1d100a] hover:bg-[#24140c] border border-amber-900/45 hover:border-sky-400/50 text-left transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-stone-100">{p.title}</span>
                        {solved && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <div className="text-[11px] text-amber-300/80 font-medium">{p.theme}</div>
                      <div className="text-[10px] text-stone-400">{p.difficulty}</div>
                    </div>
                    <Play className="w-4 h-4 text-sky-400 shrink-0 mt-1" />
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
