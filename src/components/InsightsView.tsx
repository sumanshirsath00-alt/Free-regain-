import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flame, Plus, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import { DistractionRule, StudySession, Subject } from '../types';
import { formatMinutes } from '../utils/storage';

interface InsightsViewProps {
  sessions: StudySession[];
  subjects: Subject[];
  rules: DistractionRule[];
  dailyGoalMinutes: number;
  onChangeDailyGoal: (minutes: number) => void;
  onLogManualSession: (subjectId: string, durationMinutes: number) => void;
  onResetDemoData: () => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  sessions,
  subjects,
  rules,
  dailyGoalMinutes,
  onChangeDailyGoal,
  onLogManualSession,
  onResetDemoData,
}) => {
  const [manualSubjectId, setManualSubjectId] = useState(subjects[0]?.id ?? '');
  const [manualMinutes, setManualMinutes] = useState(30);

  const last7Days = useMemo(() => {
    const days: { key: string; label: string; minutes: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const minutes = sessions
        .filter((s) => s.startedAt.slice(0, 10) === key)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      days.push({ key, label, minutes });
    }
    return days;
  }, [sessions]);

  const weeklyMinutes = last7Days.reduce((sum, d) => sum + d.minutes, 0);
  const dailyAvgMinutes = Math.round(weeklyMinutes / 7);
  const totalUrgesResisted = rules.reduce((sum, r) => sum + r.urgesResisted, 0);

  const streakDays = useMemo(() => {
    let streak = 0;
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const hasStudy = sessions.some((s) => s.startedAt.slice(0, 10) === key && s.durationMinutes > 0);
      if (hasStudy) {
        streak += 1;
      } else if (i > 0) {
        break;
      }
    }
    return streak;
  }, [sessions]);

  const maxDayMinutes = Math.max(dailyGoalMinutes, ...last7Days.map((d) => d.minutes), 60);

  const subjectTotals = useMemo(() => {
    return subjects.map((subj) => {
      const mins = sessions
        .filter((s) => s.subjectId === subj.id)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      return { ...subj, mins };
    });
  }, [subjects, sessions]);

  const allTimeMinutes = Math.max(
    1,
    subjectTotals.reduce((sum, s) => sum + s.mins, 0),
  );

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualSubjectId || manualMinutes < 5) return;
    onLogManualSession(manualSubjectId, manualMinutes);
  };

  return (
    <div className="space-y-6">
      {/* 4-Column Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Focus This Week</div>
          <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 mt-2 tabular-nums">
            {formatMinutes(weeklyMinutes)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {sessions.length} total sessions logged
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Study Streak</div>
          <div className="flex items-center gap-2 mt-2">
            <Flame className="w-5 h-5 text-amber-500 shrink-0" />
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
              {streakDays}d
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Consecutive days studied</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Urges Resisted</div>
          <div className="flex items-center gap-2 mt-2">
            <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
              {totalUrgesResisted}
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Shorts &amp; feeds skipped</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Daily Average</div>
          <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 mt-2 tabular-nums">
            {formatMinutes(dailyAvgMinutes)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Target {formatMinutes(dailyGoalMinutes)}/day
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* 7-Day Study Bar Chart */}
        <section className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                7-Day Study Volume
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Daily focus minutes compared against your {formatMinutes(dailyGoalMinutes)} goal
              </p>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span>Daily Goal</span>
              <select
                value={dailyGoalMinutes}
                onChange={(e) => onChangeDailyGoal(parseInt(e.target.value, 10))}
                className="min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100"
              >
                <option value={90}>1h 30m</option>
                <option value={120}>2h</option>
                <option value={180}>3h</option>
                <option value={240}>4h</option>
                <option value={360}>6h</option>
              </select>
            </label>
          </div>

          <div className="relative h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6 pb-2 border-b border-slate-100 dark:border-slate-800">
            {/* Goal reference line */}
            <div
              className="absolute left-0 right-0 border-t border-dashed border-teal-500/50 pointer-events-none"
              style={{ bottom: `${Math.min(100, (dailyGoalMinutes / maxDayMinutes) * 100)}%` }}
            >
              <span className="absolute right-0 -top-5 font-mono text-[10px] text-teal-700 dark:text-teal-400 tabular-nums">
                Goal {formatMinutes(dailyGoalMinutes)}
              </span>
            </div>

            {last7Days.map((day) => {
              const heightPct = Math.max(4, Math.round((day.minutes / maxDayMinutes) * 100));
              const metGoal = day.minutes >= dailyGoalMinutes;
              return (
                <div key={day.key} className="flex-1 flex flex-col items-center h-full justify-end group">
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
                    {day.minutes > 0 ? formatMinutes(day.minutes) : '0m'}
                  </span>
                  <div className="w-full max-w-[44px] h-full flex items-end">
                    <div
                      className={`w-full rounded-t-lg transition-[height] duration-300 ${
                        metGoal
                          ? 'bg-teal-600 dark:bg-teal-500'
                          : 'bg-slate-300 dark:bg-slate-700 group-hover:bg-teal-500/80'
                      }`}
                      style={{ height: `${day.minutes === 0 ? 4 : heightPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 sm:gap-4 pt-2.5">
            {last7Days.map((day) => (
              <div key={day.key} className="flex-1 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                {day.label}
              </div>
            ))}
          </div>
        </section>

        {/* Subject Breakdown & Quick Offline Log */}
        <section className="xl:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Subject Share
            </h2>
            <div className="space-y-3.5">
              {subjectTotals.map((subj) => {
                const share = Math.round((subj.mins / allTimeMinutes) * 100);
                return (
                  <div key={subj.id}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-3">
                        {subj.name}
                      </span>
                      <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                        {formatMinutes(subj.mins)} ({share}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${share}%`, backgroundColor: subj.accentHex }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleManualSubmit}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6"
          >
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Log Offline Study Block
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Studied with your phone completely off? Add those minutes here.
            </p>
            <div className="grid grid-cols-12 gap-2.5">
              <select
                value={manualSubjectId}
                onChange={(e) => setManualSubjectId(e.target.value)}
                aria-label="Offline study subject"
                className="col-span-6 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={5}
                max={300}
                value={manualMinutes}
                onChange={(e) => setManualMinutes(parseInt(e.target.value, 10) || 15)}
                aria-label="Offline minutes"
                className="col-span-3 min-h-[42px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm font-mono tabular-nums text-center text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="col-span-3 inline-flex items-center justify-center gap-1 min-h-[42px] px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Session History Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Recent Study Sessions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Completed timers and offline study logs stored locally in your browser
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sample Data</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4">Subject</th>
                <th className="py-2.5 px-4">Mode</th>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4 text-right">Duration</th>
                <th className="py-2.5 pl-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {sessions.slice(0, 10).map((session) => (
                <tr key={session.id} className="h-11 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-2 pr-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {session.subjectName}
                  </td>
                  <td className="py-2 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap capitalize">
                    {session.mode.replace('_', ' ')} {session.strictMode ? '· Strict' : ''}
                  </td>
                  <td className="py-2 px-4 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {new Date(session.startedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-2 px-4 text-right font-mono text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                    {formatMinutes(session.durationMinutes)}
                  </td>
                  <td className="py-2 pl-4 text-right whitespace-nowrap">
                    <span
                      className={`inline-flex items-center justify-end gap-1.5 text-xs font-medium ${
                        session.completed
                          ? 'text-teal-700 dark:text-teal-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {session.completed ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      <span>{session.completed ? 'Completed' : 'Partial'}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
