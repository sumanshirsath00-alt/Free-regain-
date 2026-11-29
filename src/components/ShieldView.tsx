import React, { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Download,
  Info,
  Plus,
  Shield,
  Trash2,
  Wind,
} from 'lucide-react';
import { DistractionRule, StudySchedule } from '../types';

interface ShieldViewProps {
  rules: DistractionRule[];
  schedules: StudySchedule[];
  onToggleRuleFocus: (id: string) => void;
  onToggleShortsOnly: (id: string) => void;
  onUpdateRuleLimit: (id: string, limitMinutes: number) => void;
  onAddRule: (rule: Omit<DistractionRule, 'id' | 'usedMinutesToday' | 'urgesResisted'>) => void;
  onDeleteRule: (id: string) => void;
  onTriggerUrgePause: (ruleId?: string) => void;
  onToggleSchedule: (id: string) => void;
  onAddSchedule: (schedule: Omit<StudySchedule, 'id'>) => void;
  onDeleteSchedule: (id: string) => void;
}

export const ShieldView: React.FC<ShieldViewProps> = ({
  rules,
  schedules,
  onToggleRuleFocus,
  onToggleShortsOnly,
  onUpdateRuleLimit,
  onAddRule,
  onDeleteRule,
  onTriggerUrgePause,
  onToggleSchedule,
  onAddSchedule,
  onDeleteSchedule,
}) => {
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [category, setCategory] = useState<DistractionRule['category']>('Social Media');
  const [limitMinutes, setLimitMinutes] = useState(15);
  const [copiedUblock, setCopiedUblock] = useState(false);

  const [schedLabel, setSchedLabel] = useState('');
  const [schedStart, setSchedStart] = useState('16:00');
  const [schedEnd, setSchedEnd] = useState('18:30');

  const ublockFilterText = [
    '! Regain Study — YouTube Shorts, Reels & Distraction Filters',
    'youtube.com##ytd-rich-section-renderer:has(#title-text:has-text(/Shorts/i))',
    'youtube.com##ytd-reel-shelf-renderer',
    'youtube.com##a[title="Shorts"]',
    'm.youtube.com##ytm-reel-shelf-renderer',
    '||youtube.com/shorts^$document',
    '||instagram.com/reels^$document',
    '||instagram.com/explore^$document',
    ...rules
      .filter((r) => r.blockedDuringFocus && !r.blockShortFeedsOnly)
      .map((r) => `||${r.domain.replace(/\/\*$/, '')}^$document`),
  ].join('\n');

  const hostsFileText = [
    '# Regain Study — Focus Hosts Blocklist',
    '# Add these lines to your OS hosts file or router DNS blocklist during study blocks',
    ...rules
      .filter((r) => r.blockedDuringFocus && !r.domain.includes('/'))
      .flatMap((r) => {
        const clean = r.domain.replace(/^www\./, '').trim();
        return [`0.0.0.0 ${clean}`, `0.0.0.0 www.${clean}`];
      }),
  ].join('\n');

  const handleCopyUblock = async () => {
    try {
      await navigator.clipboard.writeText(ublockFilterText);
      setCopiedUblock(true);
      window.setTimeout(() => setCopiedUblock(false), 2000);
    } catch {
      // Clipboard blocked in some embedded frames
    }
  };

  const handleDownloadHosts = () => {
    const blob = new Blob([hostsFileText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'regain-study.hosts.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !domain.trim()) return;
    onAddRule({
      name: name.trim(),
      domain: domain.trim().toLowerCase(),
      category,
      dailyLimitMinutes: Math.max(0, limitMinutes),
      blockedDuringFocus: true,
      blockShortFeedsOnly: false,
    });
    setName('');
    setDomain('');
    setLimitMinutes(15);
  };

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedLabel.trim()) return;
    onAddSchedule({
      label: schedLabel.trim(),
      startTime: schedStart,
      endTime: schedEnd,
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      strictLock: true,
      enabled: true,
    });
    setSchedLabel('');
  };

  const totalResisted = rules.reduce((sum, r) => sum + r.urgesResisted, 0);
  const androidBridge = typeof window !== 'undefined' ? window.RegainAndroidBridge : undefined;
  const androidShieldEnabled = androidBridge ? androidBridge.isAccessibilityEnabled() : false;

  return (
    <div className="space-y-6">
      {/* Honest Browser / Android Context Notice */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
            <Info className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {androidBridge
                ? 'Android App Blocker Shield'
                : 'Web Distraction Shield & Exportable Blocker Rules'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
              {androidBridge
                ? androidShieldEnabled
                  ? 'Accessibility Shield is active. YouTube, YouTube Shorts, and Instagram will be intercepted automatically whenever a focus session is running.'
                  : 'Enable the Regain Study Accessibility Service in Android Settings so YouTube, YouTube Shorts, and Instagram are blocked during focus sessions.'
                : 'Web browsers cannot directly lock other apps on your phone. Use the Mindful Urge Gate below when tempted, or export real filter rules for uBlock Origin / AdGuard / NextDNS and your desktop hosts file to enforce YouTube, Shorts, and Instagram blocking.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 shrink-0 pl-13 sm:pl-0">
          {androidBridge && !androidShieldEnabled && (
            <button
              type="button"
              onClick={() => androidBridge.openAccessibilitySettings()}
              className="px-4 py-2.5 min-h-[42px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Enable Android Shield
            </button>
          )}
          <div className="text-right">
            <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {totalResisted}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Urges resisted</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Target App & Site Limits */}
        <section className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                App &amp; Feed Limits
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Configure daily time budgets and Shorts/Reels focus guards
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {rules.map((rule) => (
              <div key={rule.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Shield
                      className={`w-4 h-4 shrink-0 ${
                        rule.blockedDuringFocus ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {rule.name}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    {rule.domain} · {rule.category} · {rule.urgesResisted} urges resisted
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <span>Limit</span>
                    <select
                      value={rule.dailyLimitMinutes}
                      onChange={(e) => onUpdateRuleLimit(rule.id, parseInt(e.target.value, 10))}
                      className="min-h-[38px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                    >
                      <option value={0}>0m (Always block)</option>
                      <option value={10}>10m / day</option>
                      <option value={15}>15m / day</option>
                      <option value={25}>25m / day</option>
                      <option value={45}>45m / day</option>
                      <option value={60}>60m / day</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() => onToggleShortsOnly(rule.id)}
                    className={`px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      rule.blockShortFeedsOnly
                        ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {rule.blockShortFeedsOnly ? 'Shorts/Reels Only' : 'Full Site'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleRuleFocus(rule.id)}
                    aria-pressed={rule.blockedDuringFocus}
                    className={`px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      rule.blockedDuringFocus
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {rule.blockedDuringFocus ? 'Shield Active' : 'Paused'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onTriggerUrgePause(rule.id)}
                    title={`Pause urge for ${rule.name}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Wind className="w-3.5 h-3.5" />
                    <span>Pause Urge</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteRule(rule.id)}
                    aria-label={`Delete ${rule.name} rule`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add New Distraction Rule */}
          <form onSubmit={handleCreateRule} className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="App or site (e.g. X / Twitter)"
              className="sm:col-span-4 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="Domain (e.g. x.com)"
              className="sm:col-span-3 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DistractionRule['category'])}
              className="sm:col-span-3 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="Short-Form Video">Short-Form Video</option>
              <option value="Social Media">Social Media</option>
              <option value="Video Streaming">Video Streaming</option>
              <option value="Gaming & Forums">Gaming &amp; Forums</option>
            </select>
            <button
              type="submit"
              disabled={!name.trim() || !domain.trim()}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </form>
        </section>

        {/* Right: Study Schedules & Exportable Blocker Rules */}
        <aside className="xl:col-span-5 space-y-6">
          {/* Study Schedules */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Scheduled Study Windows
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Planned focus blocks where distraction rules apply automatically
            </p>

            <div className="space-y-3">
              {schedules.map((sched) => (
                <div
                  key={sched.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {sched.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                      {sched.startTime}–{sched.endTime} · {sched.days.join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleSchedule(sched.id)}
                      className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                        sched.enabled
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sched.enabled ? 'Active' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSchedule(sched.id)}
                      aria-label={`Remove ${sched.label}`}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateSchedule} className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <input
                type="text"
                value={schedLabel}
                onChange={(e) => setSchedLabel(e.target.value)}
                placeholder="New schedule name (e.g. Late Afternoon Lab)"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={schedStart}
                  onChange={(e) => setSchedStart(e.target.value)}
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-mono text-slate-900 dark:text-slate-100"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="time"
                  value={schedEnd}
                  onChange={(e) => setSchedEnd(e.target.value)}
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-mono text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={!schedLabel.trim()}
                  className="px-4 py-2 min-h-[42px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold disabled:opacity-40 whitespace-nowrap"
                >
                  Save
                </button>
              </div>
            </form>
          </div>

          {/* Exportable Browser & Hosts Filter Rules */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Real Blocker Filter Export
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              Paste into uBlock Origin / AdGuard (&ldquo;My filters&rdquo;) to hide YouTube Shorts &amp; Reels, or download a desktop hosts file for strict domain blocking.
            </p>

            <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-200 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-40">
              {ublockFilterText}
            </pre>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyUblock}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                {copiedUblock ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUblock ? 'Copied Filter Rules' : 'Copy Shorts & Reels Filter'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadHosts}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .hosts File</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
