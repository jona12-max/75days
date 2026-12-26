'use strict';
/* Inhalte des Trainers: Anleitungen, Beweglichkeit, Tipps und die Auswahl des Hinweises auf der Startseite. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./engine.js'));

// Einstellung des Geräts, dann die Bewegung. Bewusst kurz, für jemanden, der zum ersten Mal davor steht.
const HOWTO = {
  beinpresse: 'Rücken und Gesäß liegen ganz an, Füße hüftbreit auf der Platte. Senk langsam ab, bis die Knie gut gebeugt sind und das Gesäß noch aufliegt. Drück hoch, ohne die Knie durchzudrücken.',
  beinstrecker: 'Stell die Lehne so ein, dass die Knie auf Höhe der Drehachse sind. Das Polster liegt knapp über dem Fuß. Streck die Beine, halt kurz und lass langsam ab.',
  beinbeuger: 'Knie auf Höhe der Drehachse, Oberschenkelpolster fest. Zieh die Fersen nach unten und hinten und lass das Gewicht langsam wieder hoch.',
  beinbeugerl: 'Leg dich so hin, dass die Knie knapp über die Kante ragen. Zieh die Fersen Richtung Gesäß, die Hüfte bleibt unten. Langsam zurück.',
  brustpresse: 'Stell den Sitz so ein, dass die Griffe auf mittlerer Brusthöhe sind. Schultern nach hinten und unten. Drück nach vorn, dann langsam zurück, bis du eine Dehnung in der Brust spürst.',
  butterfly: 'Griffe auf Brusthöhe, Ellbogen leicht gebeugt. Führ die Arme vor der Brust zusammen und lass sie langsam weit nach außen gehen.',
  ruderngeraet: 'Brust ans Polster, Griffe auf Höhe des Bauchs. Zieh die Ellbogen nah am Körper nach hinten und die Schulterblätter zusammen. Langsam nach vorn strecken lassen.',
  kabelrudern: 'Aufrecht sitzen, Knie leicht gebeugt. Zieh den Griff zum Bauch, ohne mit dem Oberkörper Schwung zu holen.',
  latzug: 'Oberschenkel unter das Polster, Stange etwas weiter als schulterbreit greifen. Zieh sie zur oberen Brust und lass sie langsam hoch, bis die Arme fast gestreckt sind.',
  schultermasch: 'Griffe starten etwa auf Schulterhöhe, Rücken an der Lehne. Drück nach oben und lass langsam ab. Zieh die Schultern nicht zu den Ohren.',
  seithebemasch: 'Schultergelenk auf Höhe der Drehachse, Arme an den Polstern. Heb seitlich bis auf Schulterhöhe und lass langsam ab.',
  reversefly: 'Brust ans Polster, Griffe auf Schulterhöhe. Führ die Arme in weitem Bogen nach hinten, langsam zurück.',
  bauchmaschine: 'Polster an die Brust, Füße fest. Roll den Oberkörper ein, als wolltest du die Rippen zur Hüfte ziehen. Langsam zurück.',
  rueckenstrecker: 'Becken fest ans Polster. Streck den Oberkörper, bis er gerade ist, nicht weiter. Langsam zurück.',
  kniebeugebw: 'Füße schulterbreit, Po nach hinten, so tief wie es bequem geht. Stell dich vor einen Stuhl, wenn du unsicher bist.',
  liegestuetz: 'Zu schwer? Stütz die Hände auf den Tisch oder die Sofakante. Der Körper bleibt eine gerade Linie.',
  rucksackrudern: 'Oberkörper vorbeugen, Rücken gerade, eine Hand am Stuhl. Zieh den Rucksack zur Hüfte. Die Zahl gilt pro Seite.',
  plank: 'Auf Unterarme und Füße stützen, Bauch und Po anspannen. Hör auf, sobald die Hüfte durchhängt.',
};
const videoLink = name => `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' richtige Ausführung')}`;

const GEAR_IDS = ['beinpresse', 'hackenschmidt', 'beinstrecker', 'beinbeuger', 'beinbeugerl', 'gluteus', 'abduktor', 'waden', 'brustpresse', 'butterfly', 'latzug', 'kabelrudern', 'ruderngeraet', 'schultermasch', 'seithebemasch', 'seithebenkabel', 'reversefly', 'facepull', 'curlskabel', 'bizepsmasch', 'trizepskabel', 'trizepsueber', 'trizepsmasch', 'crunchkabel', 'bauchmaschine', 'rueckenstrecker'];
const gearOf = e => GEAR_IDS.includes(e.id) ? 'Gerät' : e.kind !== 'kg' ? 'Ohne Gerät' : e.id[0] === 'c' && /\d/.test(e.id) ? 'Eigene Übung' : 'Freie Gewichte';

// sec = Haltezeit, sides = pro Seite, sets = Durchgänge
const FLEX = [
  { id: 'unten', name: 'Hüfte und Beine', ex: [
    { name: 'Hüftbeuger im Halbkniestand', sec: 60, sides: true, sets: 2, how: 'Ein Knie auf ein Kissen, der andere Fuß vorn. Spann das Gesäß an und schieb die Hüfte nach vorn, bis es vorn in der Leiste zieht.' },
    { name: 'Beinrückseite mit Handtuch', sec: 60, sides: true, sets: 2, how: 'Leg dich auf den Rücken, Handtuch um einen Fuß. Zieh das Bein so gestreckt wie möglich hoch. Das andere bleibt am Boden.' },
    { name: 'Wade an der Wand', sec: 45, sides: true, sets: 1, how: 'Hände an die Wand, ein Bein gestreckt nach hinten. Die Ferse bleibt am Boden, Hüfte nach vorn.' },
  ] },
  { id: 'oben', name: 'Brust, Schultern und Rücken', ex: [
    { name: 'Brust im Türrahmen', sec: 60, sides: false, sets: 2, how: 'Unterarme links und rechts an den Rahmen, Ellbogen auf Schulterhöhe. Mach einen kleinen Schritt nach vorn, bis es in der Brust zieht.' },
    { name: 'Seitlicher Rücken am Tisch', sec: 60, sides: false, sets: 2, how: 'Hände auf die Tischkante, geh zurück und lass den Oberkörper zwischen die Arme sinken. Der Rücken wird lang.' },
    { name: 'Drehung der Brustwirbelsäule', sec: 45, sides: true, sets: 2, how: 'Seitlage, Knie angewinkelt übereinander. Öffne den oberen Arm nach hinten und schau der Hand nach. Atme ruhig weiter.' },
  ] },
];
const FLEX_GAP = 6;
const flexSteps = r => r.ex.flatMap(x => Array.from({ length: x.sets }, () => (x.sides ? ['Rechts', 'Links'] : ['']).map(side => ({ ...x, side }))).flat());
const flexMinutes = r => Math.round(flexSteps(r).reduce((s, x) => s + x.sec + FLEX_GAP, 0) / 60);
/** Zwei von drei Einheiten für Hüfte und Beine, eine für oben. */
const nextFlex = S => FLEX[S.flex.length % 3 === 1 ? 1 : 0];
const FLEX_GOAL = 3;

const TIPS = [
  ['Genug pflanzliches Eiweiß', ['Bau jede Hauptmahlzeit um eine Quelle: Tofu, Tempeh, Sojagranulat, Seitan, Linsen, Bohnen oder Kichererbsen.', 'Soja liefert am meisten pro Bissen. Wechsel über den Tag mit Hülsenfrüchten und Vollkorn ab.', 'Fehlt am Abend noch etwas, hilft ein Shake aus Soja- oder Erbseneiweiß. Eine Portion bringt etwa 20 bis 25 g.']],
  ['B12 und andere Nährstoffe', ['Nimm Vitamin B12 regelmäßig als Präparat. Die Deutsche Gesellschaft für Ernährung (DGE) empfiehlt das allen, die vegan essen.', 'Jodsalz allein reicht laut DGE nicht. Besprich ein Jodpräparat mit deinem Arzt oder deiner Ärztin und lass dabei auch B12 und Eisen prüfen.', 'Kauf Sojadrink und Sojajoghurt mit zugesetztem Calcium. Omega-3 gibt es als Öl aus Mikroalgen.']],
  ['Heißhunger', ['Wenn der Hunger kommt, dann trink erst ein großes Glas Wasser und warte zehn Minuten.', 'Danach etwas mit Eiweiß: Edamame, Räuchertofu oder Sojajoghurt mit Nüssen. Das hält länger satt als Süßes.', 'Abends oft Heißhunger? Dann war das Mittagessen meist zu klein. Mehr Eiweiß am Tag hilft.']],
  ['Nachtdienst', ['Pack für 25 Stunden: zwei richtige Mahlzeiten und zwei Snacks mit Eiweiß. Automat und Lieferdienst gewinnen nur, wenn nichts anderes da ist.', 'Iss mittags und am frühen Abend richtig. Zwischen Mitternacht und 6 Uhr nur etwas Kleines, wenn du Hunger hast.', 'Am Morgen danach: kleines Frühstück, dann schlafen. Nicht hungrig einkaufen.', 'Mehr Hunger am Tag danach ist normal. Leg dir das Essen dafür schon vorher bereit.']],
  ['Kantine und unterwegs', ['Such zuerst das Eiweiß aus, dann Gemüse oder Salat, zuletzt die Beilage.', 'Beim Bäcker: Vollkornbrötchen mit Hummus statt süßes Gebäck. Ein Stück Räuchertofu von zu Hause macht daraus eine Mahlzeit.', 'Soßen und Dressing extra geben lassen.']],
  ['Essen gehen, Feiern, Alkohol', ['Ein Essen macht keine Woche kaputt. Genieß es und mach bei der nächsten Mahlzeit normal weiter.', 'Entscheide vorher, wie viel du trinkst. Jedes zweite Glas Wasser.', 'Geh nicht ausgehungert hin. Ein Sojajoghurt vorher reicht.']],
  ['Keine Zeit zum Kochen', ['Koch immer die doppelte Menge und frier die Hälfte ein.', 'Notvorrat: Tiefkühlgemüse, Räuchertofu, rote Linsen, Bohnen und Kichererbsen aus der Dose. Daraus wird in zehn Minuten ein Essen.', 'Plan am Sonntag nur zwei Gerichte. Mehr brauchst du nicht.']],
  ['Das Gewicht steht', ['Schau auf den 7-Tage-Schnitt. Salz, Schlafmangel und neues Training halten Wasser, das verschwindet wieder.', 'Steht er zwei Wochen, ändere genau eine Sache: Beilage halbieren, Snacks streichen oder täglich 20 Minuten mehr gehen.', 'Wird der Bauchumfang kleiner, läuft es trotzdem.']],
  ['Nach einem Ausrutscher', ['Die nächste Mahlzeit zählt, nicht der nächste Montag.', 'Nichts auslassen, um es auszugleichen. Das führt meist zum nächsten Heißhunger.', 'Frag dich kurz: Was war der Auslöser? Schreib einen Wenn-dann-Satz dafür auf.']],
];
// Eiweißwerte sind gerundete Schätzungen aus üblichen Nährwertangaben.
const MEALS = [
  ['Overnight Oats', '60 g Haferflocken, 300 ml Sojadrink, 30 g veganes Eiweißpulver, Beeren. Abends anrühren.', 40],
  ['Rührtofu', '200 g Tofu, Tomaten, Spinat, 2 Scheiben Vollkornbrot', 35],
  ['Tofu vom Blech', '200 g Tofu, 100 g Kichererbsen, Paprika, Zucchini, Kartoffeln. Gleich doppelt machen.', 38],
  ['Linsen-Bolognese', '100 g rote Linsen, Tomaten, Möhren, etwas Vollkornnudeln. Lässt sich einfrieren.', 32],
  ['Chili sin Carne', '50 g Sojagranulat, Kidneybohnen, Paprika, Mais. Lässt sich einfrieren.', 35],
  ['Tempeh mit Brokkoli', '150 g Tempeh, viel Brokkoli, Kartoffeln', 36],
  ['Tofu-Pfanne', '200 g Tofu, Tiefkühlgemüse, etwas Reis', 33],
  ['Linsen-Bohnen-Salat', '1 Dose Linsen, halbe Dose weiße Bohnen, Gurke, Zwiebel, 30 g Kürbiskerne. Ohne Kochen.', 35],
  ['Box für den Nachtdienst', '150 g Edamame, 1 Vollkornbrot mit Hummus, Gemüsesticks, 1 Apfel', 25],
];
const DAILY = [
  'Leg die Sporttasche heute Abend an die Tür. Was bereitliegt, passiert eher.',
  'Iss beim ersten Bissen das Eiweiß und das Gemüse. Die Beilage kommt danach.',
  'Hast du keine Lust, mach nur die ersten fünf Minuten. Aufhören darfst du dann immer noch.',
  'Schreib einem Freund, was du diese Woche vorhast. Oder verabrede dich gleich zum Tennis.',
  'Senk die Gewichte langsam ab, etwa zwei Sekunden. So trainierst du sauber und wirst nebenbei beweglicher.',
  'Koch heute die doppelte Menge. Dein müdes Ich von morgen freut sich.',
  'Stell dir einen Wecker fürs Schlafengehen, nicht nur fürs Aufstehen.',
  'Geh eine Haltestelle zu Fuß oder telefonier im Gehen. Das zählt nicht für die Serie, aber für die Waage.',
  'Kauf nur satt ein und mit Liste. Was nicht zu Hause ist, isst du nachts nicht.',
  'Der Tag muss nicht perfekt sein. Mini an einem müden Tag ist mehr wert als ein perfekter Montag.',
  'Trink zu jeder Mahlzeit ein großes Glas Wasser.',
  'Häng die Gaggia als Bild an den Kühlschrank. Klingt albern, erinnert aber genau im richtigen Moment.',
];

const SLEEP_TIPS = [
  ['Feste Aufstehzeit', 'Gut belegt', ['Steh möglichst jeden Tag zur gleichen Zeit auf, auch an freien Tagen höchstens eine Stunde später.', 'Nach kurzen Nächten darfst du am freien Tag nachholen. Das ist besser als gar nicht.']],
  ['Koffein und Alkohol', 'Gut belegt', ['Koffein wirkt lange: Die letzte Tasse sollte etwa 9 Stunden vor dem Bett liegen.', 'Alkohol macht müde, stört aber schon ab etwa zwei Gläsern den Traumschlaf.']],
  ['Bewegung', 'Gut belegt', ['Regelmäßiges Training verbessert die Schlafqualität. Du tust also schon etwas.', 'Hartes Training sollte ein bis zwei Stunden vor dem Bett fertig sein.']],
  ['Handy am Abend', 'Erste Hinweise', ['In einer kleinen Studie schliefen Menschen ohne Handy in der letzten halben Stunde schneller ein.', 'Lad es außerhalb des Schlafzimmers und nimm einen einfachen Wecker.']],
  ['Im 25-Stunden-Dienst', 'Praxisrat', ['Leg dich hin, sobald es ruhig ist. Auch 20 Minuten helfen vielen gegen die Müdigkeit.', 'Nach längeren Nickerchen erst ein paar Minuten wach werden, bevor du Wichtiges entscheidest.', 'Nach Mitternacht kein Koffein mehr, damit der Schlaf am Vormittag klappt.']],
  ['Am Tag danach', 'Praxisrat', ['Nach über 24 Stunden Dienst ist das Unfallrisiko auf dem Heimweg mehr als doppelt so hoch. Nimm Bahn, Taxi oder Mitfahrt.', 'Sonnenbrille auf dem Heimweg, Zimmer dunkel und kühl.', 'Schlaf ein bis drei Stunden, Wecker spätestens auf 13 Uhr. Danach raus ans Tageslicht.', 'Abends normal ins Bett. Zwei normale Nächte, dann bist du meist wieder im Takt.']],
  ['Wach im Bett', 'Gut belegt', ['Liegst du länger als etwa 20 Minuten wach, steh auf und mach etwas Ruhiges, bis du wieder müde bist.', 'Das ist ein Baustein der Schlaftherapie, die Leitlinien als erste Behandlung empfehlen.']],
];
const ROOM = ['Zimmer lässt sich ganz abdunkeln, sonst Schlafmaske', 'Kühl: etwa 18 Grad', 'Ohrstöpsel für den Schlaf am Vormittag', 'Handy lädt außerhalb des Schlafzimmers', '„Nicht stören“ schaltet sich abends von selbst ein'];

const last7 = today => Array.from({ length: 7 }, (_, i) => addDays(today, i - 7));
/** Der eine Hinweis, der heute am meisten hilft. */
function coach(S, today) {
  const w = weightStatus(S), dayNo = diff(S.start, today), plan = dayPlan(S, today), lv = (d, h) => ((S.days[d] || {}).h || {})[h] || 0;
  if (dayNo < 0) return { t: 'Vor dem Start', x: 'Geh einmal ins Studio und stell die Geräte aus deinem Plan ein. Lass dir dort alles kurz zeigen. Dann startest du am ersten Tag ohne Suchen.', a: 'training' };
  if (w && w.tooFast) return { t: 'Du nimmst zu schnell ab', x: 'Mehr als 1 Prozent pro Woche kostet Muskeln. Iss pro Tag eine Portion mehr, am besten mit Eiweiß.', a: 'gewicht' };
  if (plan.s === 'N') return { t: '25 Stunden Dienst', x: 'Training hat Pause. Iss mittags und am frühen Abend richtig, leg dich in ruhigen Phasen hin und trink nach Mitternacht keinen Kaffee mehr.', a: 'schlaf' };
  if (afterDuty(S, today)) return { t: 'Tag nach dem Dienst', x: 'Fahr nicht müde selbst nach Hause. Schlaf vormittags ein bis drei Stunden, geh danach kurz ans Tageslicht und abends zur normalen Zeit ins Bett.', a: 'schlaf' };
  if (plan.s === 'D') return { t: 'Langer Tag bis 20:30', x: 'Heute reichen gutes Essen und Schlaf. Nimm dir Essen mit, dann bleibt am Abend nur noch: runterfahren und ins Bett.' };
  if (dayPlan(S, addDays(today, 1)).s === 'N') return { t: 'Morgen ist Nachtdienst', x: 'Geh heute eine Stunde früher ins Bett und pack dein Essen für morgen. Beides macht die 25 Stunden deutlich leichter.', a: 'schlaf' };
  const pm = addDays(monday(today), -7), days = last7(today).filter(d => d >= S.start && S.days[d]);
  if (wday(today) < 3 && pm >= monday(S.start)) {
    const miss = strengthNeeded(S, pm) - weekPlan(S, pm).filter((x, i) => isStrength(x.t) && lv(addDays(pm, i), 'move')).length;
    if (miss > 0) return { t: 'Letzte Woche fehlte Training', x: 'Nicht nachholen, einfach weitermachen. Such dir diese Woche für jede Einheit eine feste Uhrzeit. Passt eine nicht, nimm die Mini-Version.', a: 'woche' };
  }
  if (w && !w.done && dayNo >= 21 && w.perWeek !== null && w.perWeek < .15) return { t: 'Dein Gewicht steht', x: 'Wird der Bauchumfang kleiner, ändere nichts. Sonst ändere genau eine Sache für zwei Wochen: Beilage halbieren oder täglich 20 Minuten mehr gehen.', a: 'gewicht' };
  if (days.filter(d => lv(d, 'sleep') < 2).length >= 3) return { t: 'Schlaf ist gerade die Baustelle', x: 'Geh heute 30 Minuten früher ins Bett. Mehr Schlaf senkt bei vielen auch den Hunger am nächsten Tag.', a: 'schlaf' };
  if (days.filter(d => lv(d, 'food') < 2).length >= 4) return { t: 'Mach dir das Essen leichter', x: 'Koch heute eine doppelte Portion. Ideen mit viel Eiweiß findest du bei Ernährung.', a: 'gewicht' };
  const m = S.measures[S.measures.length - 1];
  if (!m || diff(m.d, today) >= 28) return { t: 'Zeit zum Messen', x: 'Miss Bauchumfang und Finger-Boden-Abstand. Die Waage sieht Muskeln nicht, diese beiden Werte schon eher.', a: 'gewicht' };
  if (dayNo >= 9 && !S.flex.some(f => diff(f.d, today) < 9)) return { t: 'Zehn Minuten für die Beweglichkeit', x: 'Der nächste Ruhetag ist ideal. Wer wenig beweglich ist, macht am Anfang die größten Fortschritte.', a: 'training' };
  if (S.workouts.filter(x => !x.mini).length === 20) return { t: 'Bereit für das erste freie Gewicht?', x: 'Du hast 20 Trainings geschafft. Wenn du Lust hast, tausche eine Geräteübung gegen eine freie, zum Beispiel Beinpresse gegen Goblet-Kniebeuge. Lass sie dir einmal zeigen. Geräte bleiben genauso gut.', a: 'training' };
  return { t: 'Tipp für heute', x: DAILY[num(today) % DAILY.length] };
}

/** Eine Woche je Bereich für die Übersicht. Zellen: full, mini, ruhe, open, next, off. */
function areas(S, mon, today) {
  const ds = Array.from({ length: 7 }, (_, i) => addDays(mon, i)), h = (d, id) => ((S.days[d] || {}).h || {})[id] || 0, p = weekPlan(S, mon);
  const cell = (d, v) => v === 2 ? 'full' : v === 1 ? 'mini' : d < S.start ? 'off' : d >= today ? 'next' : 'open';
  const act = p.filter((x, i) => x.t !== 'ruhe' && ds[i] >= S.start);
  const out = [{ id: 'move', name: 'Training', cells: ds.map((d, i) => h(d, 'move') ? cell(d, h(d, 'move')) : p[i].t === 'ruhe' && d >= S.start ? 'ruhe' : cell(d, 0)), n: ds.filter(d => d >= S.start && h(d, 'move')).length, of: act.length }];
  for (const x of habitsOn(S, ds[0] > today ? ds[0] : today < ds[6] ? today : ds[6]).filter(x => x.id !== 'move')) out.push({ id: x.id, name: x.name, cells: ds.map(d => cell(d, h(d, x.id))), n: ds.filter(d => d >= S.start && h(d, x.id)).length, of: ds.filter(d => d >= S.start).length });
  out.push({ id: 'flex', name: 'Beweglichkeit', cells: ds.map(d => S.flex.some(f => f.d === d) ? 'full' : 'off'), n: S.flex.filter(f => f.d >= ds[0] && f.d <= ds[6]).length, of: FLEX_GOAL });
  return out;
}
const AREA_INFO = {
  move: 'Drei Krafteinheiten pro Woche, dazu Laufen und später Tennis. Ruhetage gehören zum Plan und zählen automatisch: Muskeln wachsen in der Pause.',
  food: 'Drei Punkte am Tag. Einer reicht für Mini, alle drei zählen voll. Kalorien zählen musst du nicht, der 7-Tage-Schnitt auf der Waage zeigt, ob es passt.',
  sleep: 'Drei Punkte am Tag, passend zu deinem Dienst. An Nachtdiensttagen und am Tag danach stehen dort andere als sonst.',
  flex: 'Dreimal pro Woche etwa zehn Minuten, am besten an Ruhetagen. Sie sind ein Bonus und gefährden die Serie nie. Auch Krafttraining über die volle Bewegung macht dich beweglicher.',
};
if (typeof module !== 'undefined') module.exports = { HOWTO, GEAR_IDS, FLEX, flexSteps, flexMinutes, nextFlex, TIPS, SLEEP_TIPS, ROOM, MEALS, DAILY, coach, areas };
