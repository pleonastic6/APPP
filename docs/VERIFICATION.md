# Verifikation – Gesamtapp 0.2.0

Prüftag: **02.12.2026**. Stand für Arturs Gesamt-Review, nicht automatisch studienfertig oder für einen Store freigegeben.

## Reproduzierbare lokale Prüfungen

- `npm test`: **49 Tests, 49 bestanden, 0 fehlgeschlagen**.
- `npm run typecheck`: Exit 0, strikte TypeScript-Prüfung.
- `npm audit --omit=dev`: **0 gemeldete Schwachstellen** am Prüftag. Kein Versprechen zukünftiger Schwachstellenfreiheit.
- Expo-Fingerprint nach dem gezielten minimatch-Override tatsächlich ausgeführt und mit Hash abgeschlossen.
- Android: `:app:assembleRelease`, beide ABIs `arm64-v8a,x86_64`, **BUILD SUCCESSFUL**. Java/Android-Werkzeuge und generierte Native-Projekte wurden real verwendet, nicht nur Konfigurationen geschrieben.
- APK mit eingebettetem `assets/index.android.bundle`, erfolgreiche ZIP-Integritätsprüfung, im Android-API-36-Emulator installiert und ohne Metro gestartet.
- Tatsächlich gepacktes Manifest geprüft: unnötige Storage-, Overlay- und Vibrationsrechte explizit blockiert. Letzte reduzierte APK erneut kalt gestartet und nativen Mikrofonstart bestätigt.

Node 22 meldet beim Testadapter für `node:sqlite` eine ExperimentalWarning. Die App verwendet stattdessen **expo-sqlite**. Native Abhängigkeiten erzeugen einzelne Deprecation-/Kotlin-Warnungen; der Build ist deshalb nicht als völlig warnungsfrei dokumentiert. Keine dafür erfundenen Projektfehler oder stillen Unterdrückungen.

## GitHub-Automation

Ein vorbereiteter automatischer Testworkflow wurde nicht veröffentlicht: Die bestehende GitHub-Autorisierung erlaubt keine Workflow-Änderungen. Dafür wurden keine neuen Rechte oder Zugangsdaten angefordert. Die Vorlage liegt außerhalb des veröffentlichten Repositories; die hier dokumentierten Test-/Buildnachweise sind lokal tatsächlich ausgeführt, nicht als bestandene GitHub-CI ausgegeben.

## Android-Bediennachweise

Die folgenden Flows wurden auf dem Feature-Stand über ADB und die tatsächliche native Accessibility-Oberfläche ausgeübt. Sie stammen aus aufeinanderfolgenden Release-Builds desselben Integrationslaufs; kein behaupteter kompletter Hardwaretest nach jeder einzelnen Text-/Parserkorrektur.

1. Eigenständiger Start, neun Anlagen, tatsächlicher aktueller Stadtfeed; beschriftete native Karte.
2. Details der Kurfürstengarage mit Preisen/Zeiten aus SQLite, nicht aus UI-Platzhalterwerten.
3. Favorit setzen; nach echtem Force-stop und Neustart weiter im Favoritenfilter vorhanden.
4. Sprachausgabe-Einstellung speichern; nach Prozessneustart weiterhin gesetzt, anschließend wieder ausgeschaltet.
5. Standortrecht verweigern: verständliche Rückmeldung. Nach Freigabe und erneuter Anforderung: GPS-Fix akzeptiert, Position/Genauigkeit angezeigt.
6. Emulator-GPS in den Näherungsbereich gesetzt: Text mit Belegungsstand und Tarif aus den echten Daten. Für einen isolierten Ersthinweis wurde der Tracker über die Einstellung zurückgesetzt; der Cooldown wurde nicht als fehlender Hinweis fehlinterpretiert.
7. „Nächstes“ ermittelt ein Parkhaus und kennzeichnet Entfernung ausdrücklich als Luftlinie.
8. Navigation zeigt vor Weitergabe von Standort/Ziel einen Bestätigungsdialog; Abbrechen hält die Übergabe zurück. **Keine erfolgreiche gefahrene Route behauptet.**
9. Verfügbarkeitsanfrage per Texteingabe ausgewertet; echte Quellzahlen und sichere unbekannte Zustände statt Demoantworten.
10. Emulator-Flugmodus plus manueller Abruf: Abruffehler und klarer **Tagescache**. Neustart im Offlinezustand erhält Daten/Favoriten/Einstellungen. Nach Wiederverbindung kommt der aktuelle Online-Stand zurück.
11. Livefeed-Zeichenreferenzen: nach Parserkorrektur lesbare deutsche Namen in der echten Antwort, kein `&#252;` mehr.
12. Letzte APK: „Aufnahme beenden“ sichtbar; Android AppOps meldet **RECORD_AUDIO running**. Damit ist der reale native Mikrofon-/Recognizerstart belegt, **nicht** das Erkennen einer gesprochenen Anfrage.

Die programmatisch protokollierten Smoke-Prüfungen teilen einige dieser Flows in mehrere Assertions; ihre Anzahl ist keine zusätzliche funktionale Anforderung.

## Unabhängiger Review und Regressionen

Der erste unabhängige Gesamtreview fand drei echte Hook-Blocker:

- verspätete/vertauschte TTS-Fortsetzungen nach Hintergrund, Cleanup oder Voice-off;
- Datenantworten mit veraltetem „Aktuell“-Text nach Mitternacht/Cache-Wechsel;
- doppelte native Starts während ausstehender Permission-/Stop-Promises.

Ein getrennter Korrekturlauf behob diese mit 16 zusätzlichen Tests am tatsächlich transpilierten Hook. Native APIs und React-Scheduling sind darin gemockt; das ersetzt keinen Gerätetest.

Der echte Androidlauf fand danach zusätzlich, dass ein erneuter Permission-Request bereits freigegebene Mikrofonrechte erneut über eine Activity behandeln und den korrekten Hintergrund-Abbruch auslösen kann. Diagnose: Permission war granted, die Startgeneration aber bereits invalidiert. Lösung: vorhandene Rechte zuerst ohne Dialog abfragen und nur fehlende Rechte anfordern. Eigener beobachteter RED→GREEN-Regressionsnachweis; danach tatsächlicher nativer Recorderstart bestätigt. Transiente Diagnoselogs wurden entfernt.

Außerdem: numerische XML-Zeichenreferenzen im echten Stadtfeed waren zunächst nicht decodiert. Eigener RED→GREEN-Test für dezimale/hexadezimale Zeichen und beibehaltenes DTD-Verbot. Die letzte APK enthält die Korrektur.

## Abschließende unabhängige Freigabe

Die fokussierte Nachprüfung der drei ursprünglichen Blocker und Parser-/Karten-/Abhängigkeitsdeltas erteilte eine Precommit-Freigabe ohne offene Sicherheits-/Logikbefunde (48-Test-Stand). Der danach im echten Androidlauf gefundene Permission-Preread-Fix wurde separat erneut unabhängig geprüft: ebenfalls freigegeben, 17/17 Hook-Lifecycle-Tests. Der Parent-Gesamtlauf umfasst nun 49/49 Tests. Das ist eine begrenzte Code-/Testfreigabe, keine Bestätigung von Arturs Verständnis oder vollständiger Hardware-QA.

## Artifact-Identität

- Datei: `Parken-Amberg-0.2.0-review.apk`
- Paket: `de.artur.parkamberg`, Version 0.2.0 / versionCode 2.
- Größe: **66 616 167 Bytes**.
- SHA-256: `a8e9d474343e71c16de1faf4675b21bb854c10558c097d4f6720dd2a14ee0745`.
- Lokale Review-/Debugsignatur aus dem Expo-Standardprojekt, **keine private Store-Produktionssignatur**. Keine Google-Maps-Schlüssel oder Nutzerzugangsdaten benötigt.

## Vor Abgabe bzw. auf Arturs Telefon offen

- Echte gesprochene deutsche Anfrage vom physischen Mikrofon bis zur fachlichen Antwort; aktuell nur nativer Aufnahmebeginn plus getestete Text-/Intentlogik belegt.
- Hörbare deutsche TTS inklusive Sprachpaket/Audioausgabe. Im headless Emulator ist kein Hörnachweis möglich.
- Navigation in der tatsächlich installierten externen Karten-App und Einfahrten vor Ort; Marker sind ausdrücklich keine verifizierten Einfahrten.
- Reale Fahrt/GPS-Abdeckung/Batterieverhalten auf Hardware. Die GPX-Nachweise des alten Spikes nicht automatisch als End-to-End-Nachweis dieser neuen App ausgeben.
- Arturs Codeverständnis/-freigabe sowie finale Studien-Dokumentation und vollständiger Promptanhang. `AI-PROVENANCE.md` nennt die verbleibende Exportlücke ausdrücklich.
- Unbekannte Betreiberangaben bleiben unbekannt; Beschilderung hat Vorrang.

Screenshots sind reale Emulatoraufnahmen, keine Mockups. Die Onlinezählwerte darauf sind Momentaufnahmen und nicht als heutige Stellplatzzusage wiederzuverwenden.
