# KI-Provenienz – Reviewblock 1

Datum: 2026-12-02. Modellkennung laut Hermes-Laufzeitkontext: `gpt-6.1-sol`, Provider `openai-codex`. Die Kennung ist keine unabhängig verifizierte öffentliche Modellbezeichnung. Bei Nutzung in der Abgabe entsprechend kennzeichnen und mit der tatsächlich gewählten Modellanzeige abgleichen.

## Relevante Nutzerprompts (wörtlich, aus dem Dialog)

- „Du machst den Code und ich reviewe. Willst du erstmal alle Folien vom Prof?“
- „okay? wie lgen wir los“
- „hast du nicht schon irgendwas dazu  getestet“
- „los gehts“
- „wie gehts weiter“

Diese Datei dokumentiert die nutzerseitigen Arbeitsaufträge für diesen Codeblock. Kein Anspruch auf einen vollständigen Export aller Modellaufrufe, System-/Entwicklerkontexte oder Tool-Prompts. Für die endgültige Abgabe zusätzlich den relevanten originalen Dialog bzw. genaue verwendete Implementierungsprompts verfügbar halten, wie es die Aufgabenstellung verlangt.

## Umsetzung / Quellen

- Vesper erstellte Datenmodell, Parser, Tests und README; Arturs fachliches Review steht noch aus.
- Grundlage: Aufgabenstellung_AppP_WS2026-27.pdf, insbesondere Implementierungsvorgaben und XML-Beispiel S. 4–6. Dauerhaft gesichert im Materialienordner.
- Kein übernommener fremder Parsercode: Nutzung der Bibliothek fast-xml-parser 5.12.1 über ihre öffentliche API. Installierte Paketdeklarationen sind die technische Referenz; Paketmetadaten über npm geprüft.
- Der bestehende Techniktest wurde nicht verändert. Neue Dateien liegen separat in parken-amberg.
- Test-first-Schritte wurden einzeln ausgeführt: erster Test fehlte zunächst das Modul; danach fehlende Zahlen, Kapazitätskonflikte, Eingangsgültigkeit und unbekannter Öffnungsstatus jeweils rot beobachtet und anschließend grün gemacht. Test des vollständigen Originalfixtures ergänzt die positive Integration.

## Reviewstatus

Nicht automatisch als vom Studenten verstanden oder freigegeben behandeln. Reviewfragen stehen in README.md. Testergebnisse stammen vom Buildhost, nicht vom Handy des Studenten.
