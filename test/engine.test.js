'use strict';
const t = require('node:test'), a = require('node:assert');
const E = require('../www/engine.js'), { defaultState } = require('../www/data.js');
const C = require('../www/coach.js');
const S0 = () => Object.assign(defaultState(), { setup: true });
const fill = (S, from, n, lv = 2) => { for (let i = 0; i < n; i++) S.days[E.addDays(from, i)] = { h: { move: lv, food: 2, sleep: 2 } }; };

t('75 Tage am Stück ab 1. Januar enden am 16. März', () => {
  const S = S0(); a.equal(E.challenge(S, '2026-12-28').finish, '2027-03-16');
  fill(S, S.start, 75); const c = E.challenge(S, '2027-03-20');
  a.equal(c.done, '2027-03-16'); a.equal(c.status['2027-03-17'], 'bonus');
});
t('Mini zählt, schwächste Gewohnheit bestimmt den Tag', () => {
  const S = S0(); fill(S, S.start, 3, 1); const c = E.challenge(S, '2027-01-03');
  a.equal(c.count, 3); a.equal(c.status['2027-01-02'], 'mini');
  delete S.days['2027-01-02'].h.sleep; a.equal(E.dayLevel(S, '2027-01-02'), 0);
});
t('Gestern bleibt offen, vorgestern kostet einen Joker, der Tag zählt nicht', () => {
  const S = S0(); fill(S, S.start, 3);
  let c = E.challenge(S, '2027-01-05'); a.equal(c.status['2027-01-04'], 'pending'); a.equal(c.left, 3);
  a.equal(c.finish, '2027-03-16');
  c = E.challenge(S, '2027-01-06'); a.equal(c.status['2027-01-04'], 'joker'); a.equal(c.count, 3); a.equal(c.left, 2);
  a.equal(c.finish, '2027-03-17');
});
t('Ohne Joker reißt die Serie und startet neu mit vollen Jokern', () => {
  const S = S0(); fill(S, S.start, 10); const c = E.challenge(S, '2027-01-17');
  a.equal(c.breaks, 1); a.equal(c.status['2027-01-14'], 'break'); a.equal(c.count, 0); a.equal(c.best, 10); a.equal(c.runStart, '2027-01-15'); a.equal(c.used, 1);
});
t('Neue Gewohnheit gilt nicht rückwirkend', () => {
  const S = S0(); fill(S, S.start, 3); S.habits.push({ id: 'x', name: 'x', from: '2027-01-03' });
  const c = E.challenge(S, '2027-01-03'); a.equal(c.status['2027-01-02'], 'full'); a.equal(c.status['2027-01-03'], 'today');
});
t('Tag wechselt um 4 Uhr', () => {
  a.equal(E.logicalToday(new Date(2027, 0, 5, 3, 59).getTime()), '2027-01-04'); a.equal(E.logicalToday(new Date(2027, 0, 5, 4, 0).getTime()), '2027-01-05');
  a.equal(E.wday('2027-01-01'), 4); a.equal(E.monday('2027-01-01'), '2026-12-28');
});
t('Wochenvorschlag für jede Dienstkombination: so viel Kraft wie möglich, nie im Nachtdienst, nie schwer nach Nacht oder Tagdienst', () => {
  const D = ['R', 'D', 'N', 'F'];
  for (let n = 0; n < 4 ** 7; n++) {
    const s = Array.from({ length: 7 }, (_, i) => D[Math.floor(n / 4 ** i) % 4]), pr = n % 2 ? 'N' : 'R', p = E.suggestWeek(s, pr), k = s.join('');
    const ok = [0, 1, 2, 3, 4, 5, 6].filter(i => s[i] !== 'N'), pause = ok.some(x => ok.some(y => ok.some(z => y - x > 1 && z - y > 1)));
    a.equal(E.strengthPlanned(p), Math.min(3, ok.length), k);
    p.forEach((x, i) => {
      if (s[i] === 'N') a.equal(x.t, 'ruhe', k); else if (s[i] === 'D' || (i ? s[i - 1] : pr) === 'N') a.ok(['kraftmini', 'ruhe'].includes(x.t), k + i + x.t);
      if (i && pause) a.ok(!(E.isStrength(x.t) && E.isStrength(p[i - 1].t)), 'Kraft an Folgetagen ' + k);
      if (s[i] === 'R' && x.t !== 'ruhe' && (i ? s[i - 1] : pr) !== 'N') a.equal(x.at, '15:30');
    });
  }
});
t('Normale Woche: Kraft mit Pausentagen, Lauf und Tennis dabei', () => {
  const p = E.suggestWeek(['R', 'R', 'R', 'R', 'R', 'F', 'F']).map(x => x.t);
  a.ok(p.includes('spiel') && p.includes('lauf')); const k = p.flatMap((x, i) => x === 'kraft' ? [i] : []);
  a.ok(k[1] - k[0] > 1 && k[2] - k[1] > 1, p.join()); a.equal(p.filter(x => x === 'ruhe').length, 2);
  const q = E.suggestWeek(['R', 'R', 'R', 'R', 'R', 'F', 'F'], '', {}, 3, 0, 0).map(x => x.t); a.equal(q.filter(x => x === 'ruhe').length, 3, q.join());
});
t('Startwoche ab Freitag braucht zwei Krafteinheiten', () => {
  const S = S0(); a.equal(E.strengthNeeded(S, '2026-12-28'), 2); a.equal(E.strengthNeeded(S, '2027-01-04'), 3);
  a.equal(E.weekPlan(S, '2026-12-28').slice(4).filter(x => x.t === 'kraft').length, 2);
});
t('Workout übernimmt letzte Werte und steigert erst bei vollem Ziel', () => {
  const S = S0(), A = S.routines[0]; let w = E.newWorkout(S, A, '2027-02-01', 1); a.equal(w.ex[0].sets.length, 3); a.equal(w.ex[0].sets[0].w, null);
  a.equal(E.newWorkout(S, A, '2027-01-04', 1).ex[0].sets.length, 2);
  w.ex[0].sets = [{ w: 100, r: 12, done: true }, { w: 100, r: 10, done: true }, { w: 100, r: 12, done: false }]; w.end = 2; S.workouts.push(w);
  a.equal(E.newWorkout(S, A, '2027-02-03', 3).ex[0].sets[1].r, 10); a.equal(E.progression(S, 'beinpresse', 8, 12).up, false);
  w.ex[0].sets[1].r = 12; const p = E.progression(S, 'beinpresse', 8, 12); a.equal(p.w, 105); a.equal(p.r, 8);
  a.equal(E.nextRoutine(S).id, 'B'); a.equal(E.weekVolume(S, '2027-02-01').po, 1);
});
t('Gewicht: Trend, Tempo-Warnung, Ziel', () => {
  const S = S0(); S.startKg = 90; a.equal(E.weightStatus(S), null);
  for (let i = 0; i < 29; i++) S.weights.push({ d: E.addDays('2027-01-01', i), kg: 90 - i * .2 });
  const w = E.weightStatus(S); a.ok(Math.abs(w.perWeek - 1.4) < .01); a.ok(w.tooFast); a.ok(!w.done);
  S.weights.push({ d: '2027-04-01', kg: 80 }, { d: '2027-04-02', kg: 80 }); a.ok(E.weightStatus(S).done);
});
t('Erinnerungen: Sonntag, Training, nichts in der Vergangenheit, Erledigtes entfällt', () => {
  const S = S0(), now = new Date(2027, 0, 4, 9).getTime(); fill(S, S.start, 3); const r = E.reminders(S, now);
  a.ok(r.every(x => x.at > now)); a.ok(r.length < 200);
  const plan = r.filter(x => x.channel === 'plan'); a.equal(plan.length, 4); a.ok(plan.every(x => new Date(x.at).getDay() === 0 && new Date(x.at).getHours() === 18));
  const first = r.find(x => x.channel === 'training'); a.equal(new Date(first.at).getHours(), 16); a.equal(new Date(first.at).getMinutes(), 30);
  S.days['2027-01-04'] = { h: { move: 2, food: 2, sleep: 2 } }; const r2 = E.reminders(S, now);
  a.ok(!r2.some(x => x.route !== 'schlaf' && new Date(x.at).getDate() === 4 && new Date(x.at).getMonth() === 0));
  S.weeks['2027-01-11'] = { planned: true, p: E.weekPlan(S, '2027-01-11') }; a.equal(E.reminders(S, now).filter(x => x.channel === 'plan').length, 3);
});
t('Sonntag vor dem Start wird an die Planung erinnert', () => {
  const S = S0(), r = E.reminders(S, new Date(2026, 11, 26, 9).getTime()); const p = r.find(x => x.channel === 'plan');
  a.equal(new Date(p.at).getDate(), 27); a.ok(!r.some(x => x.channel === 'training' && x.at < E.at('2027-01-01', '04:00')));
});
t('Ruhetag erfüllt das Training, Ernährung und Schlaf braucht es trotzdem', () => {
  const S = S0(), mon = '2027-01-04', i = E.weekPlan(S, mon).findIndex(x => x.t === 'ruhe'), d = E.addDays(mon, i), k = E.addDays(mon, E.weekPlan(S, mon).findIndex(x => x.t === 'kraft'));
  a.equal(E.dayLevel(S, d), 0); S.days[d] = { h: { food: 2, sleep: 2 } }; S.days[k] = { h: { food: 2, sleep: 2 } }; a.equal(E.dayLevel(S, d), 2); a.equal(E.dayLevel(S, k), 0);
});
t('Pläne: nur Geräte, jede Übung existiert und hat eine Anleitung, rund 9 Sätze', () => {
  const S = S0(), v = {}; for (const r of S.routines) for (const x of r.ex) { const e = E.exById(S, x.e); a.ok(e.name !== 'Gelöschte Übung', x.e); a.ok(C.HOWTO[x.e], x.e); if (!r.mini) { a.ok(C.GEAR_IDS.includes(x.e), x.e); v[e.m] = (v[e.m] || 0) + x.sets * 1.5; } }
  for (const m of ['quads', 'hams', 'brust', 'ruecken']) a.ok(v[m] >= 8 && v[m] <= 13, m + v[m]);
  C.GEAR_IDS.forEach(id => a.ok(E.exById(S, id).name !== 'Gelöschte Übung', id));
});
t('Trainer gibt jeden Tag einen Hinweis und reagiert auf die Lage', () => {
  const S = S0(); a.equal(C.coach(S, '2026-12-28').t, 'Vor dem Start'); for (let i = 0; i < 90; i++) { const c = C.coach(S, E.addDays('2026-12-27', i)); a.ok(c.t && c.x); }
  S.startKg = 90; for (let i = 0; i < 40; i++) { const d = E.addDays(S.start, i); S.weights.push({ d, kg: 90 }); S.days[d] = { h: { move: 2, food: 2, sleep: 2 } }; } S.measures.push({ d: '2027-02-05', waist: 100 }); S.flex.push({ d: '2027-02-05' });
  a.equal(C.coach(S, '2027-02-08').t, 'Dein Gewicht steht'); S.weights = []; a.equal(C.coach(S, '2027-02-08').t, 'Tipp für heute');
  for (const d of ['2027-02-05', '2027-02-06', '2027-02-07']) S.days[d].h.sleep = 1; a.equal(C.coach(S, '2027-02-08').t, 'Schlaf ist gerade die Baustelle');
});
t('Beweglichkeit: Dauer und Wechsel', () => { C.FLEX.forEach(f => { const m = C.flexMinutes(f); a.ok(m >= 8 && m <= 12, f.id + m); }); a.deepEqual([0, 1, 2, 3].map(n => C.nextFlex({ flex: Array(n) }).id), ['unten', 'oben', 'unten', 'unten']); });
t('Schlaf: Zeiten, Punkte je Dienst, keine Störung im oder nach dem Nachtdienst', () => {
  const S = S0(), mon = '2027-01-04', s = ['R', 'N', '', 'D', 'R', 'F', 'F']; S.weeks[mon] = { planned: true, p: E.suggestWeek(s) }; S.remind.weigh = true;
  a.deepEqual(E.sleepPlan(S, mon), { kind: 'normal', wake: '06:30', bed: '22:45', wind: '22:00', coffee: '13:45' });
  a.equal(E.sleepPlan(S, '2027-01-05').kind, 'duty'); a.equal(E.sleepPlan(S, '2027-01-06').kind, 'after');
  const h = S.habits.find(x => x.id === 'sleep'); a.match(E.checksOf(S, h, '2027-01-05')[1], /Ruhige Phasen/); a.match(E.checksOf(S, h, '2027-01-06')[1], /13 Uhr/);
  const l = E.reminders(S, new Date(2027, 0, 4, 9).getTime()).map(x => ({ ...x, d: new Date(x.at) })), on = d => l.filter(x => x.d.getMonth() === 0 && x.d.getDate() === d);
  a.deepEqual(on(5).map(x => x.route), ['gewicht', 'gestern', 'heute'], 'Dienst: kein Training, kein Runterfahren');
  a.ok(on(6).every(x => x.d.getHours() >= 13), 'nach dem Dienst Ruhe bis 13 Uhr: ' + on(6).map(x => x.d.getHours())); a.ok(on(7).every(x => x.d.getHours() < 8 || x.d.getHours() >= 20), 'nichts im Tagdienst');
});
t('Nach Kraft am Sonntag bleibt der Montag ohne Kraft', () => {
  const S = S0(); S.weeks['2027-01-11'] = { p: E.suggestWeek(['R', 'N', '', 'D', 'R', 'F', 'F']) }; a.equal(S.weeks['2027-01-11'].p[6].t, 'kraft');
  const p = E.weekPlan(S, '2027-01-18'); a.ok(!E.isStrength(p[0].t)); a.equal(E.strengthPlanned(p), 3);
});

t('Alle Ernährungstexte sind vegan', () => {
  const C = require('../www/coach.js'), texts = JSON.stringify([C.TIPS, C.MEALS, C.DAILY]);
  a.doesNotMatch(texts, /skyr|quark|käse|(?<!soja)joghurt|milch|\bei(er)?\b|rührei|fleisch|\bhack|pute|hähnchen|huhn|fisch|lachs|honig|butter|whey|schinken|speck|wurst/i);
});
