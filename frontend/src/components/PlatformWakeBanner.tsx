import { useEffect, useState } from 'react';

type WakeState = 'checking' | 'ready' | 'waking';

const AUTH_READY_URL = `${(import.meta.env.VITE_AUTH_API_BASE ?? '/api/auth').trim().replace(/\/$/, '')}/ready`;

export function PlatformWakeBanner({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<WakeState>('checking');

  useEffect(() => {
    let cancelled = false;
    const slowTimer = window.setTimeout(() => {
      if (!cancelled) setState((prev) => (prev === 'checking' ? 'waking' : prev));
    }, 2200);

    async function ping() {
      try {
        const res = await fetch(AUTH_READY_URL, { credentials: 'include' });
        if (!cancelled) {
          setState(res.ok ? 'ready' : 'waking');
        }
      } catch {
        if (!cancelled) setState('waking');
      }
    }

    void ping();

    const retry = window.setInterval(() => {
      setState((current) => {
        if (current !== 'ready') {
          void ping();
        }
        return current;
      });
    }, 6000);

    return () => {
      cancelled = true;
      window.clearTimeout(slowTimer);
      window.clearInterval(retry);
    };
  }, []);

  if (compact) {
    const dotClass =
      state === 'ready'
        ? 'bg-emerald-400'
        : state === 'waking'
          ? 'bg-amber-400 animate-pulse'
          : 'bg-slate-400 animate-pulse';
    const label =
      state === 'ready'
        ? 'API Online'
        : state === 'waking'
          ? 'Waking Cloud Services…'
          : 'Checking API…';

    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/70 bg-slate-900/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-300"
        title="Free-tier Render services sleep after 15m of inactivity and auto-wake on first visit"
      >
        <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
        {label}
      </span>
    );
  }

  if (state === 'ready') return null;

  return (
    <div
      className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${
        state === 'waking'
          ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
          : 'border-slate-700/60 bg-slate-800/60 text-slate-300'
      }`}
    >
      {state === 'waking'
        ? 'Waking backend services from free-tier sleep (first request can take 20–45s). Your sign-in will continue automatically once ready.'
        : 'Connecting to AntCrowd authentication service…'}
    </div>
  );
}
