# Datengrundlage: Parken in Amberg

## Umfang und Trennung der Daten

`src/data/parkingMetadata.json` enthält genau die neun IDs und Namen aus dem städtischen XML. Die Angaben sind als SQLite-Startdaten gedacht, nicht als Ersatz für den Liveabruf. Belegung, freie Plätze, Gesamtkapazität, Status und Schließungszustand gehören ausschließlich zum Livefeed.[12]

Alle Datensätze verwenden exakt den Vertrag `id`, `name`, `address`, `coordinate`, `openingHours`, `priceText`, `sourceUrl`, `coordinateSourceUrl`, `checkedAt`. Koordinaten sind WGS84 in der Reihenfolge **[Längengrad, Breitengrad]**. `checkedAt` ist der tatsächliche Quellenprüfzeitpunkt in UTC (2026-12-02T10:33:26Z), kein zugesichertes Tarif-Gültigkeitsdatum.

## Abrufprotokoll

Die Stadtseite wurde live erneut abgerufen und war mit der bereitgestellten HTML-Datei identisch. PDFs und GeoJSON wurden unmittelbar von den unten verlinkten Servern geladen; keine Suchmaschinen-Snippets als alleiniger Nachweis für Tarife oder Koordinaten verwendet.

| Quelle | Abruf am 02.12.2026 (UTC) | Einordnung |
| --- | --- | --- |
| [1] Stadt: Kfz-Parken | 10:33:26 | Öffnungszeiten, Tarife und Zufahrtsstraßen |
| [2] Stadt: Parkpreise-Übersicht | 10:32:42 | PDF, ausdrücklich Stand 04-2026; enthält Kino und E-Kennzeichen-Fußnoten |
| [3] Stadtwerke: Ziegeltor | 10:31:48 | Anlagenadresse, Bewirtschaftung, optionales Mehrfachticket |
| [4] Stadtwerke: Kurfürstenbad | 10:31:49 | Anlagenadresse und Bewirtschaftung |
| [5] Stadtwerke/Mobility Hub: Preisliste | 10:32:41 | Von beiden Stadtwerke-Anlagenseiten verlinktes Betreiber-PDF |
| [6] ACC: Anreise | 10:33:04 | Zuordnung der Parkanlagen und Link zum Lage-/Tarifplan |
| [7] ACC: Lage-/Tarifplan | 10:33:26 | Dateiname 2025; weiterhin aktuell verlinkt; kein zugesichertes Gültigkeitsdatum |
| [8] Stadt: Parkgebührenordnung | 10:33:23 | Abgerufene Fassung nennt Änderung im Amtsblatt vom 17.04.2025 |
| [9] GeoJSON der auf der Stadtseite eingebetteten Karte | 10:33:03 | Offizielle Veröffentlichungskette; alle neun Marker |
| [10] GeoJSON der auf parken.amberg.de eingebetteten Karte | 10:33:03 | Gegenprüfung aller neun Marker |
| [11] JavaScript der Stadtseite | 10:33:26 | Technische Zuordnung der Trendcodes, keine fachliche Definition |
| [12] Bereitgestellter Live-XML-Abruf | 10:29:29 | XML-Zeitstempel 02.12.2026 11:28:00; Rohzeit ohne Zeitzonenkennung |
| [13] Stadtmarketing: Parken | 10:34:48 | Ergänzende Plausibilitätskontrolle; nicht maßgeblich für Metadaten |

## Koordinaten: Herkunft und Genauigkeit

Die Stadtseite [1] bindet die uMap-Karte `stadt-amberg_365157` ein. Deren öffentliches `map-settings`-Objekt verweist auf Layer `13795b7e-493a-404a-8f2f-2061c08bb72b`; der GeoJSON-Endpunkt [9] liefert 18 Features: zwei Kopien jedes der neun Marker. Vor Verwendung wurden diese anhand von Markernummer und identischen Koordinaten dedupliziert. Die auf `parken.amberg.de` eingebettete Karte `pls-amberg_104401`, Layer `89f4b4df-2e43-4d99-b507-f5cce9a5b07b`, enthält dieselben neun Koordinaten jeweils einmal.[9][10]

**Es sind unverändert übernommene amtlich eingebettete Kartenmarker.** Keine Quelle bezeichnet sie ausdrücklich als vermessene Einfahrtspunkte oder Flächenzentroide. Deshalb weder als exakte Zufahrt noch als berechneten Mittelpunkt ausgeben. Es wurde kein Zentroid berechnet und keine Adresse geokodiert; ein Routenlink auf den Marker garantiert keine geeignete Kfz-Einfahrt. Besonders die Marker 1 und 7 liegen eng beieinander, bleiben aber gemäß der offiziellen Nummernzuordnung getrennt.[9][10]

Die Kartendaten heißen für ID 1 **„Kurfürstenbad (Garage)“** und für ID 5 **„Kurfürstenbad (Parkdeck)“**. Die Zuordnung zum anders benannten XML-Eintrag **„Kurfürstengarage“** erfolgt über das offizielle Marker-Icon mit Nummer 1, nicht durch unscharfe Namenssuche.[9][10][12]

Die Stadt ist Quelle der hier übernommenen Marker; uMap/OpenStreetMap ist die Veröffentlichungsplattform und Kartenbasis, kein separat verwendeter sekundärer POI-Datensatz. Für OSM-Kartenhintergründe muss die App weiterhin die Attribution **© OpenStreetMap-Mitwirkende** mit dem Lizenzhinweis auf `https://www.openstreetmap.org/copyright` anzeigen. Die uMap-Einstellungen nennen ODbL für die OSM-Basiskarte, aber kein gesondertes Lizenzversprechen für die Marker. Die öffentliche Abrufbarkeit der städtischen Daten ist daher nicht als pauschale Lizenzfreigabe zu verstehen.

## Nachweis je Anlage

Alle folgenden Koordinaten wurden zum in der Abrufliste genannten Zeitpunkt aus [9] übernommen und mit [10] verglichen. Alle Preise sind zusammengefasste **Regeltarife**, keine Preisgarantie.

| ID / XML-Name | Adresse, Öffnung und Tarif: Nachweis | Übernommener Marker [Länge, Breite] | Besonderheiten |
| --- | --- | --- | --- |
| 1 Kurfürstengarage | Schießstätteweg 8 aus Stadtwerke [4]; tägliche Öffnung 0–24 Uhr aus Stadt [1]. Tag 8–19 Uhr: 1,50 € erste, 1 € weitere Stunde, max. 7,50 €; Nacht 19–8 Uhr: 1 €, dann 0,50 €, max. 2 €; 24 h max. 7,50 € aus [1][5][7]. | [11.860578, 49.441434] [9][10] | Nummer 1 ist die Garage, nicht das separate Parkdeck; ACC nennt 179 Garagenplätze, XML eine andere Live-Gesamtkapazität. Keine statische Kapazität seeded.[7][12] |
| 2 Theatergarage | Zufahrt Mühlgasse, täglich 0–24 Uhr und Tarifstaffel aus [1], bestätigt durch [2]. Erste Stunde 1,50 €, weitere Stunden 1 €; Stadttext nennt ausdrücklich 7–25 Stunden 7,50 €, weitere Tage 7,50 €. Nacht 23–7 Uhr 0,50 €/h. | [11.854892, 49.446399] [9][10] | „7–25 Stunden“ wörtlich als Tarifintervall übernommen; nicht stillschweigend zu 24 h korrigiert.[1] |
| 3 Kräuterwiese | Sulzbacher Straße 2, täglich 0–24 Uhr; gebührenpflichtig werktags 8–18 Uhr aus [1]. 0,70 €/h, 1,40 €/5 h; [2] präzisiert 3 €/10 h, wo [1] „ganzer Tag“ schreibt. | [11.852521, 49.449222] [9][10] | Stadt trennt altstadtnahe Außenplätze (max. 5 h) und hinteres Parkdeck; Monats-/Jahreskarten 20/160 € nur für die berechtigten Bereiche. E-Befreiung widersprüchlich, siehe unten.[1][2][8] |
| 4 Am Ziegeltor | Pfalzgrafenring 3 aus [3]; täglich 0–24 Uhr aus [1]; regulärer Tages-/Nachttarif und 24-h-Deckel wie bei ID 1 aus [1][5]. | [11.856846, 49.448654] [9][10] | [3] bietet separat ein online zu buchendes Mehrfachticket mit bis zu 12 h/Tag für 2 € an. Das ist kein allgemeiner Kurzparkerpreis; Konditionen und Buchung vor Nutzung prüfen. |
| 5 Kurfürstenbad | Anlagenadresse Schießstätteweg 8 aus [4]. Stadt [1] veröffentlicht 0–24 Uhr für die Anlage; separate Öffnungszeiten des Parkdecks sind nicht belegt. ACC-PDF [7] stellt 179 Garagen- und 40 Außenplätze unter denselben Tarif, bestätigt durch „Parkgarage / Parkplatz“ in [2]. | [11.85869, 49.442145] [9][10] | Die Adresse ist ausdrücklich die Anlagenadresse, kein Nachweis einer separaten Parkdeck-Einfahrt. Die 41 Plätze im XML werden nicht mit den 40 Außenplätzen des Plans gleichgesetzt.[7][12] |
| 6 Kino | Lage im Cineplex-Innenhof an Regensburger Straße/Kaiser-Ludwig-Ring aus § 1 der Verordnung [8]. Preis 0,70 €/1 h bzw. 1,40 €/max. 5 h und E-Befreiung bis 3 h mit Parkscheibe aus [2]. | [11.864709, 49.444705] [9][10] | Öffnungs- und Gebührenpflichtzeiten nicht verifiziert. Nicht aus Kino-Spielzeiten, anderen Parkplätzen oder Ladepunktzeiten abgeleitet. |
| 7 ACC | Öffentliches Parken am Schießstätteweg: Lagezuordnung durch [6][7]; täglich 0–24 Uhr aus [1]. [7] trennt erste Parkharfe (5 h max.) und zweite/dritte (10 h für 3 €), alle jeweils 0,70 €/1 h bzw. 1,40 €/5 h. | [11.860551, 49.441172] [9][10] | Mo–Sa 8–18 Uhr gebührenpflichtig; sonntags sowie außerhalb dieses Fensters frei. Ab vierter Parkbucht immer frei; E-Ladeplätze im Plan höchstens 2 h. Nicht mit ACC-Mitarbeiterparkplatz verwechseln.[7] |
| 8 Altstadtgarage | Zufahrt Kaiser-Ludwig-Ring, täglich 0–24 Uhr und Staffel wie Theatergarage aus [1]; [2] nennt sie zusätzlich „am Bahnhof“. | [11.860935, 49.447865] [9][10] | Kein separater DB-Bahnhofsparkplatz. Auch hier 7–25 Stunden für 7,50 € aus Stadttext und Nachtfenster 23–7 Uhr beibehalten.[1][2] |
| 9 Marienstraße | Einfahrten Emailfabrikstraße und Regensburger Straße, täglich 0–24 Uhr, 1,50 €/h, max. 10 €/Tag aus [1], bestätigt durch [2]. | [11.866554, 49.444838] [9][10] | [1] nennt GOLDBECK Parking Services als Betreiber. Nicht den kommunalen Außenflächentarif der Parkgebührenordnung pauschal auf dieses Parkhaus anwenden. |

## Vorbehalte, Sonderzeiten und offene Angaben

- **Kino:** Stadtseite, städtische Tarifübersicht, Parkgebührenordnung und Stadtmarketing liefern einen Tarif, aber keine belastbaren öffentlichen Öffnungs- oder Gebührenpflichtzeiten für genau diesen Parkplatz. Eine ergänzende Betreiberabfrage der Cineplex-Infoseite scheiterte mit HTTP 403; auch der reale Browser zeigte eine Roboterprüfung. Deshalb steht `openingHours` ausdrücklich auf „Unbekannt“ und das Gebührenfenster bleibt unbestimmt. Die regulären Kinokassenzeiten sind kein Parkplatznachweis. Tarif und räumliche Abgrenzung sind hingegen nachgewiesen.[2][8] Auch die ergänzende Stadtmarketing-Seite nennt keine Parkplatz-Öffnungszeiten.[13]
- **Kurfürstenbad/Parkdeck:** Gemeinsam veröffentlichte Anlagenzeiten sind belegt, eigenständige Parkdeck-Öffnungszeiten und dessen separate Einfahrt nicht. Diese Grenze wird im Datensatz selbst kenntlich gemacht; keine erfundene Zufahrtsstraße.[1][4][7]
- **Kräuterwiese/E-Kennzeichen:** Stadtseite und Übersicht nennen kostenfreies Parken für E-Kennzeichen; die veröffentlichte Parkgebührenordnung begrenzt die Befreiung allgemein auf die ersten drei Stunden mit Parkscheibe. Ohne eindeutige bereichsspezifische Auflösung wird keine unbegrenzte Befreiung versprochen. Die Beschilderung entscheidet insbesondere über konkreten Bereich und gebührenpflichtigen Zeitraum (§ 3).[1][2][8]
- **ACC-freie Fenster sind nicht Öffnungszeiten:** Das ausdrücklich kostenlose Nacht-/Sonntagsfenster bzw. die immer freien hinteren Buchten verändern nicht die 24-h-Zugänglichkeit der gesamten Anlage. Ladesäulen und Mitarbeiterplätze haben abweichende Regeln. Die verfügbare Zahl im XML ersetzt keine Bereichsbeschilderung.[1][7][12]
- **Sonderveranstaltungen und Aktionen:** Es wird keine pauschale „an Veranstaltungstagen gratis“- oder Adventsregel behauptet. Solche Sonderregelungen wurden für die neun Datensätze nicht verifiziert und sind nicht Bestandteil der Regeltarife. Der ACC-Plan stellt Preise ausdrücklich unter Änderungsvorbehalt; aktuelle Beschilderung, Sperren und Veranstalterhinweise sind vor Ort zu beachten.[7][8]
- **Abweichende Kapazitäten:** Stadttext, Tarif-PDF und ACC-Plan nennen teilweise unterschiedliche Platzanzahlen.[1][2][7] Diese Zahlen wurden nicht zusammengeführt; nur die unveränderten XML-IDs und Namen werden als Schlüssel verwendet. Das XML kann zudem eine Belegung oberhalb der Gesamtkapazität liefern (beim geprüften Abruf ACC: 314 belegt, 271 gesamt, 0 frei). Das ist eine Quelldatenauffälligkeit, kein Beweis einer abweichenden statischen Geometrie.[12]

## Trendcodes: gesicherte und ungesicherte Bedeutung

Das von der Stadtseite ausgelieferte JavaScript `ParkleitSystem.prototype.getTrendHTML` ordnet **-1 → `declining`**, **1 → `rising`** und sonstige Werte einschließlich **0 → `neutral`** zu. Das belegt nur die technischen Darstellungszustände.[11]

Eine ausdrückliche fachliche Erklärung, ob damit die Zahl **belegter** oder **freier** Plätze steigt bzw. fällt, und ein zugrunde liegendes Messfenster wurden nicht gefunden. Diese Semantik bleibt **unbekannt**. Keine Aussage wie „1 = mehr freie Plätze“ aus dem Vorzeichen, einem einzelnen XML-Abruf oder der Pfeilrichtung ableiten. Die App sollte neutral den Rohwert bzw. einen nicht fachlich interpretierten Trend anzeigen.[11][12]

## Sources

[1] https://www.amberg.de/parken
[2] https://amberg.de/fileadmin/Mobilitaet/Parkpreise_Uebersicht.pdf
[3] https://www.stadtwerke-amberg.de/parkgarage-am-ziegeltor
[4] https://www.stadtwerke-amberg.de/parkgarage-am-kurfuerstenbad
[5] https://www.stadtwerke-amberg.de/files/cto_layout/content/parken/kurfuerstenbad/mobilityhub/Stadtwerke_Amberg_Preislisten_Mobility_Hub.pdf
[6] https://www.acc-amberg.de/anreise-1
[7] https://www.acc-amberg.de/fileadmin/Dateiverzeichnis/Downloads_Amberg_Infos/Anfahrtsplan_ACC_Parken_2025.pdf
[8] https://amberg.de/fileadmin/Stadtrecht/3303.pdf
[9] https://umap.openstreetmap.fr/de/datalayer/365157/13795b7e-493a-404a-8f2f-2061c08bb72b
[10] https://umap.openstreetmap.fr/de/datalayer/104401/89f4b4df-2e43-4d99-b507-f5cce9a5b07b
[11] https://amberg.de/typo3temp/assets/compressed/merged-93ed06d1517f14bf7ae200314a371d15-2c7e9b396ce3f416a4c6445dca215f8a.js?1796033872
[12] https://amberg.de/fileadmin/transfer/pls.xml
[13] https://www.stadtmarketing-amberg.de/service/parken
