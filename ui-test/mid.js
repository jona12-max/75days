const {open}=require('./shot.js');const D=require(process.env.HOME+'/app/www/data.js');const E=require(process.env.HOME+'/app/www/engine.js');
exports.mk=()=>{const S=D.defaultState();S.setup=true;S.why='Ich will nach der Arbeit wieder Energie haben.';S.startKg=92.4;
for(let i=0;i<30;i++){const d=E.addDays('2027-01-01',i);if(i===12)continue;S.days[d]={h:{move:i%5===3?1:2,food:i%7===2?1:2,sleep:2}};S.weights.push({d,kg:+(92.4-i*.075+Math.sin(i*2)*.5).toFixed(1)})}
for(let i=0;i<9;i++){const d=E.addDays('2027-01-04',i*3-(i%3)*1),r=S.routines[i%2];S.workouts.push({id:i+1,date:d,routine:r.id,name:r.name,mini:false,start:1e12+i*1e8,end:1e12+i*1e8+3e6,ex:r.ex.map(x=>({e:x.e,lo:x.lo,hi:x.hi,sets:Array.from({length:3},()=>({w:20+Math.floor(i/3)*2.5,r:i>5?x.hi:x.lo+i%3,done:true}))}))})}
S.runs.push({id:1,d:'2027-01-24',min:26,km:3.4});S.auto.push({d:'2027-01-24',v:{move:4,food:3,sleep:5}});return S};
if(require.main===module)(async()=>{const st=exports.mk();st.weeks['2027-02-01']={planned:true,p:E.suggestWeek(['R','F','R','N','','F','F'])};st.sleeps=[6,7,6,8,7].map((h,i)=>({d:E.addDays('2027-01-28',i),h}));st.flex=[{d:'2027-01-30'}];
const go=async(o,n,ids,full)=>{const [b,g]=await open({state:st,...o});for(const id of ids){await g.evaluate(i=>{A.tab({id:i})},id);await new Promise(r=>setTimeout(r,80));if(full)await g.evaluate(()=>document.querySelector('#nav').style.position='static');await g.screenshot({path:`/tmp/${n}_${id}.png`,fullPage:!!full})}console.log(n,g.errs);await b.close()};
const T=d=>Date.parse(d+'T12:00:00+01:00');
await Promise.all([go({now:T('2027-02-02')},'a',['heute','woche','training','gewicht','schlaf','ziel'],1),go({now:T('2027-02-04')},'n',['heute','schlaf']),go({now:T('2027-02-05')},'p',['heute','schlaf'],0)]);
})()
