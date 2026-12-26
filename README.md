# 75 Tage
Android-App: 75-Tage-Challenge mit Wochenplan, Workout-Tracker, Laufprotokoll, Gewicht und Erinnerungen.

- `www/` Oberfläche: `data.js` Stammdaten, `engine.js` Logik ohne Oberfläche, `coach.js` Anleitungen, Tipps und Trainer-Hinweise, `app.js` Ansichten, `art.js` Zeichnungen
- `src/` Android-Hülle (Java): WebView, Dateiablage, Alarme und Benachrichtigungen
- `test/engine.test.js` Logiktests: `TZ=Europe/Berlin node --test test/engine.test.js`
- `native-test/` Test der Android-Hülle mit Robolectric 3.8 (JDK 8, SDK 27)
- `ui-test/` Abläufe in Chrome mit puppeteer-core
- `build.sh` baut und signiert die APK, Voraussetzungen stehen in der Datei

Für ein Update `versionCode` in `AndroidManifest.xml` erhöhen und mit demselben Schlüssel signieren (liegt absichtlich nicht im Repo), sonst lässt sich die App nicht über die alte installieren.
Neue Version ausliefern (die App lädt aus dem öffentlichen Repo `jona12-max/75days-updates`, ersatzweise aus dem Ordner `update/` in diesem Repo, dort liegen `version.json` und die APK):
1. `versionCode` und `versionName` erhöhen, Tests laufen lassen, `./build.sh`
2. `./release.sh <Zielordner> "Neuerung 1" "Neuerung 2"`, dann committen und pushen

`Updater.java` prüft Prüfsumme, Paketname und Version, Android prüft die Signatur. Die Einträge liegen im App-Speicher und bleiben bei einem Update liegen.

Der Zustand hat eine Versionsnummer (`v`, jetzt 2), `upgrade()` in `app.js` ergänzt neue Felder. Ein Foodtracker kann dort als neues Feld dazukommen.
