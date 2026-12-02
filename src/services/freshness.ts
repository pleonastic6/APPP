import type { ParkingSnapshot } from '../parking/types.ts';

export interface Freshness {
  kind: 'current' | 'same-day' | 'expired' | 'invalid' | 'future';
  usable: boolean;
  label: string;
  sourceMs: number | null;
}

const berlin = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});
function localStamp(ms: number): string {
  const parts = berlin.formatToParts(ms);
  const value = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${value('day')}.${value('month')}.${value('year')} ${value('hour')}:${value('minute')}:${value('second')}`;
}
export function getFreshness(snapshot: ParkingSnapshot, now: Date = new Date()): Freshness {
  const stamp = snapshot.sourceTimestamp;
  const match = stamp?.match(/^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2}):(\d{2})$/);
  const invalid: Freshness = { kind: 'invalid', usable: false, label: 'Ungültiger Stand', sourceMs: null };
  if (!match || !Number.isFinite(now.getTime())) return invalid;
  const [, d, m, y, h, min, s] = match.map(Number);
  const base = Date.UTC(y!, m! - 1, d, h, min, s);
  // Modern Berlin has exactly these offsets. Round-trip rejects rollover,
  // spring gaps and both candidates in the ambiguous autumn hour.
  const candidates = [base - 3600000, base - 7200000].filter((ms) => localStamp(ms) === stamp);
  if (candidates.length !== 1) return invalid;
  const sourceMs = candidates[0]!;
  const age = now.getTime() - sourceMs;
  const stand = `Stand ${stamp} (Europe/Berlin)`;
  if (age < -60000) return { kind: 'future', usable: false, label: `Zeitstempel liegt in der Zukunft · ${stand}`, sourceMs };
  if (localStamp(now.getTime()).slice(0, 10) !== stamp!.slice(0, 10)) {
    return { kind: 'expired', usable: false, label: `Veralteter Stand · ${stand}`, sourceMs };
  }
  if (age > 300000) return { kind: 'same-day', usable: true, label: `Historischer Cache · ${stand}`, sourceMs };
  return { kind: 'current', usable: true, label: `Aktuell · ${stand}`, sourceMs };
}
