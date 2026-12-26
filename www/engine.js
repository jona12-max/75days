'use strict';
/* Reine Logik ohne Oberfläche: Datum, Challenge, Wochenplan, Trainingsvorschläge, Erinnerungen. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./data.js'));

const GOAL = 75, DAY = 864e5;
const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const WDL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const p2 = n => String(n).padStart(2, '0');
const toIso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const num = iso => Date.parse(iso + 'T00:00:00Z') / DAY;
const addDays = (iso, n) => new Date((num(iso) + n) * DAY).toISOString().slice(0, 10);
const diff = (a, b) => num(b) - num(a);
const wday = iso => (num(iso) + 3) % 7; // 0 = Montag
const monday = iso => addDays(iso, -wday(iso));
const at = (iso, time) => { const [y, m, d] = iso.split('-').map(Number), [h, mi] = time.split(':').map(Number); return new Date(y, m - 1, d, h, mi).getTime(); };
/** Der Tag wechselt um 4 Uhr, damit ein später Abend noch zum selben Tag zählt. */
const logicalToday = (now = Date.now()) => toIso(new Date(now - 4 * 36e5));

const habitsOn = (S, d) => S.habits.filter(h => h.from <= d && (!h.until || d < h.until));
/** 0 = offen, 1 = Mini, 2 = voll. Der Tag ist so gut wie seine schwächste Gewohnheit. Ein geplanter Ruhetag erfüllt das Training. */
function dayLevel(S, d) {
  const h = (S.days[d] || {}).h || {};
  return Math.min(...habitsOn(S, d).map(x => h[x.id] || (x.id === 'move' && dayPlan(S, d).t === 'ruhe' ? 2 : 0)));
}

/** Rechnet die ganze Challenge aus den Tageseinträgen aus. Nichts davon wird gespeichert. */
function challenge(S, today) {
  const c = { count: 0, used: 0, runStart: S.start, status: {}, done: null, best: 0, breaks: 0, last: null };
  for (let d = S.start; d <= today; d = addDays(d, 1)) {
    if (c.done) { c.status[d] = 'bonus'; continue; }
    const lv = dayLevel(S, d), left = S.jokers - c.used;
    if ((S.days[d] || {}).joker && left > 0) { c.used++; c.status[d] = 'joker'; }
    else if (lv) { c.count++; c.status[d] = lv === 2 ? 'full' : 'mini'; if (c.count === GOAL) c.done = d; }
    else if (d === today) c.status[d] = 'today';
    else if (d === addDays(today, -1)) c.status[d] = 'pending';
    else if (left > 0) { c.used++; c.status[d] = 'joker'; }
    else { c.status[d] = 'break'; c.breaks++; c.count = 0; c.used = 0; c.runStart = addDays(d, 1); }
    c.best = Math.max(c.best, c.count);
  }
  c.left = S.jokers - c.used;
  const openToday = c.status[today] === 'today' ? 0 : 1;
  // Ein offener gestriger Tag wird noch gezählt, sobald er nachgetragen ist.
  const pend = c.status[addDays(today, -1)] === 'pending' ? 1 : 0;
  c.finish = c.done || (today < S.start ? addDays(S.start, GOAL - 1) : addDays(today, GOAL - c.count - pend - 1 + openToday));
  return c;
}

/* ---------- Wochenplan ---------- */
const isStrength = t => t === 'kraft' || t === 'kraftmini';
/** In einer angebrochenen Startwoche sind weniger als drei Einheiten nötig. */
function strengthNeeded(S, mon, p = (S.weeks[mon] || {}).p) {
  const from = Math.max(0, diff(mon, S.start)), n = 7 - from, base = n >= 5 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0;
  // Im 25-Stunden-Dienst geht kein Training, sehr volle Wochen brauchen deshalb weniger.
  return p ? Math.min(base, p.filter((x, i) => i >= from && x.s !== 'N').length) : base;
}
const afterDuty = (S, d) => (((S.weeks[monday(addDays(d, -1))] || {}).p || [])[wday(addDays(d, -1))] || {}).s === 'N';
// Normaltag endet um 13 oder 14 Uhr, Tagdienst um 20:30 Uhr.
const TIME = { R: '15:30', D: '21:00', N: '', F: '10:00', '': '17:00' };

/** Aufbau: 0 = erste zwei Wochen (3x Kraft, 1 Lauf), 1 = dazu Spielsport, 2 = ab Woche 9 in ruhigen Wochen ein zweiter Lauf. */
const phaseOf = (S, mon) => { const w = Math.floor(diff(monday(S.start), mon) / 7); return w < 2 ? 0 : w < 8 ? 1 : 2; };

/** Verteilt Kraft, Lauf, Spielsport und Ruhetage auf die Woche. keep = Tage, die schon feststehen. */
function suggestWeek(shifts, prevShift = '', keep = {}, need = 3, from = 0, phase = 1, sundayStrength = false) {
  const after = i => (i ? shifts[i - 1] : prevShift) === 'N';
  const score = i => (after(i) ? .5 : shifts[i] === 'D' ? .4 : shifts[i] ? 3 : 2);
  const free = [0, 1, 2, 3, 4, 5, 6].filter(i => !keep[i] && i >= from && shifts[i] !== 'N');
  const kept = Object.keys(keep).map(Number).filter(i => isStrength(keep[i].t));
  const want = Math.min(Math.max(0, need - kept.length), free.length);
  let best = [], bestScore = -Infinity;
  (function pick(k, chosen) {
    if (chosen.length === want) {
      const all = [...kept, ...chosen].sort((a, b) => a - b);
      let v = chosen.reduce((s, i) => s + score(i), 0);
      for (let j = 1; j < all.length; j++) if (all[j] - all[j - 1] === 1) v -= 10;
      if (sundayStrength && all[0] === 0) v -= 10;
      v -= all.reduce((s, i) => s + i, 0) * .01 + (chosen.includes(5) ? .3 : 0) + (chosen.includes(6) ? .2 : 0);
      if (v > bestScore) { bestScore = v; best = chosen; }
      return;
    }
    for (let j = k; j < free.length; j++) pick(j + 1, [...chosen, free[j]]);
  })(0, []);
  const out = [], type = {};
  best.forEach(i => { type[i] = shifts[i] === 'D' || after(i) ? 'kraftmini' : 'kraft'; });
  let rest = free.filter(i => !(i in type));
  const has = t => Object.values(keep).some(k => k.t === t);
  // Längste Folge aktiver Tage, wenn Tag i dazukommt. Kurze Folgen lassen Ruhetage dazwischen.
  const streak = i => {
    let m = 0, n = 0;
    for (let k = 0; k < 14; k++) { const j = k % 7, on = j === i || j in type || (keep[j] && keep[j].t !== 'ruhe'); n = on ? n + 1 : 0; m = Math.max(m, n); }
    return Math.min(m, 7);
  };
  const take = (t, bonus = () => 0) => {
    const rank = i => score(i) + bonus(i) - streak(i);
    const r = rest.filter(i => score(i) >= 2).sort((a, b) => rank(b) - rank(a) || a - b)[0];
    if (r !== undefined) { type[r] = t; rest = rest.filter(i => i !== r); }
  };
  if (phase && !has('spiel')) take('spiel', i => (i >= 5 ? .5 : 0));
  if (!has('lauf')) take('lauf');
  // Zweiter Lauf nur in Wochen ohne Nachtdienst und mit freiem Tag.
  if (phase === 2 && !shifts.includes('N') && !after(0) && shifts.includes('F') && rest.length > 1) take('lauf');
  for (let i = 0; i < 7; i++) out.push(keep[i] ? { ...keep[i], s: shifts[i] } : { s: shifts[i], t: type[i] || 'ruhe', at: after(i) && shifts[i] !== 'N' ? '17:00' : TIME[shifts[i]] });
  return out;
}

/** War am Sonntag davor Kraft dran, bleibt der Montag frei. */
const sundayStrength = (S, mon) => isStrength((((S.weeks[addDays(mon, -7)] || {}).p || [])[6] || {}).t);
const EMPTY = ['', '', '', '', '', '', ''];
const weekPlan = (S, mon) => (S.weeks[mon] && S.weeks[mon].p) || suggestWeek(EMPTY, '', {}, strengthNeeded(S, mon) || 3, mon < S.start && S.start < addDays(mon, 7) ? wday(S.start) : 0, phaseOf(S, mon), sundayStrength(S, mon));
const dayPlan = (S, d) => weekPlan(S, monday(d))[wday(d)];
const strengthPlanned = p => p.filter(x => isStrength(x.t)).length;

/* ---------- Schlaf ---------- */
/** Schlafpunkte passend zum Dienst des Tages. */
const checksOf = (S, h, d) => h.id !== 'sleep' ? h.checks : dayPlan(S, d).s === 'N' ? SLEEP_DUTY : afterDuty(S, d) ? SLEEP_AFTER : h.checks;
const clock = min => { const m = ((min % 1440) + 1440) % 1440; return `${p2(Math.floor(m / 60))}:${p2(m % 60)}`; };
function sleepPlan(S, d) {
  const [h, m] = S.sleep.wake.split(':').map(Number), wake = h * 60 + m, bed = wake - Math.round(S.sleep.hours * 60) - 15;
  return { kind: dayPlan(S, d).s === 'N' ? 'duty' : afterDuty(S, d) ? 'after' : 'normal', wake: clock(wake), bed: clock(bed), wind: clock(bed - 45), coffee: clock(bed - 540) };
}

/* ---------- Training ---------- */
const allExercises = S => [...EXERCISES, ...S.custom];
const exById = (S, id) => allExercises(S).find(e => e.id === id) || { id, name: 'Gelöschte Übung', m: 'bauch', s: [], kind: 'kg', inc: 2.5 };
const doneSets = x => x.sets.filter(s => s.done && s.r > 0);
const history = (S, id) => S.workouts.filter(w => w.ex.some(x => x.e === id && doneSets(x).length))
  .sort((a, b) => b.date.localeCompare(a.date) || b.end - a.end)
  .map(w => ({ date: w.date, id: w.id, sets: w.ex.filter(x => x.e === id).flatMap(doneSets) }));
const e1rm = s => (s.w > 0 ? s.w * (1 + s.r / 30) : 0);
const nextRoutine = S => {
  const main = S.routines.filter(r => !r.mini);
  const last = [...S.workouts].sort((a, b) => b.end - a.end).find(w => main.some(r => r.id === w.routine));
  return main.length ? main[last ? (main.findIndex(r => r.id === last.routine) + 1) % main.length : 0] : S.routines[0];
};

/** Doppelte Progression: erst Wiederholungen bis zum oberen Ende, dann mehr Gewicht. */
function progression(S, id, lo, hi) {
  const h = history(S, id)[0], ex = exById(S, id);
  if (!h) return null;
  const top = h.sets.length > 1 && h.sets.every(s => s.r >= hi), unit = ex.kind === 'sec' ? 'Sekunden' : 'Wiederholungen';
  if (top && ex.inc > 0) {
    const w = Math.max(...h.sets.map(s => s.w || 0)) + ex.inc;
    return { up: true, w, r: lo };
  }
  return { up: false, text: top ? 'Oberes Ziel erreicht. Mach die Bewegung langsamer oder schwerer.' : `Ziel heute: in einem Satz eine ${ex.kind === 'sec' ? 'paar Sekunden' : 'Wiederholung'} mehr`.replace('eine paar', 'ein paar'), unit };
}

/** Einstieg: In den ersten zwei Wochen nur zwei Sätze je Übung, damit Muskelkater die Serie nicht gefährdet. */
const easingIn = (S, today) => diff(S.start, today) < 14;

function newWorkout(S, routine, today, now = Date.now()) {
  return {
    id: now, date: today, routine: routine.id, name: routine.name, mini: !!routine.mini, start: now,
    ex: routine.ex.map(x => newEntry(S, x, easingIn(S, today) ? Math.min(2, x.sets) : x.sets)),
  };
}
function newEntry(S, x, n = x.sets) {
  const h = history(S, x.e)[0];
  const sets = Array.from({ length: n }, (_, i) => {
    const l = h && (h.sets[i] || h.sets[h.sets.length - 1]);
    return { w: l ? l.w : null, r: l ? l.r : null, done: false };
  });
  return { e: x.e, lo: x.lo, hi: x.hi, sets };
}

/** Sätze pro Muskel in einer Woche. Mitarbeitende Muskeln zählen halb. */
function weekVolume(S, mon) {
  const v = {}, end = addDays(mon, 7);
  for (const w of S.workouts) if (w.date >= mon && w.date < end) for (const x of w.ex) {
    const n = doneSets(x).length, ex = exById(S, x.e);
    v[ex.m] = (v[ex.m] || 0) + n;
    ex.s.forEach(m => { v[m] = (v[m] || 0) + n / 2; });
  }
  return v;
}

/* ---------- Gewicht ---------- */
/** Mittelwert der letzten sieben Tage zu jedem Messpunkt. */
function weightTrend(S) {
  const w = [...S.weights].sort((a, b) => a.d.localeCompare(b.d));
  return w.map(x => { const r = w.filter(y => y.d <= x.d && diff(y.d, x.d) < 7); return { d: x.d, kg: x.kg, avg: r.reduce((s, y) => s + y.kg, 0) / r.length }; });
}
function weightStatus(S) {
  const t = weightTrend(S);
  if (!t.length || !S.startKg) return null;
  const last = t[t.length - 1], lost = S.startKg - last.avg;
  const base = [...t].reverse().find(x => diff(x.d, last.d) >= 14);
  const perWeek = base ? (base.avg - last.avg) / diff(base.d, last.d) * 7 : null;
  const left = Math.max(0, S.loseKg - lost);
  return { last, lost, left, perWeek, pct: Math.max(0, Math.min(1, lost / S.loseKg)), done: lost >= S.loseKg - 1e-9 && t.length >= 3, tooFast: perWeek !== null && perWeek > last.avg * .01, weeks: Math.ceil(left / (perWeek > .1 ? perWeek : .5)) };
}

/* ---------- Erinnerungen ---------- */
function reminders(S, now = Date.now()) {
  if (!S.setup) return [];
  const R = S.remind, out = [], today = logicalToday(now), c = challenge(S, today);
  const add = (t, title, body, channel, route) => { if (t > now) out.push({ at: t, title, body, channel, route }); };
  for (let i = 0; i < 28; i++) {
    const d = addDays(today, i), p = dayPlan(S, d), day = S.days[d] || {}, closed = dayLevel(S, d) > 0 || day.joker;
    const active = d >= S.start;
    if (p.t === 'ruhe') {
      if (R.flex && active && p.s !== 'N' && p.s !== 'D' && !S.flex.some(f => f.d === d)) add(at(d, p.at || '17:00'), 'Ruhetag', 'Zählt automatisch. Wenn du magst: zehn Minuten Beweglichkeit.', 'training', 'flex');
    } else if (R.train && active && !day.joker && !((day.h || {}).move) && p.at) {
      const T = TYPES[p.t], first = p.t === 'kraftmini' ? 'Zehn Minuten zu Hause reichen heute.' : `Keine Kraft übrig? Die Mini-Version zählt auch: ${T.mini}.`;
      add(at(d, p.at) - R.lead * 6e4, `${T.name} um ${p.at}`, first, 'training', p.t === 'kraft' || p.t === 'kraftmini' ? 'training' : 'heute');
    }
    if (R.plan && wday(d) === 6 && addDays(d, 1) > addDays(S.start, -7)) {
      const nx = S.weeks[addDays(d, 1)];
      if (!nx || !nx.planned) add(at(d, p.s === 'D' ? '21:00' : R.planAt), 'Plane deine nächste Woche', 'Dienste eintragen, Trainings festlegen. Dauert zwei Minuten.', 'plan', 'woche-neu');
    }
    if (R.check && active && !c.done && !closed && i < 7) add(at(d, p.s === 'D' ? '21:15' : R.checkAt), 'Tag noch offen', 'Mini zählt auch. Hak ab, was heute geklappt hat.', 'check', 'heute');
    const sp = sleepPlan(S, d);
    // Bettzeiten nach Mitternacht gehören kalendarisch zum nächsten Tag.
    if (R.bed && active && sp.kind !== 'duty' && i < 14) add(at(sp.wind < '12:00' ? addDays(d, 1) : d, sp.wind), `Um ${sp.bed} ins Bett`, 'Licht dimmen, Handy weglegen, in Ruhe runterfahren.', 'check', 'schlaf');
    if (R.weigh && !afterDuty(S, d) && !S.weights.some(w => w.d === d) && i < 14) add(at(d, R.weighAt), 'Kurz auf die Waage', 'Vor dem Frühstück. Es zählt der Trend, nicht der einzelne Tag.', 'check', 'gewicht');
  }
  if (R.check && !c.done) {
    const y = addDays(today, -1);
    for (const d of [y, today]) if (d >= S.start && !dayLevel(S, d) && !(S.days[d] || {}).joker) add(at(addDays(d, 1), dayPlan(S, d).s === 'N' ? '15:00' : '11:00'), 'Gestern ist noch offen', 'Du kannst den Tag bis heute Abend nachtragen. Danach kostet er einen Joker.', 'check', 'gestern');
  }
  return out.sort((a, b) => a.at - b.at);
}

if (typeof module !== 'undefined') module.exports = { afterDuty, checksOf, sleepPlan, num, isStrength, habitsOn, phaseOf, GOAL, addDays, diff, wday, monday, at, logicalToday, dayLevel, challenge, suggestWeek, weekPlan, dayPlan, strengthNeeded, strengthPlanned, progression, newWorkout, history, weekVolume, weightTrend, weightStatus, reminders, nextRoutine, exById };
