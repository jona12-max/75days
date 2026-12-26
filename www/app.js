'use strict';
/* Oberfläche. Zustand S wird nach jeder Änderung gespeichert, danach werden die Erinnerungen neu geplant. */
const N = window.Native || null;
const $ = (q, el = document) => el.querySelector(q);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const de = (n, d = 1) => Number(n).toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: d });
const parse = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const dateDe = (iso, o = { day: 'numeric', month: 'long' }) => new Date(iso + 'T12:00').toLocaleDateString('de-DE', o);
const shortDe = iso => dateDe(iso, { day: 'numeric', month: 'numeric' });
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const nav = [
  ['heute', 'Heute', 'M5 12.5l4.5 4.5L19 7.5'], ['woche', 'Woche', 'M4 6h16v14H4zM4 10.5h16M9 3v4M15 3v4'],
  ['training', 'Training', 'M7 7v10M17 7v10M3.5 9.5v5M20.5 9.5v5M7 12h10'], ['gewicht', 'Ernährung', 'M7 3v7a2.5 2.5 0 0 0 2.5 2.5V21M4.5 3v7A2.5 2.5 0 0 0 7 12.5h2.5M9.5 3v9M17 21v-7h-3V8c0-3 1.5-5 3-5z'],
  ['schlaf', 'Schlaf', 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z'],
];
const icon = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const I = { x: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5l4.5 4.5L19 7.5', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0M6 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0', left: 'M14.5 5l-7 7 7 7', right: 'M9.5 5l7 7-7 7', plus: 'M12 5v14M5 12h14', up: 'M6 14.5l6-6 6 6' };

/* ---------- Speicher ---------- */
const read = k => (N ? N.load(k) : localStorage.getItem(k)) || '';
const write = (k, v) => { if (N) return N.save(k, v); try { localStorage.setItem(k, v); return true; } catch { return false; } };
const KNOWN = [1, 2];
function loadState() {
  for (const k of ['state', 'state_bak']) {
    try { const s = JSON.parse(read(k)); if (s && KNOWN.includes(s.v)) return upgrade(s); } catch { /* nächste Quelle */ }
  }
  return defaultState();
}
/** Ergänzt fehlende Felder. Stand 1 bekommt die Gerätepläne, Ruhetage statt Spaziergänge und die Ernährungspunkte. */
function upgrade(s) {
  const b = defaultState(), t = logicalToday(), n = { ...b, ...s, remind: { ...b.remind, ...s.remind } };
  if (s.v === 1) {
    n.v = 2;
    n.routines = [...b.routines.filter(r => !r.mini), ...s.routines.filter(r => !['A', 'B', 'C'].includes(r.id))];
    n.habits = s.habits.map(h => h.id !== 'food' ? h : { ...h, name: h.name === 'Essen' ? 'Ernährung' : h.name, full: 'Alle Punkte', mini: 'Mindestens ein Punkt', checks: [...FOOD_CHECKS] }).map(h => h.id !== 'sleep' ? h : { ...h, full: 'Alle Punkte', mini: 'Mindestens ein Punkt', checks: [...SLEEP_CHECKS] });
    // Alte Kürzel auf die echten Dienste übertragen und alles ab heute neu verteilen.
    const K = { T: 'R', S: '', N: 'N', F: 'F', U: 'F', '': '' }; n.weeks = {};
    for (const m of Object.keys(s.weeks).sort()) {
      const w = s.weeks[m]; if (!w.p) { n.weeks[m] = w; continue; }
      const p = w.p.map(x => ({ ...x, s: K[x.s || ''] })), keep = {}, before = n.weeks[addDays(m, -7)];
      p.forEach((x, i) => { if (addDays(m, i) < t) keep[i] = x; });
      n.weeks[m] = { ...w, p: Object.keys(keep).length === 7 ? p : suggestWeek(p.map(x => x.s), before && before.p ? before.p[6].s : '', keep, strengthNeeded(n, m, p), n.start > m && n.start < addDays(m, 7) ? wday(n.start) : 0, phaseOf(n, m), sundayStrength(n, m)) };
    }
  }
  return n;
}
let S = loadState(), photos = {};
if (!S.setup && S.start < logicalToday()) S.start = logicalToday();
for (const k of ['machine', 'grinder']) photos[k] = read('photo_' + k);
/** Hält den Plan der laufenden Woche fest, damit sich vergangene Tage später nicht mehr ändern. */
function freezeWeek() {
  const t = logicalToday(), m = monday(t);
  if (!S.setup || t < S.start || (S.weeks[m] && S.weeks[m].p)) return;
  S.weeks[m] = { ...S.weeks[m], p: weekPlan(S, m) }; save(false);
}
let bakDay = '', planTimer = 0, saveTimer = 0;
function save(replan = true) {
  clearTimeout(saveTimer); saveTimer = 0;
  const json = JSON.stringify(S), t = logicalToday();
  if (!write('state', json)) toast('Speichern hat nicht geklappt. Ist der Speicher voll?');
  if (bakDay !== t) { write('state_bak', json); bakDay = t; }
  if (replan && N) { clearTimeout(planTimer); planTimer = setTimeout(syncReminders, 300); }
}
const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => save(false), 400); };
function syncReminders() { planTimer = 0; if (N) N.schedule(JSON.stringify(reminders(S))); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (flex && flex.end) A['flex-pause'](); if (saveTimer) save(false); if (planTimer) { clearTimeout(planTimer); syncReminders(); } } });

/* ---------- Oberflächen-Zustand ---------- */
let tab = 'heute', inWorkout = false, flex = null, viewDay = null, weekOff = 0, step = 0, ed = null, sheetFn = null, rest = null, lastDay = logicalToday();
const today = () => logicalToday();
const day = d => (S.days[d] = S.days[d] || { h: {} }).h ? S.days[d] : Object.assign(S.days[d], { h: {} });
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }
window.appToast = toast;

function render(top) {
  document.body.style.setProperty('--acc', `var(--${S.color})`);
  document.body.className = !S.setup ? 'onb' : inWorkout || flex ? 'wo' : '';
  const y = scrollY;
  $('#main').innerHTML = !S.setup ? vOnboard() : flex ? vFlex() : inWorkout && S.draft ? vWorkout() : { heute: vToday, woche: vWeek, training: vTraining, gewicht: vWeight, schlaf: vSleep, ziel: vGoal }[tab]();
  $('#nav').innerHTML = nav.map(([id, n, p]) => `<button data-a="tab" data-id="${id}" ${tab === id ? 'aria-current="page"' : ''}>${icon(p)}${n}</button>`).join('');
  scrollTo(0, top ? 0 : y);
  drawRest();
}
function sheet(fn) { sheetFn = fn; drawSheet(); const d = $('#sheet'); if (!d.open) d.showModal(); d.scrollTop = 0; }
function drawSheet() {
  const [title, body] = sheetFn(), d = $('#sheet'), y = d.scrollTop;
  d.innerHTML = `<div class="sh"><h2 id="sheet-t">${title}</h2><button class="sq" data-a="close" aria-label="Schließen">${icon(I.x)}</button></div>${body}`;
  d.scrollTop = y;
}
function closeSheet() { const d = $('#sheet'); if (d.open) d.close(); sheetFn = null; ed = null; }
$('#sheet').addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });

const accent = () => COLORS[S.color][1];
const art = (kind, pct, label) => rewardArt(kind, pct, accent(), photos[kind], label);
const chip = (on, a, data, text) => `<button data-a="${a}" ${data} aria-pressed="${!!on}">${text}</button>`;
const colorPick = () => `<div class="colors" role="group" aria-label="Farbe der Maschine">${Object.entries(COLORS).map(([k, [n, h]]) => `<button data-a="color" data-id="${k}" aria-pressed="${S.color === k}" aria-label="${n}" style="background:${h}"></button>`).join('')}</div>`;

/* ---------- Einrichtung ---------- */
function vOnboard() {
  const bar = `<div class="steps" aria-label="Schritt ${step + 1} von 4">${[0, 1, 2, 3].map(i => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>`;
  const next = (t, a = 'ob-next') => `<div class="row" style="margin-top:26px">${step ? '<button data-a="ob-back">Zurück</button>' : ''}<button class="pri g" data-a="${a}">${t}</button></div>`;
  if (step === 0) return `${bar}<h1>75 Tage, dann steht die Gaggia bei dir</h1>
    <div style="max-width:230px;margin:18px auto">${art('machine', .55, 'Gaggia Classic E24, zur Hälfte farbig')}</div>
    <p>Jeder geschaffte Tag färbt die Maschine ein Stück weiter ein. Welche Farbe soll deine haben?</p><div style="margin-top:14px">${colorPick()}</div>
    <div class="box stack" style="margin-top:22px"><p><b>Ein Tag zählt</b>, wenn Bewegung, Essen und Schlaf abgehakt sind.</p><p><b>Mini zählt auch.</b> Für jede Gewohnheit gibt es eine kleine Version für müde Tage.</p><p><b>Ruhetage zählen automatisch.</b> Muskeln wachsen in der Pause.</p><p><b>Joker</b> retten die Serie, wenn gar nichts geht. Der Tag wird dann hinten angehängt.</p></div>${next('Weiter')}`;
  if (step === 1) return `${bar}<h1>Wann geht es los?</h1><div class="stack" style="margin-top:18px">
    <label>Erster Tag<input type="date" data-f="start" value="${S.start}" min="${today()}"></label>
    <div class="note" id="ob-end">${obEnd()}</div>
    <div><label>Joker für die 75 Tage</label><div class="seg">${[0, 3, 5].map(n => chip(S.jokers === n, 'jokers', `data-n="${n}"`, n ? n : 'Keine')).join('')}</div><p class="m" style="margin-top:8px">Drei passen gut: genug für Krankheit, knapp genug, um sie nicht zu verschwenden.</p></div>
    <label>Gewicht heute in kg <span class="m">(kannst du später nachtragen)</span><input inputmode="decimal" data-f="startKg" value="${S.startKg ? de(S.startKg) : ''}" placeholder="z. B. 92,4"></label></div>${next('Weiter')}`;
  if (step === 2) return `${bar}<h1>Drei Gewohnheiten, je zwei Größen</h1><p class="m" style="margin-top:8px">Die Vorschläge kannst du so lassen oder in deine Worte bringen. Bewegung folgt deinem Wochenplan: 3x Kraft an Geräten und ein Lauf, ab der dritten Woche Tennis dazu, der Rest sind Ruhetage.</p>
    ${S.habits.filter(h => h.id !== 'move').map(h => `<div class="box stack" style="margin-top:14px"><h2>${esc(h.name)}</h2>${habitFields(h)}</div>`).join('')}${next('Weiter')}`;
  return `${bar}<h1>Warum willst du das schaffen?</h1><div class="stack" style="margin-top:18px">
    <label>Dein Grund, in einem Satz<textarea data-f="why" placeholder="Ich will mich in meinem Körper wieder wohlfühlen und genug Energie nach der Arbeit haben.">${esc(S.why)}</textarea></label>
    <p class="m">Der Satz erscheint an Tagen, an denen noch alles offen ist.</p>
    <div class="box stack"><h2>Erinnerungen</h2><p>30 Minuten vor jedem Training, sonntags um 18 Uhr zur Wochenplanung und abends, falls der Tag noch offen ist. Android fragt gleich nach der Erlaubnis.</p></div></div>${next('Challenge anlegen', 'ob-done')}`;
}
const obEnd = () => `Tag 75 ist der <b>${dateDe(addDays(S.start, 74), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</b>.`;
const habitFields = h => `${h.id === 'move' ? '' : `<label>Wenn-dann-Satz<textarea data-h="${h.id}" data-f="cue">${esc(h.cue)}</textarea></label>${h.checks ? h.checks.map((c, i) => `<label>Punkt ${i + 1}<input data-h="${h.id}" data-f="check" data-i="${i}" value="${esc(c)}"></label>`).join('') + `<p class="m">Ein Punkt reicht für Mini, alle zusammen zählen voll.${h.id === 'sleep' ? ' An Nachtdiensttagen und am Tag danach zeigt die App eigene Punkte.' : ''}</p>` : `<label>Voll<textarea data-h="${h.id}" data-f="full" style="min-height:56px">${esc(h.full)}</textarea></label><label>Mini<textarea data-h="${h.id}" data-f="mini" style="min-height:56px">${esc(h.mini)}</textarea></label>`}`}`;

/* ---------- Heute ---------- */
function vToday() {
  const t = today(), c = challenge(S, t), y = addDays(t, -1);
  if (viewDay && viewDay !== y) viewDay = null;
  const d = viewDay || t, before = t < S.start, st = c.status[d];
  const head = before
    ? `<div><div class="num day" style="font-size:96px">${diff(t, S.start)}</div><div class="of">${diff(t, S.start) === 1 ? 'Tag' : 'Tage'} bis zum Start am ${dateDe(S.start)}</div></div>`
    : `<div><div class="num day">${c.done ? 75 : c.count}</div><div class="of">${c.done ? 'von 75. Geschafft!' : `von 75 Tagen`}</div></div>`;
  const last = c.status[y] === 'break' || (c.breaks && c.count === 0);
  const again = last && !before && !c.done ? `<div class="note" style="margin-top:10px"><h3>Neuer Anlauf ab Tag 1</h3><p class="m">Deine beste Serie bisher: ${plural(c.best, 'Tag', 'Tage')}. Trainings, Läufe und Gewicht bleiben gespeichert. Jetzt zählt nur, direkt wieder einzusteigen.</p></div>` : '';
  let msg = '';
  if (c.done) msg = `<div class="note hot"><h2>Kauf dir die Gaggia.</h2><p>Du hast 75 Tage durchgezogen, seit dem ${dateDe(c.done)} gehört sie dir. Deine Gewohnheiten kannst du hier weiter abhaken.</p></div>`;
  else if (!viewDay && c.status[y] === 'pending') msg = `<div class="note hot"><h3>Gestern ist noch offen</h3><p class="m" style="margin:4px 0 12px">Bis heute Nacht kannst du nachtragen, danach ${c.left ? 'kostet der Tag einen Joker' : 'reißt die Serie'}.</p><button data-a="viewday" data-d="${y}">Gestern nachtragen</button></div>`;
  else if (again) msg = '';
  else if (c.status[y] === 'joker' && st === 'today') msg = `<div class="note"><h3>Gestern war ein Joker</h3><p class="m">Kein Problem, dafür ist er da. Wer direkt am nächsten Tag weitermacht, bleibt dran. Mini reicht.</p></div>`;
  else if (S.why && st === 'today' && !Object.keys((S.days[d] || {}).h || {}).length) msg = `<p style="font-size:18px;font-weight:500">„${esc(S.why)}“</p>`;
  const joker = (S.days[d] || {}).joker;
  const title = viewDay ? `Gestern, ${dateDe(d)}` : dateDe(t, { weekday: 'long', day: 'numeric', month: 'long' });
  const list = before
    ? `<section><h2>Bis dahin</h2><div class="list"><div class="row"><div class="g"><h3>Woche planen</h3><p class="m">Dienste eintragen, Trainings verteilen</p></div><button data-a="planweek" data-off="${monday(S.start) === monday(t) ? 0 : 1}">Planen</button></div><div class="row"><div class="g"><h3>Probetraining</h3><p class="m">Startgewichte finden, zählt noch nicht</p></div><button data-a="tab" data-id="training">Öffnen</button></div></div></section>`
    : joker ? `<div class="box" style="margin-top:22px"><h3>Joker für diesen Tag gesetzt</h3><p class="m" style="margin:4px 0 12px">Die Serie bleibt, der Tag zählt nicht mit. Erhol dich.</p><button data-a="joker-undo" data-d="${d}">Zurücknehmen</button></div>`
      : `<section style="margin-top:22px"><h2>${title}</h2><div class="list">${habitsOn(S, d).map(h => vHabit(h, d)).join('')}</div>${!c.done && c.left > 0 && !dayLevel(S, d) ? `<button class="txt" data-a="joker" data-d="${d}">Geht heute gar nichts? Joker einsetzen (${c.left} übrig)</button>` : ''}</section>`;
  const w = S.weights.find(x => x.d === t);
  const canOff = N && !N.canNotify() ? `<div class="note" style="margin-top:16px"><h3>Erinnerungen sind ausgeschaltet</h3><button style="margin-top:10px" data-a="notify">Einschalten</button></div>` : '';
  return `<div class="row top"><h1 class="g" style="font-size:19px">${viewDay ? `<button class="txt" data-a="viewday" data-d="">${icon(I.left)}Heute</button>` : '75 Tage'}</h1><button data-a="tab" data-id="ziel">Übersicht</button><button class="sq" data-a="settings" aria-label="Einstellungen">${icon(I.gear)}</button></div>
    <div class="hero" data-a="tab" data-id="ziel">${head}${art('machine', c.done ? 1 : c.count / GOAL, `Gaggia, zu ${Math.round((c.done ? 1 : c.count / GOAL) * 100)} Prozent farbig`)}</div>
    ${msg || again ? `<div style="margin-top:20px">${msg}${again}</div>` : ''}${canOff}${newVersion() && !viewDay ? `<div class="note stack" style="margin-top:16px">${vUpdate()}</div>` : ''}${list}
    ${viewDay || !S.setup ? '' : vCoach()}
    ${viewDay ? '' : `<section><h2>Gewicht</h2><form class="row" data-form="weight"><input class="g" inputmode="decimal" name="kg" aria-label="Gewicht in kg" placeholder="Heute in kg" value="${w ? de(w.kg) : ''}"><button>Speichern</button></form></section>`}`;
}
function vCoach() {
  const c = coach(S, today());
  return `<section><h2>Dein Trainer</h2><div class="box stack"><div><h3>${c.t}</h3><p>${c.x}</p></div>${c.a ? `<button data-a="tab" data-id="${c.a}">${nav.find(n => n[0] === c.a)[1]} öffnen</button>` : ''}</div></section>`;
}
function vRest(d) {
  const f = nextFlex(S), done = S.flex.some(x => x.d === d), sh = dayPlan(S, d).s, name = restName(S, d);
  return `<div class="habit"><h3>${name}<span class="tag">Zählt automatisch</span></h3><p class="m">${sh === 'N' || sh === 'D' ? 'Kein Training nötig. Hak nur Ernährung und Schlaf ab.' : done ? 'Beweglichkeit ist auch erledigt.' : 'Deine Muskeln bauen heute auf. Wenn du magst, mach etwas für die Beweglichkeit.'}</p>
    ${!done && d === today() && sh !== 'N' && sh !== 'D' ? `<button class="wide" style="margin-top:12px" data-a="flex" data-id="${f.id}">${f.name}, ${flexMinutes(f)} Min.</button>` : ''}<button class="txt" data-a="editday" data-d="${d}">${d === today() ? 'Heute' : 'Gestern'} anders planen</button></div>`;
}
const restName = (S, d) => dayPlan(S, d).s === 'N' ? 'Nachtdienst' : dayPlan(S, d).s === 'D' ? 'Tagdienst' : afterDuty(S, d) ? 'Erholung nach dem Dienst' : 'Ruhetag';
function vChecks(h, d) {
  const list = checksOf(S, h, d);
  const day0 = S.days[d] || {}, c = (day0.c || {})[h.id] || [], lv = (day0.h || {})[h.id] || 0;
  return `<div class="habit"><h3>${esc(h.name)}${lv ? `<span class="tag">${lv === 2 ? 'Voll' : 'Mini'}</span>` : ''}</h3><p class="m">Ein Punkt reicht, alle ${list.length} zählen voll.</p>
    <div class="checks">${list.map((x, i) => { const on = c.includes(i) || lv === 2; return `<button data-a="check" data-h="${h.id}" data-d="${d}" data-i="${i}" aria-pressed="${on}"><i>${on ? icon(I.check) : ''}</i>${esc(x)}</button>`; }).join('')}</div></div>`;
}
/** Erledigtes klappt zusammen, damit nur noch Offenes Platz braucht. */
let opened = '';
const vDone = (h, d, name, lv) => `<div class="row"><h3 class="g">${name}</h3><span class="tag ok">${icon(I.check)}${lv === 2 ? 'Voll' : 'Mini'}</span><button class="txt" data-a="open" data-id="${h.id + d}">Ändern</button></div>`;
function vHabit(h, d) {
  const got = ((S.days[d] || {}).h || {})[h.id] || 0;
  if (tab === 'heute' && opened !== h.id + d && (got === 2 || (got && !h.checks))) return vDone(h, d, h.id === 'move' ? TYPES[dayPlan(S, d).t].name : esc(h.name), got);
  if (h.checks) return vChecks(h, d);
  if (h.id === 'move' && dayPlan(S, d).t === 'ruhe' && !((S.days[d] || {}).h || {}).move) return vRest(d);
  const lv = ((S.days[d] || {}).h || {})[h.id] || 0, mv = h.id === 'move', p = mv ? dayPlan(S, d) : null, T = p && TYPES[p.t];
  const t = today(), runWeek = Math.min(10, S.runs.filter(r => r.d < d && r.min >= 20).length);
  const full = mv ? (p.t === 'lauf' ? RUN_PLAN[runWeek] : T.full) : h.full, mini = mv ? T.mini : h.mini;
  const only = mv && p.t === 'kraftmini', extra = [];
  if (mv && !lv && d === t) {
    if (isStrength(p.t)) extra.push(`<button class="pri wide" style="margin-top:12px" data-a="${S.draft ? 'resume' : 'start'}" data-id="${only ? 'mini' : nextRoutine(S).id}">${S.draft ? 'Training fortsetzen' : only ? 'Mini-Training starten' : `${esc(nextRoutine(S).name)} starten`}</button>`);
    if (p.t === 'lauf') extra.push('<button class="pri wide" style="margin-top:12px" data-a="run">Lauf eintragen</button>');
  }
  return `<div class="habit"><h3>${mv ? `${T.name}${p.at && !lv ? `<span class="m" style="font-weight:500">${p.at} Uhr</span>` : ''}` : esc(h.name)}</h3>
    ${!mv && h.cue && !lv ? `<p class="m">${esc(h.cue)}</p>` : ''}
    ${lv ? '' : `<div class="opts">${only ? '' : `<div><b>Voll:</b> ${esc(full)}</div>`}<div><b>Mini:</b> ${esc(mini)}</div></div>`}${extra.join('')}
    <div class="seg" role="group" aria-label="${esc(h.name)}"><button data-a="habit" data-h="${h.id}" data-d="${d}" data-n="1" aria-pressed="${lv === 1}">Mini geschafft</button>${only ? '' : `<button data-a="habit" data-h="${h.id}" data-d="${d}" data-n="2" aria-pressed="${lv === 2}">Voll geschafft</button>`}</div>
    ${mv && !lv ? `<button class="txt" data-a="editday" data-d="${d}">Heute anders planen</button>`.replace('Heute', d === t ? 'Heute' : 'Gestern') : ''}</div>`;
}

/** Setzt eine Gewohnheit und meldet, wenn der Tag damit steht. */
function setHabit(d, id, lv, quiet) {
  const t = today(), before = challenge(S, t), h = day(d).h, was = dayLevel(S, d);
  if (lv) h[id] = lv; else delete h[id];
  save();
  const c = challenge(S, t);
  if (!was && dayLevel(S, d) && d >= S.start && !before.done) {
    const m = MILESTONES.find(x => x[0] === c.count && c.count > before.count);
    if (m) setTimeout(() => sheet(() => [`Tag ${m[0]}`, `<div class="stack"><div style="max-width:220px;margin:auto">${art('machine', c.count / GOAL, `Gaggia, Tag ${c.count} von 75`)}</div><h1>${m[1]}</h1><p>${m[0] === 75 ? 'Du hast es durchgezogen. Bestell dir die Gaggia Classic E24, sie ist verdient.' : `${plural(c.used, 'Joker', 'Joker')} eingesetzt, noch ${GOAL - c.count} Tage.`}</p><button class="pri wide" data-a="close">Weiter</button></div>`]), 350);
    else if (!quiet) toast(c.status[addDays(d, -1)] === 'joker' ? `Direkt zurückgekommen. Tag ${c.count} steht.` : `Tag ${c.count} steht, noch ${GOAL - c.count}.`);
  }
}

/* ---------- Woche ---------- */
function vWeek() {
  const t = today(), mon = addDays(monday(t), weekOff * 7), p = weekPlan(S, mon), w = S.weeks[mon], c = challenge(S, t), need = strengthNeeded(S, mon);
  const doneK = p.filter((x, i) => { const d = addDays(mon, i); return S.workouts.some(q => q.date === d) || (isStrength(x.t) && ((S.days[d] || {}).h || {}).move); }).length, runs = S.runs.filter(r => r.d >= mon && r.d <= addDays(mon, 6));
  const prev = addDays(mon, -7), rv = weekOff === 0 && wday(t) === 6 ? mon : weekOff === 0 && wday(t) < 2 ? prev : null;
  const label = { full: 'Voll', mini: 'Mini', joker: 'Joker', break: 'Verpasst', bonus: 'Extra' };
  return `<div class="row top"><button class="sq" data-a="week" data-n="-1" aria-label="Vorherige Woche" ${weekOff <= -1 ? 'disabled' : ''}>${icon(I.left)}</button><div style="text-align:center"><h1 style="font-size:21px">${weekOff === 0 ? 'Diese Woche' : weekOff === 1 ? 'Nächste Woche' : weekOff === -1 ? 'Letzte Woche' : `Ab ${dateDe(mon)}`}</h1><p class="m">${shortDe(mon)} bis ${shortDe(addDays(mon, 6))}</p></div><button class="sq" data-a="week" data-n="1" aria-label="Nächste Woche" ${weekOff >= 4 ? 'disabled' : ''}>${icon(I.right)}</button></div>
    ${weekOff >= 0 ? (w && w.planned ? '' : `<div class="note" style="margin-bottom:14px"><h3>Noch nicht geplant</h3><p class="m" style="margin:4px 0 12px">Trag deine Dienste ein, dann passt der Vorschlag unten zu deiner Woche.</p><button class="pri wide" data-a="planweek">Dienste eintragen und planen</button></div>`) : ''}
    <div class="list wk">${p.map((x, i) => {
      const d = addDays(mon, i), st = c.status[d], off = d < S.start, lv = ((S.days[d] || {}).h || {}).move;
      return `<button data-a="editday" data-d="${d}" class="${d === t ? 'now' : ''}" ${d < addDays(t, -1) || off ? 'disabled' : ''}><span class="num d">${WD[i]}<small>${+d.slice(8)}.</small></span><span class="g"><b>${off ? 'Vor dem Start' : x.t === 'ruhe' ? restName({ weeks: { ...S.weeks, [mon]: { p } }, start: S.start }, d) : TYPES[x.t].name}</b>${off ? '' : `<span class="m">${x.t === 'ruhe' ? 'Zählt automatisch' : `${x.at || ''}${x.at ? ' Uhr' : ''}`}${x.t === 'kraft' ? ', 45 bis 60 Min.' : ''}</span>`}</span>${x.s && !(x.t === 'ruhe' && 'ND'.includes(x.s)) ? `<span class="tag">${SHIFTS[x.s]}</span>` : ''}${label[st] ? `<span class="tag">${label[st]}</span>` : lv ? `<span class="tag">Bewegt</span>` : ''}</button>`;
    }).join('')}</div>
    <div class="box" style="margin-top:14px"><div class="row"><div class="g"><b>Kraft: ${doneK} von ${need || 3} gemacht</b></div><span class="m">${plural(runs.length, 'Lauf', 'Läufe')}, ${de(runs.reduce((s, r) => s + (r.km || 0), 0))} km</span></div><div class="bar" style="margin-top:10px"><i style="width:${Math.min(100, doneK / (need || 3) * 100)}%"></i></div></div>
    ${weekOff >= 0 && w && w.planned ? '<button class="wide" style="margin-top:12px" data-a="planweek">Dienste ändern, neu verteilen</button>' : ''}
    ${rv && addDays(rv, 6) >= S.start ? vReview(rv) : ''}`;
}
function vReview(mon) {
  const r = (S.weeks[mon] || {}).review;
  if (r && !ed) return `<section><h2>Rückblick ${shortDe(mon)} bis ${shortDe(addDays(mon, 6))}</h2><div class="box stack"><p><b>Geholfen hat:</b> ${esc(r.good) || 'nichts notiert'}</p><p><b>Plan für Hindernisse:</b> ${esc(r.plan) || 'nichts notiert'}</p></div></section>`;
  return `<section><h2>Rückblick ${shortDe(mon)} bis ${shortDe(addDays(mon, 6))}</h2><form class="box stack" data-form="review" data-mon="${mon}"><label>Was hat geholfen?<textarea name="good"></textarea></label><label>Was kam dazwischen, und was machst du dann?<textarea name="plan" placeholder="Wenn ich nach dem Dienst zu müde bin, dann mache ich zuerst die Mini-Version."></textarea></label>
    <p style="font-weight:600">Wie automatisch läuft es schon?</p>${habitsOn(S, today()).map(h => `<label style="font-weight:500">${esc(h.name)}<input type="range" min="1" max="7" value="${lastAuto(h.id) || 2}" name="a_${h.id}"></label>`).join('')}<div class="row m" style="justify-content:space-between"><span>Ich muss mich zwingen</span><span>Mache ich von selbst</span></div><button class="pri wide">Rückblick speichern</button></form></section>`;
}
const lastAuto = id => { const a = S.auto.filter(x => id in x.v); return a.length ? a[a.length - 1].v[id] : null; };

function sPlanWeek() {
  const { mon, s, from } = ed;
  return [`Dienste ab ${dateDe(mon)}`, `<div class="stack"><div>${s.map((v, i) => i < from ? '' : `<div class="shift"><span class="num" style="font-size:20px">${WD[i]}</span>${SHIFT_KEYS.map(k => chip(v === k, 'shift', `data-i="${i}" data-k="${k}"`, SHIFTS[k])).join('')}</div>`).join('')}</div>
    <p class="m">Zwischen zwei Krafttagen liegt möglichst immer ein Tag ohne Kraft. Normal heißt frei ab 14 Uhr, Training um 15:30. Im Nachtdienst ist Pause, am Tag danach und nach einem Tagdienst gibt es höchstens Mini-Kraft. Den Tag nach der Nacht kannst du leer lassen.</p><button class="pri wide" data-a="plan-go">Woche verteilen</button></div>`];
}
function sEditDay() {
  const { d, x, move } = ed, mon = monday(d), t = today(), p = weekPlan(S, mon).map((q, i) => i === wday(d) ? x : i === move ? { ...q, t: 'kraft' } : q);
  const need = strengthNeeded(S, mon, p), lack = strengthPlanned(p) < need && d >= S.start;
  const free = p.map((q, i) => ({ q, i, dd: addDays(mon, i) })).filter(o => o.i !== wday(d) && o.dd >= t && o.dd >= S.start && o.q.s !== 'N' && !isStrength(o.q.t) && !((S.days[o.dd] || {}).h || {}).move);
  ed.ok = !lack;
  return [dateDe(d, { weekday: 'long', day: 'numeric', month: 'long' }), `<div class="stack"><div><p class="m" style="margin-bottom:8px">Dienst</p><div class="chips">${SHIFT_KEYS.map(k => chip(x.s === k, 'ed-s', `data-k="${k}"`, SHIFTS[k])).join('')}</div></div>
    <div><p class="m" style="margin-bottom:8px">Bewegung</p><div class="chips">${Object.entries(TYPES).map(([k, T]) => chip(x.t === k, 'ed-t', `data-k="${k}"`, T.short)).join('')}</div></div>
    <label>Uhrzeit<input type="time" data-f="edat" value="${x.at || ''}"></label>
    ${lack ? `<div class="note"><h3>Damit fehlt eine Krafteinheit</h3>${free.length ? `<p class="m" style="margin:4px 0 10px">Auf welchen Tag soll sie?</p><div class="chips">${free.map(o => `<button data-a="ed-move" data-i="${o.i}">${WDL[o.i]}</button>`).join('')}</div>` : '<p class="m">Kein anderer Tag ist mehr frei. Du kannst trotzdem speichern oder Mini-Kraft nehmen, die dauert zehn Minuten.</p>'}</div>` : ''}
    ${move != null ? `<p class="m">Die Krafteinheit wandert auf ${WDL[move]}.</p>` : ''}
    <button class="pri wide" data-a="ed-save" ${lack && free.length ? 'disabled' : ''}>Speichern</button></div>`];
}

/* ---------- Training ---------- */
function vTraining() {
  const nx = nextRoutine(S), t = today(), mon = monday(t), vol = weekVolume(S, mon), ease = easingIn(S, t);
  const runs = [...S.runs].sort((a, b) => b.d.localeCompare(a.d)), log = [...S.workouts].sort((a, b) => b.end - a.end);
  return `<div class="row top"><h1>Training</h1><button data-a="routines">Pläne ändern</button></div>
    ${S.draft ? `<div class="note hot"><h2>${esc(S.draft.name)} läuft</h2><p class="m" style="margin:4px 0 12px">Deine Eingaben sind gespeichert.</p><button data-a="resume">Fortsetzen</button></div>` : `<div class="box stack"><div><p class="m">Als Nächstes dran</p><h2>${esc(nx.name)}</h2><p class="m">${nx.ex.map(x => esc(exById(S, x.e).name)).join(', ')}</p></div><button class="pri wide" data-a="start" data-id="${nx.id}">Starten</button></div>
    <div class="chips" style="margin-top:12px">${S.routines.filter(r => r.id !== nx.id).map(r => `<button data-a="start" data-id="${r.id}">${esc(r.name)}</button>`).join('')}<button data-a="start" data-id="free">Freies Training</button></div>`}
    ${ease ? '<p class="m" style="margin-top:12px">In den ersten zwei Wochen nur zwei Sätze pro Übung. Wähle ein Gewicht, das sich leicht anfühlt, und lerne die Bewegung. Steigern kommt danach von allein.</p>' : ''}
    <section><h2>Beweglichkeit</h2><div class="list">${FLEX.map(f => `<div class="row"><div class="g"><b>${f.name}</b><p class="m">${flexMinutes(f)} Min., ${f.ex.length} Übungen</p></div><button data-a="flex" data-id="${f.id}">Starten</button></div>`).join('')}</div><p class="m" style="margin-top:8px">Diese Woche ${S.flex.filter(f => f.d >= mon).length} von ${FLEX_GOAL}. Am besten an Ruhetagen oder nach dem Training, nicht direkt davor.</p></section>
    <section><h2>Sätze pro Muskel diese Woche</h2><div class="box">${Object.entries(MUSCLES).map(([k, n]) => `<div class="row" style="margin:7px 0"><span style="width:150px">${n}</span><div class="bar g"><i style="width:${Math.min(100, (vol[k] || 0) * 10)}%"></i></div><span class="num" style="width:34px;text-align:right;font-size:18px">${de(vol[k] || 0)}</span></div>`).join('')}<p class="m" style="margin-top:10px">Voller Balken: 10 Sätze, der Richtwert für große Muskelgruppen. Mitarbeitende Muskeln zählen halb.</p></div></section>
    <section><h2>Laufen</h2><div class="box stack"><p>${runs.length ? `Zuletzt am ${dateDe(runs[0].d)}: ${de(runs[0].min, 0)} Min.${runs[0].km ? `, ${de(runs[0].km, 2)} km` : ''}` : 'Noch kein Lauf eingetragen.'}</p><p class="m">Locker heißt: Du kannst noch in ganzen Sätzen reden. Das ist die Grundlage für den Halbmarathon.</p><button class="wide" data-a="run">Lauf eintragen</button></div>
      ${runs.length ? `<div class="list" style="margin-top:10px">${runs.slice(0, 5).map(r => `<div class="row"><div class="g"><b>${shortDe(r.d)}</b> <span class="m">${de(r.min, 0)} Min.${r.km ? `, ${de(r.km, 2)} km, ${pace(r)}` : ''}</span></div><button class="txt" data-a="del" data-k="runs" data-id="${r.id}">Löschen</button></div>`).join('')}</div>` : ''}</section>
    <section><h2>Übungen und Verlauf</h2><button class="wide" data-a="exlist">Alle Übungen ansehen</button>
      ${log.length ? `<div class="list" style="margin-top:10px">${log.slice(0, 8).map(w => `<div class="row"><div class="g"><b>${esc(w.name)}</b><p class="m">${dateDe(w.date)}, ${plural(w.ex.reduce((s, x) => s + doneSets(x).length, 0), 'Satz', 'Sätze')}, ${Math.max(1, Math.round((w.end - w.start) / 6e4))} Min.</p></div><button data-a="wo-show" data-id="${w.id}">Ansehen</button></div>`).join('')}</div>` : ''}</section>`;
}
const pace = r => { const s = Math.round(r.min * 60 / r.km); return `${Math.floor(s / 60)}:${p2(s % 60)} Min./km`; };
const setText = (s, kind) => kind === 'sec' ? `${s.r} s` : s.w ? `${de(s.w, 2)} kg × ${s.r}` : `${s.r}×`;

function vWorkout() {
  const w = S.draft;
  return `<div class="row top"><button class="sq" data-a="wo-leave" aria-label="Zurück, Training bleibt offen">${icon(I.left)}</button><h1 style="font-size:22px">${esc(w.name)}</h1><button class="txt warn" data-a="wo-drop">${ed === 'drop' ? 'Sicher?' : 'Verwerfen'}</button></div>
    <p class="m">Erst 5 Minuten Rad oder Laufband, dann je Gerät ein leichter Satz zum Aufwärmen. Hör auf, wenn noch ein bis drei saubere Wiederholungen möglich wären. Nutze immer den vollen Weg.</p>
    ${w.ex.map((x, xi) => {
      const e = exById(S, x.e), h = history(S, x.e)[0], pr = progression(S, x.e, x.lo, x.hi), bw = e.kind !== 'kg';
      return `<section class="box" style="margin-top:14px"><div class="row"><div class="g"><h2>${esc(e.name)}</h2><p class="m">Ziel: ${x.sets.length} × ${x.lo} bis ${x.hi}${e.kind === 'sec' ? ' Sekunden' : ''}</p></div><button class="txt" data-a="wo-ex" data-x="${xi}">Ändern</button></div>${HOWTO[x.e] ? `<button class="txt" data-a="howto" data-id="${x.e}">So geht es</button>` : ''}
        ${h ? `<p class="m">Letztes Mal: ${h.sets.map(s => setText(s, e.kind)).join(', ')}</p>` : `<p class="m">${bw ? 'Erstes Mal: Mach so viele, wie sauber gehen.' : 'Erstes Mal: Taste dich mit einem leichten Aufwärmsatz heran.'}</p>`}
        ${pr && !(pr.up && x.sets.some(q => q.w >= pr.w)) ? pr.up ? `<button style="margin-top:10px" class="wide" data-a="wo-up" data-x="${xi}">Alles geschafft. Auf ${de(pr.w, 2)} kg steigern</button>` : `<p class="m">${pr.text}.</p>`.replace('..', '.') : ''}
        <div class="set h"><span></span><span>${e.kind === 'sec' ? '' : bw ? 'Zusatz-kg' : 'kg'}</span><span>${e.kind === 'sec' ? 'Sekunden' : 'Wdh.'}</span><span></span></div>
        ${x.sets.map((s, si) => `<div class="set ${s.done ? 'done' : ''}"><span class="num" style="font-size:20px">${si + 1}</span>${e.kind === 'sec' ? '<span></span>' : `<input inputmode="decimal" data-x="${xi}" data-s="${si}" data-f="w" value="${s.w ?? '' ? de(s.w, 2) : ''}" aria-label="${esc(e.name)}, Satz ${si + 1}, Gewicht" placeholder="${bw ? '0' : 'kg'}">`}<input inputmode="numeric" data-x="${xi}" data-s="${si}" data-f="r" value="${s.r ?? ''}" aria-label="${esc(e.name)}, Satz ${si + 1}, ${e.kind === 'sec' ? 'Sekunden' : 'Wiederholungen'}" placeholder="${x.lo}"><button class="sq" data-a="wo-set" data-x="${xi}" data-s="${si}" aria-pressed="${s.done}" aria-label="Satz ${si + 1} geschafft">${icon(I.check)}</button></div>`).join('')}
        <div class="row" style="margin-top:8px"><button class="txt" data-a="wo-add" data-x="${xi}">Satz dazu</button>${x.sets.length > 1 ? `<button class="txt" data-a="wo-less" data-x="${xi}">Satz weg</button>` : ''}</div></section>`;
    }).join('')}
    <button class="wide" style="margin-top:14px" data-a="pick" data-to="workout">Übung hinzufügen</button>
    <button class="wide pri" style="margin-top:12px" data-a="wo-finish">Training abschließen</button>`;
}
function drawRest() {
  let el = $('.rest');
  if (!rest || !inWorkout) { if (el) el.remove(); return; }
  const left = Math.ceil((rest - Date.now()) / 1000);
  if (left <= 0) { rest = null; if (el) el.remove(); if (N && !document.hidden) N.vibrate(500); toast('Pause vorbei'); return; }
  if (!el) { el = document.createElement('div'); el.className = 'rest'; el.innerHTML = '<span>Pause</span><span class="num"></span><button data-a="rest-more">30 s mehr</button><button data-a="rest-skip">Weiter</button>'; document.body.append(el); }
  $('.num', el).textContent = `${Math.floor(left / 60)}:${p2(left % 60)}`;
}
setInterval(() => { if (rest) drawRest(); flexTick(); if (today() !== lastDay) { lastDay = today(); viewDay = null; freezeWeek(); render(); syncReminders(); } }, 250);
function setRest(ms) { rest = ms ? Date.now() + ms : null; if (N) N.rest(rest || 0); drawRest(); }

function openWorkout() { inWorkout = true; ed = null; if (N) N.keepAwake(true); render(true); }
function leaveWorkout() { inWorkout = false; ed = null; setRest(0); if (N) N.keepAwake(false); render(true); }
function finishWorkout() {
  const w = S.draft; w.ex.forEach(x => { x.sets = doneSets(x); }); w.ex = w.ex.filter(x => x.sets.length);
  const prs = w.ex.filter(x => { const old = Math.max(0, ...history(S, x.e).flatMap(h => h.sets.map(e1rm))); return old && Math.max(...x.sets.map(e1rm)) > old + .01; }).map(x => exById(S, x.e).name);
  w.end = Date.now(); S.workouts.push(w); S.draft = null;
  const d = w.date, mon = monday(d), p = weekPlan(S, mon), i = wday(d);
  // Ungeplantes Krafttraining: Der Tag im Plan wird zur Krafteinheit, damit die Woche richtig zählt.
  if (!isStrength(p[i].t)) S.weeks[mon] = { ...S.weeks[mon], p: p.map((q, j) => j === i ? { ...q, t: w.mini ? 'kraftmini' : 'kraft' } : q) };
  const lv = Math.max(((S.days[d] || {}).h || {}).move || 0, w.mini ? 1 : 2);
  leaveWorkout();
  if (d >= S.start) setHabit(d, 'move', lv, true); else save();
  tab = 'heute'; render(true);
  toast(prs.length ? `Gespeichert. Neue Bestleistung: ${prs.join(', ')}` : `Gespeichert: ${plural(w.ex.reduce((s, x) => s + x.sets.length, 0), 'Satz', 'Sätze')}. Stark.`);
}
const exRow = (e, a, extra = '') => `<div class="row"><div class="g"><b>${esc(e.name)}</b><p class="m">${MUSCLES[e.m]}, ${gearOf(e)}</p></div><button data-a="${a}" data-id="${e.id}">${extra}</button></div>`;
function sPick() {
  const q = (ed.q || '').toLowerCase(), l = allExercises(S).filter(e => (e.name + ' ' + MUSCLES[e.m]).toLowerCase().includes(q));
  return [ed.to === 'show' ? 'Übungen' : 'Übung wählen', `<div class="stack"><input data-f="q" placeholder="Suchen, z. B. Rücken" value="${esc(ed.q || '')}" aria-label="Übung suchen"><button class="wide" data-a="ex-new">Eigene Übung anlegen</button><div class="list" id="exl">${pickList(l)}</div></div>`];
}
const pickList = l => [...l].sort((a, b) => (gearOf(b) === 'Gerät') - (gearOf(a) === 'Gerät')).map(e => exRow(e, 'picked', ed.to === 'show' ? 'Verlauf' : 'Nehmen')).join('') || '<p class="m">Nichts gefunden. Leg sie als eigene Übung an.</p>';
function sNewEx() {
  return ['Eigene Übung', `<form class="stack" data-form="newex"><label>Name<input name="name" required maxlength="60" value="${esc(ed.q || '')}"></label><label>Hauptmuskel<select name="m">${Object.entries(MUSCLES).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label><label>Gezählt wird<select name="kind"><option value="kg">Gewicht und Wiederholungen</option><option value="bw">Körpergewicht und Wiederholungen</option><option value="sec">Sekunden</option></select></label><label>Gewichtsschritt beim Steigern in kg<input name="inc" inputmode="decimal" value="2,5"></label><button class="pri wide">Anlegen</button></form>`];
}
function sExercise() {
  const e = exById(S, ed.id), h = history(S, ed.id), pts = [...h].reverse().map(x => ({ d: x.date, v: Math.max(...x.sets.map(s => e.kind === 'kg' ? e1rm(s) : s.r)) }));
  return [esc(e.name), h.length ? `<div class="stack">${HOWTO[ed.id] ? `<p>${HOWTO[ed.id]}</p>` : ''}${pts.length > 1 ? `<p class="m">${e.kind === 'kg' ? 'Geschätztes Maximum für eine Wiederholung in kg' : e.kind === 'sec' ? 'Längster Satz in Sekunden' : 'Meiste Wiederholungen in einem Satz'}</p>${lineChart(pts)}` : ''}<div class="list">${h.slice(0, 20).map(x => `<div><b>${dateDe(x.date)}</b><p class="m">${x.sets.map(s => setText(s, e.kind)).join(', ')}</p></div>`).join('')}</div></div>` : `<div class="stack">${HOWTO[ed.id] ? `<p>${HOWTO[ed.id]}</p>` : ''}<p class="m">Noch nicht trainiert. Nach dem ersten Mal steht hier dein Verlauf.</p><a href="${videoLink(e.name)}">Videos dazu ansehen</a></div>`];
}
function sRun() {
  return ['Lauf eintragen', `<form class="stack" data-form="run"><label>Tag<input type="date" name="d" value="${today()}" max="${today()}" required></label><label>Dauer in Minuten<input name="min" inputmode="decimal" required placeholder="25"></label><label>Strecke in km <span class="m">(wenn du sie kennst)</span><input name="km" inputmode="decimal" placeholder="3,2"></label><p class="m">Ab 20 Minuten zählt der Lauf voll, darunter als Mini.</p><button class="pri wide">Speichern</button></form>`];
}
function sRoutines() {
  return ['Trainingspläne', `<div class="stack"><div class="list">${S.routines.map(r => `<div class="row"><div class="g"><b>${esc(r.name)}</b><p class="m">${plural(r.ex.length, 'Übung', 'Übungen')}</p></div><button data-a="rt-edit" data-id="${r.id}">Bearbeiten</button></div>`).join('')}</div><button class="wide" data-a="rt-new">Neuen Plan anlegen</button><p class="m">Pläne ohne „Mini“ wechseln sich der Reihe nach ab.</p></div>`];
}
function sRoutine() {
  const r = S.routines.find(x => x.id === ed.rt);
  return ['Plan bearbeiten', `<div class="stack"><label>Name<input data-f="rtname" value="${esc(r.name)}" maxlength="40"></label>${r.ex.map((x, i) => `<div class="box"><div class="row"><h3 class="g">${esc(exById(S, x.e).name)}</h3>${i ? `<button class="sq" data-a="rt-up" data-i="${i}" aria-label="Nach oben">${icon(I.up)}</button>` : ''}<button class="sq" data-a="rt-del" data-i="${i}" aria-label="Entfernen">${icon(I.x)}</button></div><div class="row" style="margin-top:10px"><label class="g m">Sätze<input inputmode="numeric" data-f="rt" data-i="${i}" data-k="sets" value="${x.sets}"></label><label class="g m">Wdh. von<input inputmode="numeric" data-f="rt" data-i="${i}" data-k="lo" value="${x.lo}"></label><label class="g m">bis<input inputmode="numeric" data-f="rt" data-i="${i}" data-k="hi" value="${x.hi}"></label></div></div>`).join('')}<button class="wide" data-a="pick" data-to="routine">Übung hinzufügen</button>${r.mini || S.routines.filter(q => !q.mini).length < 2 ? '' : `<button class="txt warn" data-a="rt-drop">${ed.sure ? 'Wirklich löschen?' : 'Plan löschen'}</button>`}<button class="pri wide" data-a="rt-back">Fertig</button></div>`];
}

/* ---------- Gewicht ---------- */
function vWeight() {
  const w = weightStatus(S), tr = weightTrend(S), t = today(), cur = S.weights.find(x => x.d === t), goalKg = S.startKg ? S.startKg - S.loseKg : null;
  return `<div class="row top"><h1>Ernährung</h1>${S.startKg ? '<button data-a="wgoal">Ziel ändern</button>' : ''}</div>
    <form class="row" data-form="weight"><input class="g" inputmode="decimal" name="kg" aria-label="Gewicht heute in kg" placeholder="Heute in kg" value="${cur ? de(cur.kg) : ''}"><button class="pri">Speichern</button></form>
    ${!w ? '<p class="m" style="margin-top:14px">Am besten morgens nach dem Aufstehen, vor dem Frühstück. Der erste Wert wird dein Startgewicht.</p>' : `
    <section class="box"><p class="m">Schnitt der letzten 7 Tage</p><div class="num big">${de(w.last.avg)} kg</div>
      ${tr.length > 1 ? lineChart(tr.map(x => ({ d: x.d, v: x.avg, raw: x.kg })), goalKg) + '<p class="m" style="margin-top:8px">Linie: 7-Tage-Schnitt. Punkte: einzelne Messungen.</p>' : ''}
      <div class="facts"><div><span class="num">${w.lost >= 0 ? de(w.lost) : '+' + de(-w.lost)} kg</span><span class="m">${w.lost >= 0 ? 'abgenommen' : 'über dem Start'}</span></div><div><span class="num">${w.perWeek === null ? 'ab 2 Wochen' : `${w.perWeek > 0 ? '−' : '+'}${de(Math.abs(w.perWeek), 2)} kg`}</span><span class="m">pro Woche</span></div><div><span class="num">${w.done ? 'Erreicht' : `${de(w.left)} kg`}</span><span class="m">bis ${de(goalKg)} kg</span></div><div><span class="num">${Math.round(1.6 * goalKg)} bis ${Math.round(1.6 * w.last.avg)} g</span><span class="m">Eiweiß am Tag</span></div></div>
      ${w.tooFast ? '<p style="margin-top:14px;color:var(--warn);font-weight:500">Das geht gerade schneller als 1 Prozent pro Woche. Iss etwas mehr, sonst verlierst du auch Muskeln.</p>' : ''}</section>
    <section class="rewards" style="grid-template-columns:110px 1fr;align-items:center"><div>${art('grinder', w.done ? 1 : w.pct, `Mühle, zu ${Math.round(w.pct * 100)} Prozent farbig`)}</div><div><h2>${w.done ? 'Kauf dir die DF54.' : 'Die DF54 wartet'}</h2><p class="m">${w.done ? 'Dein Schnitt liegt am Ziel. Verdient.' : `Realistisch sind rund 0,5 kg pro Woche. Bei deinem Tempo sind es noch etwa ${plural(w.weeks, 'Woche', 'Wochen')}. Die Mühle hat kein Ablaufdatum, sie darf später kommen als die Gaggia.`}</p></div></section>`}
    ${vMeasures()}
    <section><h2>Wenn es schwierig wird</h2><div class="list">${TIPS.map(([n, l]) => `<details><summary>${n}</summary><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></details>`).join('')}</div></section>
    <section><h2>Einfache Mahlzeiten</h2><div class="list">${MEALS.map(([n, x, p]) => `<div class="row"><div class="g"><b>${n}</b><p class="m">${x}</p></div><span class="num" style="font-size:19px;white-space:nowrap">ca. ${p} g</span></div>`).join('')}</div><p class="m" style="margin-top:8px">Die Zahl ist das Eiweiß pro Portion.</p></section>
    ${!w ? '' : `<section><div class="list"><details><summary>Letzte Messungen</summary>${[...tr].reverse().slice(0, 14).map(x => `<div class="row"><span class="g">${dateDe(x.d)}</span><b class="num" style="font-size:20px">${de(x.kg)} kg</b><button class="txt" data-a="del" data-k="weights" data-id="${x.d}">Löschen</button></div>`).join('')}</details></div></section>`}`;
}
/* ---------- Schlaf ---------- */
function vSleep() {
  const t = today(), q = sleepPlan(S, t), h = habitsOn(S, t).find(x => x.id === 'sleep'), l = S.sleeps.find(x => x.d === t), wk = S.sleeps.filter(x => diff(x.d, t) < 7), avg = wk.reduce((s, x) => s + x.h, 0) / wk.length;
  const rows = q.kind === 'duty' ? [['Mittag und Abend', 'Richtig essen'], ['Ruhige Phase', 'Hinlegen, auch 20 Minuten zählen'], ['Ab 0 Uhr', 'Kein Koffein mehr'], ['9 Uhr', 'Heim mit Bahn, Taxi oder Mitfahrt']]
    : q.kind === 'after' ? [['Vormittag', 'Gleich schlafen, dunkel und kühl'], ['13 Uhr', 'Spätestens aufstehen, dann ans Tageslicht'], [q.wind, 'Licht dimmen, Handy weg'], [q.bed, 'Ganz normal ins Bett']]
      : [[q.coffee, 'Letzter Kaffee'], [q.wind, 'Licht dimmen, runterfahren'], [q.bed, 'Ins Bett'], [q.wake, 'Aufstehen']];
  return `<div class="row top"><h1>Schlaf</h1><button data-a="wake">Aufstehzeit</button></div>
    <div class="list">${rows.map(([a, b]) => `<div class="row"><span class="num" style="font-size:${/^\d\d:/.test(a) ? 24 : 19}px;width:${/^\d\d:/.test(rows[0][0]) ? 70 : 118}px">${a}</span><span class="g">${b}</span></div>`).join('')}</div>
    <p class="m" style="margin-top:8px">${q.kind === 'duty' ? 'Dein Plan für den 25-Stunden-Dienst.' : q.kind === 'after' ? 'Dein Plan für den Tag nach dem Dienst.' : `So kommst du auf ${de(S.sleep.hours)} Stunden Schlaf.`}</p>
    <section><h2>Wie lange hast du geschlafen?</h2><div class="hours" role="group" aria-label="Stunden Schlaf">${[4, 5, 6, 7, 8, 9].map(n => chip(l && l.h === n, 'slept', `data-n="${n}"`, n === 4 ? '≤4' : n === 9 ? '9+' : n)).join('')}</div><p class="m" style="margin-top:8px">${wk.length ? `Schnitt der letzten 7 Tage: ${de(avg)} Stunden aus ${plural(wk.length, 'Eintrag', 'Einträgen')}.` : 'Ein Tipp am Morgen genügt.'}${wk.length > 3 && avg < 6.5 ? ' Das ist zu wenig für Abnehmen und Muskelaufbau. Fang mit 30 Minuten früher an.' : ''}</p></section>
    ${h ? `<section><h2>Heute abhaken</h2>${t < S.start ? '<p class="m">Ab dem ersten Tag hakst du hier drei kurze Punkte ab.</p>' : `<div class="list">${vHabit(h, t)}</div>`}</section>` : ''}
    <section><h2>Schlafzimmer einmal einrichten</h2><div class="box"><div class="checks" style="margin:0">${ROOM.map((x, i) => `<button data-a="room" data-i="${i}" aria-pressed="${S.room.includes(i)}"><i>${S.room.includes(i) ? icon(I.check) : ''}</i>${x}</button>`).join('')}</div></div></section>
    <section><h2>Was wirklich hilft</h2><div class="list">${SLEEP_TIPS.map(([n, e, l]) => `<details><summary><span>${n}<span class="m" style="display:block;font-weight:500">${e}</span></span></summary><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></details>`).join('')}</div></section>
    <section><div class="box"><h3>Wann zum Arzt</h3><p style="margin-top:4px">Wenn du laut schnarchst und dabei Atempausen hast, tagsüber ungewollt einnickst oder über drei Monate mehrmals pro Woche schlecht schläfst.</p></div></section>`;
}
/** Eine Linie, optional Rohwerte als Punkte und eine Ziellinie. Antippen zeigt den Wert. */
function lineChart(pts, goal) {
  const W = 340, H = 170, L = 34, R = 10, T = 14, B = 24, all = pts.flatMap(p => [p.v, p.raw ?? p.v]).concat(goal ?? []);
  let lo = Math.min(...all), hi = Math.max(...all); const pad = Math.max((hi - lo) * .08, .5); lo -= pad; hi += pad;
  const n0 = num(pts[0].d), span = Math.max(1, num(pts[pts.length - 1].d) - n0), x = d => L + (num(d) - n0) / span * (W - L - R), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const raw = (hi - lo) / 3, st = [.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100].find(s => s >= raw) || 200, ticks = []; for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) ticks.push(v);
  return `<div class="chart" data-pts='${JSON.stringify(pts.map(p => [+(x(p.d) / W).toFixed(4), `${shortDe(p.d)} ${de(p.v)}${p.raw != null ? ` (${de(p.raw)})` : ''}`]))}'><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Verlauf von ${de(pts[0].v)} auf ${de(pts[pts.length - 1].v)}">
    ${ticks.map(v => `<path d="M${L} ${y(v)}H${W - R}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${de(v)}</text>`).join('')}
    ${goal != null ? `<path d="M${L} ${y(goal)}H${W - R}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${W - R}" y="${y(goal) - 5}" text-anchor="end">Ziel ${de(goal)}</text>` : ''}
    ${pts.map(p => p.raw != null ? `<circle cx="${x(p.d)}" cy="${y(p.raw)}" r="2.5" fill="var(--muted)" opacity=".6"/>` : '').join('')}
    <path d="M${pts.map(p => `${x(p.d).toFixed(1)} ${y(p.v).toFixed(1)}`).join('L')}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(pts[pts.length - 1].d)}" cy="${y(pts[pts.length - 1].v)}" r="4.5" fill="var(--acc)" stroke="var(--surface)" stroke-width="2"/>
    <path class="cur" stroke="var(--ink)" d=""/><text x="${L}" y="${H - 5}">${shortDe(pts[0].d)}</text><text x="${W - R}" y="${H - 5}" text-anchor="end">${shortDe(pts[pts.length - 1].d)}</text></svg></div>`;
}
function chartMove(e) {
  const c = e.target.closest && e.target.closest('.chart'); document.querySelectorAll('.chart .tip').forEach(t => { if (!c || !c.contains(t)) { t.parentNode.querySelector('.cur').setAttribute('d', ''); t.remove(); } });
  if (!c) return;
  const b = c.getBoundingClientRect(), f = (e.clientX - b.left) / b.width, p = JSON.parse(c.dataset.pts).reduce((a, q) => Math.abs(q[0] - f) < Math.abs(a[0] - f) ? q : a);
  let t = $('.tip', c); if (!t) { t = document.createElement('div'); t.className = 'tip'; c.append(t); }
  t.textContent = p[1]; t.style.left = Math.min(82, Math.max(18, p[0] * 100)) + '%'; $('.cur', c).setAttribute('d', `M${p[0] * 340} 14V146`);
}
addEventListener('pointerdown', chartMove); addEventListener('pointermove', chartMove);

/* ---------- Ziel ---------- */
function vGoal() {
  const t = today(), c = challenge(S, t), w = weightStatus(S), cells = [];
  for (let d = c.runStart; d <= t && !(c.done && d > c.done); d = addDays(d, 1)) if (c.status[d]) cells.push(c.status[d]);
  const jk = cells.filter(x => x === 'joker').length; while (cells.length < GOAL + jk) cells.push('');
  const nx = MILESTONES.find(m => m[0] > c.count), v = Object.values(c.status), au = habitsOn(S, t).map(h => ({ h, a: S.auto.filter(x => h.id in x.v).map(x => x.v[h.id]) })).filter(x => x.a.length);
  // Abgerundet: 100 Prozent stehen erst da, wenn das Ziel wirklich erreicht ist.
  const goalBar = (name, share, done, text) => { const p = done ? 100 : Math.min(99, Math.floor(share * 100 + 1e-9)); return `<div><div class="row"><b class="g">${name}</b><span class="num pct">${p} %</span></div><div class="bar goal" role="progressbar" aria-label="${name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i style="width:${p}%"></i></div><p class="m">${text}</p></div>`; };
  const card = (k, name, pct, text) => `<div class="box">${art(k, pct, `${name}, zu ${Math.round(pct * 100)} Prozent farbig`)}<h2>${name}</h2><p class="m" style="flex:1">${text}</p><button class="txt" style="align-self:flex-start" data-a="photo" data-id="${k}">${photos[k] ? 'Bild entfernen' : 'Eigenes Bild'}</button></div>`;
  return `<div class="row top"><button class="sq" data-a="tab" data-id="heute" aria-label="Zurück">${icon(I.left)}</button><h1 class="g">${c.done ? 'Geschafft' : `Tag ${c.count} von 75`}</h1><button class="sq" data-a="settings" aria-label="Einstellungen">${icon(I.gear)}</button></div>
    <div class="box stack" style="margin-bottom:12px">${goalBar('75 Tage', c.count / GOAL, c.done, `${c.count} von 75 Tagen`)}${goalBar(`${de(S.loseKg)} kg abnehmen`, w ? w.pct : 0, w && w.done, w ? `${de(Math.max(0, w.lost))} von ${de(S.loseKg)} kg` : 'Startet, sobald du dich zum ersten Mal wiegst.')}</div>
    <div class="box"><div class="beans" role="img" aria-label="${c.count} von 75 Tagen geschafft">${cells.map(x => `<i class="${x}"></i>`).join('')}</div>
      <div class="key">${[['full', 'Voll'], ['mini', 'Mini'], ['joker', 'Joker']].map(([k, n]) => `<span><span class="beans"><i class="${k}"></i></span>${n}</span>`).join('')}</div>
      <p style="margin-top:14px">${c.done ? `Tag 75 war am ${dateDe(c.done)}.` : `Voraussichtlich fertig am <b>${dateDe(c.finish, { weekday: 'long', day: 'numeric', month: 'long' })}</b>. Noch ${plural(c.left, 'Joker', 'Joker')}.`}</p>${nx && !c.done ? `<p class="m">Nächster Meilenstein: Tag ${nx[0]}. ${nx[1]}.</p>` : ''}</div>
    <section><h2>Deine Bereiche diese Woche</h2><div class="list areas"><div class="ah"><span></span>${WD.map(x => `<span>${x}</span>`).join('')}</div>${areas(S, monday(t), t).map(a => `<button data-a="area" data-id="${a.id}"><span class="an"><b>${esc(a.name)}</b><span class="m">${a.of ? `${a.n} von ${a.of}` : 'startet bald'}</span></span>${a.cells.map(x => `<i class="${x}"></i>`).join('')}</button>`).join('')}</div>
      <p class="m" style="margin-top:8px">Ein Strich ist ein Ruhetag, er zählt mit. Tippe auf einen Bereich für mehr.</p></section>
    <section><h2>Belohnungen</h2><div class="rewards">${card('machine', 'Gaggia Classic E24', c.done ? 1 : c.count / GOAL, c.done ? 'Verdient!' : `Noch ${plural(GOAL - c.count, 'Tag', 'Tage')}`)}${card('grinder', 'DF54', w ? (w.done ? 1 : w.pct) : 0, w ? (w.done ? 'Verdient!' : `Noch ${de(w.left)} kg`) : `Nach ${de(S.loseKg)} kg weniger`)}</div></section>
    <section><h2>Bisher</h2><div class="box"><div class="facts" style="margin:0">${[[v.filter(x => x === 'full').length, 'volle Tage'], [v.filter(x => x === 'mini').length, 'Mini-Tage'], [S.workouts.length, 'Krafttrainings'], [S.flex.length, 'Mal Beweglichkeit'], [de(S.runs.reduce((s, r) => s + (r.km || 0), 0)), 'km gelaufen']].map(([n, l]) => `<div><span class="num">${n}</span><span class="m">${l}</span></div>`).join('')}</div></div></section>
    ${au.length ? `<section><h2>Wie automatisch läuft es?</h2><div class="box">${au.map(({ h, a }) => `<div class="row" style="margin:8px 0"><span style="width:110px">${esc(h.name)}</span><div class="bar g"><i style="width:${a[a.length - 1] / 7 * 100}%"></i></div><span class="num" style="font-size:18px">${a[a.length - 1]} von 7</span></div>`).join('')}<p class="m">Aus deinem Rückblick am Sonntag.</p></div></section>` : ''}
    ${S.why ? `<section><h2>Dein Grund</h2><p style="font-size:18px">„${esc(S.why)}“</p></section>` : ''}
    <section><button class="wide" data-a="evidence">Warum die App so arbeitet</button></section>`;
}
function sArea() {
  const t = today(), h = S.habits.find(x => x.id === ed.area), wk = [3, 2, 1, 0].map(n => addDays(monday(t), -7 * n)).filter(m => m >= monday(S.start)).map(m => [m, areas(S, m, t).find(a => a.id === ed.area)]).filter(x => x[1]);
  return [h ? esc(h.id === 'move' ? 'Training' : h.name) : 'Beweglichkeit', `<div class="stack"><p>${AREA_INFO[ed.area] || esc(h.cue)}</p>${wk.length ? `<div class="list areas">${wk.map(([m, a]) => `<div class="ar"><span class="an"><b>Ab ${shortDe(m)}</b><span class="m">${a.n} von ${a.of}</span></span>${a.cells.map(x => `<i class="${x}"></i>`).join('')}</div>`).join('')}</div>` : '<p class="m">Sobald die Challenge läuft, siehst du hier deine letzten vier Wochen.</p>'}${ed.area === 'food' ? '<button class="pri wide" data-a="go" data-id="gewicht">Tipps und Mahlzeiten</button>' : ed.area === 'flex' || ed.area === 'move' ? '<button class="pri wide" data-a="go" data-id="training">Zum Training</button>' : ''}${h && h.id !== 'move' ? `<button class="wide" data-a="hb-edit" data-id="${h.id}">Anpassen</button>` : ''}</div>`];
}
/* ---------- Beweglichkeit mit Timer ---------- */
function startFlex(id) { const r = FLEX.find(x => x.id === id); if (inWorkout) leaveWorkout(); flex = { r, steps: flexSteps(r), i: -1, end: 0, left: 0, held: 0 }; closeSheet(); if (N) N.keepAwake(true); flexGo(0); }
function flexGo(i) {
  if (i >= flex.steps.length) {
    const r = flex.r, held = flex.held; if (N) { N.keepAwake(false); N.vibrate(600); } flex = null;
    // Nur überspringen zählt nicht: Mindestens die Hälfte muss gehalten sein.
    if (held * 2 >= flexSteps(r).length) { S.flex.push({ id: Date.now(), d: today(), r: r.id, min: flexMinutes(r) }); save(); toast(`Geschafft. Diese Woche ${S.flex.filter(f => f.d >= monday(today())).length} von ${FLEX_GOAL}.`); }
    return render(true);
  }
  flex.i = i; flex.phase = 'get'; flex.end = Date.now() + FLEX_GAP * 1000; render(true);
}
function stopFlex() { flex = null; if (N) N.keepAwake(false); render(true); }
function flexTick() {
  if (!flex || !flex.end) return;
  if (Date.now() >= flex.end) {
    if (flex.phase === 'get') { flex.phase = 'hold'; flex.end = Date.now() + flex.steps[flex.i].sec * 1000; if (N) N.vibrate(150); render(); }
    else { flex.held++; if (N) N.vibrate(350); flexGo(flex.i + 1); }
  }
  const el = $('#fx'); if (el && flex) el.textContent = Math.max(0, Math.ceil((flex.end - Date.now()) / 1000));
}
function vFlex() {
  const x = flex.steps[flex.i], nx = flex.steps[flex.i + 1], left = flex.end ? flex.end - Date.now() : flex.left, name = q => q.name + (q.side ? `, ${q.side.toLowerCase()}` : '');
  return `<div class="row top"><button class="sq" data-a="flex-stop" aria-label="Beenden">${icon(I.x)}</button><h1 style="font-size:20px">${flex.r.name}</h1><span class="m">${flex.i + 1} von ${flex.steps.length}</span></div><div class="bar"><i style="width:${flex.i / flex.steps.length * 100}%"></i></div>
    <div class="fx"><p class="side">${x.side || 'Beide Seiten'}</p><div class="num" id="fx">${Math.max(0, Math.ceil(left / 1000))}</div><p class="m">${!flex.end ? 'Pausiert' : flex.phase === 'get' ? 'Geh in Position' : 'Halten und ruhig atmen'}</p></div>
    <h2 style="font-size:24px">${x.name}</h2><p style="margin-top:8px;font-size:17px">${x.how}</p><p class="m" style="margin-top:8px">Leichtes Ziehen reicht. Es darf nie wehtun.</p>
    <div class="row" style="margin-top:24px"><button class="pri g" data-a="flex-pause">${flex.end ? 'Pause' : 'Weiter'}</button><button data-a="flex-next">Überspringen</button></div><p class="m" style="margin-top:14px">${nx ? `Danach: ${name(nx)}` : 'Das ist die letzte Übung.'} <a href="${videoLink(x.name)}">Video zur Übung</a></p>`;
}
function vMeasures() {
  const m = S.measures, l = m[m.length - 1], f = k => { const v = m.filter(x => x[k] != null); return v.length ? `${de(v[v.length - 1][k])} cm${v.length > 1 ? `, am Anfang ${de(v[0][k])}` : ''}` : 'noch nicht gemessen'; };
  return `<section><h2>Was die Waage nicht zeigt</h2><div class="box stack"><div class="row"><div class="g"><b>Bauchumfang</b><p class="m">${f('waist')}</p></div></div><div class="row"><div class="g"><b>Finger bis Boden</b><p class="m">${f('reach')}</p></div></div><button class="wide" data-a="measure">${l ? 'Neu messen' : 'Zum ersten Mal messen'}</button></div></section>`;
}
const sEvidence = () => ['Warum die App so arbeitet', `<div class="stack">${EVIDENCE.map(([t, x, n, u]) => `<div class="box"><h3>${t}</h3><p style="margin:6px 0">${x}</p><a href="${u}">${n}</a></div>`).join('')}<p class="m">Allgemeine Empfehlungen, keine medizinische Beratung. Bei Schmerzen, Schwindel oder Beschwerden in der Brust: Training abbrechen und ärztlich abklären.</p></div>`];

/* ---------- Einstellungen ---------- */
function sSettings() {
  const R = S.remind, sw = (k, t) => `<label class="sw">${t}<input type="checkbox" data-f="rem" data-k="${k}" ${R[k] ? 'checked' : ''}></label>`, tm = (k, l) => `<label class="m">${l}<input type="time" data-f="rem" data-k="${k}" value="${R[k]}"></label>`;
  const begun = today() >= S.start;
  return ['Einstellungen', `<div class="stack">
    <div class="box stack"><h3>Erinnerungen</h3>${sw('train', 'Vor jedem Training')}<label class="m">Vorlauf<select data-f="rem" data-k="lead">${[15, 30, 60, 120].map(n => `<option value="${n}" ${R.lead === n ? 'selected' : ''}>${n} Minuten vorher</option>`).join('')}</select></label>${sw('flex', 'An Ruhetagen an Beweglichkeit')}${sw('bed', 'Abends zum Runterfahren')}${sw('plan', 'Sonntags Woche planen')}${tm('planAt', 'Uhrzeit am Sonntag')}${sw('check', 'Abends, wenn der Tag offen ist')}${tm('checkAt', 'Uhrzeit am Abend')}${sw('weigh', 'Morgens wiegen')}${tm('weighAt', 'Uhrzeit am Morgen')}
      ${N ? `<button class="wide" data-a="test">Test-Erinnerung in 10 Sekunden</button><p class="m">Kommt nichts an? Öffne die App-Info und stell den Akkuverbrauch auf „Nicht eingeschränkt“.</p><button class="wide" data-a="appinfo">App-Info öffnen</button>` : ''}</div>
    <div class="box stack"><h3>Gewohnheiten</h3>${habitsOn(S, today()).map(h => `<div class="row"><span class="g">${esc(h.name)}</span>${h.id === 'move' ? '<span class="m">folgt dem Wochenplan</span>' : `<button data-a="hb-edit" data-id="${h.id}">Bearbeiten</button>`}</div>`).join('')}${habitsOn(S, today()).length < 5 ? '<button class="wide" data-a="hb-new">Gewohnheit hinzufügen</button>' : '<p class="m">Fünf reichen. Weniger bleibt eher hängen.</p>'}</div>
    <div class="box stack"><h3>Challenge</h3>${colorPick()}<label>Dein Grund<textarea data-f="why">${esc(S.why)}</textarea></label>${begun ? `<button class="wide" data-a="restart">${ed.sure === 'restart' ? 'Sicher? Heute wird Tag 1' : 'Challenge heute neu starten'}</button>` : `<label>Erster Tag<input type="date" data-f="start" min="${today()}" value="${S.start}"></label><div class="seg">${[0, 3, 5].map(n => chip(S.jokers === n, 'jokers', `data-n="${n}"`, n ? `${n} Joker` : 'Keine Joker')).join('')}</div>`}</div>
    ${N && N.checkUpdate ? `<div class="box stack"><h3>App aktualisieren</h3>${vUpdate()}</div>` : ''}
    <div class="box stack"><h3>Daten</h3><p class="m">Deine Einträge liegen nur auf diesem Handy, dazu in deinem Google-Backup, falls es eingeschaltet ist. Vor einem Handywechsel bitte sichern.</p><button class="wide" data-a="export">Sicherung speichern</button><button class="wide" data-a="import">Sicherung laden</button></div></div>`];
}
function sHabit() {
  const h = S.habits.find(x => x.id === ed.hb);
  return [esc(h.name) || 'Neue Gewohnheit', `<div class="stack"><label>Name<input data-h="${h.id}" data-f="name" value="${esc(h.name)}" maxlength="40"></label>${habitFields(h)}<p class="m">Mini soll so klein sein, dass es auch nach einem Nachtdienst klappt.</p><button class="pri wide" data-a="hb-ok">Fertig</button><button class="txt warn" data-a="hb-del">${ed.sure ? 'Wirklich entfernen?' : 'Gewohnheit entfernen'}</button></div>`];
}

/* ---------- Update ---------- */
let upd = { state: '' };
const newVersion = () => N && N.version && S.update && S.update.info && S.update.info.versionCode > N.version() ? S.update.info : null;
/** Sucht höchstens zweimal am Tag von selbst, auf Knopfdruck immer. */
function checkUpdate(manual) {
  if (!N || !N.checkUpdate || (!manual && S.update && Date.now() - S.update.at < 432e5)) return;
  upd = { state: manual ? 'checking' : '', manual }; N.checkUpdate(); if (manual) refresh();
}
/** Zeichnet neu, aber nie über eine laufende Eingabe. Eine Suche von selbst rührt offene Fenster nicht an. */
const refresh = () => {
  if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) return;
  if (sheetFn) { if (upd.manual || upd.state) drawSheet(); } else if (!inWorkout && !flex) render();
};
window.appUpdate = (state, v) => {
  if (state === 'latest') { S.update = { at: Date.now(), info: v }; save(false); upd = { state: upd.manual && !newVersion() ? 'current' : '', manual: upd.manual }; }
  else if (state === 'offline') { if (!upd.manual) return; upd = { state }; }
  else upd = { state, p: v };
  refresh();
};
function vUpdate() {
  const n = newVersion(), T = { checking: 'Suche läuft …', current: 'Du hast die neueste Version.', offline: 'Gerade ist keine Update-Quelle erreichbar. Prüf dein Internet und versuch es später noch einmal.', progress: `Lädt, ${upd.p || 0} Prozent`, installing: 'Android fragt gleich, ob du aktualisieren willst.', permission: 'Erlaube der App einmal, Updates zu installieren. Tippe danach noch einmal auf Aktualisieren.', cancelled: 'Abgebrochen. Du kannst es jederzeit wieder versuchen.', failed: 'Das hat nicht geklappt. Deine App läuft unverändert weiter.' };
  const busy = ['checking', 'progress', 'installing'].includes(upd.state);
  return `${n ? `<div><h3>Version ${esc(n.versionName)} ist da</h3>${Array.isArray(n.notes) ? `<ul style="margin:6px 0 0;padding-left:20px">${n.notes.slice(0, 6).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>` : ''}
    ${T[upd.state] ? `<p role="status">${T[upd.state]}</p>` : ''}${upd.state === 'progress' ? `<div class="bar"><i style="width:${+upd.p || 0}%"></i></div>` : ''}
    ${n ? `<button class="pri wide" data-a="update" ${busy ? 'disabled' : ''}>Jetzt aktualisieren</button>` : `<button class="wide" data-a="update-check" ${busy ? 'disabled' : ''}>Nach Update suchen</button>`}<p class="m">Deine Einträge und deine Serie bleiben erhalten.</p>`;
}

/* ---------- Dateien ---------- */
function chooseFile(accept, cb) { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => i.files[0] && cb(i.files[0]); i.click(); }
function takePhoto(kind, file) {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const n = 640, s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = n;
    c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, n, n); URL.revokeObjectURL(url);
    photos[kind] = c.toDataURL('image/jpeg', .85); write('photo_' + kind, photos[kind]); render();
  };
  img.onerror = () => toast('Dieses Bild lässt sich nicht öffnen.'); img.src = url;
}
function importBackup(file) {
  file.text().then(t => {
    const b = JSON.parse(t); if (!b.state || !KNOWN.includes(b.state.v) || !Array.isArray(b.state.habits) || typeof b.state.days !== 'object') throw 0;
    ed = { imp: b }; sheet(() => ['Sicherung laden', `<div class="stack"><p>Die Sicherung vom ${esc(b.at ? new Date(b.at).toLocaleDateString('de-DE') : 'unbekannten Tag')} ersetzt alles, was jetzt in der App steht.</p><button class="pri wide" data-a="import-go">Ersetzen</button></div>`]);
  }).catch(() => toast('Das ist keine Sicherung aus dieser App.'));
}

/* ---------- Aktionen ---------- */
const go = id => { tab = id; viewDay = null; weekOff = 0; ed = null; render(true); };
const rtOf = () => S.routines.find(x => x.id === ed.rt);
const A = {
  tab: b => go(b.id), close: () => { closeSheet(); render(); },
  color: b => { S.color = b.id; save(false); render(); if (sheetFn) drawSheet(); },
  jokers: b => { S.jokers = +b.n; save(); sheetFn ? drawSheet() : render(); },
  'ob-next': () => { step++; save(false); render(true); }, 'ob-back': () => { step--; render(true); },
  'ob-done': () => { S.setup = true; if (S.startKg && !S.weights.length) S.weights.push({ d: today(), kg: S.startKg }); save(); if (N) N.askNotify(); go('heute'); },
  open: b => { opened = b.id; render(); },
  check: b => {
    if (opened !== b.h + b.d) opened = '';
    const D = day(b.d), h = S.habits.find(x => x.id === b.h), all = checksOf(S, h, b.d).map((_, i) => i), i = +b.i;
    let c = (D.h[h.id] === 2 ? all : (D.c || {})[h.id]) || []; c = c.includes(i) ? c.filter(x => x !== i) : [...c, i];
    D.c = { ...D.c, [h.id]: c }; setHabit(b.d, h.id, c.length === all.length ? 2 : c.length ? 1 : 0); render();
  },
  flex: b => startFlex(b.id), 'flex-pause': () => { if (flex.end) { flex.left = flex.end - Date.now(); flex.end = 0; } else flex.end = Date.now() + flex.left; render(); }, 'flex-next': () => flexGo(flex.i + 1), 'flex-stop': stopFlex,
  area: b => { ed = { area: b.id }; sheet(sArea); },
  howto: b => { ed = { how: b.id }; sheet(() => [esc(exById(S, ed.how).name), `<div class="stack"><p>${HOWTO[ed.how] || 'Für diese Übung gibt es noch keine Anleitung. Lass sie dir im Studio einmal zeigen.'}</p><a class="btn" style="width:100%;text-decoration:none" href="${videoLink(exById(S, ed.how).name)}">Videos dazu ansehen</a><button class="pri wide" data-a="close">Zurück</button></div>`]); },
  habit: b => { const cur = ((S.days[b.d] || {}).h || {})[b.h] || 0; setHabit(b.d, b.h, cur === +b.n ? 0 : +b.n); render(); },
  viewday: b => { viewDay = b.d || null; render(true); },
  joker: b => { ed = { d: b.d }; sheet(() => ['Joker einsetzen?', `<div class="stack"><p>Die Serie bleibt bestehen, der Tag zählt aber nicht zu den 75. Danach hast du noch ${challenge(S, today()).left - 1}.</p><p class="m">Schau kurz: Gehen zehn Minuten Spaziergang, eine gute Mahlzeit und Schlaf? Dann zählt der Tag als Mini, und der Joker bleibt dir.</p><button class="pri wide" data-a="close">Ich versuche Mini</button><button class="wide" data-a="joker-go">Joker einsetzen</button></div>`]); },
  'joker-go': () => { day(ed.d).joker = true; save(); closeSheet(); render(); }, 'joker-undo': b => { delete S.days[b.d].joker; save(); render(); },
  notify: () => { if (!N) return; N.askNotify(); setTimeout(() => { if (!N.canNotify() && !document.hidden && document.hasFocus()) N.openNotifySettings(); }, 700); },
  test: () => { if (!N.canNotify()) return A.notify(); N.testNotify(); toast('Kommt in 10 Sekunden. Du kannst das Handy sperren.'); }, appinfo: () => N.openAppSettings(),
  week: b => { weekOff += +b.n; render(true); },
  planweek: b => {
    if (b.off !== undefined) { tab = 'woche'; weekOff = +b.off; render(true); }
    const mon = addDays(monday(today()), weekOff * 7), w = S.weeks[mon], t = today();
    ed = { mon, s: w ? w.p.map(x => x.s || '') : ['', '', '', '', '', '', ''], from: Math.max(0, Math.min(6, diff(mon, mon <= t ? t : mon))) }; sheet(sPlanWeek);
  },
  shift: b => { ed.s[b.i] = ed.s[b.i] === b.k ? '' : b.k; drawSheet(); },
  'plan-go': () => {
    const { mon, s } = ed, old = weekPlan(S, mon), pw = S.weeks[addDays(mon, -7)], keep = {}, t = today();
    for (let i = 0; i < 7; i++) { const d = addDays(mon, i); if (d < t || ((S.days[d] || {}).h || {}).move) keep[i] = old[i]; }
    S.weeks[mon] = { ...S.weeks[mon], planned: true, p: suggestWeek(s, pw ? pw.p[6].s : '', keep, strengthNeeded(S, mon, s.map(x => ({ s: x }))), S.start > mon && S.start < addDays(mon, 7) ? wday(S.start) : 0, phaseOf(S, mon), sundayStrength(S, mon)) };
    save(); closeSheet(); render(); toast('Woche steht. Tippe auf einen Tag, um ihn zu ändern.');
  },
  editday: b => { ed = { d: b.d, x: { ...dayPlan(S, b.d) }, move: null }; sheet(sEditDay); },
  'ed-s': b => { ed.x.s = ed.x.s === b.k ? '' : b.k; if (ed.x.s === 'N') { ed.x.t = 'ruhe'; ed.x.at = ''; } else ed.x.at = TIME[ed.x.s]; drawSheet(); }, 'ed-t': b => { ed.x.t = b.k; ed.move = null; drawSheet(); }, 'ed-move': b => { ed.move = +b.i; drawSheet(); },
  'ed-save': () => {
    const mon = monday(ed.d), prev = weekPlan(S, mon), pw = S.weeks[addDays(mon, -7)];
    S.weeks[mon] = { ...S.weeks[mon], p: prev.map((q, i) => i === wday(ed.d) ? ed.x : i === ed.move ? { ...q, t: q.s === 'D' || (i ? prev[i - 1].s : pw && pw.p[6].s) === 'N' ? 'kraftmini' : 'kraft' } : q) };
    save(); closeSheet(); render();
  },
  start: b => {
    if (S.draft) return openWorkout();
    const r = S.routines.find(x => x.id === b.id) || { id: 'free', name: 'Freies Training', ex: [] };
    S.draft = newWorkout(S, r, today()); save(false); tab = 'training'; openWorkout();
  },
  resume: () => { tab = 'training'; openWorkout(); }, 'wo-leave': leaveWorkout,
  'wo-drop': () => { if (ed !== 'drop') { ed = 'drop'; return render(); } S.draft = null; save(false); leaveWorkout(); },
  'wo-set': b => {
    const x = S.draft.ex[b.x], s = x.sets[b.s];
    if (!s.done && !(s.r > 0)) return toast('Trag zuerst die Wiederholungen ein.');
    s.done = !s.done;
    // Werte in den nächsten leeren Satz übernehmen
    if (s.done) { const n = x.sets[+b.s + 1]; if (n && !n.done) { if (n.w == null) n.w = s.w; if (n.r == null) n.r = s.r; } }
    save(false); render(); if (s.done) setRest(9e4);
  },
  'wo-add': b => { const x = S.draft.ex[b.x], l = x.sets[x.sets.length - 1]; x.sets.push({ w: l ? l.w : null, r: l ? l.r : null, done: false }); save(false); render(); },
  'wo-less': b => { S.draft.ex[b.x].sets.pop(); save(false); render(); },
  'wo-up': b => { const x = S.draft.ex[b.x], p = progression(S, x.e, x.lo, x.hi); x.sets.forEach(s => { if (!s.done) { s.w = p.w; s.r = p.r; } }); save(false); render(); },
  'wo-ex': b => { ed = { x: +b.x }; sheet(() => [esc(exById(S, S.draft.ex[ed.x].e).name), '<div class="stack"><button class="wide" data-a="wo-swap">Durch andere Übung ersetzen</button><button class="wide warn" data-a="wo-rm">Aus diesem Training entfernen</button></div>']); },
  'wo-swap': () => { ed = { to: 'swap', x: ed.x }; sheet(sPick); }, 'wo-rm': () => { S.draft.ex.splice(ed.x, 1); save(false); closeSheet(); render(); },
  'wo-finish': () => { if (!S.draft.ex.some(x => doneSets(x).length)) return toast('Hak mindestens einen Satz ab.'); finishWorkout(); },
  'wo-show': b => { ed = { id: +b.id }; sheet(() => { const w = S.workouts.find(x => x.id === ed.id); return [`${esc(w.name)}, ${dateDe(w.date)}`, `<div class="stack"><div class="list">${w.ex.map(x => `<div><b>${esc(exById(S, x.e).name)}</b><p class="m">${x.sets.map(s => setText(s, exById(S, x.e).kind)).join(', ')}</p></div>`).join('')}</div><button class="txt warn" data-a="wo-del">${ed.sure ? 'Wirklich löschen?' : 'Training löschen'}</button></div>`]; }); },
  'wo-del': () => { if (!ed.sure) { ed.sure = true; return drawSheet(); } S.workouts = S.workouts.filter(w => w.id !== ed.id); save(); closeSheet(); render(); },
  'rest-more': () => { rest += 3e4; if (N) N.rest(rest); drawRest(); }, 'rest-skip': () => setRest(0),
  run: () => { ed = {}; sheet(sRun); },
  exlist: () => { ed = { to: 'show' }; sheet(sPick); }, pick: b => { ed = { ...(ed && typeof ed === 'object' ? ed : {}), to: b.to, q: '' }; sheet(sPick); },
  picked: b => {
    const x = { e: b.id, sets: 3, lo: 8, hi: 12 }, kind = exById(S, b.id).kind; if (kind === 'sec') Object.assign(x, { lo: 20, hi: 60 });
    if (ed.to === 'show') { ed = { id: b.id }; return sheet(sExercise); }
    if (ed.to === 'routine') { rtOf().ex.push(x); save(false); return sheet(sRoutine); }
    const e = newEntry(S, x, easingIn(S, today()) ? 2 : 3); if (ed.to === 'swap') S.draft.ex[ed.x] = e; else S.draft.ex.push(e);
    save(false); closeSheet(); render();
  },
  'ex-new': () => sheet(sNewEx),
  routines: () => { ed = {}; sheet(sRoutines); }, 'rt-edit': b => { ed = { rt: b.id }; sheet(sRoutine); },
  'rt-new': () => { const id = 'r' + Date.now(); S.routines.push({ id, name: 'Neuer Plan', ex: [] }); save(false); ed = { rt: id }; sheet(sRoutine); },
  'rt-up': b => { const l = rtOf().ex, i = +b.i; [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(false); drawSheet(); }, 'rt-del': b => { rtOf().ex.splice(+b.i, 1); save(false); drawSheet(); },
  'rt-drop': () => { if (!ed.sure) { ed.sure = true; return drawSheet(); } S.routines = S.routines.filter(r => r.id !== ed.rt); save(false); ed = {}; sheet(sRoutines); render(); },
  'rt-back': () => { ed = {}; render(); sheet(sRoutines); },
  del: b => { if (b.sure) { S[b.k] = S[b.k].filter(x => String(b.k === 'weights' ? x.d : x.id) !== b.id); save(); return render(); } const el = document.querySelector(`[data-a=del][data-id="${b.id}"]`); el.dataset.sure = 1; el.textContent = 'Sicher?'; },
  slept: b => { const t = today(), h = +b.n, o = S.sleeps.find(x => x.d === t); S.sleeps = S.sleeps.filter(x => x.d !== t); if (!o || o.h !== h) S.sleeps.push({ d: t, h }); save(false); render(); },
  room: b => { const i = +b.i; S.room = S.room.includes(i) ? S.room.filter(x => x !== i) : [...S.room, i]; save(false); render(); },
  wake: () => { ed = {}; sheet(() => ['Aufstehzeit', `<div class="stack"><label>An Arbeitstagen stehe ich auf um<input type="time" data-f="wake" value="${S.sleep.wake}"></label><label>So lange will ich schlafen<select data-f="hours">${[7, 7.5, 8, 8.5].map(n => `<option value="${n}" ${S.sleep.hours === n ? 'selected' : ''}>${de(n)} Stunden</option>`).join('')}</select></label><p class="m">Daraus rechnet die App Bettzeit, letzten Kaffee und die Erinnerung zum Runterfahren.</p><button class="pri wide" data-a="close">Fertig</button></div>`]); },
  'update-check': () => checkUpdate(true),
  update: () => { save(false); write('state_bak', JSON.stringify(S)); upd = { state: 'progress', p: 0, manual: true }; refresh(); N.installUpdate(); },
  go: b => { closeSheet(); go(b.id); },
  measure: () => { ed = {}; sheet(() => ['Messen', `<form class="stack" data-form="measure"><label>Bauchumfang in cm<input name="waist" inputmode="decimal"></label><p class="m">Morgens, Maßband auf Höhe des Bauchnabels, normal ausatmen.</p><label>Abstand Finger bis Boden in cm<input name="reach" inputmode="decimal"></label><p class="m">Beine gestreckt, langsam nach vorn beugen. Null heißt: Du berührst den Boden. Alle vier Wochen reicht.</p><button class="pri wide">Speichern</button></form>`]); },
  wgoal: () => { ed = {}; sheet(() => ['Gewichtsziel', `<form class="stack" data-form="wgoal"><label>Startgewicht in kg<input name="s" inputmode="decimal" value="${de(S.startKg)}"></label><label>Abnehmen um kg<input name="l" inputmode="decimal" value="${de(S.loseKg)}"></label><button class="pri wide">Speichern</button></form>`]); },
  photo: b => { if (photos[b.id]) { photos[b.id] = ''; write('photo_' + b.id, ''); return render(); } chooseFile('image/*', f => takePhoto(b.id, f)); },
  evidence: () => sheet(sEvidence), settings: () => { ed = {}; sheet(sSettings); },
  'hb-edit': b => { ed = { hb: b.id }; sheet(sHabit); },
  'hb-new': () => { const id = 'h' + Date.now(); S.habits.push({ id, name: 'Neue Gewohnheit', cue: 'Wenn … , dann …', full: '', mini: '', from: ((S.days[today()] || {}).h && dayLevel(S, today())) ? addDays(today(), 1) : today() }); ed = { hb: id }; sheet(sHabit); },
  'hb-ok': () => { const h = S.habits.find(x => x.id === ed.hb); if (!h.name.trim()) h.name = 'Gewohnheit'; save(); ed = {}; render(); sheet(sSettings); },
  'hb-del': () => { if (!ed.sure) { ed.sure = true; return drawSheet(); } const h = S.habits.find(x => x.id === ed.hb); if (h.from >= today()) S.habits = S.habits.filter(x => x !== h); else h.until = today(); save(); ed = {}; render(); sheet(sSettings); },
  restart: () => { if (ed.sure !== 'restart') { ed.sure = 'restart'; return drawSheet(); } S.start = today(); save(); closeSheet(); go('heute'); },
  export: () => { const t = JSON.stringify({ at: Date.now(), state: S, photos }), n = `75-tage-${today()}.json`; if (N) return N.export(n, t); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = n; a.click(); },
  import: () => chooseFile('application/json,.json', importBackup),
  'import-go': () => { const b = ed.imp; S = upgrade(b.state); photos = { machine: '', grinder: '', ...b.photos }; for (const k of ['machine', 'grinder']) { if (photos[k] && !/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(photos[k])) photos[k] = ''; write('photo_' + k, photos[k]); } save(); closeSheet(); go('heute'); toast('Sicherung geladen'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { if (sheetFn && !b.closest('#sheet')) return; A[b.dataset.a](b.dataset); } });

document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f)), t = today();
  if (f.dataset.form === 'weight') {
    const kg = parse(v.kg); if (!kg || kg < 35 || kg > 300) return toast('Bitte ein Gewicht in kg eintragen, z. B. 92,4.');
    S.weights = S.weights.filter(x => x.d !== t); S.weights.push({ d: t, kg }); if (!S.startKg) S.startKg = kg; save(); document.activeElement.blur(); render();
    const w = weightStatus(S); toast(w.done ? 'Ziel erreicht. Die DF54 ist verdient!' : `Gespeichert. 7-Tage-Schnitt: ${de(w.last.avg)} kg`);
  } else if (f.dataset.form === 'review') {
    const a = {}; Object.keys(v).filter(k => k.startsWith('a_')).forEach(k => { a[k.slice(2)] = +v[k]; });
    S.weeks[f.dataset.mon] = { ...S.weeks[f.dataset.mon], p: weekPlan(S, f.dataset.mon), review: { good: v.good, plan: v.plan } }; S.auto.push({ d: t, v: a }); save();
    const nx = S.weeks[addDays(monday(t), 7)]; if (wday(t) === 6 && !(nx && nx.planned)) { weekOff = 1; render(true); toast('Gespeichert. Jetzt die nächste Woche.'); } else { render(true); toast('Rückblick gespeichert'); }
  } else if (f.dataset.form === 'run') {
    const min = parse(v.min), km = parse(v.km); if (!min || min <= 0 || min > 600) return toast('Bitte die Dauer in Minuten eintragen.');
    S.runs.push({ id: Date.now(), d: v.d, min, km: km > 0 ? km : null }); closeSheet();
    if (v.d >= S.start && v.d >= addDays(t, -1)) setHabit(v.d, 'move', Math.max(((S.days[v.d] || {}).h || {}).move || 0, min >= 20 ? 2 : 1)); else save();
    render(); toast('Lauf gespeichert');
  } else if (f.dataset.form === 'measure') {
    const waist = parse(v.waist), reach = parse(v.reach); if (waist === null && reach === null) return toast('Bitte mindestens einen Wert eintragen.');
    if ((waist !== null && (waist < 40 || waist > 250)) || (reach !== null && (reach < 0 || reach > 100))) return toast('Bitte prüfe die Werte in cm.');
    S.measures = S.measures.filter(x => x.d !== t); S.measures.push({ d: t, waist, reach }); save(); closeSheet(); render(); toast('Gespeichert');
  } else if (f.dataset.form === 'newex') {
    const id = 'c' + Date.now(); S.custom.push({ id, name: v.name.trim(), m: v.m, s: [], kind: v.kind, inc: v.kind === 'sec' ? 0 : Math.max(0, parse(v.inc) || 0) }); save(false); A.picked({ id });
  } else if (f.dataset.form === 'wgoal') {
    const s = parse(v.s), l = parse(v.l); if (!s || !l || l <= 0 || s - l < 40) return toast('Bitte prüfe die beiden Werte.'); S.startKg = s; S.loseKg = l; save(); closeSheet(); render();
  }
});

document.addEventListener('input', e => {
  const i = e.target, f = i.dataset.f; if (!f) return;
  if (f === 'q') { ed.q = i.value; const q = i.value.toLowerCase(); $('#exl').innerHTML = pickList(allExercises(S).filter(x => (x.name + ' ' + MUSCLES[x.m]).toLowerCase().includes(q))); return; }
  if (i.dataset.x !== undefined && inWorkout) { const v = parse(i.value), s = S.draft.ex[i.dataset.x].sets[i.dataset.s]; s[f] = v === null ? null : Math.max(0, f === 'r' ? Math.round(v) : v); }
  else if (i.dataset.h) { const h = S.habits.find(q => q.id === i.dataset.h); if (f === 'check') h.checks[i.dataset.i] = i.value; else h[f] = i.value; }
  else if (f === 'why') S.why = i.value; else if (f === 'startKg') { const v = parse(i.value); S.startKg = v >= 35 && v <= 300 ? v : null; }
  else if (f === 'wake') { if (i.value) S.sleep.wake = i.value; save(); return; } else if (f === 'hours') { S.sleep.hours = +i.value; save(); return; }
  else if (f === 'edat') { ed.x.at = i.value; return; }
  else if (f === 'rtname') rtOf().name = i.value;
  else if (f === 'rt') { const v = Math.round(parse(i.value)); if (v > 0) rtOf().ex[i.dataset.i][i.dataset.k] = Math.min(i.dataset.k === 'sets' ? 10 : 600, v); }
  else if (f === 'start') { if (i.value && i.value >= today()) { S.start = i.value; const n = $('#ob-end'); if (n) n.innerHTML = obEnd(); save(); if (S.setup) render(); return; } }
  else if (f === 'rem') { const k = i.dataset.k; S.remind[k] = i.type === 'checkbox' ? i.checked : k === 'lead' ? +i.value : i.value || S.remind[k]; save(); return; }
  saveSoon();
});

/* ---------- Schnittstelle für Android ---------- */
window.appBack = () => { if (sheetFn) { closeSheet(); render(); return true; } if (!S.setup) { if (step) { step--; render(true); return true; } return false; } if (flex) { stopFlex(); return true; } if (inWorkout) { leaveWorkout(); return true; } if (viewDay || tab !== 'heute') { go('heute'); return true; } return false; };
window.appResume = () => {
  const r = N ? N.takeRoute() : ''; if (today() !== lastDay) { lastDay = today(); viewDay = null; }
  if (r && S.setup) {
    closeSheet();
    if (r === 'flex') startFlex(nextFlex(S).id);
    else if (r === 'training') { if (S.draft) { tab = 'training'; openWorkout(); } else go('training'); }
    else { if (inWorkout) leaveWorkout(); go({ 'woche-neu': 'woche', gewicht: 'gewicht', schlaf: 'schlaf' }[r] || 'heute'); if (r === 'woche-neu') { weekOff = wday(today()) === 6 ? 1 : 0; render(true); A.planweek({}); } if (r === 'gestern') { const y = addDays(today(), -1); if (challenge(S, today()).status[y] === 'pending') { viewDay = y; render(true); } } }
  } else if (!sheetFn && !flex && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) render();
  if (upd.state === 'installing' || upd.state === 'permission') upd = { state: '' };
  if (S.setup) { freezeWeek(); syncReminders(); checkUpdate(); }
};
render(); window.appResume();
