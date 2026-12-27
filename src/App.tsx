import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Flag,
  Handshake,
  HelpCircle,
  Lightbulb,
  Palette,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  applyMove,
  boardSignature,
  checkGameOutcome,
  countPieces,
  createInitialBoard,
  getLegalMoves,
  opponentOf,
  posToNotation,
} from './engine/rules';
import { evaluateBoard, getDifficultyParams, searchBestMove } from './engine/ai';
import {
  CoachAdvice,
  evaluatePlayedMove,
  generateCoachAdvice,
  MoveFeedback,
} from './engine/coach';
import { PUZZLES } from './engine/puzzles';
import type { Board, GameConfig, HistoryEntry, Move, Player } from './engine/types';
import { AIAnimState, BoardTheme, CheckersBoard } from './components/CheckersBoard';
import { CoachPanel } from './components/CoachPanel';
import { EvalBar } from './components/EvalBar';
import { GameOverModal } from './components/GameOverModal';
import { HomeLobby, PlayerStats } from './components/HomeLobby';
import { PlayerBar } from './components/PlayerBar';
import { RulesModal } from './components/RulesModal';
import { TutorWarningModal } from './components/TutorWarningModal';
import {
  playAlertSound,
  playCaptureSound,
  playKingSound,
  playMoveSound,
  playWinSound,
} from './utils/sound';

const STATS_KEY = 'damas_mestre_stats_v1';

function loadStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerStats>;
      return {
        gamesPlayed: parsed.gamesPlayed ?? 0,
        wins: parsed.wins ?? 0,
        puzzlesSolved: Array.isArray(parsed.puzzlesSolved) ? parsed.puzzlesSolved : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return { gamesPlayed: 0, wins: 0, puzzlesSolved: [] };
}

const DEFAULT_CONFIG: GameConfig = {
  mode: 'ai',
  variant: 'brazilian',
  aiDifficulty: 'intermediate',
  humanColor: 'light',
  timeControlSeconds: 180,
  incrementSeconds: 2,
  tutorEnabled: true,
};

const THEME_LABELS: Record<BoardTheme, string> = {
  classic: 'Madeira Clássica',
  walnut: 'Nogueira Escura',
  emerald: 'Esmeralda',
};

const DIFFICULTY_LABELS: Record<GameConfig['aiDifficulty'], string> = {
  beginner: 'IA Iniciante',
  intermediate: 'IA Média',
  advanced: 'IA Avançada',
  master: 'IA Mestre',
};

export function App() {
  const [screen, setScreen] = useState<'lobby' | 'game' | 'puzzle'>('lobby');
  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [stats, setStats] = useState<PlayerStats>(loadStats);

  // Core game state
  const [board, setBoard] = useState<Board>(createInitialBoard);
  const [turn, setTurn] = useState<Player>('light');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [quietPlies, setQuietPlies] = useState(0);
  const [repMap, setRepMap] = useState<Record<string, number>>({});
  const [outcome, setOutcome] = useState<{
    finished: boolean;
    winner: Player | 'draw' | null;
    reason?: string;
  }>({ finished: false, winner: null });
  const [showGameOverModal, setShowGameOverModal] = useState(false);

  // Clocks
  const [clocks, setClocks] = useState<{ light: number; dark: number } | null>(null);

  // UI & Coach state
  const [flipped, setFlipped] = useState(false);
  const [boardTheme, setBoardTheme] = useState<BoardTheme>('classic');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [highlightMovable, setHighlightMovable] = useState(true);
  const [showRules, setShowRules] = useState(false);
  const [reviewIndex, setReviewIndex] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Coach & AI state
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [aiAnimState, setAiAnimState] = useState<AIAnimState | null>(null);
  const [isAnalyzingHint, setIsAnalyzingHint] = useState(false);
  const [hintActive, setHintActive] = useState(false);
  const [advice, setAdvice] = useState<CoachAdvice | null>(null);
  const [evalLight, setEvalLight] = useState(0);
  const [tutorPending, setTutorPending] = useState<{
    move: Move;
    feedback: MoveFeedback;
  } | null>(null);

  // Puzzle state
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [puzzleStatus, setPuzzleStatus] = useState<'playing' | 'solved' | 'wrong'>('playing');
  const [showPuzzleTextHint, setShowPuzzleTextHint] = useState(false);

  const coachSectionRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist stats
  useEffect(() => {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {
      // ignore
    }
  }, [stats]);

  const displayedBoard = useMemo(() => {
    if (reviewIndex !== null && history[reviewIndex]) {
      return history[reviewIndex].boardAfter;
    }
    return board;
  }, [board, history, reviewIndex]);

  const legalMoves = useMemo(() => {
    if (outcome.finished || reviewIndex !== null) return [];
    if (screen === 'puzzle' && puzzleStatus === 'solved') return [];
    return getLegalMoves(board, turn, config.variant);
  }, [board, turn, config.variant, outcome.finished, reviewIndex, screen, puzzleStatus]);

  const isHumanTurn = useMemo(() => {
    if (outcome.finished || reviewIndex !== null) return false;
    if (screen === 'puzzle') return puzzleStatus !== 'solved';
    if (config.mode === 'local') return true;
    return turn === config.humanColor;
  }, [outcome.finished, reviewIndex, screen, puzzleStatus, config.mode, config.humanColor, turn]);

  // Start a regular game (vs AI or 2 players)
  const startNewGame = useCallback((nextConfig: GameConfig) => {
    const initial = createInitialBoard();
    const sig = boardSignature(initial, 'light');
    setConfig(nextConfig);
    setBoard(initial);
    setTurn('light');
    setHistory([]);
    setQuietPlies(0);
    setRepMap({ [sig]: 1 });
    setOutcome({ finished: false, winner: null });
    setShowGameOverModal(false);
    setClocks(
      nextConfig.timeControlSeconds !== null
        ? {
            light: nextConfig.timeControlSeconds,
            dark: nextConfig.timeControlSeconds,
          }
        : null
    );
    setFlipped(nextConfig.mode === 'ai' && nextConfig.humanColor === 'dark');
    setReviewIndex(null);
    setHintActive(false);
    setAdvice(null);
    setEvalLight(0);
    setTutorPending(null);
    setIsAIThinking(false);
    setAiAnimState(null);
    setScreen('game');
  }, []);

  // Start a puzzle
  const startPuzzle = useCallback((idx: number) => {
    const puzzle = PUZZLES[idx] ?? PUZZLES[0];
    const b = puzzle.buildBoard();
    setConfig((prev) => ({
      ...prev,
      mode: 'puzzle',
      variant: 'brazilian',
      humanColor: puzzle.turn,
      timeControlSeconds: null,
    }));
    setPuzzleIndex(idx);
    setPuzzleStatus('playing');
    setShowPuzzleTextHint(false);
    setBoard(b);
    setTurn(puzzle.turn);
    setHistory([]);
    setQuietPlies(0);
    setRepMap({});
    setOutcome({ finished: false, winner: null });
    setShowGameOverModal(false);
    setClocks(null);
    setFlipped(puzzle.turn === 'dark');
    setReviewIndex(null);
    setHintActive(false);
    setAdvice(null);
    setEvalLight(Number((evaluateBoard(b, 'light', 'brazilian') / 100).toFixed(2)));
    setTutorPending(null);
    setAiAnimState(null);
    setScreen('puzzle');
  }, []);

  // Commit a move onto the board, update history, sounds, eval, and check win/draw
  const commitMove = useCallback(
    (move: Move, feedback?: MoveFeedback, silentSound = false) => {
      const boardBefore = board;
      const movingPiece = boardBefore[move.from.row][move.from.col];
      const nextBoard = applyMove(boardBefore, move);
      const nextPlayer = opponentOf(turn);

      const nextQuiet =
        move.captures.length > 0 || (movingPiece && !movingPiece.isKing) ? 0 : quietPlies + 1;
      const sig = boardSignature(nextBoard, nextPlayer);
      const nextRepCount = (repMap[sig] ?? 0) + 1;
      const nextRepMap = { ...repMap, [sig]: nextRepCount };

      const rawEvalAfter = Number(
        (evaluateBoard(nextBoard, 'light', config.variant) / 100).toFixed(2)
      );

      const entry: HistoryEntry = {
        move,
        player: turn,
        boardBefore,
        boardAfter: nextBoard,
        evalAfter: rawEvalAfter,
        quality: feedback?.quality,
        coachNote: feedback?.note,
      };

      // Sounds
      if (!silentSound) {
        if (move.promotes) playKingSound(soundEnabled);
        else if (move.captures.length > 0) playCaptureSound(soundEnabled, move.captures.length);
        else playMoveSound(soundEnabled);
      } else if (move.promotes) {
        playKingSound(soundEnabled);
      }

      // Clock increment
      if (config.incrementSeconds > 0) {
        setClocks((prev) =>
          prev ? { ...prev, [turn]: prev[turn] + config.incrementSeconds } : null
        );
      }

      setBoard(nextBoard);
      setHistory((prev) => [...prev, entry]);
      setQuietPlies(nextQuiet);
      setRepMap(nextRepMap);
      setEvalLight(rawEvalAfter);
      setHintActive(false);
      setAdvice(null);
      setReviewIndex(null);

      // Puzzle validation
      if (screen === 'puzzle') {
        const puzzle = PUZZLES[puzzleIndex];
        if (puzzle.solutionNotations.includes(move.notation)) {
          setPuzzleStatus('solved');
          playWinSound(soundEnabled);
          setStats((prev) => ({
            ...prev,
            puzzlesSolved: prev.puzzlesSolved.includes(puzzle.id)
              ? prev.puzzlesSolved
              : [...prev.puzzlesSolved, puzzle.id],
          }));
        } else {
          setPuzzleStatus('wrong');
          playAlertSound(soundEnabled);
        }
        return;
      }

      const nextOutcome = checkGameOutcome(
        nextBoard,
        nextPlayer,
        config.variant,
        nextQuiet,
        nextRepCount
      );

      if (nextOutcome.finished && nextOutcome.winner) {
        setOutcome(nextOutcome);
        setShowGameOverModal(true);
        playWinSound(soundEnabled);
        setStats((prev) => ({
          ...prev,
          gamesPlayed: prev.gamesPlayed + 1,
          wins:
            prev.wins +
            (config.mode === 'ai' && nextOutcome.winner === config.humanColor ? 1 : 0),
        }));
      } else {
        setTurn(nextPlayer);
      }
    },
    [
      board,
      turn,
      quietPlies,
      repMap,
      config.variant,
      config.incrementSeconds,
      config.mode,
      config.humanColor,
      soundEnabled,
      screen,
      puzzleIndex,
    ]
  );

  const commitMoveRef = useRef(commitMove);
  commitMoveRef.current = commitMove;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Handle human clicking/completing a move on the board
  const handleHumanMove = useCallback(
    (move: Move) => {
      if (!isHumanTurn) return;

      // In puzzle mode, skip tutor blunder popup and validate directly
      if (screen === 'puzzle') {
        if (puzzleStatus === 'wrong') {
          // Reset first? No, board wasn't solved; only allow from initial puzzle position!
          return;
        }
        commitMove(move);
        return;
      }

      const fb = evaluatePlayedMove(board, move, turn, config.variant);

      if (
        config.tutorEnabled &&
        (fb.quality === 'mistake' || fb.quality === 'blunder') &&
        fb.bestMove &&
        fb.bestMove.notation !== move.notation
      ) {
        playAlertSound(soundEnabled);
        setTutorPending({ move, feedback: fb });
        return;
      }

      commitMove(move, fb);
    },
    [
      isHumanTurn,
      screen,
      puzzleStatus,
      board,
      turn,
      config.variant,
      config.tutorEnabled,
      soundEnabled,
      commitMove,
    ]
  );

  // AI Turn Execution with clear step-by-step visual animation
  useEffect(() => {
    if (screen !== 'game' || config.mode !== 'ai' || outcome.finished) return;
    if (turn === config.humanColor) return;

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const schedule = (fn: () => void, ms: number) => {
      const id = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(id);
    };

    setIsAIThinking(true);
    schedule(() => {
      const params = getDifficultyParams(config.aiDifficulty);
      const res = searchBestMove(board, turn, config.variant, params);
      setIsAIThinking(false);

      const move = res.bestMove;
      if (!move) return;

      // Step -1: Highlight the piece the AI is about to move + preview arrow
      setAiAnimState({ activeMove: move, currentStep: -1 });

      const preMovePause = 480;
      const perHopDuration = 620;

      move.path.forEach((_, stepIdx) => {
        schedule(() => {
          setAiAnimState({ activeMove: move, currentStep: stepIdx });
          if (move.captures[stepIdx]) {
            playCaptureSound(soundEnabledRef.current, 1);
          } else {
            playMoveSound(soundEnabledRef.current);
          }
        }, preMovePause + stepIdx * perHopDuration);
      });

      const totalAnimDuration = preMovePause + move.path.length * perHopDuration + 320;
      schedule(() => {
        setAiAnimState(null);
        commitMoveRef.current(move, undefined, true);
      }, totalAnimDuration);
    }, 450);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      setIsAIThinking(false);
      setAiAnimState(null);
    };
  }, [
    screen,
    config.mode,
    config.humanColor,
    config.aiDifficulty,
    config.variant,
    outcome.finished,
    turn,
    board,
  ]);

  // Countdown Clock Timer
  useEffect(() => {
    if (screen !== 'game' || !clocks || outcome.finished || tutorPending || aiAnimState) return;

    const interval = setInterval(() => {
      setClocks((prev) => {
        if (!prev) return null;
        const nextVal = prev[turn] - 1;
        if (nextVal <= 0) {
          const winner = opponentOf(turn);
          setOutcome({ finished: true, winner, reason: 'timeout' });
          setShowGameOverModal(true);
          playWinSound(soundEnabled);
          return { ...prev, [turn]: 0 };
        }
        return { ...prev, [turn]: nextVal };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [screen, clocks, outcome.finished, tutorPending, aiAnimState, turn, soundEnabled]);

  // Request Coach Hint ("Ver Dica")
  const handleRequestHint = useCallback(() => {
    if (hintActive) {
      setHintActive(false);
      return;
    }
    if (outcome.finished || reviewIndex !== null) return;

    setIsAnalyzingHint(true);
    setTimeout(() => {
      const generated = generateCoachAdvice(board, turn, config.variant);
      setAdvice(generated);
      setEvalLight(generated.evalLight);
      setHintActive(true);
      setIsAnalyzingHint(false);
    }, 40);
  }, [hintActive, outcome.finished, reviewIndex, board, turn, config.variant]);

  // Undo Move
  const handleUndo = useCallback(() => {
    if (screen === 'puzzle') {
      startPuzzle(puzzleIndex);
      return;
    }
    if (history.length === 0 || isAIThinking || aiAnimState !== null) return;

    let stepsBack = 1;
    if (config.mode === 'ai' && turn === config.humanColor && history.length >= 2) {
      stepsBack = 2;
    }

    const targetIdx = history.length - stepsBack;
    const targetEntry = history[targetIdx];
    const nextHistory = history.slice(0, targetIdx);

    setBoard(targetEntry.boardBefore);
    setTurn(targetEntry.player);
    setHistory(nextHistory);
    setOutcome({ finished: false, winner: null });
    setShowGameOverModal(false);
    setHintActive(false);
    setAdvice(null);
    setReviewIndex(null);
    setTutorPending(null);
    setEvalLight(
      Number((evaluateBoard(targetEntry.boardBefore, 'light', config.variant) / 100).toFixed(2))
    );
    showToast('Lance desfeito!');
  }, [
    screen,
    puzzleIndex,
    startPuzzle,
    history,
    isAIThinking,
    config.mode,
    config.humanColor,
    config.variant,
    turn,
    showToast,
  ]);

  const handleOfferDraw = () => {
    if (outcome.finished) return;
    if (config.mode === 'local') {
      setOutcome({ finished: true, winner: 'draw', reason: 'agreement' });
      setShowGameOverModal(true);
      return;
    }
    // AI accepts draw if AI is not clearly winning
    const aiColor = opponentOf(config.humanColor);
    const aiScore = evaluateBoard(board, aiColor, config.variant) / 100;
    if (aiScore <= 0.35 && history.length >= 6) {
      setOutcome({ finished: true, winner: 'draw', reason: 'agreement' });
      setShowGameOverModal(true);
      showToast('O computador aceitou o empate.');
    } else {
      showToast('O computador recusou o empate e quer continuar jogando.');
    }
  };

  const handleResign = () => {
    if (outcome.finished) return;
    const loser = config.mode === 'ai' ? config.humanColor : turn;
    const winner = opponentOf(loser);
    setOutcome({ finished: true, winner, reason: 'resign' });
    setShowGameOverModal(true);
    setStats((prev) => ({ ...prev, gamesPlayed: prev.gamesPlayed + 1 }));
  };

  const cycleTheme = () => {
    const order: BoardTheme[] = ['classic', 'walnut', 'emerald'];
    const next = order[(order.indexOf(boardTheme) + 1) % order.length];
    setBoardTheme(next);
    showToast(`Tabuleiro: ${THEME_LABELS[next]}`);
  };

  // Counts for PlayerBars
  const counts = useMemo(() => countPieces(displayedBoard), [displayedBoard]);
  const lightCaptured = 12 - (counts.darkMen + counts.darkKings);
  const darkCaptured = 12 - (counts.lightMen + counts.lightKings);

  const topColor: Player = flipped ? 'light' : 'dark';
  const bottomColor: Player = flipped ? 'dark' : 'light';

  const getPlayerLabel = (color: Player) => {
    if (screen === 'puzzle') {
      return color === config.humanColor ? 'Você (Desafio)' : 'Posição Alvo';
    }
    if (config.mode === 'local') {
      return color === 'light' ? 'Jogador 1 (Claras)' : 'Jogador 2 (Escuras)';
    }
    return color === config.humanColor ? 'Você' : DIFFICULTY_LABELS[config.aiDifficulty];
  };

  const lastMove =
    reviewIndex !== null
      ? history[reviewIndex]?.move ?? null
      : history.length > 0
        ? history[history.length - 1].move
        : null;

  const currentPuzzle = PUZZLES[puzzleIndex];
  const mandatoryCapture = legalMoves.length > 0 && legalMoves[0].captures.length > 0;

  if (screen === 'lobby') {
    return (
      <>
        <HomeLobby
          stats={stats}
          onStartGame={startNewGame}
          onStartPuzzle={startPuzzle}
          onOpenRules={() => setShowRules(true)}
        />
        <RulesModal open={showRules} onClose={() => setShowRules(false)} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#1b120e] text-stone-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#23140d]/95 backdrop-blur border-b border-amber-900/45 px-3 sm:px-6 py-2.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setScreen('lobby')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#321d13] hover:bg-[#3f2519] border border-amber-800/50 text-amber-100 text-xs font-bold transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Menu</span>
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-amber-50 leading-tight">
                {screen === 'puzzle'
                  ? `Desafio: ${currentPuzzle.title}`
                  : config.variant === 'brazilian'
                    ? 'Damas Brasileiras'
                    : 'Damas Clássicas'}
              </h1>
              <p className="text-[11px] text-amber-200/65 hidden sm:block">
                {screen === 'puzzle'
                  ? currentPuzzle.theme
                  : config.mode === 'ai'
                    ? `${DIFFICULTY_LABELS[config.aiDifficulty]} • Coach IA ativo`
                    : '2 Jogadores no mesmo aparelho'}
              </p>
            </div>
          </div>

          {/* Utility Toolbar */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={cycleTheme}
              title={`Tema: ${THEME_LABELS[boardTheme]}`}
              className="p-2 rounded-xl bg-[#321d13] hover:bg-[#3f2519] border border-amber-800/40 text-amber-200 transition"
            >
              <Palette className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              title="Inverter tabuleiro"
              className="p-2 rounded-xl bg-[#321d13] hover:bg-[#3f2519] border border-amber-800/40 text-amber-200 transition"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              title={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
              className="p-2 rounded-xl bg-[#321d13] hover:bg-[#3f2519] border border-amber-800/40 text-amber-200 transition"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setShowRules(true)}
              title="Regras de Damas"
              className="p-2 rounded-xl bg-[#321d13] hover:bg-[#3f2519] border border-amber-800/40 text-amber-200 transition"
            >
              <BookOpen className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-amber-500 text-stone-950 font-bold text-xs shadow-xl animate-pop-in">
          {toast}
        </div>
      )}

      {/* Main Responsive Workspace */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left / Center: Players + Board + Action Buttons */}
          <div className="lg:col-span-7 xl:col-span-7 flex flex-col gap-3">
            {/* Puzzle Prompt Banner */}
            {screen === 'puzzle' && (
              <div className="bg-[#29170f] border border-sky-500/45 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-sky-300">
                    {currentPuzzle.difficulty} • {currentPuzzle.theme}
                  </span>
                  <span className="text-xs text-stone-400">
                    {puzzleIndex + 1}/{PUZZLES.length}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
                  {currentPuzzle.description}
                </p>

                {showPuzzleTextHint && (
                  <div className="text-xs text-sky-200 bg-sky-950/50 border border-sky-500/35 rounded-xl p-2.5">
                    <strong>Dica:</strong> {currentPuzzle.hint}
                  </div>
                )}

                {puzzleStatus === 'solved' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-500/15 border border-emerald-500/45 rounded-xl p-3 animate-pop-in">
                    <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs sm:text-sm">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Parabéns! Desafio resolvido com perfeição!</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => startPuzzle((puzzleIndex + 1) % PUZZLES.length)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs transition"
                    >
                      Próximo Desafio <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {puzzleStatus === 'wrong' && (
                  <div className="flex items-center justify-between gap-2 bg-rose-500/15 border border-rose-500/45 rounded-xl p-3 animate-pop-in">
                    <span className="text-xs font-semibold text-rose-200">
                      Quase! Esse não é o melhor lance tático. Tente novamente!
                    </span>
                    <button
                      type="button"
                      onClick={() => startPuzzle(puzzleIndex)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs transition shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Tentar de novo
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Top Player Bar */}
            {screen !== 'puzzle' && (
              <PlayerBar
                name={getPlayerLabel(topColor)}
                color={topColor}
                isAI={config.mode === 'ai' && topColor !== config.humanColor}
                isActive={!outcome.finished && turn === topColor}
                isThinking={isAIThinking && turn === topColor}
                piecesLeft={
                  topColor === 'light'
                    ? counts.lightMen + counts.lightKings
                    : counts.darkMen + counts.darkKings
                }
                kingsLeft={topColor === 'light' ? counts.lightKings : counts.darkKings}
                capturedCount={topColor === 'light' ? lightCaptured : darkCaptured}
                timeRemainingSeconds={clocks ? clocks[topColor] : null}
              />
            )}

            {/* Board + Desktop Vertical Eval Bar */}
            <div className="flex items-stretch justify-center gap-3">
              <div className="hidden sm:flex py-2">
                <EvalBar evalLight={evalLight} orientation="vertical" flipped={flipped} />
              </div>

              <div className="flex-1 min-w-0">
                <CheckersBoard
                  board={displayedBoard}
                  legalMoves={legalMoves}
                  interactive={isHumanTurn}
                  flipped={flipped}
                  theme={boardTheme}
                  highlightMovable={highlightMovable}
                  showLastMoveArrow={true}
                  hintMove={hintActive && advice ? advice.bestMove : null}
                  lastMove={lastMove}
                  aiAnimState={aiAnimState}
                  onExecuteMove={handleHumanMove}
                />

                {/* Clear Last Move Summary Pill */}
                {screen !== 'puzzle' && (aiAnimState || history.length > 0) && (() => {
                  const activeEntry = !aiAnimState && history.length > 0
                    ? history[reviewIndex ?? history.length - 1]
                    : null;
                  const shownMove = aiAnimState?.activeMove ?? activeEntry?.move ?? null;
                  if (!shownMove) return null;
                  const isAIMove = aiAnimState
                    ? true
                    : config.mode === 'ai' && activeEntry?.player !== config.humanColor;
                  const whoLabel = aiAnimState
                    ? 'Computador jogando'
                    : isAIMove
                      ? 'Computador jogou'
                      : activeEntry?.player === 'light'
                        ? 'Brancas jogaram'
                        : 'Escuras jogaram';
                  const capturedSquares = shownMove.captures.map(posToNotation).join(', ');
                  return (
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs bg-[#26150d] border border-orange-500/35 rounded-xl px-3 py-1.5 text-amber-100/90 max-w-[540px] mx-auto">
                      <span className="inline-block w-2 h-2 rounded-full bg-orange-400 shrink-0" />
                      <span>
                        <strong>{whoLabel}:</strong>{' '}
                        <span className="font-mono font-bold text-orange-300">
                          {shownMove.notation}
                        </span>
                      </span>
                      {shownMove.captures.length > 0 && (
                        <span className="text-rose-300 font-semibold">
                          • comeu {shownMove.captures.length}{' '}
                          {shownMove.captures.length === 1 ? 'peça' : 'peças'} ({capturedSquares})
                        </span>
                      )}
                      {shownMove.promotes && (
                        <span className="text-amber-300 font-semibold">• virou Dama!</span>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Bottom Player Bar */}
            {screen !== 'puzzle' && (
              <PlayerBar
                name={getPlayerLabel(bottomColor)}
                color={bottomColor}
                isAI={config.mode === 'ai' && bottomColor !== config.humanColor}
                isActive={!outcome.finished && turn === bottomColor}
                isThinking={isAIThinking && turn === bottomColor}
                piecesLeft={
                  bottomColor === 'light'
                    ? counts.lightMen + counts.lightKings
                    : counts.darkMen + counts.darkKings
                }
                kingsLeft={bottomColor === 'light' ? counts.lightKings : counts.darkKings}
                capturedCount={bottomColor === 'light' ? lightCaptured : darkCaptured}
                timeRemainingSeconds={clocks ? clocks[bottomColor] : null}
              />
            )}

            {/* Quick Action Bar (matches user screenshot's Dica + Empate + Desfazer) */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              <button
                type="button"
                onClick={
                  screen === 'puzzle'
                    ? () => setShowPuzzleTextHint((v) => !v)
                    : handleRequestHint
                }
                disabled={isAnalyzingHint || outcome.finished || isAIThinking || aiAnimState !== null}
                className={[
                  'flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-2.5 px-2 rounded-2xl border font-bold text-xs transition',
                  hintActive || showPuzzleTextHint
                    ? 'bg-sky-500 text-stone-950 border-sky-300 shadow-lg'
                    : 'bg-gradient-to-b from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-stone-950 border-amber-400/50 shadow',
                ].join(' ')}
              >
                <Lightbulb className="w-4 h-4 shrink-0" />
                <span>Dica</span>
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={
                  screen !== 'puzzle' &&
                  (history.length === 0 || isAIThinking || aiAnimState !== null)
                }
                className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-2.5 px-2 rounded-2xl bg-[#2a1810] hover:bg-[#351f15] disabled:opacity-40 border border-amber-900/50 text-amber-100 font-semibold text-xs transition"
              >
                <Undo2 className="w-4 h-4 shrink-0" />
                <span>{screen === 'puzzle' ? 'Reiniciar' : 'Desfazer'}</span>
              </button>

              {screen === 'puzzle' ? (
                <button
                  type="button"
                  onClick={handleRequestHint}
                  className="col-span-2 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-2.5 px-2 rounded-2xl bg-[#2a1810] hover:bg-[#351f15] border border-sky-500/40 text-sky-200 font-semibold text-xs transition"
                >
                  <HelpCircle className="w-4 h-4 shrink-0 text-sky-400" />
                  <span>Mostrar Seta IA</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleOfferDraw}
                    disabled={outcome.finished}
                    className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-2.5 px-2 rounded-2xl bg-[#2a1810] hover:bg-[#351f15] disabled:opacity-40 border border-amber-900/50 text-amber-100 font-semibold text-xs transition"
                  >
                    <Handshake className="w-4 h-4 shrink-0" />
                    <span>Empate</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResign}
                    disabled={outcome.finished}
                    className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-2.5 px-2 rounded-2xl bg-[#2a1810] hover:bg-rose-950/60 disabled:opacity-40 border border-amber-900/50 hover:border-rose-700/50 text-amber-100 hover:text-rose-200 font-semibold text-xs transition"
                  >
                    <Flag className="w-4 h-4 shrink-0" />
                    <span>Desistir</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right Column: Interactive Coach & Assistant Panel */}
          <div ref={coachSectionRef} className="lg:col-span-5 xl:col-span-5">
            <CoachPanel
              advice={advice}
              evalLight={evalLight}
              isThinkingAdvice={isAnalyzingHint}
              hintActive={hintActive}
              tutorEnabled={config.tutorEnabled}
              highlightMovable={highlightMovable}
              mandatoryCapture={mandatoryCapture}
              history={history}
              reviewIndex={reviewIndex}
              onRequestHint={handleRequestHint}
              onToggleTutor={() =>
                setConfig((prev) => ({ ...prev, tutorEnabled: !prev.tutorEnabled }))
              }
              onToggleHighlightMovable={() => setHighlightMovable((v) => !v)}
              onSelectHistoryIndex={setReviewIndex}
              onApplyBestHintMove={(m) => {
                if (isHumanTurn) {
                  setTutorPending(null);
                  commitMove(m, {
                    quality: 'best',
                    label: 'Melhor Lance',
                    deltaMen: 0,
                    bestMove: m,
                    note: 'Você aplicou a recomendação do Assistente!',
                  });
                }
              }}
            />
          </div>
        </div>
      </main>

      {/* Modals */}
      <RulesModal open={showRules} onClose={() => setShowRules(false)} />

      <GameOverModal
        open={showGameOverModal}
        winner={outcome.winner}
        reason={outcome.reason}
        humanColor={config.humanColor}
        mode={config.mode}
        onRematch={() => startNewGame(config)}
        onInspectBoard={() => setShowGameOverModal(false)}
        onBackToLobby={() => {
          setShowGameOverModal(false);
          setScreen('lobby');
        }}
      />

      <TutorWarningModal
        pendingMove={tutorPending?.move ?? null}
        feedback={tutorPending?.feedback ?? null}
        onUndoAndShowHint={() => {
          setTutorPending(null);
          const generated = generateCoachAdvice(board, turn, config.variant);
          setAdvice(generated);
          setEvalLight(generated.evalLight);
          setHintActive(true);
        }}
        onChooseAnother={() => setTutorPending(null)}
        onConfirmAnyway={() => {
          if (tutorPending) {
            const { move, feedback } = tutorPending;
            setTutorPending(null);
            commitMove(move, feedback);
          }
        }}
      />
    </div>
  );
}

export default App;
