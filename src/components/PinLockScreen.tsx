import React, { useCallback, useEffect, useState } from 'react';
import { Delete, Lock } from 'lucide-react';
import { useTracker } from '../context/TrackerContext';
import { BrandLogo } from './BrandLogo';

export const PinLockScreen: React.FC = () => {
  const { unlockWithPin, settings } = useTracker();
  const [digits, setDigits] = useState('');
  const [hasError, setHasError] = useState(false);

  const handleDigit = useCallback(
    (d: string) => {
      if (digits.length >= 4) return;
      setHasError(false);
      const next = digits + d;
      setDigits(next);
      if (next.length === 4 && !unlockWithPin(next)) {
        setHasError(true);
        window.setTimeout(() => {
          setDigits('');
          setHasError(false);
        }, 450);
      }
    },
    [digits, unlockWithPin]
  );

  const handleBackspace = useCallback(() => {
    setHasError(false);
    setDigits((p) => p.slice(0, -1));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) handleDigit(e.key);
      else if (e.key === 'Backspace') handleBackspace();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleDigit, handleBackspace]);

  const keyClass =
    'h-16 rounded-2xl bg-card border border-line shadow-soft text-2xl font-display font-semibold text-navy num flex items-center justify-center active:bg-brand active:text-white active:border-brand active:scale-95 transition select-none';

  return (
    <div className="min-h-[100dvh] w-full flex justify-center">
      <div className="w-full max-w-[430px] min-h-[100dvh] bg-app sm:border-x sm:border-line flex flex-col justify-between px-6 py-10 pt-safe pb-safe">
        <div className="flex flex-col items-center text-center mt-8">
          <BrandLogo height={34} />
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted mt-3">
            Campaign Performance Tracker
          </p>
        </div>

        <div className="flex flex-col items-center">
          <div className="w-11 h-11 rounded-full bg-card border border-line shadow-soft flex items-center justify-center mb-4">
            <Lock className="w-5 h-5 text-brand" />
          </div>
          <p className={`text-sm font-medium mb-5 ${hasError ? 'text-loss font-semibold' : 'text-muted'}`}>
            {hasError ? 'Incorrect PIN — try again' : 'Enter your 4-digit team PIN'}
          </p>
          <div className={`flex gap-4 ${hasError ? 'animate-shake' : ''}`}>
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                  hasError
                    ? 'bg-loss scale-110'
                    : i < digits.length
                      ? 'bg-brand scale-110'
                      : 'bg-line'
                }`}
              />
            ))}
          </div>
          {settings.isDefaultPin && (
            <button
              type="button"
              onClick={() => unlockWithPin(settings.pin)}
              className="mt-6 h-8 px-3.5 rounded-full bg-card border border-line text-xs text-muted shadow-soft active:scale-95 transition"
            >
              Demo PIN <span className="font-bold text-navy num">1234</span>
              <span className="text-brand font-semibold"> · tap to unlock</span>
            </button>
          )}
        </div>

        <div className="w-full max-w-[300px] mx-auto grid grid-cols-3 gap-3.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button key={n} type="button" onClick={() => handleDigit(n)} className={keyClass}>
              {n}
            </button>
          ))}
          <div />
          <button type="button" onClick={() => handleDigit('0')} className={keyClass}>
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Delete digit"
            className="h-16 rounded-2xl flex items-center justify-center text-muted active:bg-line active:scale-95 transition"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};
