import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Moon,
  Shield,
  Sun,
  Timer,
} from 'lucide-react';
import { FocusView } from './components/FocusView';
import { InsightsView } from './components/InsightsView';
import { PlannerView } from './components/PlannerView';
import { ShieldView } from './components/ShieldView';
import { UrgePauseModal } from './components/UrgePauseModal';
import { AppTab, DistractionRule, FocusMode, RegainState, SoundscapeType, StudySchedule } from './types';
import { soundEngine } from './utils/soundEngine';
import { createSeedState, formatClock, formatMinutes, loadState, saveState } from './utils/storage';

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Timer }[] = [
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'shield', label: 'Shield', icon: Shield },
  { id: 'planner', label: 'Planner', icon: BookOpen },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
];

const SUBJECT_PALETTE = ['#0D9488', '#2563EB', '#D97706', '#7C3AED', '#DC2626'];

declare global {
  interface Window {
    RegainAndroidBridge?: {
      isAccessibilityEnabled: () => boolean;
      openAccessibilitySettings: () => void;
      syncBlockerState: (
        focusActive: boolean,
        blockYoutube: boolean,
        blockShorts: boolean,
        blockInstagram: boolean,
      ) => void;
    };
  }
}

export default function App() {
  const [state, setState] = useState<RegainState>(() => loadState());
  const [activeTab, setActiveTab] = useState<AppTab>('focus');

  // Timer state
  const [activeSubjectId, setActiveSubjectId] = useState<string>(() => state.subjects[0]?.id ?? 'subj-1');
  const [mode, setMode] = useState<FocusMode>('pomodoro');
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(25 * 60);
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isBreak, setIsBreak] = useState<boolean>(false);
  const [strictMode, setStrictMode] = useState<boolean>(true);
  const [sessionUrgesResisted, setSessionUrgesResisted] = useState<number>(0);

  // Audio state
  const [soundscape, setSoundscape] = useState<SoundscapeType>('none');
  const [volume, setVolume] = useState<number>(0.45);

  // Urge pause modal state
  const [urgeModalOpen, setUrgeModalOpen] = useState<boolean>(false);
  const [urgeTargetRuleId, setUrgeTargetRuleId] = useState<string | undefined>(undefined);
  const [noticeText, setNoticeText] = useState<string | null>(null);

  const lastTickRef = useRef<number | null>(null);

  // Persist state & sync dark class on <html>
  useEffect(() => {
    saveState(state);
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }, [state]);

  // Sync blocker rules to native Android AccessibilityService when running inside APK
  useEffect(() => {
    const bridge = window.RegainAndroidBridge;
    if (!bridge) return;
    const ytRule = state.rules.find((r) => r.domain.includes('youtube.com') && !r.domain.includes('shorts'));
    const shortsRule = state.rules.find((r) => r.domain.includes('shorts'));
    const igRule = state.rules.find((r) => r.domain.includes('instagram.com'));

    const blockYoutube = Boolean(ytRule?.blockedDuringFocus && !ytRule.blockShortFeedsOnly);
    const blockShorts = Boolean(shortsRule?.blockedDuringFocus || ytRule?.blockedDuringFocus);
    const blockInstagram = Boolean(igRule?.blockedDuringFocus);

    bridge.syncBlockerState(isRunning && !isBreak, blockYoutube, blockShorts, blockInstagram);
  }, [isBreak, isRunning, state.rules]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => soundEngine.stop();
  }, []);

  const showNotice = useCallback((message: string) => {
    setNoticeText(message);
  }, []);

  useEffect(() => {
    if (!noticeText) return;
    const t = window.setTimeout(() => setNoticeText(null), 4000);
    return () => window.clearTimeout(t);
  }, [noticeText]);

  const recordCompletedSession = useCallback(
    (minutes: number, completed: boolean) => {
      if (minutes < 1) return;
      const subject = state.subjects.find((s) => s.id === activeSubjectId) ?? state.subjects[0];
      setState((prev) => ({
        ...prev,
        sessions: [
          {
            id: `sess-${Date.now()}`,
            subjectId: subject?.id ?? 'general',
            subjectName: subject?.name ?? 'General Study',
            mode,
            durationMinutes: minutes,
            startedAt: new Date().toISOString(),
            completed,
            strictMode,
            urgesResisted: sessionUrgesResisted,
          },
          ...prev.sessions,
        ],
      }));
      setSessionUrgesResisted(0);
    },
    [activeSubjectId, mode, sessionUrgesResisted, state.subjects, strictMode],
  );

  // Drift-resistant timer interval
  useEffect(() => {
    if (!isRunning) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const prev = lastTickRef.current ?? now;
      const elapsedSec = Math.max(1, Math.floor((now - prev) / 1000));
      lastTickRef.current = prev + elapsedSec * 1000;

      if (mode === 'stopwatch') {
        setStopwatchSeconds((s) => s + elapsedSec);
      } else {
        setSecondsRemaining((prevSec) => {
          const next = prevSec - elapsedSec;
          if (next <= 0) {
            setIsRunning(false);
            soundEngine.playCompletionChime();

            if (!isBreak) {
              recordCompletedSession(durationMinutes, true);
              showNotice(`Completed ${durationMinutes}m focus block. Take a short recovery break.`);
              if (mode === 'pomodoro') {
                setIsBreak(true);
                return 5 * 60;
              }
              return durationMinutes * 60;
            } else {
              setIsBreak(false);
              showNotice('Break complete. Ready for your next focus block.');
              return durationMinutes * 60;
            }
          }
          return next;
        });
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [durationMinutes, isBreak, isRunning, mode, recordCompletedSession, showNotice]);

  // Sync browser tab title while running
  useEffect(() => {
    const activeSubject = state.subjects.find((s) => s.id === activeSubjectId);
    if (!isRunning) {
      document.title = 'Regain Study — Deep Focus & Distraction Shield';
      return;
    }
    const clock = mode === 'stopwatch' ? formatClock(stopwatchSeconds) : formatClock(secondsRemaining);
    document.title = `${clock} · ${isBreak ? 'Break' : activeSubject?.name ?? 'Study'} — Regain Study`;
  }, [activeSubjectId, isBreak, isRunning, mode, secondsRemaining, state.subjects, stopwatchSeconds]);

  const handleModeChange = (nextMode: FocusMode) => {
    setIsRunning(false);
    setIsBreak(false);
    setMode(nextMode);
    if (nextMode === 'pomodoro') {
      setDurationMinutes(25);
      setSecondsRemaining(25 * 60);
    } else if (nextMode === 'deep_work') {
      setDurationMinutes(50);
      setSecondsRemaining(50 * 60);
    } else {
      setStopwatchSeconds(0);
    }
  };

  const handleDurationChange = (mins: number) => {
    setIsRunning(false);
    setIsBreak(false);
    setDurationMinutes(mins);
    setSecondsRemaining(mins * 60);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    if (mode === 'stopwatch') {
      setStopwatchSeconds(0);
    } else {
      setSecondsRemaining(isBreak ? 5 * 60 : durationMinutes * 60);
    }
  };

  const handleCompleteStopwatchEarly = () => {
    const mins = Math.max(1, Math.round(stopwatchSeconds / 60));
    setIsRunning(false);
    setStopwatchSeconds(0);
    soundEngine.playCompletionChime();
    recordCompletedSession(mins, true);
    showNotice(`Saved ${formatMinutes(mins)} stopwatch study session.`);
  };

  const handleSwitchPhase = (toBreak: boolean) => {
    setIsRunning(false);
    setIsBreak(toBreak);
    setSecondsRemaining(toBreak ? 5 * 60 : durationMinutes * 60);
  };

  const handleSoundscapeChange = (nextSound: SoundscapeType) => {
    setSoundscape(nextSound);
    if (nextSound === 'none') {
      soundEngine.stop();
    } else {
      soundEngine.start(nextSound, volume);
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    soundEngine.setVolume(nextVol);
  };

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayMinutes = useMemo(() => {
    return state.sessions
      .filter((s) => s.startedAt.slice(0, 10) === todayKey)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
  }, [state.sessions, todayKey]);

  const activeBlockedCount = state.rules.filter((r) => r.blockedDuringFocus).length;

  const currentUrgeTarget =
    state.rules.find((r) => r.id === urgeTargetRuleId)?.name ?? 'YouTube Shorts / Instagram';

  const handleConfirmUrgeResisted = () => {
    setSessionUrgesResisted((n) => n + 1);
    const targetId = urgeTargetRuleId ?? state.rules[0]?.id;
    setState((prev) => ({
      ...prev,
      rules: prev.rules.map((r) =>
        r.id === targetId ? { ...r, urgesResisted: r.urgesResisted + 1 } : r,
      ),
    }));
    showNotice('Urge resisted. Back to deep focus.');
  };

  const tabHeading: Record<AppTab, string> = {
    focus: 'Study Focus Room',
    shield: 'Distraction Shield',
    planner: 'Subjects & Study Queue',
    insights: 'Focus Insights',
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[248px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-6 justify-between">
        <div>
          <div className="px-2 pb-6 border-b border-slate-100 dark:border-slate-800">
            <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
              Regain Study
            </span>
          </div>

          <nav aria-label="Primary navigation" className="mt-6 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="px-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">Today&apos;s Focus</div>
            <div className="font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
              {formatMinutes(todayMinutes)} / {formatMinutes(state.dailyGoalMinutes)}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                theme: prev.theme === 'light' ? 'dark' : 'light',
              }))
            }
            className="w-full flex items-center justify-between px-3.5 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <span>{state.theme === 'light' ? 'Dark Study Theme' : 'Daylight Theme'}</span>
            {state.theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-[248px] flex flex-col min-h-screen pb-20 lg:pb-8">
        {/* Compact Top Header */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
              Regain Study
            </span>
            <span className="hidden lg:inline font-display text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
              {tabHeading[activeTab]}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  theme: prev.theme === 'light' ? 'dark' : 'light',
                }))
              }
              aria-label="Toggle theme"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              {state.theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('focus');
                if (!isRunning) {
                  setIsRunning(true);
                }
              }}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {isRunning ? `Focusing · ${mode === 'stopwatch' ? formatClock(stopwatchSeconds) : formatClock(secondsRemaining)}` : 'Quick Focus'}
            </button>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {noticeText && (
            <div
              role="status"
              className="mb-5 px-4 py-3 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/60 text-sm font-medium text-teal-900 dark:text-teal-200 flex items-center justify-between gap-3"
            >
              <span>{noticeText}</span>
              <button
                type="button"
                onClick={() => setNoticeText(null)}
                className="text-xs font-semibold underline underline-offset-2 shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'focus' && (
            <FocusView
              subjects={state.subjects}
              tasks={state.tasks}
              activeSubjectId={activeSubjectId}
              onSelectSubject={setActiveSubjectId}
              mode={mode}
              onChangeMode={handleModeChange}
              durationMinutes={durationMinutes}
              onChangeDuration={handleDurationChange}
              secondsRemaining={secondsRemaining}
              stopwatchSeconds={stopwatchSeconds}
              isRunning={isRunning}
              isBreak={isBreak}
              strictMode={strictMode}
              onToggleStrictMode={() => setStrictMode((v) => !v)}
              onStartPause={() => setIsRunning((r) => !r)}
              onReset={handleResetTimer}
              onCompleteEarly={handleCompleteStopwatchEarly}
              onSwitchPhase={handleSwitchPhase}
              soundscape={soundscape}
              onChangeSoundscape={handleSoundscapeChange}
              volume={volume}
              onChangeVolume={handleVolumeChange}
              onToggleTask={(taskId) =>
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) =>
                    t.id === taskId ? { ...t, completed: !t.completed } : t,
                  ),
                }))
              }
              onAddTask={(title, subjectId, estimatedMinutes) =>
                setState((prev) => ({
                  ...prev,
                  tasks: [
                    {
                      id: `task-${Date.now()}`,
                      title,
                      subjectId,
                      estimatedMinutes,
                      completed: false,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev.tasks,
                  ],
                }))
              }
              onOpenUrgePause={() => {
                setUrgeTargetRuleId(state.rules[0]?.id);
                setUrgeModalOpen(true);
              }}
              todayMinutes={todayMinutes}
              dailyGoalMinutes={state.dailyGoalMinutes}
              blockedCount={activeBlockedCount}
            />
          )}

          {activeTab === 'shield' && (
            <ShieldView
              rules={state.rules}
              schedules={state.schedules}
              onToggleRuleFocus={(id) =>
                setState((prev) => ({
                  ...prev,
                  rules: prev.rules.map((r) =>
                    r.id === id ? { ...r, blockedDuringFocus: !r.blockedDuringFocus } : r,
                  ),
                }))
              }
              onToggleShortsOnly={(id) =>
                setState((prev) => ({
                  ...prev,
                  rules: prev.rules.map((r) =>
                    r.id === id ? { ...r, blockShortFeedsOnly: !r.blockShortFeedsOnly } : r,
                  ),
                }))
              }
              onUpdateRuleLimit={(id, limitMinutes) =>
                setState((prev) => ({
                  ...prev,
                  rules: prev.rules.map((r) =>
                    r.id === id ? { ...r, dailyLimitMinutes: limitMinutes } : r,
                  ),
                }))
              }
              onAddRule={(newRule: Omit<DistractionRule, 'id' | 'usedMinutesToday' | 'urgesResisted'>) =>
                setState((prev) => ({
                  ...prev,
                  rules: [
                    ...prev.rules,
                    {
                      ...newRule,
                      id: `rule-${Date.now()}`,
                      usedMinutesToday: 0,
                      urgesResisted: 0,
                    },
                  ],
                }))
              }
              onDeleteRule={(id) =>
                setState((prev) => ({
                  ...prev,
                  rules: prev.rules.filter((r) => r.id !== id),
                }))
              }
              onTriggerUrgePause={(ruleId) => {
                setUrgeTargetRuleId(ruleId);
                setUrgeModalOpen(true);
              }}
              onToggleSchedule={(id) =>
                setState((prev) => ({
                  ...prev,
                  schedules: prev.schedules.map((s) =>
                    s.id === id ? { ...s, enabled: !s.enabled } : s,
                  ),
                }))
              }
              onAddSchedule={(sched: Omit<StudySchedule, 'id'>) =>
                setState((prev) => ({
                  ...prev,
                  schedules: [...prev.schedules, { ...sched, id: `sched-${Date.now()}` }],
                }))
              }
              onDeleteSchedule={(id) =>
                setState((prev) => ({
                  ...prev,
                  schedules: prev.schedules.filter((s) => s.id !== id),
                }))
              }
            />
          )}

          {activeTab === 'planner' && (
            <PlannerView
              subjects={state.subjects}
              tasks={state.tasks}
              sessions={state.sessions}
              onAddSubject={(name, targetMinutesPerWeek, examDate) =>
                setState((prev) => ({
                  ...prev,
                  subjects: [
                    ...prev.subjects,
                    {
                      id: `subj-${Date.now()}`,
                      name,
                      targetMinutesPerWeek,
                      examDate,
                      accentHex: SUBJECT_PALETTE[prev.subjects.length % SUBJECT_PALETTE.length],
                    },
                  ],
                }))
              }
              onStartSubjectFocus={(subjectId) => {
                setActiveSubjectId(subjectId);
                setActiveTab('focus');
              }}
              onAddTask={(title, subjectId, estimatedMinutes) =>
                setState((prev) => ({
                  ...prev,
                  tasks: [
                    {
                      id: `task-${Date.now()}`,
                      title,
                      subjectId,
                      estimatedMinutes,
                      completed: false,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev.tasks,
                  ],
                }))
              }
              onToggleTask={(taskId) =>
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) =>
                    t.id === taskId ? { ...t, completed: !t.completed } : t,
                  ),
                }))
              }
              onDeleteTask={(taskId) =>
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.filter((t) => t.id !== taskId),
                }))
              }
            />
          )}

          {activeTab === 'insights' && (
            <InsightsView
              sessions={state.sessions}
              subjects={state.subjects}
              rules={state.rules}
              dailyGoalMinutes={state.dailyGoalMinutes}
              onChangeDailyGoal={(minutes) =>
                setState((prev) => ({ ...prev, dailyGoalMinutes: minutes }))
              }
              onLogManualSession={(subjectId, durationMinutes) => {
                const subj = state.subjects.find((s) => s.id === subjectId) ?? state.subjects[0];
                setState((prev) => ({
                  ...prev,
                  sessions: [
                    {
                      id: `sess-${Date.now()}`,
                      subjectId: subj?.id ?? 'general',
                      subjectName: subj?.name ?? 'General Study',
                      mode: 'deep_work',
                      durationMinutes,
                      startedAt: new Date().toISOString(),
                      completed: true,
                      strictMode: false,
                      urgesResisted: 0,
                    },
                    ...prev.sessions,
                  ],
                }));
                showNotice(`Logged ${formatMinutes(durationMinutes)} for ${subj?.name ?? 'study'}.`);
              }}
              onResetDemoData={() => {
                const fresh = createSeedState();
                fresh.theme = state.theme;
                setState(fresh);
                showNotice('Sample study history restored.');
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Compact <= 60px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[48px] transition-colors ${
                active ? 'text-teal-600 dark:text-teal-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <UrgePauseModal
        open={urgeModalOpen}
        targetName={currentUrgeTarget}
        onClose={() => setUrgeModalOpen(false)}
        onResistConfirmed={handleConfirmUrgeResisted}
      />
    </div>
  );
}
