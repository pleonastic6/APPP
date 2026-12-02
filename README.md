# Parken Amberg

Android-App für die APPP-Projektarbeit (React Native / TypeScript, Expo SDK 58). Dieser Feature-Stand integriert den zuvor geprüften XML-Datenkern mit Karte, GPS, SQLite und Sprache. **Arbeitsstand für Arturs Gesamt-Review, noch keine automatisch freigegebene Abgabe.**

## Funktionen

- Neun Parkhäuser auf einer nativen MapLibre-Karte und als Liste; Auswahl öffnet Details.
- Echter HTTPS-XML-Abruf, explizite Fehleranzeige und Aktualisierung im Vordergrund alle 60 Sekunden; manuell jederzeit.
- SQLite speichert Parkdaten-Snapshot, statische Tarife/Öffnungszeiten, Favoriten und Einstellungen. Keine vorgetäuschten Live-Daten aus Fixtures.
- Zeitstempel in Europe/Berlin: bis fünf Minuten aktuell; ältere Werte desselben Tages nur als historischer Stand. Andere Tage, unklare DST-Zeiten und unplausible Zukunft werden nicht als gültige Verfügbarkeit verwendet.
- Standortberechtigung auf Anforderung, eigene Position auf der Karte, nächstgelegenes Parkhaus nach Luftlinie.
- Vordergrund-Näherungshinweis bei 180 m, Wiederfreigabe nach Verlassen von 300 m und mindestens zwei Minuten; Toast/Text plus optionale deutsche TTS. Keine Hintergrundortung.
- Sprachsuche für freie/geöffnete Parkhäuser, Favoriten und nächstes Parkhaus; ergänzende Texteingabe bei fehlendem Mikrofon-/Erkennungsdienst.
- Navigation über externen Google-Maps-Routenlink nach Bestätigung. Dabei werden Start und Ziel an Google übertragen. Kein Google-Maps-API-Key.

## Lokal starten und prüfen

Node >=22.18, Java 21, Android SDK/NDK wie vom Expo-Prebuild angefordert. Native Module benötigen einen eigenen Android-Build; **Expo Go genügt nicht**.

```sh
npm ci
npm test
npm run typecheck
npx expo prebuild --platform android --no-install
npm run android
```

Für einen eigenständig startbaren Review-Build mit eingebettetem JS unter Linux/macOS:

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export NODE_ENV=production
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64 --max-workers=3
```

Unter Windows die SDK-Pfade lokal setzen und `gradlew.bat` verwenden. Ergebnis: `android/app/build/outputs/apk/release/app-release.apk`. Das Expo-Standard-Signing des lokalen Review-Builds ist **keine Play-Store-Produktionssignatur**. Keine privaten Keystores oder Zugangsdaten committen.

Der Vorgänger-Spike bleibt außerhalb dieses Repositories unverändert. Generierte Native-Ordner, Abhängigkeiten, Build-Dateien und Kurs-PDFs gehören nicht ins Git. Das Lockfile gehört dagegen hinein.

## Architektur und Review-Einstieg

- `App.tsx`: vier Ansichten (Karte, Parkhäuser, Suche, Mehr), Details und expliziter Navigationsaufruf.
- `src/app/useParkingApp.ts`: native Lebenszyklen, Standort, TTS/STT, Einstellungen und Datenbindung.
- `src/app/refresh.ts`: Abruf-/Cache-Koordination, keine rückläufige Überschreibung, parallele Abrufe zusammenfassen.
- `src/parking/`: geprüfter XML-Parser und Datentypen.
- `src/services/`: HTTPS, Tagesgültigkeit, Geo-/Näherungslogik, Sprachinterpretation.
- `src/storage/repository.ts`: parametrisiertes SQLite-Repository; Metadaten-Seeding ist vom UI getrennt.
- `src/data/parkingMetadata.json`: quellenbelegte Erstbefüllung der Datenbank. Die Oberfläche liest Preise und Zeiten aus der DB, nicht aus fest eingebauten UI-Konstanten.
- `test/`: Parser-, Service-, Refresh-, Darstellungs- und echte SQLite-Tests; letzteres verwendet Node-SQLite (auf Node 22 noch ExperimentalWarning).
- `docs/DATA-SOURCES.md`: Einzelbelege für Koordinaten, Preise, Öffnungszeiten und deren Grenzen.
- `docs/DOMAIN.md`: Regeln zu Frische, Näherung und Sprachansagen.

## Wichtige Grenzen

Unbekannt bleibt unbekannt: `null` ist nicht `0`, widersprüchliche Zähler erhalten einen Datenhinweis. `Frei` wird nie aus anderen Zählern errechnet. Eine grüne aktuelle Anzeige garantiert keinen Stellplatz bei Ankunft.

Amtliche Marker sind nicht als exakte Einfahrten bestätigt. Kino-Parkplatzzeiten und eigenständige Parkdeck-Zeiten am Kurfürstenbad sind nicht ausreichend belegt und stehen entsprechend in der App. Die fachliche Bezugsgröße der Trendcodes ist unklar; daher keine Behauptung „mehr freie Plätze“.

Online-Karte ist nicht offline garantiert. Mikrofonerkennung und Routenführung hängen von Android-Diensten / externen Apps ab. Hörbare TTS und ein echtes Mikrofon müssen zusätzlich auf einem physischen Android-Gerät geprüft werden. Keine automatische Gleichsetzung von Unit-Tests, Emulatornachweis und Hardwaretest.

Test-/Buildnachweise und offene Punkte werden vor dem PR in `docs/VERIFICATION.md` ergänzt. Eigene KI-Provenienz: `AI-PROVENANCE.md`; vollständige historische Promptdokumentation bleibt vor Abgabe zu vervollständigen. Es werden keine Vorlesungs-PDFs/Bücher veröffentlicht.
