import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePlsXml } from '../src/parking/parsePls.ts';

// Kleiner Auszug nach Aufgabenblatt, kein aktueller Live-Snapshot.
const garage = (fields = '') => `<Parkhaus>
  <ID>1</ID><Name>Kurfürstengarage</Name><Gesamt>201</Gesamt>
  <Aktuell>120</Aktuell><Frei>81</Frei><Trend>0</Trend>
  <Status>OK</Status><Geschlossen>0</Geschlossen>${fields}
</Parkhaus>`;
const feed = (parks = garage()) => `<Daten>
  <Zeitstempel>16.11.2026 21:32:00</Zeitstempel>${parks}
</Daten>`;

test('übersetzt ein Parkhaus, erhält Umlaute und den Quellzeitstempel', () => {
  const snapshot = parsePlsXml(feed());
  assert.equal(snapshot.sourceTimestamp, '16.11.2026 21:32:00');
  assert.deepEqual(snapshot.carParks, [{
    id: '1', name: 'Kurfürstengarage', capacity: 201,
    occupied: 120, free: 81, trend: 0, status: 'OK', closed: false,
    issues: [],
  }]);
});

test('fehlende, leere und ungültige Zahlen bleiben unbekannt statt null freie Plätze zu behaupten', () => {
  for (const replacement of ['', '<Frei/>', '<Frei>unbekannt</Frei>', '<Frei>-1</Frei>', '<Frei>1.5</Frei>']) {
    const xml = feed().replace('<Frei>81</Frei>', replacement);
    const park = parsePlsXml(xml).carParks[0];
    assert.equal(park.free, null, replacement);
    assert.deepEqual(park.issues, [{ field: 'free', code: 'missing-or-invalid' }]);
  }
  assert.equal(parsePlsXml(feed().replace('<Frei>81</Frei>', '<Frei>0</Frei>')).carParks[0].free, 0);
});

test('markiert Überbelegung, ohne den gemeldeten Frei-Wert neu zu berechnen', () => {
  // Kino-Zahlen aus dem Aufgabenbeispiel: Gesamt 99, Aktuell 124, Frei 0.
  const xml = feed().replace('<Gesamt>201</Gesamt>', '<Gesamt>99</Gesamt>')
    .replace('<Aktuell>120</Aktuell>', '<Aktuell>124</Aktuell>')
    .replace('<Frei>81</Frei>', '<Frei>0</Frei>');
  const park = parsePlsXml(xml).carParks[0];
  assert.equal(park.free, 0);
  assert.equal(park.occupied, 124);
  assert.deepEqual(park.issues, [{ field: 'occupied', code: 'exceeds-capacity' }]);
  const tooManyFree = parsePlsXml(feed().replace('<Frei>81</Frei>', '<Frei>202</Frei>')).carParks[0];
  assert.equal(tooManyFree.free, 202);
  assert.deepEqual(tooManyFree.issues, [{ field: 'free', code: 'exceeds-capacity' }]);
});

test('verwirft unbrauchbare Snapshots statt scheinbar gültige Parkhäuser auszugeben', () => {
  const invalid = [
    '', '<html>Fehlerseite</html>', '<Daten/>',
    feed().replace('</Parkhaus>', '</Falsch>'),
    feed().replace('<ID>1</ID>', ''),
    feed().replace('<Name>Kurfürstengarage</Name>', ''),
    feed(garage() + garage()),
    feed() + '<ZweiteWurzel/>',
    '<!DOCTYPE Daten [<!ENTITY x "test">]>' + feed(),
    ' '.repeat(262145),
  ];
  for (const xml of invalid) assert.throws(() => parsePlsXml(xml), /PLS/);
});

test('unbekannter Öffnungsstatus ist weder geöffnet noch geschlossen', () => {
  for (const replacement of ['', '<Geschlossen/>', '<Geschlossen>2</Geschlossen>']) {
    const park = parsePlsXml(feed().replace('<Geschlossen>0</Geschlossen>', replacement)).carParks[0];
    assert.equal(park.closed, null);
    assert.deepEqual(park.issues, [{ field: 'closed', code: 'missing-or-invalid' }]);
  }
  assert.equal(parsePlsXml(feed().replace('<Geschlossen>0</Geschlossen>', '<Geschlossen>1</Geschlossen>')).carParks[0].closed, true);
});

test('liest alle neun Parkhäuser des historischen Aufgabenbeispiels', () => {
  const xml = readFileSync(new URL('./fixtures/pls-aufgabenblatt-2026-11-16.xml', import.meta.url), 'utf8');
  const snapshot = parsePlsXml(xml);
  assert.deepEqual(snapshot.carParks.map((park) => park.id), ['1','2','3','4','5','6','7','8','9']);
  assert.deepEqual(snapshot.carParks.filter((park) => park.issues.length).map((park) => park.name), ['Kino', 'ACC']);
  assert.equal(snapshot.carParks.find((park) => park.id === '9').free, 805);
});
