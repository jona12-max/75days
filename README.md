# 75 Tage
Android-App: 75-Tage-Challenge mit Wochenplan, Workout-Tracker, Laufprotokoll, Gewicht und Erinnerungen.

- `www/` Oberfläche: `data.js` Stammdaten, `engine.js` Logik ohne Oberfläche, `coach.js` Anleitungen, Tipps und Trainer-Hinweise, `app.js` Ansichten, `art.js` Zeichnungen
- `src/` Android-Hülle (Java): WebView, Dateiablage, Alarme und Benachrichtigungen
- `test/engine.test.js` Logiktests: `TZ=Europe/Berlin node --test test/engine.test.js`
- `native-test/` Test der Android-Hülle mit Robolectric 3.8 (JDK 8, SDK 27)
- `ui-test/` Abläufe in Chrome mit puppeteer-core
- `build.sh` baut und signiert die APK, Voraussetzungen stehen in der Datei

Für ein Update `versionCode` in `AndroidManifest.xml` erhöhen und mit demselben Schlüssel signieren (liegt absichtlich nicht im Repo), sonst lässt sich die App nicht über die alte installieren.
Der Zustand hat eine Versionsnummer (`v`, jetzt 2), `upgrade()` in `app.js` ergänzt neue Felder. Ein Foodtracker kann dort als neues Feld dazukommen.
