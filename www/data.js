'use strict';
/* Stammdaten: Übungen, Trainingspläne, Laufaufbau, Startwerte. */

const MUSCLES = { brust: 'Brust', ruecken: 'Rücken', schulter: 'Schultern', quads: 'Oberschenkel vorn', hams: 'Oberschenkel hinten', po: 'Gesäß', bizeps: 'Bizeps', trizeps: 'Trizeps', waden: 'Waden', bauch: 'Bauch' };

// [id, Name, Hauptmuskel, Mitarbeitende Muskeln, Art (kg | bw = Körpergewicht | sec = Sekunden), Gewichtsschritt]
const EXERCISES = [
  ['beinpresse', 'Beinpresse', 'quads', ['po'], 'kg', 5],
  ['kniebeuge', 'Kniebeuge Langhantel', 'quads', ['po'], 'kg', 2.5],
  ['goblet', 'Goblet-Kniebeuge', 'quads', ['po'], 'kg', 2],
  ['hackenschmidt', 'Hackenschmidt-Kniebeuge', 'quads', ['po'], 'kg', 5],
  ['beinstrecker', 'Beinstrecker', 'quads', [], 'kg', 2.5],
  ['splitsquat', 'Bulgarische Split-Kniebeuge', 'quads', ['po'], 'kg', 2],
  ['ausfallkh', 'Ausfallschritte Kurzhantel', 'quads', ['po'], 'kg', 2],
  ['rdl', 'Rumänisches Kreuzheben', 'hams', ['po', 'ruecken'], 'kg', 2.5],
  ['kreuzheben', 'Kreuzheben', 'hams', ['po', 'ruecken'], 'kg', 5],
  ['beinbeuger', 'Beinbeuger sitzend', 'hams', [], 'kg', 2.5],
  ['beinbeugerl', 'Beinbeuger liegend', 'hams', [], 'kg', 2.5],
  ['gluteus', 'Hüftstrecker am Gerät', 'po', ['hams'], 'kg', 5],
  ['abduktor', 'Abduktor am Gerät', 'po', [], 'kg', 5],
  ['ruderngeraet', 'Rudern am Gerät', 'ruecken', ['bizeps'], 'kg', 2.5],
  ['rueckenstrecker', 'Rückenstrecker am Gerät', 'ruecken', ['po'], 'kg', 2.5],
  ['seithebemasch', 'Seitheben am Gerät', 'schulter', [], 'kg', 2.5],
  ['bauchmaschine', 'Bauchmaschine', 'bauch', [], 'kg', 2.5],
  ['bizepsmasch', 'Bizeps am Gerät', 'bizeps', [], 'kg', 2.5],
  ['trizepsmasch', 'Trizeps am Gerät', 'trizeps', [], 'kg', 2.5],
  ['hipthrust', 'Hip Thrust', 'po', ['hams'], 'kg', 5],
  ['waden', 'Wadenheben', 'waden', [], 'kg', 5],
  ['bank', 'Bankdrücken Langhantel', 'brust', ['trizeps', 'schulter'], 'kg', 2.5],
  ['bankkh', 'Bankdrücken Kurzhantel', 'brust', ['trizeps', 'schulter'], 'kg', 2],
  ['schraeg', 'Schrägbankdrücken Kurzhantel', 'brust', ['trizeps', 'schulter'], 'kg', 2],
  ['brustpresse', 'Brustpresse Maschine', 'brust', ['trizeps', 'schulter'], 'kg', 2.5],
  ['butterfly', 'Butterfly', 'brust', [], 'kg', 2.5],
  ['dips', 'Dips', 'brust', ['trizeps', 'schulter'], 'bw', 2.5],
  ['latzug', 'Latzug', 'ruecken', ['bizeps'], 'kg', 2.5],
  ['klimmzug', 'Klimmzüge', 'ruecken', ['bizeps'], 'bw', 2.5],
  ['kabelrudern', 'Kabelrudern sitzend', 'ruecken', ['bizeps'], 'kg', 2.5],
  ['rudernbrust', 'Rudern brustgestützt', 'ruecken', ['bizeps'], 'kg', 2.5],
  ['rudernkh', 'Rudern einarmig Kurzhantel', 'ruecken', ['bizeps'], 'kg', 2],
  ['rudernlh', 'Rudern Langhantel', 'ruecken', ['bizeps'], 'kg', 2.5],
  ['schulterkh', 'Schulterdrücken Kurzhantel', 'schulter', ['trizeps'], 'kg', 2],
  ['schultermasch', 'Schulterdrücken Maschine', 'schulter', ['trizeps'], 'kg', 2.5],
  ['seitheben', 'Seitheben', 'schulter', [], 'kg', 1],
  ['seithebenkabel', 'Seitheben am Kabel', 'schulter', [], 'kg', 1],
  ['reversefly', 'Reverse Butterfly', 'schulter', ['ruecken'], 'kg', 2.5],
  ['facepull', 'Face Pulls', 'schulter', ['ruecken'], 'kg', 2.5],
  ['curls', 'Bizepscurls Kurzhantel', 'bizeps', [], 'kg', 1],
  ['curlskabel', 'Bizepscurls am Kabel', 'bizeps', [], 'kg', 2.5],
  ['hammer', 'Hammercurls', 'bizeps', [], 'kg', 1],
  ['trizepskabel', 'Trizepsdrücken am Kabel', 'trizeps', [], 'kg', 2.5],
  ['trizepsueber', 'Trizeps über Kopf am Kabel', 'trizeps', [], 'kg', 2.5],
  ['crunchkabel', 'Crunch am Kabel', 'bauch', [], 'kg', 2.5],
  ['beinheben', 'Beinheben', 'bauch', [], 'bw', 0],
  ['plank', 'Unterarmstütz', 'bauch', [], 'sec', 0],
  ['liegestuetz', 'Liegestütze', 'brust', ['trizeps', 'schulter'], 'bw', 0],
  ['kniebeugebw', 'Kniebeugen ohne Gewicht', 'quads', ['po'], 'bw', 0],
  ['rucksackrudern', 'Rudern mit vollem Rucksack', 'ruecken', ['bizeps'], 'bw', 0],
  ['ausfallbw', 'Ausfallschritte rückwärts', 'quads', ['po'], 'bw', 0],
  ['bruecke', 'Beckenheben einbeinig', 'po', ['hams'], 'bw', 0],
].map(([id, name, m, s, kind, inc]) => ({ id, name, m, s, kind, inc }));

// Ganzkörper im Wechsel, nur Geräte: Die Bewegung ist geführt, das passt für den Einstieg.
// Bei drei Einheiten pro Woche sind das rund 9 Sätze pro großer Muskelgruppe.
const ROUTINES = [
  { id: 'A', name: 'Geräte A', ex: [['beinpresse', 3, 8, 12], ['brustpresse', 3, 8, 12], ['ruderngeraet', 3, 8, 12], ['beinbeuger', 3, 10, 15], ['seithebemasch', 2, 10, 15], ['bauchmaschine', 2, 10, 15]] },
  { id: 'B', name: 'Geräte B', ex: [['beinstrecker', 3, 10, 15], ['latzug', 3, 8, 12], ['butterfly', 3, 10, 15], ['beinbeuger', 3, 10, 15], ['schultermasch', 3, 8, 12], ['rueckenstrecker', 2, 10, 15]] },
  { id: 'mini', name: 'Mini zu Hause', mini: true, ex: [['kniebeugebw', 2, 12, 25], ['liegestuetz', 2, 6, 20], ['rucksackrudern', 2, 10, 20], ['plank', 2, 20, 60]] },
].map(r => ({ ...r, ex: r.ex.map(([e, sets, lo, hi]) => ({ e, sets, lo, hi })) }));

// Lockerer Aufbau als Grundlage für den Halbmarathon.
const RUN_PLAN = [
  '20 Min.: 1 Min. laufen, 1 Min. gehen im Wechsel',
  '22 Min.: 2 Min. laufen, 1 Min. gehen',
  '24 Min.: 3 Min. laufen, 1 Min. gehen',
  '25 Min.: 5 Min. laufen, 1 Min. gehen',
  '25 Min.: 8 Min. laufen, 1 Min. gehen',
  '25 Min. locker am Stück, Gehpausen erlaubt',
  '28 Min. locker am Stück',
  '30 Min. locker am Stück',
  '32 Min. locker am Stück',
  '35 Min. locker am Stück',
  '40 Min. locker am Stück',
];

const TYPES = {
  kraft: { name: 'Krafttraining', short: 'Kraft', full: 'Komplette Einheit, 45 bis 60 Min.', mini: '10 Min. zu Hause' },
  kraftmini: { name: 'Mini-Kraft zu Hause', short: 'Mini-Kraft', full: '', mini: '10 Min. zu Hause' },
  lauf: { name: 'Laufen', short: 'Lauf', full: 'Lockerer Lauf laut Aufbauplan', mini: '10 Min. laufen oder zügig gehen' },
  spiel: { name: 'Tennis oder Spielsport', short: 'Tennis', full: 'Mindestens 45 Min. spielen', mini: '10 Min. Bewegung nach Wahl' },
  ruhe: { name: 'Ruhetag', short: 'Ruhe', full: '', mini: '' },
  walk: { name: 'Spaziergang', short: 'Gehen', full: '30 Min. zügig gehen', mini: '10 Min. gehen' },
};
// Dienste: R bis 13 oder 14 Uhr, D 8 bis 20:30 Uhr, N 25 Stunden von 8 Uhr bis 9 Uhr am Folgetag.
const SHIFTS = { '': 'Offen', R: 'Normal', D: 'Tagdienst', N: 'Nacht', F: 'Frei' };
const SHIFT_KEYS = ['R', 'D', 'N', 'F'];

const COLORS = { blau: ['Blau', '#1f5c86'], rot: ['Rot', '#a82a26'], gruen: ['Grün', '#2f6b4a'], orange: ['Orange', '#b4500f'], stahl: ['Stahl', '#56646b'], schwarz: ['Schwarz', '#2b2e2d'] };

const MILESTONES = [
  [7, 'Die erste Woche steht'],
  [25, 'Ein Drittel geschafft'],
  [38, 'Mehr als die Hälfte'],
  [66, 'Ab hier sitzt eine Gewohnheit bei vielen Menschen'],
  [75, 'Die Gaggia gehört dir'],
];

const SLEEP_CHECKS = ['Bettzeit so geplant, dass 7 Stunden Schlaf passen', 'Letztes Koffein mindestens 9 Stunden vor dem Bett', 'Letzte halbe Stunde ohne Handy'];
// Am 25-Stunden-Dienst und am Tag danach sind sieben Stunden am Stück nicht möglich, deshalb eigene Punkte.
const SLEEP_DUTY = ['In der Nacht davor früh ins Bett gegangen', 'Ruhige Phasen im Dienst zum Hinlegen genutzt', 'Nach Mitternacht kein Koffein mehr'];
const SLEEP_AFTER = ['Nicht übermüdet selbst Auto gefahren', 'Vormittags geschlafen, Wecker spätestens auf 13 Uhr', 'Abends zur normalen Zeit ins Bett'];
const FOOD_CHECKS = ['Eiweiß zu jeder Hauptmahlzeit', 'Gemüse oder Obst zu jeder Hauptmahlzeit', 'Nur Getränke ohne Kalorien'];

function defaultState() {
  return {
    v: 2, setup: false, start: '2027-01-01', jokers: 3, color: 'blau', why: '',
    habits: [
      { id: 'move', name: 'Bewegung', cue: '', full: '', mini: '', from: '2000-01-01' },
      { id: 'food', name: 'Ernährung', cue: 'Wenn ich mir Essen mache, dann zuerst Eiweiß und Gemüse.', full: 'Alle Punkte', mini: 'Mindestens ein Punkt', checks: [...FOOD_CHECKS], from: '2000-01-01' },
      { id: 'sleep', name: 'Schlaf', cue: 'Wenn die Abend-Erinnerung kommt, dann dimme ich das Licht und lege das Handy weg.', full: 'Alle Punkte', mini: 'Mindestens ein Punkt', checks: [...SLEEP_CHECKS], from: '2000-01-01' },
    ],
    days: {}, weeks: {},
    routines: JSON.parse(JSON.stringify(ROUTINES)), custom: [],
    workouts: [], draft: null, runs: [], weights: [], startKg: null, loseKg: 10, auto: [], flex: [], measures: [], sleeps: [], room: [], update: null, sleep: { wake: '06:30', hours: 7.5 },
    remind: { lead: 30, plan: true, planAt: '18:00', train: true, flex: true, bed: true, check: true, checkAt: '20:30', weigh: false, weighAt: '07:00' },
  };
}

const EVIDENCE = [
  ['Warum Ruhetage zählen', 'Für Muskelaufbau reichen mindestens zwei Einheiten pro Muskel und Woche, wenn der Umfang stimmt. Ein geplanter Ruhetag ist also kein Aussetzer, sondern Teil des Plans.', 'ACSM 2026', 'https://acsm.org/resistance-training-guidelines-update/'],
  ['Warum nur Geräte am Anfang', 'Beim Muskelaufbau fand eine Meta-Analyse keinen Unterschied zwischen Geräten und freien Gewichten. Geräte sind leichter zu lernen, freie Gewichte können später dazukommen.', 'Haugen et al. 2023', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10426227/'],
  ['Warum Krafttraining auch beweglich macht', 'Krafttraining verbesserte die Beweglichkeit etwa so gut wie Dehnen, bei Untrainierten besonders deutlich. Nutze deshalb an jedem Gerät den vollen Weg.', 'Alizadeh et al. 2023', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9935664'],
  ['Warum lange halten statt oft wippen', 'Der Nutzen beim Dehnen stieg bis etwa 10 Minuten pro Woche und Muskel. Wie stark es zieht, war egal. Wer wenig beweglich war, gewann am meisten.', 'Ingram et al. 2025', 'https://lida.sport-iat.de/ta/Record/4092909?lng=en'],
  ['Warum Koffein nur bis zum frühen Nachmittag', 'Koffein kostete im Mittel 45 Minuten Schlaf. Eine normale Tasse Kaffee sollte knapp 9 Stunden vor dem Bett die letzte sein.', 'Gardiner et al. 2023, Meta-Analyse', 'https://eprints.leedsbeckett.ac.uk/id/eprint/9625'],
  ['Warum nach dem Nachtdienst nicht selbst fahren', 'Nach Diensten über 24 Stunden hatten junge Ärztinnen und Ärzte mehr als doppelt so oft einen Autounfall auf dem Heimweg.', 'CDC/NIOSH, Studie mit 2.737 Personen', 'https://archive.cdc.gov/www_cdc_gov/niosh/updates/upd-01-13-05.html'],
  ['Warum nach dem Dienst nur kurz schlafen', 'Der britische Ärzteverband rät nach der letzten Nacht zu ein bis zwei Stunden Schlaf vor dem Mittag und dann zur gewohnten Bettzeit. Die Studienlage dazu ist dünn.', 'BMA-Leitfaden 2019', 'https://www.bma.org.uk/media/1073/bma_fatiguesl-sleep_deprivation_guidance_oct_2019.pdf'],
  ['Warum feste Schlafzeiten', 'Ein Expertengremium hält regelmäßige Zeiten für wichtig für Gesundheit und Leistung. Fehlt unter der Woche Schlaf, kann Nachholen am freien Tag helfen.', 'National Sleep Foundation 2023', 'https://www.neuroscience.ox.ac.uk/publications/1528898/modal'],
  ['Warum Schlaf beim Abnehmen hilft', 'Menschen mit Übergewicht schliefen in einer Studie gut eine Stunde länger und aßen dabei rund 270 kcal pro Tag weniger als die Vergleichsgruppe.', 'Tasali et al. 2022', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8822469'],
  ['Warum selbst kochen', 'Mit stark verarbeiteten Lebensmitteln aßen 20 Personen in einem kontrollierten Versuch etwa 500 kcal pro Tag mehr, obwohl sie frei wählen durften, wie viel sie essen.', 'NIH, Hall et al. 2019', 'https://www.nih.gov/news-events/news-releases/nih-study-finds-heavily-processed-foods-cause-overeating-weight-gain'],
  ['Warum im Nachtdienst nur wenig essen', 'Essen in der Nacht erhöhte den Blutzucker, Essen nur am Tag nicht. Die Studie war klein (19 Personen) und im Labor, ist also ein Hinweis, kein Beweis.', 'NIH, Chellappa et al. 2021', 'https://www.nih.gov/news-events/nih-research-matters/daytime-meals-may-reduce-health-risks-night-shift-work'],
  ['Warum 75 Tage ein guter Rahmen sind', 'Gesundheitsgewohnheiten brauchten in einer Übersichtsarbeit im Mittel (Median) 59 bis 66 Tage, einzelne Menschen 4 bis 335. Tag 75 ist also ein realistischer Zeitpunkt, aber kein Automatismus.', 'Singh et al. 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/'],
  ['Warum es Joker gibt', 'In einem Monat mit Schrittzielen erreichten Gruppen mit strengem Ziel und eingeplanter Reserve ihr Ziel deutlich öfter als Gruppen ohne Reserve. Nach einem verpassten Tag machten sie auch eher weiter.', 'Sharif und Shu, UCLA Anderson', 'https://anderson-review.ucla.edu/emergency-reserves/'],
  ['Warum ein Aussetzer kein Drama ist', 'In einer Studie mit 53 Programmen wirkte am besten eine kleine Belohnung fürs Zurückkommen nach einem verpassten Training: 27 Prozent mehr Besuche. Deshalb zählt der Tag danach hier besonders.', 'Milkman et al. 2021', 'https://penntoday.upenn.edu/news/wharton-study-best-ways-boost-workout-habits'],
  ['Warum rund 10 Sätze pro Muskel', 'Die Leitlinie von 2026 empfiehlt für Muskelaufbau etwa 10 Sätze pro Muskelgruppe und Woche, verteilt auf mindestens zwei Tage. Auch Übungen zu Hause bringen etwas.', 'ACSM 2026', 'https://acsm.org/resistance-training-guidelines-update/'],
  ['Warum nah ans Limit', 'Sätze wirken für Muskelaufbau eher besser, wenn du nah an die letzte mögliche Wiederholung gehst. Ziel hier: Es blieben noch 1 bis 3 übrig. Völliges Versagen ist nicht nötig.', 'Dosis-Wirkungs-Analyse zu Wiederholungen in Reserve', 'https://rke.abertay.ac.uk/en/publications/exploring-the-dose-response-relationship-between-estimated-resist/'],
  ['Warum 90 Sekunden Pause', 'Mehr als 60 Sekunden Pause sind für Muskelaufbau leicht im Vorteil. Über 90 Sekunden war kein klarer Zusatznutzen zu sehen.', 'Singer et al. 2024', 'https://www.frontiersin.org/articles/10.3389/fspor.2024.1429789/full'],
  ['Warum nicht schneller abnehmen', 'Ab etwa 500 kcal Defizit am Tag blieb der Zuwachs an Muskelmasse trotz Krafttraining aus. Deshalb rechnet die App mit etwa einem halben Kilo pro Woche.', 'Meta-Analyse, TU München', 'https://portal.fis.tum.de/en/publications/energy-deficiency-impairs-resistance-training-gains-in-lean-mass-/'],
  ['Warum viel Eiweiß', 'Mit Krafttraining war bei Erwachsenen unter 65 ab 1,6 g pro kg Körpergewicht und Tag ein Zuwachs an Muskelmasse messbar.', 'Nunes et al. 2022', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8978023'],
  ['Warum pflanzliches Eiweiß reicht', 'In einer kleinen Studie über zwölf Wochen bauten vegan und gemischt essende junge Männer gleich viel Muskeln und Kraft auf. Beide kamen auf 1,6 g Eiweiß pro kg, die vegane Gruppe mit Sojaeiweiß als Ergänzung.', 'Hevia-Larraín et al. 2021', 'https://link.springer.com/doi/10.1007/s40279-021-01434-9'],
  ['Warum Vitamin B12 als Präparat', 'Die DGE schreibt, dass Menschen mit veganer Ernährung B12 ergänzen müssen. Ein Mangel zeigt sich oft erst nach Jahren.', 'DGE-Position 2024', 'https://ernaehrungs-umschau.de/fileadmin/Ernaehrungs-Umschau/pdfs/pdf_2024/07_24/EU07_2024_M382_M386.pdf'],
  ['Warum regelmäßig wiegen', 'Tägliches oder wöchentliches Wiegen half in den meisten Studien beim Abnehmen, negative psychische Folgen fanden sich dort nicht. Achte auf den Trend, nicht auf den einzelnen Tag.', 'Übersichtsarbeit 2016', 'https://pubmed.ncbi.nlm.nih.gov/26896865/'],
];
if (typeof module !== 'undefined') module.exports = { FOOD_CHECKS, SLEEP_CHECKS, SLEEP_DUTY, SLEEP_AFTER, SHIFT_KEYS, MUSCLES, EXERCISES, ROUTINES, RUN_PLAN, TYPES, SHIFTS, COLORS, MILESTONES, defaultState, EVIDENCE };
