# Reviewblock 1 – Parkdaten aus XML

Dieses Repository enthält zunächst den eigenständig testbaren Datenkern der geplanten Park-App, noch keine startbare React-Native-App. Ein vorhandener separater Android-Techniktest für Karte, GPS und Sprache bleibt unverändert und ist nicht Teil dieses Reviewblocks.

## Zum Review in dieser Reihenfolge

1. `src/parking/types.ts`: Was ist ein Parkhaus, was bedeutet unbekannt, welche Probleme werden gemeldet?
2. `src/parking/parsePls.ts`: Wie wird aus dem XML ein `ParkingSnapshot`?
3. `test/parsePls.test.mjs`: Welche Beispiele und Fehlerfälle wurden tatsächlich geprüft?

## Entscheidungen

- `null` bedeutet unbekannt; `0` ist ein gültiger Zahlenwert.
- `Frei` ist eine eigene Quellenangabe. Keine Neuberechnung als Gesamt minus Aktuell.
- Zahlen bleiben erhalten, wenn sie ganzzahlig/nichtnegativ, aber widersprüchlich sind: `issues` markiert zum Beispiel `occupied > capacity`. Die spätere UI muss solche Daten sichtbar kennzeichnen, nicht unbesehen als verlässliche Verfügbarkeit bewerben.
- Fehlende Öffnungsinformation wird `closed: null`, nicht automatisch geöffnet.
- IDs und Namen sind erforderlich; doppelte IDs, falsche Dokumentstruktur, defektes XML, DTDs und übergroße Eingaben werden verworfen. Bei einzelnen unbrauchbaren Zahlen bleibt der Datensatz mit `null` und Hinweis erhalten.
- Der Quellzeitstempel bleibt vorerst Rohtext. Noch keine Zeitzonen-/Aktualitätsprüfung und KEINE Aussage, dass der Stand heute gültig ist. Das ist ein eigener folgender Baustein.
- Trend und Status werden übernommen; die Bedeutung von Trend-Vorzeichen wird nicht erfunden.
- XML-Verarbeitung durch `fast-xml-parser` (MIT), nicht durch Regex. Regex prüft nur kleine skalare Zahlenfelder und blockiert DTD-Deklarationen vor dem eigentlichen XML-Parser.

## Ausführen

Benötigt Node.js >= 22.18 für integrierte TypeScript-Typentfernung im Testlauf. React Native wird dadurch nicht auf Node festgelegt: der Datenkern importiert keine Node-APIs; nur die Tests verwenden sie.

```sh
npm ci
npm test
npm run typecheck
```

Dependencies und Versionen stehen im Lockfile. TypeScript 6.0.3 entspricht dem bisherigen Techniktest. `fast-xml-parser` ist auf 5.12.1 festgehalten. Installation meldete keine bekannten Vulnerabilities; dies ist keine umfassende Sicherheitsprüfung.

## Datenprovenienz

`test/fixtures/pls-aufgabenblatt-2026-11-16.xml` stammt aus dem XML-Beispiel auf PDF-Seiten 4–6 von `Aufgabenstellung_AppP_WS2026-27.pdf`, Stand 17.11.2026. Nur PDF-Kopf-/Fußzeilen wurden entfernt. Die ausgeschriebenen Umlaute im PDF bleiben darin unverändert. Ein separater Test prüft echte Umlaute. Das Fixture ist ausdrücklich ein historisches Aufgabenbeispiel, kein Live-Abruf. Kino/ACC enthalten bereits im Original Überbelegung.

Noch NICHT enthalten: HTTP-Abruf, Datenbank, Öffnungszeiten/Preise, Cache-Frische, UI, Favoriten, Navigation oder Integration in den Android-Build. Pure-Node-Tests und TypeScript-Prüfung beweisen nicht die Android-Integration.

## Reviewfragen

- Ist der Unterschied zwischen null und 0 im Modell klar?
- Ist nachvollziehbar, warum der Parser Datenprobleme separat zurückgibt, statt Quellenwerte still zu verändern?
- Ist die Grenze klar: fehlende Identität verwirft den Snapshot, fehlende Zahl markiert nur das Feld?
