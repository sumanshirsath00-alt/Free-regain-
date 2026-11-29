import React, { useEffect, useState } from 'react';
import {
  Check,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { FocusMode, SoundscapeType, StudyTask, Subject } from '../types';
import { formatClock, formatMinutes } from '../utils/storage';

interface FocusViewProps {
  subjects: Subject[];
  tasks: StudyTask[];
  activeSubjectId: string;
  onSelectSubject: (id: string) => void;
  mode: FocusMode;
  onChangeMode: (mode: FocusMode) => void;
  durationMinutes: number;
  onChangeDuration: (minutes: number) => void;
  secondsRemaining: number;
  stopwatchSeconds: number;
  isRunning: boolean;
  isBreak: boolean;
  strictMode: boolean;
  onToggleStrictMode: () => void;
  onStartPause: () => void;
  onReset: () => void;
  onCompleteEarly: () => void;
  onSwitchPhase: (toBreak: boolean) => void;
  soundscape: SoundscapeType;
  onChangeSoundscape: (sound: SoundscapeType) => void;
  volume: number;
  onChangeVolume: (vol: number) => void;
  onToggleTask: (taskId: string) => void;
  onAddTask: (title: string, subjectId: string, estimatedMinutes: number) => void;
  onOpenUrgePause: () => void;
  todayMinutes: number;
  dailyGoalMinutes: number;
  blockedCount: number;
}

const PRESET_DURATIONS: Record<Exclude<FocusMode, 'stopwatch'>, number[]> = {
  pomodoro: [25, 45, 50],
  deep_work: [50, 75, 90],
};

const SOUNDSCAPES: { id: SoundscapeType; label: string; detail: string }[] = [
  { id: 'rain', label: 'Rain Mist', detail: 'Soft rainfall wash' },
  { id: 'brown_noise', label: 'Brown Noise', detail: 'Deep low-frequency hum' },
  { id: 'binaural', label: 'Alpha 10Hz', detail: 'Binaural focus tone' },
  { id: 'library', label: 'Library Air', detail: 'Quiet room ambience' },
];

export const FocusView: React.FC<FocusViewProps> = ({
  subjects,
  tasks,
  activeSubjectId,
  onSelectSubject,
  mode,
  onChangeMode,
  durationMinutes,
  onChangeDuration,
  secondsRemaining,
  stopwatchSeconds,
  isRunning,
  isBreak,
  strictMode,
  onToggleStrictMode,
  onStartPause,
  onReset,
  onCompleteEarly,
  onSwitchPhase,
  soundscape,
  onChangeSoundscape,
  volume,
  onChangeVolume,
  onToggleTask,
  onAddTask,
  onOpenUrgePause,
  todayMinutes,
  dailyGoalMinutes,
  blockedCount,
}) => {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [customMinutesInput, setCustomMinutesInput] = useState('');
  const [showStrictGate, setShowStrictGate] = useState(false);
  const [unlockPhrase, setUnlockPhrase] = useState('');
  const [gateCountdown, setGateCountdown] = useState(5);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!showStrictGate) return;
    setGateCountdown(5);
    setUnlockPhrase('');
    const interval = window.setInterval(() => {
      setGateCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [showStrictGate]);

  const activeSubject = subjects.find((s) => s.id === activeSubjectId) ?? subjects[0];
  const totalPhaseSeconds = isBreak ? 5 * 60 : durationMinutes * 60;
  const progress =
    mode === 'stopwatch'
      ? ((stopwatchSeconds % 3600) / 3600) * 100
      : totalPhaseSeconds > 0
      ? Math.max(0, Math.min(100, ((totalPhaseSeconds - secondsRemaining) / totalPhaseSeconds) * 100))
      : 0;

  const radius = 114;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const displayedClock =
    mode === 'stopwatch' ? formatClock(stopwatchSeconds) : formatClock(secondsRemaining);

  const subjectTasks = tasks.filter((t) => !activeSubject || t.subjectId === activeSubject.id || !t.completed);
  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoalMinutes)) * 100));

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked inside embedded frames; safely ignore
    }
  };

  const handleProtectedStop = () => {
    if (isRunning && strictMode && !isBreak) {
      setShowStrictGate(true);
      return;
    }
    onReset();
  };

  const handleConfirmTaskAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed || !activeSubject) return;
    onAddTask(trimmed, activeSubject.id, mode === 'stopwatch' ? 30 : durationMinutes);
    setNewTaskTitle('');
  };

  const handleCustomDurationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customMinutesInput, 10);
    if (!Number.isNaN(parsed) && parsed >= 5 && parsed <= 180) {
      onChangeDuration(parsed);
      setCustomMinutesInput('');
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left / Main Focal Timer Canvas */}
      <section className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
        {/* Top Row: Mode Switcher + Utility Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div
            role="tablist"
            aria-label="Timer mode"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl"
          >
            {(
              [
                { id: 'pomodoro', label: 'Pomodoro' },
                { id: 'deep_work', label: 'Deep Work' },
                { id: 'stopwatch', label: 'Stopwatch' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                role="tab"
                aria-selected={mode === item.id}
                disabled={isRunning && strictMode}
                onClick={() => onChangeMode(item.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                  mode === item.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleStrictMode}
              disabled={isRunning && strictMode}
              aria-pressed={strictMode}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                strictMode
                  ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-300 dark:border-teal-800 text-teal-800 dark:text-teal-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
              } disabled:opacity-60`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Strict Lock {strictMode ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen focus mode'}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Center Focal Anchor: Subject + Ring Clock */}
        <div className="py-8 flex flex-col items-center text-center">
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-6">
            <span>{activeSubject?.name ?? 'General Study'}</span>
            <span aria-hidden="true">·</span>
            <span>{isBreak ? 'Recovery Break' : mode === 'stopwatch' ? 'Open Count-Up' : `${durationMinutes} min block`}</span>
            <span aria-hidden="true">·</span>
            <span>{blockedCount} distraction rules active</span>
          </div>

          <div className="relative w-[264px] h-[264px] flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 264 264" aria-hidden="true">
              <circle
                cx="132"
                cy="132"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-slate-100 dark:text-slate-800"
              />
              <circle
                cx="132"
                cy="132"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className={`transition-[stroke-dashoffset] duration-500 ease-out ${
                  isBreak ? 'text-amber-500' : 'text-teal-600 dark:text-teal-500'
                }`}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                {isRunning ? (isBreak ? 'Rest your eyes' : 'Focus in progress') : isBreak ? 'Break ready' : 'Ready to focus'}
              </span>
              <div className="font-mono text-5xl sm:text-6xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
                {displayedClock}
              </div>
              {mode === 'pomodoro' && (
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isRunning && strictMode}
                    onClick={() => onSwitchPhase(false)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      !isBreak
                        ? 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    } disabled:opacity-50`}
                  >
                    Focus
                  </button>
                  <button
                    type="button"
                    disabled={isRunning && strictMode}
                    onClick={() => onSwitchPhase(true)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      isBreak
                        ? 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    } disabled:opacity-50`}
                  >
                    5m Break
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Primary Controls */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (isRunning && strictMode && !isBreak) {
                  setShowStrictGate(true);
                } else {
                  onStartPause();
                }
              }}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[48px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isRunning ? (strictMode && !isBreak ? 'Locked Pause' : 'Pause Session') : 'Start Study Session'}</span>
            </button>

            <button
              type="button"
              onClick={handleProtectedStop}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>

            {mode === 'stopwatch' && stopwatchSeconds >= 60 && (
              <button
                type="button"
                onClick={onCompleteEarly}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[48px] rounded-xl border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>Finish &amp; Save</span>
              </button>
            )}
          </div>
        </div>

        {/* Duration & Subject Footer Bar */}
        <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="focus-subject" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Subject
            </label>
            <select
              id="focus-subject"
              value={activeSubjectId}
              disabled={isRunning && strictMode}
              onChange={(e) => onSelectSubject(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>

          {mode !== 'stopwatch' && !isBreak && (
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_DURATIONS[mode].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={isRunning}
                  onClick={() => onChangeDuration(mins)}
                  className={`px-3 py-1.5 min-h-[40px] rounded-lg text-xs font-mono tabular-nums font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    durationMinutes === mins
                      ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  } disabled:opacity-50`}
                >
                  {mins}m
                </button>
              ))}
              <form onSubmit={handleCustomDurationSubmit} className="inline-flex items-center gap-1.5">
                <input
                  type="number"
                  min={5}
                  max={180}
                  disabled={isRunning}
                  placeholder="Custom"
                  value={customMinutesInput}
                  onChange={(e) => setCustomMinutesInput(e.target.value)}
                  aria-label="Custom minutes"
                  className="w-20 min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={isRunning || !customMinutesInput}
                  className="px-3 py-1.5 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  Set
                </button>
              </form>
            </div>
          )}
        </div>
      </section>

      {/* Right Rail: Daily Progress, Urge Shield, Soundscapes, Session Tasks */}
      <aside className="xl:col-span-5 space-y-6">
        {/* Daily Target + Mindful Urge Interception Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Today&apos;s Study Goal
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {formatMinutes(todayMinutes)} completed of {formatMinutes(dailyGoalMinutes)} daily target
              </p>
            </div>
            <span className="font-mono text-lg font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
              {goalPct}%
            </span>
          </div>

          <div className="mt-4 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-teal-600 dark:bg-teal-500 transition-[width] duration-300"
              style={{ width: `${goalPct}%` }}
            />
          </div>

          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Tempted by YouTube or Instagram?
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Run a 10-second breathing pause before opening feeds.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenUrgePause}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Wind className="w-3.5 h-3.5" />
              <span>Pause Urge</span>
            </button>
          </div>
        </div>

        {/* Ambient Focus Soundscapes */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Focus Soundscapes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Synthesized locally in your browser with zero buffering
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeSoundscape('none')}
              aria-label="Mute ambient sound"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                soundscape === 'none'
                  ? 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                  : 'border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40'
              }`}
            >
              {soundscape === 'none' ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{soundscape === 'none' ? 'Muted' : 'Stop Audio'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {SOUNDSCAPES.map((item) => {
              const active = soundscape === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeSoundscape(active ? 'none' : item.id)}
                  className={`text-left p-3.5 min-h-[58px] rounded-xl border transition-colors ${
                    active
                      ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/40 text-slate-900 dark:text-slate-100'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="text-sm font-medium">{item.label}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.detail}</div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
              aria-label="Soundscape volume"
              className="w-full accent-teal-600 cursor-pointer"
            />
            <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums w-9 text-right">
              {Math.round(volume * 100)}%
            </span>
          </div>
        </div>

        {/* Session Checklist */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Study Checklist
            </h2>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {subjectTasks.filter((t) => t.completed).length}/{subjectTasks.length} done
            </span>
          </div>

          <form onSubmit={handleConfirmTaskAdd} className="flex items-center gap-2 mb-4">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder={`Add task for ${activeSubject?.name ?? 'study'}...`}
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              disabled={!newTaskTitle.trim()}
              aria-label="Add study task"
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          {subjectTasks.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
              No tasks queued yet. Add a concrete study target above before starting.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {subjectTasks.slice(0, 5).map((task) => {
                const subj = subjects.find((s) => s.id === task.subjectId);
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="w-full flex items-start gap-3 py-3 text-left group min-h-[44px]"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          task.completed
                            ? 'bg-teal-600 border-teal-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 group-hover:border-teal-500'
                        }`}
                      >
                        {task.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium ${
                            task.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {subj?.name ?? 'General'} · {task.estimatedMinutes}m
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      {/* Strict Lock Friction Modal */}
      {showStrictGate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="strict-gate-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 id="strict-gate-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Strict Lock Active
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatClock(secondsRemaining)} left in {activeSubject?.name}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
              Most distractions happen in the first impulse. Wait for the reflection timer and type{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">END FOCUS</span>{' '}
              only if you truly must stop early.
            </p>

            <input
              type="text"
              value={unlockPhrase}
              onChange={(e) => setUnlockPhrase(e.target.value)}
              placeholder="Type END FOCUS to unlock"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowStrictGate(false)}
                className="px-4 py-2.5 min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Return to Study
              </button>
              <button
                type="button"
                disabled={gateCountdown > 0 || unlockPhrase.trim().toUpperCase() !== 'END FOCUS'}
                onClick={() => {
                  setShowStrictGate(false);
                  onReset();
                }}
                className="px-4 py-2.5 min-h-[44px] rounded-xl border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-sm font-medium transition-colors disabled:opacity-40 whitespace-nowrap"
              >
                {gateCountdown > 0 ? `Wait ${gateCountdown}s` : 'Unlock & Reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
