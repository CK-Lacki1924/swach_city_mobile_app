import { useEffect, useState } from 'react';

// Time to resolve a complaint, by priority. The backend decides (src/sla.js) and sends dueAt /
// slaStatus; this recomputes from dueAt so a screen left open stays current.
export const SLA_HOURS: Record<string, number> = { critical: 2, high: 4, medium: 24, low: 72 };
const OPEN = new Set(['pending', 'assigned', 'in_progress']);
const DUE_SOON_SHARE = 0.25;
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export type SlaState = 'on_time' | 'due_soon' | 'overdue' | 'met' | 'missed';

export interface SlaFields {
  status: string;
  priority: string;
  dueAt?: string | null;
  slaStatus?: SlaState | null;
}

export function slaState(c: SlaFields, now = Date.now()): SlaState | null {
  if (!c.dueAt) return c.slaStatus ?? null;
  if (!OPEN.has(c.status)) return c.slaStatus ?? null;
  const due = new Date(c.dueAt).getTime();
  if (now > due) return 'overdue';
  const window = (SLA_HOURS[c.priority] ?? 24) * HOUR_MS;
  return due - now <= window * DUE_SOON_SHARE ? 'due_soon' : 'on_time';
}

// Current time, refreshed every minute, so "Due in 20 minutes" stays true on an open screen
export function useNow(everyMs = MINUTE_MS) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}

// A length of time in the largest whole unit: { unit: 'hours', count: 3 }
export function roughDuration(ms: number): { unit: 'minutes' | 'hours' | 'days'; count: number } {
  const abs = Math.abs(ms);
  if (abs >= DAY_MS) return { unit: 'days', count: Math.floor(abs / DAY_MS) };
  if (abs >= HOUR_MS) return { unit: 'hours', count: Math.floor(abs / HOUR_MS) };
  return { unit: 'minutes', count: Math.max(1, Math.floor(abs / MINUTE_MS)) };
}
