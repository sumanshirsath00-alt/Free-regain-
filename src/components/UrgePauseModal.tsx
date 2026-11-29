import React, { useEffect, useState } from 'react';
import { ShieldCheck, Wind } from 'lucide-react';

interface UrgePauseModalProps {
  open: boolean;
  targetName: string;
  onClose: () => void;
  onResistConfirmed: () => void;
}

export const UrgePauseModal: React.FC<UrgePauseModalProps> = ({
  open,
  targetName,
  onClose,
  onResistConfirmed,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(10);

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(10);
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const breathPhase =
    secondsLeft > 6 ? 'Inhale slowly...' : secondsLeft > 4 ? 'Hold steady...' : secondsLeft > 0 ? 'Exhale completely...' : 'Urge passed';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="urge-pause-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 text-center shadow-xl">
        <div className="mx-auto w-20 h-20 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center mb-5 transition-transform duration-1000"
          style={{ transform: secondsLeft > 5 ? 'scale(1.08)' : 'scale(0.96)' }}
        >
          {secondsLeft > 0 ? (
            <Wind className="w-8 h-8 text-teal-600 dark:text-teal-400" />
          ) : (
            <ShieldCheck className="w-8 h-8 text-teal-600 dark:text-teal-400" />
          )}
        </div>

        <h3 id="urge-pause-title" className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
          Pause Before Opening {targetName}
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
          {breathPhase} Short-form feeds hijack your attention loop for 20+ minutes. Give your brain 10 seconds to choose intentionally.
        </p>

        <div className="my-6 font-mono text-4xl font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
          {secondsLeft}s
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              onResistConfirmed();
              onClose();
            }}
            className="w-full sm:w-auto px-5 py-3 min-h-[46px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            Stay Focused (+1 Resisted)
          </button>
          <button
            type="button"
            disabled={secondsLeft > 0}
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-3 min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            {secondsLeft > 0 ? `Wait ${secondsLeft}s` : 'Dismiss'}
          </button>
        </div>
      </div>
    </div>
  );
};
