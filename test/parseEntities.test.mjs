import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePlsXml } from '../src/parking/parsePls.ts';

// Der tatsächliche Stadtfeed codiert z.B. ü als &#252;.
test('decodiert numerische Zeichenreferenzen des Livefeeds für lesbare deutsche Namen und TTS',()=>{
  const xml='<Daten><Zeitstempel>02.12.2026 13:00:00</Zeitstempel><Parkhaus><ID>1</ID><Name>Kurf&#252;rstenbad &amp; Stra&#xDF;e</Name><Gesamt>20</Gesamt><Aktuell>1</Aktuell><Frei>19</Frei><Trend>0</Trend><Status>OK</Status><Geschlossen>0</Geschlossen></Parkhaus></Daten>';
  assert.equal(parsePlsXml(xml).carParks[0].name,'Kurfürstenbad & Straße');
  assert.throws(()=>parsePlsXml('<!DOCTYPE Daten [<!ENTITY x "extern">]>'+xml));
});
