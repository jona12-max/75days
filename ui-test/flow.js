const {open}=require('./shot.js');const {mk}=require('./mid.js');const a=require('assert');const fs=require('fs');
const T=s=>Date.parse(s+'+01:00');
const all=async(g,mode)=>{for(const h of ['food','sleep'])for(const i of (mode===2?[0,1,2]:[0])){const q=`[data-h=${h}][data-i="${i}"]`;if(await g.evaluate(q=>{const e=document.querySelector(q);return e&&e.getAttribute('aria-pressed')==='false'},q))await g.tap(q)}if(await g.evaluate(()=>!!document.querySelector('[data-h=move]')))await g.tap(`[data-h=move][data-n="${mode}"]`)};
const run={
async umzug(){const S=JSON.parse(fs.readFileSync(__dirname+'/old.json'));const [b,g]=await open({now:T('2027-01-02T12:00:00'),state:S});
 const x=await g.evaluate(()=>({v:S.v,r:S.routines.map(r=>r.id),h:S.habits.map(h=>[h.name,h.cue,(h.checks||[]).length]),w:S.weeks,c:challenge(S,today()).count,k:S.workouts.length,nx:nextRoutine(S).name}));
 a.equal(x.v,2);a.deepEqual(x.r,['A','B','mini','r5']);a.equal(x.h[2][1],'Mein eigener Satz');a.equal(x.h[2][2],3);a.equal(x.h[1][0],'Ernährung');a.equal(x.c,1);a.equal(x.k,1);
 const p=x.w['2027-01-04'].p;a.deepEqual(p.map(q=>q.s),['R','R','N','','','F','F']);a.equal(p[2].t,'ruhe');a.equal(p[0].at,'15:30');a(x.w['2027-01-04'].planned);a.deepEqual(g.errs,[]);
 await g.reload();await new Promise(r=>setTimeout(r,300));a.equal(await g.evaluate(()=>S.routines.length),4);await b.close()},
async dienst(){ // Woche mit Nachtdienst planen, Dienst-Tag und Tag danach abhaken
 const [b,g]=await open({now:T('2027-02-01T12:00:00'),state:Object.assign(mk(),{})});await g.tap('[data-id=woche]');await g.tap('Dienste');for(const [i,k] of [[0,'R'],[1,'N'],[3,'D'],[4,'R'],[5,'F'],[6,'F']])await g.tap(`[data-i="${i}"][data-k="${k}"]`);await g.screenshot({path:'/tmp/g1.png'});await g.tap('Woche verteilen');await new Promise(r=>setTimeout(r,3500));await g.screenshot({path:'/tmp/g2.png'});
 console.log(await g.evaluate(()=>S.weeks['2027-02-01'].p.map(x=>(x.s||'-')+x.t+'@'+x.at).join(' ')));
 await g.evaluate(()=>{window.__off+=864e5;render()});await g.tap('[data-id=heute]');a.equal(await g.evaluate(()=>!!document.querySelector('[data-h=move]')),false);await all(g,1);a.equal(await g.evaluate(()=>challenge(S,today()).status['2027-02-02']),'mini');
 await g.evaluate(()=>{window.__off+=864e5;render()});a(await g.evaluate(()=>document.body.textContent.includes('13 Uhr')));await all(g,2);a.equal(await g.evaluate(()=>challenge(S,today()).status['2027-02-03']),'full');await g.screenshot({path:'/tmp/g3.png'});
 await g.tap('[data-a=open]');await g.tap('[data-h=food][data-i="1"]');a.equal(await g.evaluate(()=>S.days['2027-02-03'].h.food),1);
 await g.tap('Übersicht');await g.screenshot({path:'/tmp/g4.png',fullPage:true});await g.tap('[data-a=area][data-id=sleep]');await g.screenshot({path:'/tmp/g5.png'});a.deepEqual(g.errs,[]);await b.close()},
async dehnen(){const [b,g]=await open({now:T('2027-02-02T12:00:00'),state:mk(),dark:1});await g.tap('[data-id=training]');await g.tap('[data-a=flex]');await g.evaluate(()=>{window.__off+=6500});await new Promise(r=>setTimeout(r,400));await g.screenshot({path:'/tmp/g6.png'});a.equal(await g.evaluate(()=>flex.phase),'hold');
 await g.tap('Pause');await g.evaluate(()=>{window.__off+=3e5});await new Promise(r=>setTimeout(r,400));a.equal(await g.evaluate(()=>flex.i),0);await g.tap('Weiter');
 for(let i=0;i<24;i++){await g.evaluate(()=>{window.__off+=61000});await new Promise(r=>setTimeout(r,300))}a.equal(await g.evaluate(()=>flex===null&&S.flex.length),1);
 await g.tap('[data-a=flex]');for(let i=0;i<10;i++)await g.tap('Überspringen');a.equal(await g.evaluate(()=>S.flex.length),1);
 await g.tap('Starten');await g.tap('So geht es');await g.screenshot({path:'/tmp/g7.png'});await g.tap('Zurück');await g.screenshot({path:'/tmp/g8.png'});a.deepEqual(g.errs,[]);await b.close()},
async luecken(){ // gestern offen, nachtragen, Joker, Riss, Zurück-Taste
 const S=mk();delete S.days['2027-01-30'];delete S.days['2027-01-29'].h.sleep;const [b,g]=await open({now:T('2027-01-31T12:00:00'),state:S});
 a(await g.evaluate(()=>document.body.textContent.includes('Gestern ist noch offen')));await g.screenshot({path:'/tmp/f1.png'});
 await g.tap('Gestern nachtragen');await all(g,1);
 a.equal(await g.evaluate(()=>challenge(S,today()).status['2027-01-30']),'mini');a.equal(await g.evaluate(()=>challenge(S,today()).left),1);
 a(await g.evaluate(()=>appBack()));a(!await g.evaluate(()=>appBack()));
 await g.tap('Geht heute gar nichts');await g.tap('Joker einsetzen');a.equal(await g.evaluate(()=>challenge(S,today()).left),0);await g.tap('Zurücknehmen');a.equal(await g.evaluate(()=>challenge(S,today()).left),1);
 await g.evaluate(()=>{for(const d of ['2027-01-20','2027-01-21','2027-01-22'])delete S.days[d];save();render()});a(await g.evaluate(()=>challenge(S,today()).breaks===1));
 a.deepEqual(g.errs,[]);await b.close()},
async riss(){const S=mk();for(let i=25;i<30;i++)delete S.days['2027-01-'+(i+1)];const [b,g]=await open({now:T('2027-01-31T12:00:00'),state:S});a(await g.evaluate(()=>document.body.textContent.includes('Neuer Anlauf')||document.body.textContent.includes('Gestern ist')));await g.screenshot({path:'/tmp/f2.png'});await b.close()},
async ende(){ // Tag 75 und Meilenstein
 const E=require(process.env.HOME+'/app/www/engine.js'),S=mk();S.days={};for(let i=0;i<74;i++)S.days[E.addDays(S.start,i)]={h:{move:2,food:2,sleep:2}};const [b,g]=await open({now:T('2027-03-16T21:00:00'),state:S});
 await all(g,2);await new Promise(r=>setTimeout(r,1300));await g.screenshot({path:'/tmp/f3.png'});a(await g.evaluate(()=>document.querySelector('dialog').textContent.includes('Bestell dir die Gaggia')));await g.tap('Weiter');await g.evaluate(()=>A.tab({id:'ziel'}));a.equal(await g.evaluate(()=>document.querySelector('.goal').getAttribute('aria-valuenow')),'100');await g.screenshot({path:'/tmp/f4.png'});a.deepEqual(g.errs,[]);await b.close()},
async daten(){ // eigene Übung mit HTML im Namen, Plan ändern, Gewohnheit, Neuladen, Import
 const [b,g]=await open({now:T('2027-01-31T12:00:00'),state:mk(),w:320,h:640});
 await g.tap('[data-id=training]');await g.tap('Pläne ändern');await g.tap('Bearbeiten');await g.tap('Übung hinzufügen');await g.tap('Eigene Übung');await g.type('[name=name]','<img src=x onerror=alert(1)>');await g.tap('Anlegen');
 a.equal(await g.evaluate(()=>S.routines[0].ex.length),7);await g.screenshot({path:'/tmp/f5.png'});await g.tap('Fertig');await g.tap('[data-a=close]');await g.tap('[data-a=start][data-id=A]');await g.screenshot({path:'/tmp/f6.png'});
 a.equal(await g.evaluate(()=>document.querySelectorAll('main img').length),0);await g.reload();await new Promise(r=>setTimeout(r,300));await g.tap('[data-id=training]');await g.tap('Fortsetzen');
 a(await g.evaluate(()=>S.draft.ex.length===7));await g.tap('Verwerfen');await g.tap('Sicher');
 await g.tap('Lauf eintragen');await g.type('[name=min]','31');await g.type('[name=km]','4,1');await g.tap('Speichern');a.equal(await g.evaluate(()=>S.days['2027-01-31'].h.move),2);await g.tap('[data-id=gewicht]');await g.tap('Zum ersten Mal');await g.type('[name=waist]','101,5');await g.type('[name=reach]','18');await g.tap('Speichern');a.deepEqual(await g.evaluate(()=>[S.measures[0].waist,S.measures[0].reach]),[101.5,18]);await g.tap('[data-id=schlaf]');await g.tap('7');a.equal(await g.evaluate(()=>S.sleeps[0].h),7);
 await g.evaluate(()=>A.tab({id:'ziel'}));a.deepEqual(await g.evaluate(()=>[...document.querySelectorAll('.goal')].map(x=>+x.getAttribute('aria-valuenow'))),await g.evaluate(()=>[Math.floor(challenge(S,today()).count/75*100),Math.floor(weightStatus(S).pct*100)]));
 for(const t of ['heute','woche','training','gewicht','schlaf','ziel']){await g.evaluate(t=>A.tab({id:t}),t);a(await g.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'breit: '+t)}
 await g.evaluate(()=>A.settings());a(await g.evaluate(()=>document.querySelector('dialog').scrollWidth<=innerWidth));await g.tap('Gewohnheit hinzufügen');await g.tap('Fertig');a.equal(await g.evaluate(()=>S.habits.length),4);await g.tap('[data-a=close]');
 const st=await g.evaluate(()=>JSON.stringify({at:Date.now(),state:S,photos}));fs.writeFileSync('/tmp/bak.json',st);await g.evaluate(()=>{S.weights=[];save();render()});
 await g.evaluate(()=>A.settings());let [fc]=await Promise.all([g.waitForFileChooser(),g.tap('Sicherung laden')]);await fc.accept(['/tmp/bak.json']);await new Promise(r=>setTimeout(r,300));await g.tap('Ersetzen');a.equal(await g.evaluate(()=>S.weights.length),29);
 await g.evaluate(()=>A.tab({id:'ziel'}));[fc]=await Promise.all([g.waitForFileChooser(),g.tap('Eigenes Bild')]);await fc.accept(['/tmp/s_h.png']);await new Promise(r=>setTimeout(r,500));a(await g.evaluate(()=>photos.machine.startsWith('data:image/jpeg')));await g.screenshot({path:'/tmp/f7.png'});
 a.deepEqual(g.errs.filter(x=>!x.includes('x onerror')),[]);await b.close()},
async update(){ // Hinweis auf Heute, alle Zustände, Einträge bleiben, Eingaben werden nicht überschrieben
 const S0=mk(),[b,g]=await open({now:T('2027-01-31T12:00:00'),state:S0});await g.evaluateOnNewDocument(()=>{window.CK=0;window.IN=0;window.Native={load:k=>localStorage.getItem(k)||'',save:(k,v)=>{localStorage.setItem(k,v);return true},schedule(){},takeRoute:()=>'',canNotify:()=>true,rest(){},keepAwake(){},vibrate(){},askNotify(){},version:()=>3,checkUpdate:()=>{CK++},installUpdate:()=>{IN++}}});
 await g.reload();await new Promise(r=>setTimeout(r,400));const has=t=>g.evaluate(t=>document.body.textContent.includes(t),t),say=(s,v)=>g.evaluate((s,v)=>appUpdate(s,v),s,v);
 a.equal(await g.evaluate(()=>CK),1);await say('offline',null);a(!await has('Update-Quelle'));await g.evaluate(()=>appResume());a.equal(await g.evaluate(()=>CK),2);
 await g.evaluate(()=>A.settings());await g.tap('Nach Update suchen');a(await has('Suche läuft'));await say('offline',null);a(await has('keine Update-Quelle'));
 await g.tap('Nach Update suchen');await say('latest',{versionCode:3,versionName:'3.0',notes:[]});a(await has('neueste Version'));await g.evaluate(()=>appResume());a.equal(await g.evaluate(()=>CK),4);
 await g.tap('Nach Update suchen');await say('latest',{versionCode:4,versionName:'4.0',notes:['Foodtracker <b>','Schönere Kurven']});a(await has('Version 4.0 ist da'));a(await has('Foodtracker <b>'));await g.evaluate(()=>{const e=document.querySelector('[data-a=update]');e&&e.scrollIntoView({block:'center'})});await g.screenshot({path:'/tmp/u1.png'});
 await g.tap('[data-a=close]');await g.evaluate(()=>A.tab({id:'heute'}));a(await g.evaluate(()=>document.querySelector('main').textContent.includes('Version 4.0 ist da')));await g.screenshot({path:'/tmp/u2.png'});
 const vor=await g.evaluate(()=>JSON.stringify([S.days,S.workouts,S.weights,S.start]));await g.tap('[data-a=update]');a.equal(await g.evaluate(()=>IN),1);await say('progress',40);a(await has('40 Prozent'));await g.screenshot({path:'/tmp/u3.png'});
 for(const [s,t] of [['permission','Erlaube der App'],['failed','läuft unverändert'],['cancelled','Abgebrochen'],['installing','Android fragt gleich']]){await say(s,null);a(await has(t),s)}
 a.equal(await g.evaluate(()=>JSON.stringify([S.days,S.workouts,S.weights,S.start])),vor);a.equal(await g.evaluate(()=>{const x=JSON.parse(localStorage.getItem('state_bak'));return JSON.stringify([x.days,x.workouts,x.weights,x.start])}),vor);
 await g.evaluate(()=>{Native.version=()=>4;appResume()});a(!await g.evaluate(()=>document.querySelector('main').textContent.includes('Version 4.0 ist da')));a.deepEqual(g.errs,[]);await b.close()},
async native(){ // Android-Schnittstelle nachgestellt: Wege aus Benachrichtigungen, Planung der Alarme
 const [b,g]=await open({now:T('2027-01-31T18:01:00'),state:mk()});await g.evaluateOnNewDocument(()=>{window.L=[];window.R='woche-neu';window.Native={load:k=>localStorage.getItem(k)||'',save:(k,v)=>{localStorage.setItem(k,v);return true},schedule:j=>L.push(JSON.parse(j)),takeRoute:()=>{const r=R;R='';return r},canNotify:()=>true,rest:x=>window.RR=x,keepAwake(){},vibrate(){},askNotify(){}}});
 await g.reload();await new Promise(r=>setTimeout(r,500));a(await g.evaluate(()=>document.querySelector('dialog').open&&document.querySelector('dialog').textContent.includes('Dienste ab 1. Februar')));
 const n0=await g.evaluate(()=>L.at(-1).filter(x=>x.title==='Tag noch offen'&&new Date(x.at).getDate()===31).length);await g.tap('Woche verteilen');await g.tap('[data-id=heute]');await all(g,1);await new Promise(r=>setTimeout(r,500));
 const n1=await g.evaluate(()=>L.at(-1).filter(x=>x.title==='Tag noch offen'&&new Date(x.at).getDate()===31&&new Date(x.at).getMonth()===0).length);a.equal(n0,1);a.equal(n1,0);console.log(await g.evaluate(()=>L.at(-1).slice(0,5).map(x=>new Date(x.at).toString().slice(0,21)+' '+x.title).join('\n')));
 await g.evaluate(()=>{R='gestern';appResume()});await g.evaluate(()=>{R='training';appResume()});a(await g.evaluate(()=>tab==='training'));a.deepEqual(g.errs,[]);await b.close()}};
(async()=>{const r=await Promise.all(Object.entries(run).filter(([k])=>!process.argv[2]||process.argv[2]===k).map(([k,f])=>f().then(()=>k+' ok',e=>k+' FEHLER '+e.stack.slice(0,500))));console.log(r.join('\n'));process.exit()})();
