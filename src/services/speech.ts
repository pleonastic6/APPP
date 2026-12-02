import type { CarPark } from '../parking/types.ts';
import type { Freshness } from './freshness.ts';
export type VoiceIntent = 'available' | 'open' | 'favorites' | 'nearest' | 'unknown';
export function parseVoiceIntent(text: string): VoiceIntent {
  const normalized = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
  if (/\b(nicht|kein\w*|ohne)\b/.test(normalized)) return 'unknown';
  const matches: VoiceIntent[] = [];
  if (/\b(frei(?:e[nrms]?)?|verfugbar(?:e[nrms]?)?)\b/.test(normalized)) matches.push('available');
  if (/\b(offen|geoffnet\w*)\b/.test(normalized)) matches.push('open');
  if (/\bfavorit\w*\b/.test(normalized)) matches.push('favorites');
  if (/\b(nachst\w*|nahe)\b/.test(normalized)) matches.push('nearest');
  return matches.length === 1 ? matches[0]! : 'unknown';
}
export function trendLabel(trend: number | null): string {
  return trend !== null && Number.isSafeInteger(trend) ? `Trendcode ${trend} (Bedeutung nicht bestätigt)` : 'Trend unbekannt';
}
function usable(freshness: Freshness): boolean {
  return freshness.usable && (freshness.kind === 'current' || freshness.kind === 'same-day');
}
function reliable(park: CarPark): boolean {
  return park.closed === false && park.status === 'OK' && park.issues.length === 0;
}
function countKnown(park: CarPark): boolean {
  return park.free !== null && Number.isSafeInteger(park.free) && park.free >= 0 &&
    park.capacity !== null && Number.isSafeInteger(park.capacity) && park.capacity >= park.free;
}
export function formatAnnouncement(park: CarPark, freshness: Freshness, priceText: string | null): string {
  const parts = [park.name, `${freshness.label}.`];
  if (!usable(freshness)) parts.push('Die Belegungsdaten sind nicht verlässlich verfügbar.');
  else if (park.closed === true && park.status === 'OK' && park.issues.length === 0) {
    parts.push(freshness.kind === 'same-day' ? 'Laut historischem Stand geschlossen.' : 'Laut Meldung geschlossen.');
  } else if (!reliable(park)) parts.push('Öffnungsstatus oder Belegungsdaten unbekannt.');
  else if (!countKnown(park)) parts.push('Freie Plätze unbekannt.');
  else parts.push(`${park.free} freie Plätze ${freshness.kind === 'same-day' ? 'laut historischem Stand' : 'laut Meldung'}.`);
  // Trend is a raw code, never a claimed direction.
  parts.push(`${trendLabel(park.trend)}.`);
  parts.push(priceText?.trim() ? `Preisangabe: ${priceText.trim()}.` : 'Preis unbekannt.');
  return parts.join(' ');
}
export function answerVoiceQuery(intent: VoiceIntent, parks: readonly CarPark[], freshness: Freshness, favoriteIds: readonly string[]): string {
  if (intent === 'unknown') return 'Anfrage nicht verstanden. Frage nach freien Plätzen, geöffneten Parkhäusern, Favoriten oder dem nächsten Parkhaus.';
  if (intent === 'nearest') return 'Für das nächste Parkhaus wird ein gültiger Standort benötigt. Bitte die Standortfunktion der Karte verwenden.';
  if (intent === 'favorites') {
    const favorites = parks.filter((park) => favoriteIds.includes(park.id));
    return favorites.length ? favorites.map((park) => formatAnnouncement(park, freshness, null)).join(' ') : 'Keine Favoriten in den vorhandenen Parkhausdaten.';
  }
  if (!usable(freshness)) return `${freshness.label}. Belegungsdaten und Öffnungsstatus sind nicht verlässlich verfügbar.`;
  const selected = parks.filter((park) => reliable(park) && (intent === 'open' || (countKnown(park) && park.free! > 0)));
  if (!selected.length) return `${freshness.label}. Keine verlässlich gemeldeten ${intent === 'open' ? 'geöffneten Parkhäuser' : 'freien Plätze'} vorhanden. Das bedeutet nicht, dass alle Parkhäuser geschlossen oder voll sind.`;
  return selected.map((park) => intent === 'open'
    ? `${park.name}: laut ${freshness.kind === 'same-day' ? 'historischem Stand' : 'Meldung'} geöffnet. ${freshness.label}.`
    : formatAnnouncement(park, freshness, null)).join(' ');
}
