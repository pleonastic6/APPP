# Domain-Verträge

Die Module unter `src/services/` verwenden keine Node-APIs und keine zusätzlichen Abhängigkeiten. Sie verändern weder Snapshots noch Parkhäuser. Nur `fetchSnapshot` führt I/O aus; der Näherungstracker hält ausschließlich lokalen Sitzungszustand.

## Aktualität (`freshness.ts`)

`getFreshness(snapshot, now = new Date())` liefert `Freshness` mit `kind`, `usable`, `label`, `sourceMs`.

- Striktes Quellformat `dd.MM.yyyy HH:mm:ss`, Interpretation ausdrücklich `Europe/Berlin`, unabhängig von der Gerätezeitzone. Der originale Quelltext bleibt erhalten.
- Beide modernen Berliner Offsets (+01/+02) werden per `Intl.DateTimeFormat` zurückvalidiert: ungültige Kalendertage, Uhrzeitüberläufe, Zeitumstellungslücken und mehrdeutige Herbststunden werden verworfen. Historische Zeiten mit anderen Offsets werden konservativ nicht unterstützt.
- Bis einschließlich fünf Minuten: `current`. Bis einschließlich 60 Sekunden Vorlauf toleriert; darüber `future`, unbrauchbar.
- Ein anderer Berliner Kalendertag ist `expired`, auch direkt nach Mitternacht. Zukunft >60 Sekunden hat Vorrang.
- Älter als fünf Minuten, aber derselbe Berliner Tag: `same-day`, `usable: true` **nur als historischer Cache**, niemals Live-Zustand. Das Label enthält „Historischer Cache“ und den expliziten „Stand … (Europe/Berlin)“.
- `invalid`, `expired`, `future` haben `usable: false`. Ungültige Eingaben haben `sourceMs: null`.

## Download (`fetchSnapshot.ts`)

`fetchSnapshot({ fetcher?, timeoutMs?, signal? })` lädt ausschließlich `https://parken.amberg.de/wp-content/uploads/pls/pls.xml` und nutzt den bestehenden XML-Parser. Standardtimeout: 10 Sekunden, einschließlich Body-Lesen. Nur HTTP 200 und XML-MIME `application/xml` oder `text/xml` werden akzeptiert. Weiterleitungen werden abgelehnt. Größenlimit: 262144 UTF-8-Bytes und zusätzlich die bestehende Parsergrenze. Fehler werden geworfen; keine Fixtures, kein stiller Cache-Fallback. Aufrufer entscheiden explizit über Cache-Nutzung und berechnen dessen Aktualität neu.

Timeout/externer Abbruch beendet das zurückgegebene Promise auch bei nichtkooperativem injiziertem Fetch. Stream-Lesen wird bei Abbruch aktiv abgebrochen. Bei React-Native-Fetch ohne `body.getReader()` erfolgt die Byteprüfung nach `text()`, aber vor dem Parser; die Speicherallokation des nativen Downloads kann dieser reine Service dann nicht vorab begrenzen. Native Netzwerk-/Speicherlimits sind Aufgabe der Plattformintegration.

## Position (`geo.ts`)

`Coordinate = [longitude, latitude]` in Grad. `distanceMeters` nutzt Haversine (Erdradius 6371000 m); ungültige Koordinaten ergeben `Infinity`. `nearestPark(position, parks)` ignoriert unbekannte/ungültige Parkkoordinaten, liefert das originale Objekt oder `null`; bei gleichem Abstand gewinnt der erste Eintrag. Keine Aussagen über Fahrstrecke oder Zugänglichkeit.

`createProximityTracker({enterMeters = 100, exitMeters = 150, cooldownMs = 60000})`:

- `update(position, parks, nowMs): string[]` emittiert IDs, keine Sprachausgabe. Eintritt ≤ Eingangsschwelle, Austritt ≥ Ausgangsschwelle. Ausgang muss größer als Eingang sein, Eingang positiv; Cooldown endlich und nichtnegativ.
- Ein Ereignis je Besuch. Wiedereintritt wird pro Park bis zum Cooldown verzögert; bleibt man danach innerhalb des Hysteresebereichs, kann das ausstehende Ereignis beim nächsten Update erscheinen. Kein Timer und kein Hintergrundtracking.
- Ungültige GPS-Fixes, nichtendliche oder rückwärts laufende Uhrzeiten verändern den Zustand nicht. Doppelte IDs emittieren höchstens einmal. Fehlende Parkeinträge setzen einen Besuch nicht zurück.
- Ereignisausgabe verbraucht den Besuch bereits: auch wenn die anschließende TTS-Wiedergabe fehlschlägt, kein unbegrenzter automatischer Retry. `reset()` löscht Besuche, Cooldowns und Uhrzustand, z. B. bei deaktivierter Standortfunktion.

## Sprache (`speech.ts`)

- `parseVoiceIntent` erkennt deutsche Anfragen für `available`, `open`, `favorites`, `nearest`; Negation, mehrere unterschiedliche Absichten oder Unbekanntes ergeben `unknown`. Kein Cloud-/Mikrofonzugriff.
- `trendLabel` spricht ausschließlich den unveränderten ganzzahligen Rohcode. Eine offizielle Richtungszuordnung liegt nicht vor; keine erfundenen Pfeile oder Trends.
- `formatAnnouncement(park, freshness, priceText)` nennt Frei-Zahlen nur bei nutzbarer Aktualität, `closed === false`, exakt `status === 'OK'`, leerer Issues-Liste und plausibler ganzzahliger Frei-Zahl innerhalb der Kapazität. Keine Neuberechnung aus Kapazität minus Belegung. `same-day` nennt historischen Stand ausdrücklich. Unsicherheit wird neutral formuliert. Preise kommen ausschließlich aus übergebenem Text; sonst „Preis unbekannt“.
- `answerVoiceQuery(intent, parks, freshness, favoriteIds)` filtert Favoriten per ID. Verfügbarkeits- und Offen-Anfragen ignorieren unsichere Meldungen. Keine Treffer bedeuten nicht automatisch voll/geschlossen. `nearest` verweist auf die Standort-/Kartenfunktion, weil dieser Vertrag keine Koordinaten/Position enthält; die App muss `nearestPark` für die tatsächliche Wahl aufrufen.

## Tests

`node --test test/services*.test.mjs` prüft die Services isoliert; `npm test` prüft den gesamten jeweils vorhandenen Projektstand. Entwicklung erfolgte in vertikalen RED→GREEN-Schritten mit importierbaren Minimalplatzhaltern und beobachteten Verhaltensfehlern vor der Implementierung. Live-Netzwerk ist kein Bestandteil der deterministischen Tests.
