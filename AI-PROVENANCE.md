# KI-Provenienz – Parken Amberg

Stand: 2026-12-02. **Arbeitsnachweis, kein vollständiger historischer Prompt-Export und keine Abgabe-Freigabe.**

## Modell und Rollen

- Hauptlauf: Hermes/Vesper, Laufzeitkennung `gpt-6.1-sol`, Provider `openai-codex`. Das ist eine interne Laufzeitkennung, keine unabhängig bestätigte öffentliche Modellbezeichnung. Vor der Abgabe mit der tatsächlichen Modellanzeige abgleichen.
- Delegierte Läufe: nach Werkzeugkonfiguration geerbtes Hauptmodell; ihre konkrete Modellkennung wurde im Ergebnis nicht separat ausgewiesen. Nicht als separat verifiziert ausgeben.
- Vesper erstellte Code, Tests, Konfiguration und Dokumentation. Artur prüft und muss eingesetzten Code verstehen und erklären können. Keine automatisch erteilte studentische Eigenleistungs- oder Verständnisbestätigung.

## Relevante Nutzerprompts (wörtlich)

### Erster Datenkern

- „Du machst den Code und ich reviewe. Willst du erstmal alle Folien vom Prof?“
- „okay? wie lgen wir los“
- „hast du nicht schon irgendwas dazu  getestet“
- „los gehts“
- „wie gehts weiter“
- „schick das auf das repo“
- „was genau soll ich reviewen und iwe“

Datenmodell, Parser und Tests wurden anschließend mit Artur besprochen. PR #1 wurde erst nach ausdrücklicher Freigabe gemergt.

### Vollständige App

- „weißt du was, bau das ganze ding und ich reviewe dann“

Dieser Auftrag ersetzte die kleinen Einzelabnahmen durch einen Gesamtbau auf `feat/full-parking-app`. Er genehmigt nicht automatisch den Merge dieses Feature-PRs.

## Delegierte Arbeitsaufträge – Inhaltsnachweis

Die folgenden Punkte sind **Zusammenfassungen, keine wörtlichen vollständigen Prompts**:

1. Domainservices: Berlin-Zeit/Tagesgültigkeit, begrenzter HTTPS-Abruf, Geo-/Näherungstracker mit Hysterese, konservative Sprachinterpretation und Test-first-Implementierung. Schreibbereich Services/Tests/Domain-Doku.
2. Metadatenrecherche: neun Parkanlagen mit überprüfbaren amtlichen Quellen für Koordinaten, Öffnungszeiten und Preise. Lücken nicht erfinden. Schreibbereich Seed/Quellendokumentation.
3. Unabhängiger Gesamtreview: tatsächlichen Quelltext auf Integrations-, Datenalter-, Persistenz- und Lifecyclefehler prüfen; keine Änderungen und keine Uploads. Ergebnis: drei reproduzierte Hook-Blocker.
4. Getrennter Korrekturlauf: ausschließlich diese drei Blocker test-first beheben; öffentliche Hook-Schnittstelle erhalten. Ergänzte 16 Regressionstests am tatsächlich transpilierten Hook mit gemockten nativen APIs.
5. Abschließende unabhängige Nachprüfung: Fixes und kleine Parser-/Karten-/Abhängigkeitsänderungen prüfen; tatsächliches Ergebnis separat in der Verifikationsdokumentation festhalten.

**Vor Abgabe offen:** Den relevanten Originaldialog und die exakten delegierten Implementierungs-/Reviewprompts einschließlich der tatsächlichen Modellangabe exportieren und als gesonderten Anhang prüfen. Diese Datei behauptet ausdrücklich nicht, die Anforderung „sämtliche Prompts“ bereits abschließend zu erfüllen. Keine Zugangsdaten, privaten Systemkonfigurationen oder fremden Kursuploads veröffentlichen.

## Umsetzung, Quellen und Nachweise

- Aufgabenstellung mit XML-Beispiel und zulässigem React Native / TypeScript als Projektgrundlage. Vorlesungs-PDFs und Bücher liegen ausschließlich außerhalb des öffentlichen Repositories.
- Nutzung von Bibliotheks-APIs statt Übernahme fremden Anwendungsquellcodes: fast-xml-parser, Expo/React Native, expo-sqlite, MapLibre, Location, Speech und Speech Recognition. Technische API-Prüfung anhand installierter Typen/Quellen und offizieller Dokumentation.
- Fachliche Quellen für Seed-Daten stehen einzeln in `docs/DATA-SOURCES.md`.
- XML-Struktur wird durch die Parserbibliothek gelesen, nicht durch Regex. Größe/DTD/ENTITY werden davor begrenzt. Zusätzlicher Livefeed-Befund: numerische Zeichenreferenzen müssen explizit decodiert werden; dafür beobachteter RED→GREEN-Regressionsnachweis.
- SQLite-, Darstellungs-, Refresh- und Domainlogik wurden vertikal mit beobachteten Verhaltensfehlern und anschließenden grünen Tests aufgebaut. Lifecyclefehler wurden im unabhängigen Review entdeckt, getrennt korrigiert und mit Regressionstests belegt.
- Der ältere Technik-Spike blieb unverändert. Aktuelle Release-/Emulatornachweise gelten für diese App, nicht pauschal für den Vorgänger und nicht für ein physisches Telefon.
- Eine statische Abhängigkeitsmeldung wurde durch einen eng auf Expo-Fingerprint begrenzten, exakt gepinnten minimatch-Override behoben; Fingerprint-Funktion und npm-Audit danach tatsächlich geprüft.

## Grenzen

Noch kein bestätigter Live-Mikrofon-/hörbarer-TTS-Nachweis auf einem physischen Android-Gerät. Bedienung während der Fahrt nicht vorgesehen. Dokumentation und KI-Protokoll müssen vor einer endgültigen Studienabgabe von Artur überprüft und ergänzt werden.
