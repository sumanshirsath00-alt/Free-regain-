export type AppTab = 'focus' | 'shield' | 'planner' | 'insights';

export type FocusMode = 'pomodoro' | 'deep_work' | 'stopwatch';

export type SoundscapeType = 'none' | 'rain' | 'brown_noise' | 'binaural' | 'library';

export interface Subject {
  id: string;
  name: string;
  targetMinutesPerWeek: number;
  examDate: string;
  accentHex: string;
}

export interface StudyTask {
  id: string;
  title: string;
  subjectId: string;
  estimatedMinutes: number;
  completed: boolean;
  createdAt: string;
}

export interface DistractionRule {
  id: string;
  name: string;
  domain: string;
  category: 'Short-Form Video' | 'Social Media' | 'Video Streaming' | 'Gaming & Forums';
  dailyLimitMinutes: number;
  usedMinutesToday: number;
  blockedDuringFocus: boolean;
  blockShortFeedsOnly: boolean;
  urgesResisted: number;
}

export interface StudySchedule {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  days: string[];
  strictLock: boolean;
  enabled: boolean;
}

export interface StudySession {
  id: string;
  subjectId: string;
  subjectName: string;
  mode: FocusMode;
  durationMinutes: number;
  startedAt: string;
  completed: boolean;
  strictMode: boolean;
  urgesResisted: number;
}

export interface RegainState {
  theme: 'light' | 'dark';
  dailyGoalMinutes: number;
  subjects: Subject[];
  tasks: StudyTask[];
  rules: DistractionRule[];
  schedules: StudySchedule[];
  sessions: StudySession[];
}
