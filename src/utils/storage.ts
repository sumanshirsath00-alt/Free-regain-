import { RegainState } from '../types';

const STORAGE_KEY = 'regain_study_state_v1';

function daysAgoIso(daysAgo: number, hour = 16, minute = 30): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function futureDaysIso(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export function createSeedState(): RegainState {
  return {
    theme: 'light',
    dailyGoalMinutes: 180,
    subjects: [
      {
        id: 'subj-1',
        name: 'Organic Chemistry',
        targetMinutesPerWeek: 420,
        examDate: futureDaysIso(14),
        accentHex: '#0D9488',
      },
      {
        id: 'subj-2',
        name: 'Calculus & Linear Algebra',
        targetMinutesPerWeek: 360,
        examDate: futureDaysIso(21),
        accentHex: '#2563EB',
      },
      {
        id: 'subj-3',
        name: 'Data Structures',
        targetMinutesPerWeek: 300,
        examDate: futureDaysIso(9),
        accentHex: '#D97706',
      },
    ],
    tasks: [
      {
        id: 'task-1',
        title: 'Finish stereochemistry practice set (Ch. 5)',
        subjectId: 'subj-1',
        estimatedMinutes: 50,
        completed: false,
        createdAt: daysAgoIso(0, 8, 15),
      },
      {
        id: 'task-2',
        title: 'Solve 12 eigenvalue decomposition problems',
        subjectId: 'subj-2',
        estimatedMinutes: 45,
        completed: false,
        createdAt: daysAgoIso(0, 9, 0),
      },
      {
        id: 'task-3',
        title: 'Implement AVL tree rotations & complexity notes',
        subjectId: 'subj-3',
        estimatedMinutes: 50,
        completed: true,
        createdAt: daysAgoIso(1, 14, 0),
      },
      {
        id: 'task-4',
        title: 'Review reaction mechanism flashcards',
        subjectId: 'subj-1',
        estimatedMinutes: 25,
        completed: true,
        createdAt: daysAgoIso(1, 18, 20),
      },
    ],
    rules: [
      {
        id: 'rule-yt-shorts',
        name: 'YouTube Shorts',
        domain: 'youtube.com/shorts/*',
        category: 'Short-Form Video',
        dailyLimitMinutes: 0,
        usedMinutesToday: 0,
        blockedDuringFocus: true,
        blockShortFeedsOnly: true,
        urgesResisted: 14,
      },
      {
        id: 'rule-youtube',
        name: 'YouTube',
        domain: 'youtube.com',
        category: 'Video Streaming',
        dailyLimitMinutes: 25,
        usedMinutesToday: 12,
        blockedDuringFocus: true,
        blockShortFeedsOnly: false,
        urgesResisted: 9,
      },
      {
        id: 'rule-instagram',
        name: 'Instagram & Reels',
        domain: 'instagram.com',
        category: 'Social Media',
        dailyLimitMinutes: 15,
        usedMinutesToday: 8,
        blockedDuringFocus: true,
        blockShortFeedsOnly: true,
        urgesResisted: 18,
      },
      {
        id: 'rule-reddit',
        name: 'Reddit',
        domain: 'reddit.com',
        category: 'Gaming & Forums',
        dailyLimitMinutes: 20,
        usedMinutesToday: 5,
        blockedDuringFocus: true,
        blockShortFeedsOnly: false,
        urgesResisted: 6,
      },
    ],
    schedules: [
      {
        id: 'sched-morning',
        label: 'Morning Deep Study',
        startTime: '06:30',
        endTime: '09:30',
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        strictLock: true,
        enabled: true,
      },
      {
        id: 'sched-evening',
        label: 'Evening Revision Block',
        startTime: '19:00',
        endTime: '22:00',
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sun'],
        strictLock: false,
        enabled: true,
      },
    ],
    sessions: [
      {
        id: 'sess-1',
        subjectId: 'subj-3',
        subjectName: 'Data Structures',
        mode: 'deep_work',
        durationMinutes: 50,
        startedAt: daysAgoIso(0, 9, 10),
        completed: true,
        strictMode: true,
        urgesResisted: 2,
      },
      {
        id: 'sess-2',
        subjectId: 'subj-1',
        subjectName: 'Organic Chemistry',
        mode: 'pomodoro',
        durationMinutes: 25,
        startedAt: daysAgoIso(0, 11, 0),
        completed: true,
        strictMode: true,
        urgesResisted: 1,
      },
      {
        id: 'sess-3',
        subjectId: 'subj-2',
        subjectName: 'Calculus & Linear Algebra',
        mode: 'deep_work',
        durationMinutes: 50,
        startedAt: daysAgoIso(1, 15, 20),
        completed: true,
        strictMode: true,
        urgesResisted: 3,
      },
      {
        id: 'sess-4',
        subjectId: 'subj-1',
        subjectName: 'Organic Chemistry',
        mode: 'pomodoro',
        durationMinutes: 50,
        startedAt: daysAgoIso(1, 19, 30),
        completed: true,
        strictMode: false,
        urgesResisted: 1,
      },
      {
        id: 'sess-5',
        subjectId: 'subj-2',
        subjectName: 'Calculus & Linear Algebra',
        mode: 'deep_work',
        durationMinutes: 75,
        startedAt: daysAgoIso(2, 10, 0),
        completed: true,
        strictMode: true,
        urgesResisted: 4,
      },
      {
        id: 'sess-6',
        subjectId: 'subj-3',
        subjectName: 'Data Structures',
        mode: 'pomodoro',
        durationMinutes: 50,
        startedAt: daysAgoIso(3, 17, 15),
        completed: true,
        strictMode: true,
        urgesResisted: 2,
      },
      {
        id: 'sess-7',
        subjectId: 'subj-1',
        subjectName: 'Organic Chemistry',
        mode: 'deep_work',
        durationMinutes: 90,
        startedAt: daysAgoIso(4, 8, 30),
        completed: true,
        strictMode: true,
        urgesResisted: 3,
      },
      {
        id: 'sess-8',
        subjectId: 'subj-2',
        subjectName: 'Calculus & Linear Algebra',
        mode: 'pomodoro',
        durationMinutes: 50,
        startedAt: daysAgoIso(5, 16, 40),
        completed: true,
        strictMode: false,
        urgesResisted: 1,
      },
      {
        id: 'sess-9',
        subjectId: 'subj-3',
        subjectName: 'Data Structures',
        mode: 'deep_work',
        durationMinutes: 60,
        startedAt: daysAgoIso(6, 14, 0),
        completed: true,
        strictMode: true,
        urgesResisted: 2,
      },
    ],
  };
}

export function loadState(): RegainState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as Partial<RegainState>;
    const seed = createSeedState();
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      dailyGoalMinutes: typeof parsed.dailyGoalMinutes === 'number' ? parsed.dailyGoalMinutes : seed.dailyGoalMinutes,
      subjects: Array.isArray(parsed.subjects) && parsed.subjects.length > 0 ? parsed.subjects : seed.subjects,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : seed.tasks,
      rules: Array.isArray(parsed.rules) ? parsed.rules : seed.rules,
      schedules: Array.isArray(parsed.schedules) ? parsed.schedules : seed.schedules,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : seed.sessions,
    };
  } catch {
    return createSeedState();
  }
}

export function saveState(state: RegainState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}
