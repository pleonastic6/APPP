import { XMLParser, XMLValidator } from 'fast-xml-parser';
import type { CarPark, DataIssue, NumericField, ParkingSnapshot } from './types.ts';

// In v5 aktiviert htmlEntities auch die numerischen XML-Zeichenreferenzen.
// DTD/ENTITY-Deklarationen bleiben vor dem Parser strikt verboten.
const parser = new XMLParser({ parseTagValue: false, trimValues: true, htmlEntities: true });

function readInteger(value: unknown, field: NumericField, issues: DataIssue[]): number | null {
  const pattern = field === 'trend' ? /^-?\d+$/ : /^\d+$/;
  if (typeof value === 'string' && pattern.test(value)) {
    const number = Number(value);
    if (Number.isSafeInteger(number)) return number;
  }
  issues.push({ field, code: 'missing-or-invalid' });
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

export function parsePlsXml(xml: string): ParkingSnapshot {
  // Nur Eingangsbegrenzung: Die XML-Struktur selbst liest der XML-Parser.
  if (xml.length > 262144 || /<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) {
    throw new Error('PLS: ungültiges oder nicht unterstütztes XML');
  }
  const parsed: unknown = parser.parse(xml);
  if (!isRecord(parsed) || Object.keys(parsed).filter((key) => key !== '?xml').join() !== 'Daten') {
    throw new Error('PLS: genau eine Daten-Wurzel erwartet');
  }
  const data = parsed.Daten;
  if (!isRecord(data) || data.Parkhaus === undefined) {
    throw new Error('PLS: keine Parkhausdaten enthalten');
  }
  const rows: unknown[] = Array.isArray(data.Parkhaus) ? data.Parkhaus : [data.Parkhaus];
  const ids = new Set<string>();
  const carParks: CarPark[] = rows.map((row) => {
    if (!isRecord(row)) throw new Error('PLS: ungültiger Parkhauseintrag');
    const id = readText(row.ID);
    const name = readText(row.Name);
    if (id === null || !/^\d+$/.test(id) || name === null || ids.has(id)) {
      throw new Error('PLS: fehlende oder doppelte Parkhausidentität');
    }
    ids.add(id);
    const issues: DataIssue[] = [];
    const closed = row.Geschlossen === '0' ? false : row.Geschlossen === '1' ? true : null;
    if (closed === null) issues.push({ field: 'closed', code: 'missing-or-invalid' });
    const park: CarPark = {
      id,
      name,
      capacity: readInteger(row.Gesamt, 'capacity', issues),
      occupied: readInteger(row.Aktuell, 'occupied', issues),
      free: readInteger(row.Frei, 'free', issues),
      trend: readInteger(row.Trend, 'trend', issues),
      status: readText(row.Status),
      closed,
      issues,
    };
    if (park.capacity !== null) {
      for (const field of ['occupied', 'free'] as const) {
        const value = park[field];
        if (value !== null && value > park.capacity) {
          issues.push({ field, code: 'exceeds-capacity' });
        }
      }
    }
    return park;
  });
  return { sourceTimestamp: readText(data.Zeitstempel), carParks };
}
