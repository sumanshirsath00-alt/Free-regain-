import React, { useMemo, useState } from 'react';
import { Calendar, Check, Play, Plus, Search, Trash2 } from 'lucide-react';
import { StudySession, StudyTask, Subject } from '../types';
import { formatMinutes } from '../utils/storage';

interface PlannerViewProps {
  subjects: Subject[];
  tasks: StudyTask[];
  sessions: StudySession[];
  onAddSubject: (name: string, targetMinutesPerWeek: number, examDate: string) => void;
  onStartSubjectFocus: (subjectId: string) => void;
  onAddTask: (title: string, subjectId: string, estimatedMinutes: number) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

export const PlannerView: React.FC<PlannerViewProps> = ({
  subjects,
  tasks,
  sessions,
  onAddSubject,
  onStartSubjectFocus,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubjectId, setNewTaskSubjectId] = useState(subjects[0]?.id ?? '');
  const [newTaskMinutes, setNewTaskMinutes] = useState(45);

  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectHours, setNewSubjectHours] = useState(6);
  const [newSubjectExam, setNewSubjectExam] = useState('');

  const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const subjectWeeklyMinutes = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      if (new Date(s.startedAt).getTime() >= weekAgoMs) {
        map.set(s.subjectId, (map.get(s.subjectId) ?? 0) + s.durationMinutes);
      }
    }
    return map;
  }, [sessions, weekAgoMs]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (statusFilter === 'pending' && task.completed) return false;
      if (statusFilter === 'completed' && !task.completed) return false;
      if (subjectFilter !== 'all' && task.subjectId !== subjectFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!task.title.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, subjectFilter, searchQuery]);

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskSubjectId) return;
    onAddTask(newTaskTitle.trim(), newTaskSubjectId, Math.max(5, newTaskMinutes));
    setNewTaskTitle('');
  };

  const handleSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    const fallbackDate = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    onAddSubject(
      newSubjectName.trim(),
      Math.max(1, newSubjectHours) * 60,
      newSubjectExam || fallbackDate,
    );
    setNewSubjectName('');
    setNewSubjectExam('');
  };

  const daysUntil = (isoDate: string): number => {
    const diff = new Date(isoDate).getTime() - new Date().setHours(0, 0, 0, 0);
    return Math.ceil(diff / 86400000);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Subject Targets & Exam Countdowns */}
      <section className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="mb-5">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Subjects &amp; Weekly Targets
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track weekly study allocation against upcoming exam dates
          </p>
        </div>

        <div className="space-y-4">
          {subjects.map((subj) => {
            const doneMins = subjectWeeklyMinutes.get(subj.id) ?? 0;
            const pct = Math.min(100, Math.round((doneMins / Math.max(1, subj.targetMinutesPerWeek)) * 100));
            const remainingDays = daysUntil(subj.examDate);

            return (
              <div
                key={subj.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {subj.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {remainingDays > 0
                          ? `Exam in ${remainingDays} days (${subj.examDate})`
                          : remainingDays === 0
                          ? 'Exam today'
                          : `Target date ${subj.examDate}`}
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartSubjectFocus(subj.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3 h-3" />
                    <span>Focus</span>
                  </button>
                </div>

                <div className="mt-3.5">
                  <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                    <span className="text-slate-600 dark:text-slate-300 font-mono">
                      {formatMinutes(doneMins)} / {formatMinutes(subj.targetMinutesPerWeek)}
                    </span>
                    <span className="font-mono font-medium text-slate-700 dark:text-slate-200">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-300"
                      style={{ width: `${pct}%`, backgroundColor: subj.accentHex }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSubjectSubmit} className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Add Study Subject</h3>
          <input
            type="text"
            value={newSubjectName}
            onChange={(e) => setNewSubjectName(e.target.value)}
            placeholder="Subject name (e.g. Physics Mechanics)"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Weekly target (hrs)</span>
              <input
                type="number"
                min={1}
                max={60}
                value={newSubjectHours}
                onChange={(e) => setNewSubjectHours(parseInt(e.target.value, 10) || 1)}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Exam date</span>
              <input
                type="date"
                value={newSubjectExam}
                onChange={(e) => setNewSubjectExam(e.target.value)}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={!newSubjectName.trim()}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold disabled:opacity-40 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Subject</span>
          </button>
        </form>
      </section>

      {/* Right: Study Task Queue */}
      <section className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Study Task Queue
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Break chapters into single-session tasks so you start without friction
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl self-start">
            {(['all', 'pending', 'completed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Search & Subject Filter */}
        <div className="py-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search study tasks..."
              className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter tasks by subject"
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Add Task Form */}
        <form onSubmit={handleTaskSubmit} className="pb-5 border-b border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="New study task (e.g. Complete 15 integration exercises)..."
            className="sm:col-span-6 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <select
            value={newTaskSubjectId}
            onChange={(e) => setNewTaskSubjectId(e.target.value)}
            aria-label="Task subject"
            className="sm:col-span-3 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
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
            max={180}
            value={newTaskMinutes}
            onChange={(e) => setNewTaskMinutes(parseInt(e.target.value, 10) || 25)}
            aria-label="Estimated minutes"
            className="sm:col-span-1 min-h-[44px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono tabular-nums text-center text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={!newTaskTitle.trim()}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </form>

        {/* Task List */}
        {filteredTasks.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No study tasks match your filter
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Clear filters or add a new task above to start planning your session.
            </p>
            {(searchQuery || statusFilter !== 'all' || subjectFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setSubjectFilter('all');
                }}
                className="mt-4 px-4 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
            {filteredTasks.map((task) => {
              const subj = subjects.find((s) => s.id === task.subjectId);
              return (
                <li key={task.id} className="py-3.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0 min-h-[44px] py-1"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        task.completed
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-teal-500'
                      }`}
                    >
                      {task.completed && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {subj?.name ?? 'General'} · {task.estimatedMinutes} min estimate
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete task ${task.title}`}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
