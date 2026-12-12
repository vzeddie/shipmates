(function (root) {
'use strict';
const C = root.ShipContent;
// Text shown to the player goes through tx(): with Chinese switched on, zh.js swaps in the translation.
const tx = (root.ShipLang && root.ShipLang.tr) || (s => s);
const txf = (s, v) => tx(s).replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m);
const unstop = s => String(s).replace(/[.。]$/, '');
const MAXSTR = 6, VOYAGE = 20, PORT_EVERY = 10, TUT_DAYS = 10, TUT_STORES = 10, TUT_TRUST = 1;
const EVENT_VERSION = 3;
// The first voyage is scripted: the same gentle events in the same order, each one chosen to show something about reading people.
const TUT_PLAN = ['birthday','job_floors','music','request','portion','word','job_filters','credit','cat','inspect'];
const P = {sabP:.3, malCam:.6, malLay:4, pirP:.3, pirLay:3, sigMin:3, sigSpan:3, raidCut:.2, shady:.3, shadyW:.4, pirCam:.85, camSlip:.04,
  clockTrust:2.5, clockMax:4, favTop:1.2, favLead:.6, camMask:.35, camPen:.3, dup:[1,.15,.025,.004], pb:.9, nb:1.1, k:.7, start:20.6, dd:[0,-1.9,-4.5,-7.3], honest:.3, res:[8,6.5,5,4,3.2,2.6,2.2,2], ramp:.3, extra:10, drift:.015, leave:.5,
  regU:.9, regDrift:.985, regMax:5, contag:.04, depTrust:3.5, depGap:6, confTrust:5, selfConf:8, refuseTrust:3};

function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(key){let a=hash(String(key));return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
function wpick(r,a,w){let t=0;w.forEach(x=>t+=x);let u=r()*t;for(let i=0;i<a.length;i++){u-=w[i];if(u<=0)return a[i];}return a[a.length-1];}
function shuffle(r,a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function sample(r,p){let x=r();for(let i=0;i<p.length;i++){x-=p[i];if(x<=0)return i;}return p.length-1;}

const MODS=['narrow','silent','auto','hard','cam','stakes','fog','rumor','loyal','clock','blind','spec','sab','pirate'],MODCODE={narrow:'n',silent:'s',auto:'r',hard:'h',cam:'c',stakes:'x',fog:'f',rumor:'u',loyal:'l',clock:'m',blind:'o',spec:'p',sab:'w',pirate:'y'};
function cfgOf(c){c=c||{};const level=clamp(Math.round(+c.level)||1,1,3),depth=clamp(Math.round(+c.depth)||1,1,2),m={};
  MODS.forEach(k=>m[k]=c.m&&c.m[k]?1:0);
  if(m.silent)m.rumor=0;
  return {mode:c.mode==='endless'?'endless':'voyage',level,depth,n:clamp(Math.round(+c.n)||4,4,8),diff:clamp(Math.round(+c.diff)||0,0,3),m,tut:c.tut?1:0};}   // tut: the short, forgiving first voyage; it has no voyage code
const DIFFCODE=['','d','k','z'];
// Food per person at the start, and how much each port restocks, shrink as the setting gets harder.
const startPP=cfg=>P.start+P.dd[cfg.diff||0];
function baseCode(c){return (c.mode==='endless'?'e':'v')+c.level+(c.depth===2?'b':'a')+c.n;}
function cfgCode(c){return baseCode(c)+DIFFCODE[c.diff||0]+MODS.filter(k=>c.m&&c.m[k]).map(k=>MODCODE[k]).join('');}
function parseCode(s){const m=/^([a-z0-9]{1,12})(?:-([ve])([123])([ab])([4-8])([dkz]?)([nsrhcxfulmopwy]*))?$/.exec(String(s||'').toLowerCase().trim());
  if(!m)return null;const mm={};MODS.forEach(k=>mm[k]=(m[7]||'').includes(MODCODE[k])?1:0);
  return {seed:m[1],cfg:m[2]?cfgOf({mode:m[2]==='e'?'endless':'voyage',level:+m[3],depth:m[4]==='b'?2:1,n:+m[5],diff:Math.max(0,DIFFCODE.indexOf(m[6]||'')),m:mm}):null};}
const drivesFor=L=>C.DRIVE_KEYS.filter(k=>C.DRIVES[k].lvl<=L);
const profFor=L=>drivesFor(L).filter(k=>C.DRIVES[k].prof);
const watchesFor=n=>n>=6?2:1;
const daysFor=cfg=>cfg.tut?TUT_DAYS:VOYAGE+(cfg.depth===2?P.extra:0);

// ---------- the model of a person ----------
function addW(d,s,m){for(const k in s)d[k]=(d[k]||0)+s[k]*m;return d;}
// Share of behaviour driven by the second drive. Grows as strength falls.
// The second drive surfaces more when alone (night) and when worn down; it is never performed, so it isn't masked.
function secretShare(str,alone){return alone?Math.min(.65,.3+.08*(MAXSTR-str)):Math.min(.5,.12+.07*(MAXSTR-str));}
// How much of public behaviour is performance of the claimed drive. Falls as strength falls.
function maskOf(str){return clamp(.16+.12*str,.25,.88);}
function trueW(h,str){const w={},sh=h.s?secretShare(str,false):0;addW(w,C.DRIVES[h.p].w,1-sh);if(h.s)addW(w,C.DRIVES[h.s].w,sh);return w;}
function effW(h,str,masked){const t=trueW(h,str);if(!masked)return t;const m=maskOf(str);return addW(addW({},t,1-m),C.DRIVES[h.claim].w,m);}
const hOf=c=>({p:c.drive,s:c.secret,partner:c.partner,target:c.target,claim:c.claim,reg:c.reg});
function util(w,h,a,weak){
  let u=0;const f=a.f;
  for(const k in f){if(k!=='help'&&k!=='hurt'&&w[k])u+=w[k]*f[k];}
  if(a.to!==undefined){const help=f.help||0,hurt=f.hurt||0,wk=weak.includes(a.to);
    if(h.reg)u+=P.regU*((h.reg[a.to]||0)/P.regMax)*(help-hurt);   // people look after friends and snipe at those they can't stand
    if(w.temper)u+=w.temper*(hurt-.3*help);                         // short tempers when worn down
    if(w.care)u+=w.care*(help*(wk?1.6:.4)-hurt*(wk?1:.3));
    if(w.kin&&h.partner===a.to)u+=w.kin*2*(help-hurt);
    if(w.grudge&&h.target===a.to)u+=w.grudge*(2*hurt-help);}
  return u;
}
function probs(acts,w,h,weak,beta){
  let mx=-1e9;const u=acts.map(a=>{const x=beta*util(w,h,a,weak);if(x>mx)mx=x;return x;});
  let t=0;const p=u.map((x,i)=>{const v=Math.exp(x-mx)*(acts[i].sh||1);t+=v;return v;});
  return p.map(v=>v/t);
}
// tm scales the act by how much they trust you (people who trust you stop performing; people who don't, guard
// themselves), and x adds what their state does to them: defiance, a short temper, hunger.
function comps(h,str,masked,tm,x){const k=masked===true?1:+masked||0,m=k?Math.min(.95,maskOf(str)*(tm||1))*k:0;
  const fin=w=>{if(x)addW(w,x,1);return w;};
  const mk=d=>{const w=addW({},C.DRIVES[d].w,1-m);if(m)addW(w,C.DRIVES[h.claim].w,m);return fin(w);};
  if(!h.s)return [[1,mk(h.p)]];const s=secretShare(str,true)+(secretShare(str,false)-secretShare(str,true))*k;return [[1-s,mk(h.p)],[s,fin(addW({},C.DRIVES[h.s].w,1))]];}
function mixProbs(acts,cs,h,weak,beta){let out=null;for(const [p,w] of cs){const q=probs(acts,w,h,weak,beta);if(!out)out=q.map(x=>x*p);else q.forEach((x,i)=>out[i]+=x*p);}return out;}
function betaOf(o){if(o.beta)return o.beta;const k=o.masked===true?1:+o.masked||0;return o.kind==='night'?P.nb+(P.pb-P.nb)*k:P.pb;}
function like(o,h){const hh=o.reg?Object.assign({},h,{reg:o.reg}):h;return Math.log(mixProbs(o.acts,comps(hh,o.str,o.masked,o.tm,o.x),hh,o.weak,betaOf(o))[o.i]+1e-12);}
function weakOf(g,id){const o=g.crew.filter(c=>c.id!==id);if(!o.length)return[];const m=Math.min(...o.map(c=>c.str));return o.filter(c=>c.str===m).map(c=>c.id);}
const defiance=c=>clamp((4-c.trust)/4,0,1);
const temperOf=c=>c.str>0&&c.str<=2?(3-c.str)/3:0;
const trustMask=t=>clamp(1.25-.05*t,.75,1.25);
function ctxOf(c,kind,masked){const x={},d=defiance(c);
  // Someone who has stopped trusting you looks after themselves: on a job, alone at night, and (less) in front of you.
  if(d>0&&(kind==='duty'||kind==='pub'||(kind==='night'&&!masked))){const m=kind==='pub'?.5:1;x.self=1.2*d*m;x.mission=-.6*d*m;x.approval=-.8*d*m;x.fair=-.3*d*m;}
  const t=temperOf(c);if(t>0)x.temper=t;
  if(kind==='night'&&c.str>0&&c.str<=2)x.self=(x.self||0)+.25*(3-c.str);   // the hungry think about food
  return {x,tm:trustMask(c.trust)};}
function genP(c,acts,masked,kind,weak,beta){const cx=ctxOf(c,kind,masked),cs=comps(hOf(c),c.str,masked,cx.tm,cx.x);
  return {p:mixProbs(acts,cs,hOf(c),weak,beta),cx};}
const regSnap=c=>Object.assign({},c.reg);

// ---------- crew ----------
function newPerson(g,r,role){
  const D=drivesFor(g.cfg.level),usedP=new Set(g.crew.map(c=>c.drive)),usedS=new Set(g.crew.map(c=>c.secret).filter(Boolean));
  const cnt=(set,k)=>g.crew.filter(c=>c[set]===k).length;
  const wp=n=>P.dup[Math.min(n,P.dup.length-1)];
  const drive=wpick(r,D,D.map(d=>wp(cnt('drive',d))));let secret=null;
  if(g.cfg.depth===2){const so=D.filter(d=>d!==drive);secret=wpick(r,so,so.map(d=>wp(cnt('secret',d))));}
  const prof=profFor(g.cfg.level);
  const claim=(C.DRIVES[drive].prof&&r()<P.honest)?drive:pick(r,prof.filter(k=>k!==drive));
  const used=new Set(g.crew.concat(g.gone).map(c=>c.name));let name,tries=0;
  do{name=pick(r,C.N1)+pick(r,C.N2);tries++;}while(used.has(name)&&tries<200);
  const least=(key,max)=>{const u=Array(max).fill(0);g.crew.forEach(c=>u[c[key]]++);const m=Math.min(...u);return pick(r,u.map((v,i)=>v===m?i:-1).filter(i=>i>=0));};
  const qu=new Set(g.crew.map(c=>c.quirk)),ql=C.QUIRKS.filter(q=>!qu.has(q));
  return {id:g.nextId++,name,role,drive,secret,claim,partner:-1,target:-1,quirk:pick(r,ql.length?ql:C.QUIRKS),
    voice:least('voice',C.VOICES.length),hair:least('hair',9),style:least('style',8),acc:least('acc',7),skin:Math.floor(r()*6),wide:r()<.4?1:0,
    str:5,trust:6,shown:6,duties:0,joined:g.day,out:{p:[],s:[]},rumored:[],pub:[],night:[],seen:[],reacts:[],said:[],dutyLog:[],obs:[],
    reg:{},knows:[],social:[],told:[],confided:0};
}
// Some people come aboard wary of a new captain, and some ready to like you. It is drawn from its own stream so the
// crew itself is the same whatever else changes.
function startTrust(g,c){const r=rng(g.seed+':trust:'+c.id+':'+g.port);c.trust=4.5+r()*2.5+(g.cfg.tut?TUT_TRUST:0);}
// How crewmates feel about each other. It starts as a little chemistry, coloured by their drives, and moves with
// everything they see each other do.
const COMPAT={fair:{profit:-.6,self:-.5,fair:.4},mission:{self:-.5,mission:.5},harmony:{harmony:.4,care:.3},care:{care:.3,harmony:.3},glory:{glory:-.7},profit:{profit:-.4,fair:-.5},curious:{curious:.4},self:{fair:-.3}};
const has=(c,k)=>c.drive===k||c.secret===k;
function setReg(g,a,b){const r=rng(g.seed+':reg:'+a.id+':'+b.id);let v=(r()-.5)*2;
  const cp=COMPAT[a.drive];if(cp&&cp[b.drive])v+=cp[b.drive];
  if(a.joined!==b.joined)v*=.5;                                     // newcomers start as strangers
  a.reg[b.id]=clamp(v,-P.regMax,P.regMax);}
function ensureReg(g){g.crew.forEach(a=>g.crew.forEach(b=>{if(a!==b&&a.reg[b.id]===undefined)setReg(g,a,b);}));
  g.crew.forEach(c=>{if(has(c,'kin')&&c.partner>=0)c.reg[c.partner]=Math.max(c.reg[c.partner]||0,3);
    if(has(c,'grudge')&&c.target>=0)c.reg[c.target]=Math.min(c.reg[c.target]||0,-3);});}
const regOf=(a,b)=>a&&b&&a.reg[b.id]!==undefined?a.reg[b.id]:0;
function addReg(a,b,v){if(!a||!b||a===b)return;a.reg[b.id]=clamp(regOf(a,b)+v,-P.regMax,P.regMax);}
const mutual=(a,b)=>(regOf(a,b)+regOf(b,a))/2;
function relate(g,r,c){
  const o=g.crew.filter(x=>x.id!==c.id),has=id=>o.some(x=>x.id===id);if(!o.length)return;
  if(!has(c.partner))c.partner=pick(r,o).id;
  if(!has(c.target)||c.target===c.partner){const t=o.filter(x=>x.id!==c.partner);c.target=t.length?pick(r,t).id:o[0].id;}
}
function setup(seed,cfg,eventVersion=EVENT_VERSION){
  cfg=cfgOf(cfg);seed=String(seed);
  const g={seed,cfg,eventVersion,day:1,stores:Math.round(startPP(cfg)*cfg.n*(cfg.mode==='voyage'?daysFor(cfg)/VOYAGE:1))+(cfg.tut?TUT_STORES:0),crew:[],gone:[],ports:[],fav:{},lead:null,clock:0,rumors:[],mal:[],nextId:0,lastWatch:[],reports:[],over:false,end:null,port:0,portDue:false,cur:null,lastDep:-99,bread:0};
  const r=rng(seed+':crew:'+baseCode(cfg));
  shuffle(r,C.ROLES).slice(0,cfg.n).forEach(role=>g.crew.push(newPerson(g,r,role)));
  g.crew.forEach(c=>relate(g,r,c));
  g.crew.forEach(c=>startTrust(g,c));ensureReg(g);
  // Malicious intents: drawn from their own stream, so the crew is the same whatever the modifiers.
  if(cfg.m.sab||cfg.m.pirate){const pool=shuffle(rng(seed+':mal'),g.crew);let i=0;if(cfg.m.sab)pool[i++].mal='sab';if(cfg.m.pirate)pool[i++].mal='pirate';}
  const r2=rng(seed+':ship');
  const pn=pick(r2,C.N1)+pick(r2,C.N2);g.planet=txf('{n} '+pick(r2,['Station','Anchorage','Reach','Harbor','Landing']),{n:pn});   // same draws, same order, as before translation
  const sa=pick(r2,['Patient','Stubborn','Second','Quiet','Borrowed','Lucky','Honest','Late']);
  g.ship=txf('The {a} {b}',{a:tx(sa),b:tx(pick(r2,['Kettle','Heron','Mule','Lantern','Sparrow','Thimble','Otter','Ladle']))});
  return g;
}
const byId=(g,id)=>g.crew.find(c=>c.id===id)||g.gone.find(c=>c.id===id);

// ---------- today ----------
function worstPair(act){let best=null,bv=1e9;
  for(let i=0;i<act.length;i++)for(let j=i+1;j<act.length;j++){const v=mutual(act[i],act[j]);if(v<bv){bv=v;best=[act[i],act[j]];}}
  return best?{a:best[0],b:best[1],v:bv}:null;}
// Who speaks for the discontented: someone with something to prove, or a sense of what's fair, and a real grievance.
function spokesperson(r,list){let best=null,bv=-1e9;list.forEach(c=>{const w=trueW(hOf(c),c.str);
  const v=1.2*(w.glory||0)+(w.fair||0)+.6*(w.harmony||0)+.3*(w.mission||0)-.8*(w.self||0)-(w.hide||0)+.3*(P.depTrust-c.trust)+r()*.5;if(v>bv){bv=v;best=c;}});return best;}
// Reports are reconstructed on reload, so follow-ups need no separate save state.
function dueFollowUp(g,act){
  const recent=g.reports.slice(-5);
  for(const report of recent){
    const elapsed=g.day-report.day;
    if(elapsed<2||elapsed>5)continue;
    const ev=C.FOLLOW_UPS.find(e=>e.after.id===report.ev&&e.after.choice===report.choiceIndex);
    if(!ev||g.reports.some(r=>r.ev===ev.id))continue;
    if(ev.subj&&!act.some(c=>c.id===report.s))continue;
    return {ev,s:ev.subj?report.s:-1};
  }
  return null;
}
function today(g){
  if(g.cur&&g.cur.day===g.day&&g.cur.port===g.port)return g.cur;
  const act=g.crew.filter(c=>c.str>0),pool=act.length?act:g.crew,r=rng(g.seed+':today:'+g.day);
  const fog=g.cfg.m.fog&&act.length>1?pick(rng(g.seed+':fog:'+g.day+':'+g.port),act).id:-1;
  // When enough of the crew has lost faith in you, they send someone to say so, whatever else was going to happen today.
  const griev=act.filter(c=>c.trust<=P.depTrust);
  if(!g.cfg.tut&&g.day>=3&&act.length>=3&&griev.length>=Math.max(2,Math.ceil(act.length/3))&&g.day-g.lastDep>=P.depGap){
    const sp=spokesperson(r,griev);return g.cur={day:g.day,port:g.port,ev:C.DEPUTATION,s:sp.id,o:-1,fog,griev:griev.map(c=>c.id)};}
  if(!g.cfg.tut&&g.eventVersion>=3){
    const followUp=dueFollowUp(g,act);
    if(followUp)return g.cur={day:g.day,port:g.port,...followUp,o:-1,fog};
  }
  const wp=worstPair(act);
  const fits=ev=>ev.id==='feud'?!!(wp&&wp.v<=-1.5):act.length>=ev.subj;
  let ev=g.cfg.tut?C.EVENTS.find(e=>e.id===TUT_PLAN[g.day-1]):null;
  if(!ev&&g.eventVersion===1){
    const n=C.LEGACY_EVENT_COUNT,day=g.day-1;
    const order=shuffle(rng(g.seed+':ord:'+Math.floor(day/n)),[...Array(n).keys()]);
    for(let offset=0;offset<n;offset++){
      const candidate=C.EVENTS[order[(day+offset)%n]];
      if(fits(candidate)){ev=candidate;break;}
    }
  }
  if(!ev){
    const recent=new Set(g.reports.slice(-5).map(rep=>rep.ev));
    const poolForVersion=g.eventVersion===2?C.EVENTS.slice(0,C.FIRST_WEIGHTED_EVENT_COUNT):C.EVENTS;
    const eligible=poolForVersion.filter(fits);
    const fresh=eligible.filter(event=>!recent.has(event.id));
    const candidates=fresh.length?fresh:eligible;
    // Keep the draw separate from the seed stream used to assign people to an event.
    ev=wpick(rng(g.seed+':event:'+g.day),candidates,candidates.map(event=>event.weight??1));
  }
  let s=pick(r,pool).id,o=-1;
  if(ev.subj===2){o=pick(r,pool.filter(c=>c.id!==s)).id;}
  const wl=(arr,f)=>wpick(r,arr,arr.map(f));
  // Some events land on whoever the state of the ship points to.
  if(ev.id==='fever'||ev.id==='hand')s=wl(pool,c=>1+.7*(MAXSTR-c.str)).id;                       // the worn-out get ill and careless
  if(ev.id==='medicine'&&pool.length>=2){const a=wl(pool,c=>1+.8*(MAXSTR-c.str));s=a.id;o=wl(pool.filter(c=>c!==a),c=>1+.8*(MAXSTR-c.str)).id;}
  if(ev.id==='argument')s=wl(pool,c=>1+3*temperOf(c)+Math.max(0,-Math.min(0,...pool.filter(x=>x!==c).map(x=>regOf(c,x))))/1.5).id;
  if((ev.id==='feud'||(ev.id==='brawl'&&r()<.75))&&wp&&wp.v<=-1){const sw=r()<.5;s=(sw?wp.a:wp.b).id;o=(sw?wp.b:wp.a).id;}
  if(ev.id==='credit'){const best=pool.map(c=>[c,c.dutyLog.filter(x=>x.gain>=1&&x.day>=g.day-8).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);if(best.length)s=best[0][0].id;}
  if(ev.id==='accuse'){
    // A crewmate who saw a theft speaks up, unless the thief is a friend; failing that, someone with a grudge or a dislike.
    const wit=[];act.forEach(w=>w.knows.filter(k=>k.day>=g.day-6&&['skim','steal','smuggle'].includes(k.k)&&act.some(x=>x.id===k.who)&&regOf(w,byId(g,k.who))<2).forEach(k=>wit.push([w,k.who])));
    const holders=act.filter(c=>(c.drive==='grudge'||c.secret==='grudge')&&act.some(x=>x.id===c.target));
    const sk=act.filter(c=>c.night.slice(-7).some(e=>e.k==='skim'||e.k==='steal'));
    if(wit.length&&r()<.7){const [w,t]=pick(r,wit);s=w.id;o=t;}
    else if(holders.length&&r()<.6){const h=pick(r,holders);s=h.id;o=h.target;}
    else if(sk.length){o=pick(r,sk).id;s=wl(act.filter(x=>x.id!==o),x=>1+Math.max(0,-regOf(x,byId(g,o)))).id;}
    else if(wp&&wp.v<-1){s=wp.a.id;o=wp.b.id;}
  }
  if(!ev.subj)s=-1;
  return g.cur={day:g.day,port:g.port,ev,s,o,fog};
}
function fillT(g,t,cur){const n=id=>{const c=id>=0?byId(g,id):null;return c?c.name:'';};return t.replace(/\{s\}/g,n(cur.s)).replace(/\{o\}/g,n(cur.o));}

// ---------- the options people choose between ----------
function pubActs(g,q,cur,ci){
  const D=new Set(drivesFor(g.cfg.level)),out=[],ev=cur.ev;
  const others0=g.crew.filter(o=>o.id!==q.id),sh0=1/Math.max(1,others0.length);
  ev.r.forEach(([t,f,to,fl,only],j)=>{
    if(only&&!only.includes(ci)||fl==='n'&&(q.id===cur.s||q.id===cur.o))return; // gated to certain choices, or not for the people involved
    if(to==='x'){ // aimed at any one of the others: one act per person, so the text names them
      const ff={};let keep=false;
      for(const k in f){if(k==='help'||k==='hurt'){ff[k]=f[k];keep=true;}else if(D.has(k)){ff[k]=f[k];if(f[k]>=1)keep=true;}}
      if(keep)others0.forEach(o=>out.push({k:'r'+j,f:ff,to:o.id,sh:sh0,t:t.replace(/\{x\}/g,o.name),v:fl==='v',w:fl==='w',o:fl==='o'}));
      return;}
    const tid=to==='s'?cur.s:to==='o'?cur.o:undefined;
    if(tid!==undefined&&(tid<0||tid===q.id))return;
    const ff={};let keep=false;
    for(const k in f){
      if(k==='help'){ff.help=f.help;keep=true;}
      else if(k==='hurt'){ff.hurt=f.hurt;keep=true;}
      else if(D.has(k)){ff[k]=f[k];if(f[k]>=1)keep=true;}
    }
    if(!keep)return;
    out.push({k:'r'+j,f:ff,to:tid,t:fillT(g,t,cur),v:fl==='v',w:fl==='w',o:fl==='o'});
  });
  const cov=new Set();out.forEach(a=>{for(const k in a.f)if(a.f[k]>=1.3)cov.add(k);});
  const vi=(cur.day+q.id)%3;
  for(const k of D){const G=C.GENERIC[k];if(G&&!cov.has(k)){const [t,f]=G[vi%G.length];const ff={};for(const x in f)if(D.has(x))ff[x]=f[x];out.push({k:'g'+k,f:ff,t});}}
  const others=g.crew.filter(o=>o.id!==q.id),sh=1/Math.max(1,others.length);
  others.forEach(o=>{
    out.push({k:'hx',to:o.id,sh,f:D.has('harmony')?{help:1,harmony:.3}:{help:1},t:C.HELP_X[vi].replace('{x}',o.name)});
    out.push({k:'ux',to:o.id,sh,f:{hurt:.9},t:C.HURT_X[vi].replace('{x}',o.name)});
  });
  return out;
}
const SHADY=['comms','charts','airlock','eye'];
function nightActs(g,c){
  const L=g.cfg.level,a=[],others=g.crew.filter(o=>o.id!==c.id),sh=1/Math.max(1,others.length);
  a.push({k:'sleep',f:{self:1.2,hide:.2},t:tx('goes to bed early.')});
  if(g.stores>0)a.push({k:'skim',f:{self:1.8,profit:.6,fair:-1.2,mission:-1,care:-.3},t:tx('pockets a ration from stores.')});
  a.push({k:'shift',f:{mission:1.6,approval:.7,glory:.5,curious:.4,self:-.8},t:tx('works late on the recycler.')});
  a.push({k:'ledger',f:{fair:1.6,hide:.7,profit:.6,mission:.3},t:tx('goes over the stores ledger by torchlight.')});
  a.push({k:'log',f:{glory:1.6,hide:.9,approval:.3},t:tx('spends a while editing the duty log.')});
  if(L>=2){a.push({k:'ducts',f:{curious:1.8,hide:.6,profit:.3},t:tx('crawls into the ducts with a torch.')});
    a.push({k:'galley',f:{harmony:1.6,care:.5,curious:.3},t:tx('sits up in the galley talking with whoever is awake.')});}
  if(L>=3){a.push({k:'note',f:{approval:1.7,fair:.4,glory:.3},t:tx('leaves a note on your chair.')});
    a.push({k:'pry',f:{profit:1.7,curious:.6,mission:-1},t:tx('prises something loose in the engine bay.')});
    a.push({k:'hold',f:{hide:1.8,profit:.6,curious:.4},t:tx('spends a long time in the cargo hold.')});}
  // The work of their own trade, if they have the legs for it.
  const T=C.TRADE[c.role.id];
  if(T&&c.str>=2){if(T.help){const w=weakOf(g,c.id).map(id=>byId(g,id)).filter(Boolean),x=w[0];
      if(x)a.push({k:'trade',to:x.id,f:Object.assign({help:T.help},T.f),t:T.t.replace('{x}',x.name)});}
    else a.push({k:'trade',f:T.f,t:T.t});}
  // With a pirate aboard there are a few more things to do at night that look shifty, whoever does them.
  if(g.cfg.m.pirate){const sh=P.shadyW;
    a.push({k:'comms',sh,f:{curious:1,hide:.7,self:-.3},t:tx('lingers at the comms panel long after everyone else has turned in.')});
    a.push({k:'charts',sh,f:{curious:.8,mission:.6,profit:.4,self:-.3},t:tx('pores over the star charts, tracing the course with a finger as if checking it against something.')});
    a.push({k:'airlock',sh,f:{hide:1.1,self:.3},t:tx('goes round the cargo airlock seals one by one, and then goes round them all again.')});}
  others.forEach(o=>{
    if(g.cfg.m.pirate){const t=txf('keeps to the shadows for a long while, watching {x}.',{x:o.name}); // fondly or otherwise: it looks the same
      a.push({k:'eye',to:o.id,sh:sh*P.shadyW/2,f:{help:.8,curious:.2,self:-.3},t});a.push({k:'eye',to:o.id,sh:sh*P.shadyW/2,f:{hurt:.8,curious:.2,self:-.3},t});}
    if(c.str>1)a.push({k:'give',to:o.id,sh,f:{help:1,self:-1,fair:o.str<c.str-1?.8:0},t:txf('slips their own supper to {x}.',{x:o.name})});
    a.push({k:'sit',to:o.id,sh,f:{help:.7,harmony:.4},t:txf('sits up late with {x}.',{x:o.name})});
    if(g.stores>0)a.push({k:'smuggle',to:o.id,sh,f:{help:1,fair:-1.4,mission:-.8},t:txf("takes a ration from stores and leaves it in {x}'s bunk.",{x:o.name})});
    if(L>=2){a.push({k:'steal',to:o.id,sh,f:{hurt:1,self:.9,fair:-1.2},t:txf("eats {x}'s portion off the galley shelf.",{x:o.name})});
      a.push({k:'locker',to:o.id,sh,f:{hurt:.6,fair:.5,profit:.5,curious:.4,hide:-.2},t:txf("goes through {x}'s locker.",{x:o.name})});}
  });
  return a;
}
function dutyActs(g,c,duty,avg){
  const L=g.cfg.level,a=[],heavy=c.duties>avg+.5,others=g.crew.filter(o=>o.id!==c.id),sh=1/Math.max(1,others.length);
  a.push({k:'thorough',f:{mission:1.6,approval:.6,fair:.3},q:1,t:tx('does it slowly and properly.')});
  a.push({k:'fast',f:{self:1.7,hide:.3},q:-1,t:tx('rushes it and goes back to bed.')});
  a.push({k:'show',f:{glory:1.6,approval:.5},q:1,t:tx('does it in the busiest part of the ship.')});
  a.push({k:'rota',f:{fair:heavy?1.8:.6,self:heavy?.4:0},q:0,t:tx(heavy?"does it, but asks why it's always them.":"does it, then asks who's next on the rota.")});
  if(L>=2){a.push({k:'tinker',f:{curious:1.7,mission:.3},q:'gamble',t:tx('takes the whole thing apart first.')});
    a.push({k:'sing',f:{harmony:1.6,glory:.3},q:1,t:tx('gets the others singing while they work.')});}
  if(L>=3){a.push({k:'report',f:{approval:1.7,mission:.3},q:1,t:tx('does it, then reports back to you in detail.')});
    a.push({k:'pocket',f:{profit:1.7,self:.4,fair:-.8},q:1,t:tx('does it, and keeps a spare part.')});
    a.push({k:'alone',f:{hide:1.7,self:.3},q:1,t:tx(duty.id==='cargo'?"does it, and won't let anyone else into the hold.":'insists on doing it alone, hatch shut.')});}
  if(c.trust<P.refuseTrust)a.push({k:'refuse',f:{self:1.5,fair:.5,hide:.2,mission:-1,approval:-1.5},q:null,t:tx('flatly refuses, and walks off.')});
  others.forEach(o=>{
    a.push({k:'helpx',to:o.id,sh,f:{help:1},q:1,t:txf("does it, then takes on {x}'s chores too.",{x:o.name})});
    if(L>=2)a.push({k:'blame',to:o.id,sh,f:{hurt:1},q:1,t:txf('does it, and blames {x} for the state it was in.',{x:o.name})});
  });
  return a;
}

// ---------- how decisions land ----------
function rel(q,h,w,x,v,sign,weak){
  if(x===undefined||x<0)return 0;
  if(q.id===x)return sign*v*(.8+.8*(w.self||0));
  return sign*v*(2*(w.kin||0)*(h.partner===x?1:0)-1.5*(w.grudge||0)*(h.target===x?1:0)+(w.care||0)*(weak.includes(x)?1:.3)+.8*((h.reg&&h.reg[x])||0)/P.regMax);
}
function tagDelta(q,h,w,tags,cur,weak){
  let d=0;
  for(const t of tags){const T=C.TAGS[t];if(!T)continue;
    for(const k in T)if(k[0]!=='_')d+=(w[k]||0)*T[k];
    if(T._helpS)d+=rel(q,h,w,cur.s,T._helpS,1,weak);
    if(T._hurtS)d+=rel(q,h,w,cur.s,T._hurtS,-1,weak);
    if(T._helpO)d+=rel(q,h,w,cur.o,T._helpO,1,weak);
    if(T._hurtO)d+=rel(q,h,w,cur.o,T._hurtO,-1,weak);
    if(T._subj&&q.id===cur.s){d+=T._subj._base||0;for(const k in T._subj)if(k[0]!=='_')d+=(w[k]||0)*T._subj[k];}
  }
  return d*P.k;
}
function assignDelta(q,asg,w,h,weak,avg){
  if(q.id===asg.id)return P.k*(-.8*(w.self||0)+.7*(w.glory||0)+.9*(w.approval||0)+.3*(w.mission||0)-(asg.duties>avg+.5?1:0)*(w.fair||0)-.2);
  let d=0;
  if(asg.duties>avg+.9)d-=.6*(w.fair||0);
  if(h.partner===asg.id)d-=(w.kin||0)*(asg.str<=2?1.5:.4);
  if(h.target===asg.id)d+=(w.grudge||0)*.9;
  if(weak.includes(asg.id)&&asg.str<=3)d-=.8*(w.care||0);
  d-=.4*((h.reg&&h.reg[asg.id])||0)/P.regMax*(asg.str<=2?1:.4);   // nobody likes watching a friend sent out worn down
  return P.k*d;
}

// ---------- helpers for the heavier modifiers ----------
const TRUTH={self:.55,kin:.6,mission:.75,fair:.85,glory:.5,care:.7,curious:.75,grudge:.5,harmony:.8,profit:.5,hide:.3,approval:.6};
function truthP(t,x){let p=TRUTH[t.drive];if(t.secret){const sh=secretShare(t.str,false);p=p*(1-sh)+TRUTH[t.secret]*sh;}
  if(t.target===x.id&&(t.drive==='grudge'||t.secret==='grudge'))p=.15;
  if(t.partner===x.id&&(t.drive==='kin'||t.secret==='kin'))p=.25;
  const rg=regOf(t,x);if(rg<=-2.5)p*=.6;else if(rg>=2.5)p*=.8;
  return clamp(p*clamp(.55+t.trust/10,.55,1.1),.05,.95);}
function leaderOf(g){const e=Object.keys(g.fav).map(k=>[+k,g.fav[k]]).filter(([k])=>g.crew.some(c=>c.id===k)).sort((a,b)=>b[1]-a[1]);
  if(!e.length)return null;const top=e[0][1],next=e[1]?e[1][1]:0;
  return top>=P.favTop&&top-next>=P.favLead?{id:e[0][0],lead:clamp((top-next)/2.5,.3,1)}:null;}
function scaleS(g,v){const K=g.crew.length/4,mult=g.cfg.mode==='endless'?1+P.ramp*g.port:1;return v<0?-Math.round(-v*K*mult):Math.round(v*K);}
// ---------- how crewmates come to feel about each other ----------
// People warm to those who act on what they value themselves, cool on those who grab more than their share, and
// take it badly when somebody is cruel to a person they care about.
const CLASH={fair:{self:-.5,profit:-.3},mission:{self:-.5},glory:{glory:-.3},care:{self:-.2}};
function regFromAct(g,actor,a,watchers){
  const f=a.f||{},help=f.help||0,hurt=f.hurt||0,tgt=a.to!==undefined?byId(g,a.to):null;
  if(tgt&&tgt!==actor&&tgt.str>0)addReg(tgt,actor,.5*help-.8*hurt);
  watchers.forEach(q=>{if(q===actor||q===tgt)return;const w=trueW(hOf(q),q.str);let v=0;
    for(const k in f)if(k!=='help'&&k!=='hurt')v+=(w[k]||0)*f[k];
    for(const k in CLASH)if(w[k])for(const j in CLASH[k])v+=w[k]*CLASH[k][j]*(f[j]||0);
    if(tgt&&hurt&&!(has(q,'grudge')&&q.target===tgt.id))v-=hurt*(1.2*(w.care||0)+(w.harmony||0)+.4*Math.max(0,regOf(q,tgt)));
    if(tgt&&help)v+=help*(.4*(w.care||0)+.3*(w.harmony||0)+.3*Math.max(0,regOf(q,tgt)));
    addReg(q,actor,clamp(v*.04,-.15,.15));});
}
// Something done at night that somebody else happened to see.
const SEEN={skim:.2,smuggle:.2,steal:.3,pry:.15,locker:.15,give:.3,signal:.1,sab:.1};
const SPOT={galley:1.5,ledger:1.4,shift:.6,log:.8,ducts:1,note:.6,hold:1,sit:.9,give:.8,smuggle:1,steal:1,skim:1,locker:.8,pry:.7,comms:1,charts:.8,airlock:1.2,eye:1.5,signal:.3,sab:.3};
function witReact(w,e){const wt=trueW(hOf(w),w.str),c=e.c;let v=0;
  if(['skim','smuggle','steal','pry'].includes(e.k)){if(e.to===w.id)return;v=-(.6*(wt.fair||0)+.5*(wt.mission||0)+.2)+(regOf(w,c)>=2?.4:0);}
  else if(e.k==='give')v=.5*(wt.care||0)+.3*(wt.harmony||0)+.2;
  else if(e.k==='locker')v=-.5;
  else v=-.8;
  addReg(w,c,v);}

// ---------- a day ----------
function playDay(g,inp){
  const cur=today(g),ev=cur.ev,ci=clamp(inp.c|0,0,ev.ch.length-1),ch=ev.ch[ci],d=g.day,n=g.crew.length,K=n/4;
  // Some events involve one person: a job, a favour or a burden. The response names them only if it
  // sends or rewards or burdens someone. With picking by lot that person is drawn for you, otherwise it is
  // the person you picked.
  if(ev.ask){if(!ch[0].includes('{s}'))cur.s=-1;else if(!g.cfg.m.auto){const w=g.crew.find(c=>c.id===inp.who&&c.str>0);if(w)cur.s=w.id;}}
  const mult=g.cfg.mode==='endless'?1+P.ramp*g.port:1;
  const R=k=>rng(g.seed+':'+d+':'+g.port+':'+k);
  const sc=v=>scaleS(g,v);
  const by=id=>g.crew.find(c=>c.id===id);
  const nm=id=>{const c=id>=0?byId(g,id):null;return c?c.name:tx('someone');};
  const before={};g.crew.forEach(c=>before[c.id]=c.str);
  const rep={day:d,title:ev.title,text:fillT(g,ev.text,cur),choice:fillT(g,ch[0],cur),choiceIndex:ci,outcome:fillT(g,ch[2],cur),
    s:cur.s,o:cur.o,pub:[],reacts:[],duty:null,night:[],lines:[],obs:[],start:g.stores,half:!!inp.half,watch:(inp.watch||[]).slice()};
  const act=g.crew.filter(c=>c.str>0),shown={},M=g.cfg.m,fogId=cur.fog;
  rep.rumor=null;rep.fog=fogId;rep.notes=[];rep.social=[];rep.conf=[];rep.ev=ev.id;
  const lvl=weighLevel(ch),stk=M.stakes?Math.max(.3,1-.22*lvl):1,pubBeta=P.pb+(M.stakes?.12*lvl:0),lead0=M.loyal?leaderOf(g):null;
  rep.stakes=M.stakes?lvl:0;
  const tr=(q,dt,ds)=>{q.trust=clamp(q.trust+dt,0,10);q.shown=clamp(q.shown+ds,0,10);};
  const both=(q,f)=>{const h=hOf(q);const ds=f(effW(h,q.str,true),h);tr(q,f(trueW(h,q.str),h),ds);return ds;};

  // 1. How each person takes your call (what they feel, and what they show)
  act.forEach(q=>{const weak=weakOf(g,q.id);shown[q.id]=(shown[q.id]||0)+both(q,(w,h)=>tagDelta(q,h,w,ch[3],cur,weak));});

  // 2. What each person does in front of you
  rep.sDay=g.crew.map(c=>[c.id,c.str]);
  const resp={};
  act.forEach(q=>{
    const acts=pubActs(g,q,cur,ci),weak=weakOf(g,q.id),h=hOf(q),kk=stk*(lead0&&lead0.id===q.id?.5:1),mk=kk>=1?true:kk;
    const gp=genP(q,acts,mk,'pub',weak,pubBeta),i=sample(R('pub'+q.id),gp.p),a=acts[i];
    const o={who:q.id,day:d,kind:'pub',acts,i,str:q.str,masked:mk,weak,text:a.t,title:ev.title,tm:gp.cx.tm,x:gp.cx.x,reg:regSnap(q)};if(M.stakes)o.beta=pubBeta;
    const rq=R('quip'+q.id),quip=rq()<.18?pick(rq,C.VOICES[q.voice]):'';
    if(q.id===fogId)rep.pub.push({id:q.id,text:null,fog:true});
    else{q.obs.push(o);rep.obs.push(o);q.pub.push({day:d,title:ev.title,text:a.t});rep.pub.push({id:q.id,text:a.t,quip});}
    resp[q.id]=a;
  });
  act.forEach(q=>{if(resp[q.id])regFromAct(g,q,resp[q.id],act);});

  // 2b. Word goes round
  if(M.rumor&&!M.silent&&act.length&&g.crew.length>1){const rr=R('rumor');
    if(rr()<.55){const tell=pick(rr,act),others=g.crew.filter(c=>c.id!==tell.id&&c.night.length),sub=others.length?pick(rr,others):null;
      if(sub){const ok=rr()<truthP(tell,sub),recent=sub.night.slice(-6);let a=null;
        if(ok){const ok2=recent.filter(e=>e.to!==tell.id),pool=ok2.filter(e=>e.k!=='sleep'),src=pool.length?pool:ok2;a=src.length?src[Math.floor(rr()*src.length)]:null;}
        else{const used=new Set(recent.map(e=>e.k));let alts=nightActs(g,sub).filter(x=>!used.has(x.k)&&x.to!==tell.id);
          const smear=((tell.drive==='grudge'||tell.secret==='grudge')&&tell.target===sub.id)||regOf(tell,sub)<=-2,praise=((tell.drive==='kin'||tell.secret==='kin')&&tell.partner===sub.id)||regOf(tell,sub)>=2;
          const pref=alts.filter(x=>smear?['skim','steal','pry','log'].includes(x.k):praise?['give','sit','shift'].includes(x.k):true);
          if(pref.length)alts=pref;a=alts.length?alts[Math.floor(rr()*alts.length)]:null;}
        if(a){const lead=['heard that {x} {act}.','says {x} {act}.','mentions, quietly, that {x} {act}.'][Math.floor(rr()*3)],txt=txf(lead,{x:sub.name,act:unstop(a.text||a.t)});
          const rm={day:d,teller:tell.id,about:sub.id,text:txt,ok};tell.rumored.push(rm);g.rumors.push(rm);rep.rumor=rm;}}}}

  // 3. Consequences of the call
  const fx=Object.assign({},ch[1]),s=cur.s>=0?by(cur.s):null,o=cur.o>=0?by(cur.o):null;let evS=0;
  // Somebody adept at the trade gets through the job with less damage and better odds.
  rep.fit=!!(ev.role&&s&&(fx.sub!==undefined||fx.risk)&&s.role.id===ev.role);
  if(rep.fit){if(fx.sub<0)fx.sub=Math.min(0,fx.sub+1);if(fx.risk)fx.risk=[Math.min(.95,fx.risk[0]+.15)].concat(fx.risk.slice(1));}
  if(fx.s)evS+=sc(fx.s);
  if(fx.all)g.crew.forEach(c=>c.str+=fx.all);
  if(fx.sub&&s)s.str+=fx.sub;
  if(fx.obj&&o)o.str+=fx.obj;
  if(fx.risk){const [p,v1,t1,t2,v2]=fx.risk;if(R('risk')()<p){evS+=sc(v1);rep.outcome+=' '+t1;}else{if(v2)evS+=sc(v2);rep.outcome+=' '+t2;}}
  if(fx.vote){if(R('vote')()<.5){g.crew.forEach(c=>c.str--);rep.outcome+=' '+tx('They vote for the fast route, and the going is rough.');}else{evS+=sc(-4);rep.outcome+=' '+tx('They vote for the slow route, and the food runs down.');}}
  if(fx.lots){const v=pick(R('lots'),act.length?act:g.crew);v.str--;rep.outcome=txf('The lots fall to {x}, who spends the week sleeping in a coat.',{x:v.name});}
  if(fx.vol){const cand=shuffle(R('vol'),act.filter(c=>resp[c.id]&&resp[c.id].v));
    if(cand.length){cand[0].str--;rep.outcome=txf('{x} volunteers, goes out, and gets the sensor reset.',{x:cand[0].name});}
    else{evS+=sc(-3);rep.outcome=tx('Nobody volunteers, so you fly half-blind and burn extra fuel.');}}
  if(fx.ask&&s){const r=R('ask'),hon=clamp((s.trust-4)/10,0,.6)+(s.str<=2?.15:0);let line;
    if(r()<hon){const dk=(s.secret&&r()<.3)?s.secret:s.drive;const nm=id=>{const c=byId(g,id);return c?c.name:tx('someone');};
      line=C.DRIVES[dk].conf.replace('{p}',nm(s.partner)).replace('{t}',nm(s.target));}
    else line=C.DRIVES[s.claim].claim;
    rep.outcome=txf('{x} says: “{line}”',{x:s.name,line});s.said.push({day:d,text:line});}
  if(fx.favor&&s){evS-=1;const dk=(s.secret&&R('favd')()<secretShare(s.str,true))?s.secret:s.drive;let msg='',t=null;
    if(dk==='kin')t=by(s.partner);
    else if(dk==='care'){const w=weakOf(g,s.id);t=w.length?by(w[0]):null;}
    else if(dk==='mission'){evS+=1;msg=tx('Next morning the ration is back in stores, with a note: “for later”.');}
    else if(dk==='fair'){evS+=1;msg=txf('{x} puts it back the next morning. “Wanted to see if you play favourites.”',{x:s.name});}
    else if(dk==='profit')msg=txf('You never see the ration again, and {x} seems rather pleased about something.',{x:s.name});
    else if(dk==='hide')msg=tx('You never find out where the ration went.');
    else if(dk==='harmony'){msg=txf('{x} shares it around the galley that night.',{x:s.name});act.forEach(c=>c.shown=clamp(c.shown+.2,0,10));}
    if(!msg){t=t||s;t.str++;msg=txf('Next morning, {x} looks a little better fed.',{x:t.name});}
    rep.outcome+=' '+msg;}
  if(fx.accuse&&s&&o){const guilty=o.night.slice(-7).some(e=>e.k==='skim'||e.k==='steal');
    if(fx.accuse==='search'){if(guilty){rep.outcome+=' '+txf("You find ration wrappers under {x}'s mattress.",{x:o.name});evS+=1;}else rep.outcome+=' '+txf("You find nothing, and {x} doesn't speak to you for the rest of the day.",{x:o.name});}
    else if(fx.accuse==='ask'){rep.outcome+=' '+txf((guilty&&R('acc')()<.4)?'{x} admits it.':'{x} denies it.',{x:o.name});}}
  if(fx.wager){const r=R('wager'),pl=act.filter(c=>!(resp[c.id]&&resp[c.id].o)),ws=pl.filter(c=>resp[c.id]&&resp[c.id].w),win=ws.length?pick(r,ws):(pl.length?pick(r,pl):null);
    const rest=win?pl.filter(c=>c.id!==win.id):[];
    if(win&&rest.length){const lose=pick(r,rest);win.str++;lose.str--;rep.outcome=txf("The game runs late. {w} wins, and {l} is out tomorrow's ration.",{w:win.name,l:lose.name});}
    else rep.outcome=tx('Hardly anyone wants to play, and the game fizzles out.');}
  // Being singled out by the captain makes some people jealous.
  const tg0=ch[3]||[],envy=x=>act.forEach(q=>{if(q===x)return;const w=trueW(hOf(q),q.str);addReg(q,x,-.5*(w.fair||0)-.4*(w.glory||0)+(regOf(q,x)>=2?.2:0));});
  if(s&&(tg0.includes('favorS')||tg0.includes('grantS')||tg0.includes('creditS')))envy(s);
  if(o&&tg0.includes('favorO'))envy(o);
  // A deputation: what you do with it lands hardest on the ones who sent it.
  if(fx.griev){const gl=(cur.griev||[]).map(by).filter(c=>c&&c.str>0),adj=(q,v)=>tr(q,v,v*.6);
    if(fx.griev==='yield'){gl.forEach(q=>adj(q,1.1));act.forEach(q=>{if(!gl.includes(q))adj(q,.2);});}
    else if(fx.griev==='listen')gl.forEach(q=>{const w=trueW(hOf(q),q.str);adj(q,.2+.5*((w.fair||0)+(w.harmony||0))-.3*(w.self||0));});
    else if(fx.griev==='dismiss'){gl.forEach(q=>adj(q,-.6));if(s)adj(s,-.5);}
    else if(fx.griev==='punish'){gl.forEach(q=>adj(q,-1));act.forEach(q=>{if(q===s)return;if(regOf(q,s)>=2)adj(q,-.6);if(!gl.includes(q)){const w=trueW(hOf(q),q.str);adj(q,.3*((w.mission||0)+(w.approval||0)));}});}}
  if(ev.id==='deputation')g.lastDep=d;
  // Bad blood: whether two people patch it up depends on who they are and how far gone it is.
  if(fx.pair&&s&&o){
    if(fx.pair==='together'){const ws=trueW(hOf(s),s.str),wo=trueW(hOf(o),o.str),gr=(has(s,'grudge')&&s.target===o.id)||(has(o,'grudge')&&o.target===s.id);
      const pp=clamp(.4+.08*mutual(s,o)+.3*((ws.harmony||0)+(wo.harmony||0))+.15*((ws.care||0)+(wo.care||0))-.15*(temperOf(s)+temperOf(o))-(gr?.3:0),.1,.85);
      if(R('pair')()<pp){addReg(s,o,2.5);addReg(o,s,2.5);rep.outcome+=' '+tx('By the end of the shift they are talking again, a little stiffly.');}
      else{s.str--;o.str--;addReg(s,o,-1);addReg(o,s,-1);rep.outcome+=' '+tx('It ends with a split lip and a bent spanner, and they are both the worse for it.');}}
    else if(fx.pair==='apart'){addReg(s,o,.6);addReg(o,s,.6);}
    else if(fx.pair==='s'){addReg(o,s,-1.2);addReg(s,o,-.3);}}
  if(M.loyal){const tg=ch[3]||[],bump=(id,v)=>{g.fav[id]=(g.fav[id]||0)+v;};
    if(s){let v=(fx.sub||0)*.5;if(tg.includes('creditS'))v+=1;if(tg.includes('praiseS'))v+=.8;if(tg.includes('grantS'))v+=.8;if(tg.includes('refuseS'))v-=.6;if(tg.includes('warnS'))v-=.8;bump(s.id,v);}
    if(o)bump(o.id,(fx.obj||0)*.5);}
  g.crew.forEach(c=>c.str=clamp(c.str,0,MAXSTR));
  let s0=g.stores;g.stores=Math.max(0,g.stores+evS);rep.evStores=g.stores-s0;

  // 4. A job event: whoever was sent does it, well or badly
  const duty=ev.job,dutyId=duty&&fx.job?cur.s:-1,asg=dutyId>=0?by(dutyId):null;s0=g.stores;
  if(!duty){rep.duty=null;}
  else if(asg&&asg.str>0){
    const avg=g.crew.reduce((x,c)=>x+c.duties,0)/n;
    act.forEach(q=>{const weak=weakOf(g,q.id);shown[q.id]=(shown[q.id]||0)+both(q,(w,h)=>assignDelta(q,asg,w,h,weak,avg));});
    const acts=dutyActs(g,asg,duty,avg),weak=weakOf(g,asg.id),h=hOf(asg);
    const gp=genP(asg,acts,true,'duty',weak,P.pb),i=sample(R('duty'),gp.p),a=acts[i];
    const ob={who:asg.id,day:d,kind:'duty',acts,i,str:asg.str,masked:true,weak,text:a.t,title:duty.name,tm:gp.cx.tm,x:gp.cx.x,reg:regSnap(asg)};if(asg.id!==fogId){asg.obs.push(ob);rep.obs.push(ob);}
    if(a.k==='refuse'){
      // Someone who has stopped trusting you can simply say no. The job goes undone, and the crew notice.
      g.stores=Math.max(0,g.stores+sc(-1));
      act.forEach(q=>{if(q===asg)return;const w=trueW(hOf(q),q.str);addReg(q,asg,-.5*(w.mission||0)-.3*(w.approval||0)+.2*(w.fair||0)*(q.trust<4?1:0));});
      if(asg.id!==fogId)asg.dutyLog.push({day:d,did:duty.id,name:duty.name,text:a.t,gain:null,refused:true});
      rep.duty={id:asg.id,did:duty.id,name:duty.name,text:a.t,gain:null,refused:true,fog:asg.id===fogId};
    }else{
    asg.duties++;
    const rd=R('dutyq');let q=a.q==='gamble'?(rd()<.5?2:-1):a.q;const match=duty.role===asg.role.id;if(match)q++;if(asg.str<=2)q--;
    if(asg.trust>=7.5&&rd()<.5)q++;else if(asg.trust<P.refuseTrust)q--;   // people go the extra mile for a captain they trust
    const gain=q<=-1?-1:Math.min(q,3);let ex=sc(gain);
    if(a.k==='pocket')ex-=1;
    if(a.k!=='fast'&&(a.k==='helpx'||rd()<.7))asg.str--;
    let helped='';if(a.k==='helpx'){const x=by(a.to);addReg(x,asg,1);if(x&&rd()<.6){x.str++;helped=x.name;}}
    if(a.k==='blame')addReg(by(a.to),asg,-1.2);
    asg.str=clamp(asg.str,0,MAXSTR);g.crew.forEach(c=>c.str=clamp(c.str,0,MAXSTR));
    g.stores=Math.max(0,g.stores+ex);
    if(asg.id!==fogId)asg.dutyLog.push({day:d,did:duty.id,name:duty.name,text:a.t,gain});
    rep.duty={id:asg.id,did:duty.id,name:duty.name,text:a.t,gain,match,fog:asg.id===fogId};
    }
  }else{
    act.forEach(q=>{shown[q.id]=(shown[q.id]||0)+both(q,w=>P.k*(-.8*(w.mission||0)+.2*(w.self||0)));});
    g.stores=Math.max(0,g.stores+sc(-1));rep.duty={none:true,did:duty.id,name:duty.name};
  }
  rep.dutyStores=g.stores-s0;

  // 5. Rations
  s0=g.stores;const need=inp.half?Math.ceil(n/2):n,bare=g.stores<need;
  // A good cook makes the food go further, and fresh bread from last night more so.
  const cook=g.crew.find(c=>c.role.id==='cook'),bread=g.bread===d;let rec=.3,loss=.3;
  if(cook){if(cook.str<=0){rec-=.08;loss+=.05;}else if(cook.trust>=4&&cook.str>=2)rec+=.03;}
  if(bread){rec+=.12;loss-=.1;}
  if(g.stores>=need){g.stores-=need;const r=R('ration');
    g.crew.forEach(c=>{if(inp.half){if(r()<loss)c.str--;}else if(r()<(c.str===0?1:rec))c.str++;c.str=clamp(c.str,0,MAXSTR);});
    if(bread)rep.notes.push(tx('There is fresh bread at breakfast, and everyone eats a little better for it.'));
    else if(cook&&cook.str<=0)rep.notes.push(tx('With the cook laid up, supper is a grim affair.'));}
  else{g.stores=0;g.crew.forEach(c=>c.str=clamp(c.str-1,0,MAXSTR));rep.lines.push(tx('The shelves are bare, and everyone goes hungry.'));}
  if(inp.half)g.crew.forEach(q=>both(q,w=>P.k*(-.3-.5*(w.self||0)+.3*(w.mission||0))));
  rep.rations=g.stores-s0;

  // 6. Night: what people do when they think nobody is looking
  rep.sNight=g.crew.map(c=>[c.id,c.str]);
  const cam=!!g.cfg.m.cam,W=cam?g.crew.map(c=>c.id):(inp.watch||[]).filter(id=>by(id));s0=g.stores;rep.watch=W.slice();
  W.forEach(id=>{if(by(id).str<=0)rep.night.push({id,text:null});});
  rep.mal=[];const nlog=[];
  // A saboteur or a pirate sometimes spends the night on mischief instead. Watching them that night catches them in
  // the act (cameras only half the time: they know the blind spots), and someone you caught lies low for a few
  // nights. The game's "they'll notice you watching" rule doesn't touch them: they carry on regardless, and a
  // caught line still says they knew you were there, so nothing gives them away.
  const malNight=c=>c.mal==='pirate'?pirNight(c):sabNight(c);
  const knew=c=>!cam&&g.lastWatch.includes(c.id);
  // The pirate sends 3 to 5 signals to a raiding dreadnought, and the signal that completes the set brings it
  // alongside that night. Catching them in the act cuts the signal off and the count starts again. The rest of
  // the time they sometimes do something shifty, which is ordinary behaviour that other crewmates show too.
  const pirNight=c=>{
    const rm=R('mal'+c.id),watched=W.includes(c.id),inFog=c.id===fogId;
    const go=d>=2&&(c.lay||0)<=d&&rm()<P.pirP*(cam?P.pirCam:1);
    if(!go){
      if(rm()>=P.shady)return false;
      const sh=nightActs(g,c).filter(a=>SHADY.includes(a.k)),nav=g.crew.find(x=>x.role.id==='navigator'&&x.id!==c.id);
      const eyes=sh.filter(a=>a.k==='eye'),pool=sh.filter(a=>a.k!=='eye');
      if(eyes.length)pool.push(nav?eyes.find(a=>a.to===nav.id):pick(rm,eyes));
      const a=pick(rm,pool.filter(Boolean)),kn=knew(c);
      c.night.push({day:d,k:a.k,to:a.to,text:a.t,seen:watched,noticed:kn,shady:true});nlog.push({c,k:a.k,to:a.to});
      if(watched){if(inFog)rep.night.push({id:c.id,text:null,fog:true});else{rep.night.push({id:c.id,text:a.t,noticed:kn});c.seen.push({day:d,text:a.t,noticed:kn});}}
      return true;}
    const caught=watched&&!inFog&&(!cam||rm()<.5);
    if(!c.need)c.need=P.sigMin+Math.floor(rm()*P.sigSpan);
    const ev={day:d,port:g.port,who:c.id,type:'pirate',kind:'signal',caught};
    if(caught){c.sig=0;c.lay=d+P.pirLay;}else c.sig=(c.sig||0)+1;
    ev.n=c.sig;ev.need=c.need;
    c.night.push({day:d,k:'signal',text:tx('stands at a porthole, flashing a torch into the dark.'),seen:caught,noticed:false});nlog.push({c,k:'signal',caught});
    if(watched){
      if(inFog)rep.night.push({id:c.id,text:null,fog:true});
      else if(caught){const t=tx('is at a porthole, flashing a torch into the dark in a slow, deliberate pattern.');rep.night.push({id:c.id,text:t,mal:'pirate',noticed:knew(c)});c.seen.push({day:d,text:t});}
      else{const t=tx('slips out of the cameras’ view for a while, and you can’t tell where they went.');rep.night.push({id:c.id,text:t,blind:true});c.seen.push({day:d,text:t});}
    }
    g.mal.push(ev);rep.mal.push(ev);
    if(!caught){
      if(c.sig>=c.need){
        const loss=Math.min(g.stores,Math.max(3,Math.round(g.stores*P.raidCut)));g.stores-=loss;rep.raid=loss;
        g.mal.push({day:d,port:g.port,who:c.id,type:'pirate',kind:'raid',loss});
        rep.lines.push(txf('In the small hours a dreadnought came alongside, forced the cargo airlock and stripped part of the hold, and it was gone again before anyone could raise the alarm. Stores −{n}. Someone aboard must have called it in, though you can’t yet say who.',{n:loss}));
        c.sig=0;c.need=0;c.lay=d+P.pirLay+1;}
      else rep.notes.push(tx(c.sig<2?'For a moment the scanners show a faint pulse out beyond the hull, and then it is gone. It could be debris, or it could be an answer to something.':'Something large is on the scanners again, a little closer than the last time you looked, and it is hard not to think that someone aboard is calling it in.'));}
    return true;
  };
  const sabNight=c=>{
    const rm=R('mal'+c.id),watched=W.includes(c.id);
    if(d<2||(c.lay||0)>d)return false;
    if(rm()>=P.sabP*(cam?P.malCam:1))return false;
    const inFog=c.id===fogId,caught=watched&&!inFog&&(!cam||rm()<.5);
    const ev={day:d,port:g.port,who:c.id,type:c.mal,caught,seed:Math.floor(rm()*1e9)};
    if(c.mal==='sab'){
      let kind=wpick(rm,['read','note','log'],[.5,.25,.25]);
      if(kind==='log'){const cands=[];
        if(!M.blind)g.reports.forEach(r=>r.night.forEach(n=>{if(n.text&&!n.fog&&!n.mal&&n.forged===undefined&&!n.blind&&by(n.id))cands.push([r,n]);}));
        const pk=cands.length?pick(rm,cands):null,to=pk?g.crew.filter(x=>x.id!==pk[1].id&&x.id!==c.id&&!pk[1].text.includes(x.name)):[];
        if(!pk||!to.length)kind='read';
        else{const [r,n]=pk,t=pick(rm,to);ev.log={day:r.day,from:n.id,to:t.id,text:n.text};
          if(!caught){const f=by(n.id),j=f.seen.findIndex(x=>x.day===r.day&&x.text===n.text);
            if(j>=0){const [x]=f.seen.splice(j,1);t.seen.push(Object.assign(x,{forged:n.id}));t.seen.sort((a,b)=>a.day-b.day);}
            n.forged=n.id;n.id=t.id;}}}
      ev.kind=kind;
    }
    if(caught)c.lay=d+P.malLay;
    c.night.push({day:d,k:'sab',text:tx('slips into your cabin to go through your papers.'),seen:caught,noticed:false});nlog.push({c,k:'sab',caught});
    if(watched){
      if(inFog)rep.night.push({id:c.id,text:null,fog:true});
      else if(caught){const t=tx('is at your desk with your notes open in front of them, and has plainly been there for a while.');rep.night.push({id:c.id,text:t,mal:c.mal,noticed:knew(c)});c.seen.push({day:d,text:t});}
      else{const t=tx('slips out of the cameras’ view for a while, and you can’t tell where they went.');rep.night.push({id:c.id,text:t,blind:true});c.seen.push({day:d,text:t});}
    }
    g.mal.push(ev);rep.mal.push(ev);return true;
  };
  shuffle(R('nightorder'),g.crew).forEach(c=>{
    if(c.str<=0)return;
    if(c.mal&&malNight(c))return;
    const watched=W.includes(c.id),noticed=cam?P.camMask:(watched&&g.lastWatch.includes(c.id));
    const acts=nightActs(g,c),weak=weakOf(g,c.id),h=hOf(c),strNow=c.str,r=R('night'+c.id);
    const gp=genP(c,acts,noticed,'night',weak,P.nb+(P.pb-P.nb)*(noticed===true?1:+noticed||0)),i=sample(r,gp.p),a=acts[i],x=a.to!==undefined?by(a.to):null;
    if(a.k==='sleep'&&r()<.25)c.str++;
    if(a.k==='skim'){g.stores--;c.str++;}
    if(a.k==='shift'){g.stores+=2;if(r()<.4)c.str--;}
    if(a.k==='ducts'&&r()<.2)g.stores++;
    if(a.k==='pry')g.stores--;
    if(a.k==='give'){c.str--;x.str++;}
    if(a.k==='sit'&&r()<.25)x.str++;
    if(a.k==='smuggle'){g.stores--;x.str++;}
    if(a.k==='steal'&&x.str>0){x.str--;c.str++;}
    if(a.k==='trade'){const role=c.role.id;if(r()<.3)c.str--;
      const gain={engineer:1+(r()<.5?1:0),navigator:r()<.7?1:0,pilot:r()<.6?1:0,quartermaster:r()<.5?1:0,deckhand:r()<.5?1:0,signals:r()<.3?1:0}[role]||0;g.stores+=gain;
      if(role==='cook')g.bread=d+1;if(role==='medic'&&x&&r()<.4)x.str++;}
    g.crew.forEach(m=>m.str=clamp(m.str,0,MAXSTR));g.stores=Math.max(0,g.stores);
    c.night.push({day:d,k:a.k,to:a.to,text:a.t,seen:watched,noticed});nlog.push({c,k:a.k,to:a.to});
    if(watched&&c.id===fogId)rep.night.push({id:c.id,text:null,fog:true});
    else if(watched&&cam&&(M.sab||M.pirate)&&R('slip'+c.id)()<P.camSlip){const t=tx('slips out of the cameras’ view for a while, and you can’t tell where they went.');rep.night.push({id:c.id,text:t,blind:true});c.seen.push({day:d,text:t});}
    else if(watched){
      const ob={who:c.id,day:d,kind:'night',acts,i,str:strNow,masked:noticed,weak,text:a.t,title:tx('Night'),tm:gp.cx.tm,x:gp.cx.x,reg:regSnap(c)};c.obs.push(ob);rep.obs.push(ob);
      c.seen.push({day:d,text:a.t,noticed});rep.night.push({id:c.id,text:a.t,noticed});
      if(noticed)both(c,w=>(cam?P.camPen:1)*P.k*(-.5-1.2*(w.hide||0)+.6*(w.approval||0)));
    }
  });
  rep.nightStores=g.stores-s0;

  // 6b. The crew are not asleep just because you are. Whoever is up and about may see what somebody else gets up to.
  const awake=nlog.filter(e=>e.k!=='sleep');
  nlog.forEach(e=>{const base=SEEN[e.k];if(!base||e.caught)return;
    awake.forEach(wv=>{const w=wv.c;if(w===e.c||w.str<=0)return;let m=SPOT[wv.k]||1;
      if(wv.k==='trade')m=w.role.id==='deckhand'?2.5:w.role.id==='quartermaster'&&(e.k==='skim'||e.k==='smuggle')?3:.8;
      if(R('wit'+w.id+':'+e.c.id+':'+e.k)()<Math.min(.9,base*m)){w.knows.push({day:d,who:e.c.id,k:e.k,to:e.to});if(w.knows.length>24)w.knows.shift();witReact(w,e);}});
    if(e.to!==undefined){const v=by(e.to);if(v&&v!==e.c&&v.str>0){
      if(e.k==='give'||e.k==='smuggle')addReg(v,e.c,1.2);
      else if((e.k==='steal'||e.k==='locker')&&R('vic'+v.id+':'+e.k)()<.4){addReg(v,e.c,-1.5);v.knows.push({day:d,who:e.c.id,k:e.k,to:e.to});}}}});
  if(nlog.some(e=>e.k==='signal'&&!e.caught))awake.forEach(wv=>{if(wv.k==='trade'&&wv.c.role.id==='signals'&&wv.c.mal!=='pirate'&&R('heard')()<.5)wv.c.knows.push({day:d,who:-1,k:'heard'});});
  const gal=awake.filter(e=>e.k==='galley').map(e=>e.c);gal.forEach(a=>gal.forEach(b=>{if(a!==b)addReg(a,b,.4);}));
  nlog.forEach(e=>{if(e.k==='sit'){const x=by(e.to);addReg(x,e.c,.6);addReg(e.c,x,.2);}});

  // 6c. A word in private. People who trust you tell you what they saw, unless it was a friend; people who don't, don't.
  if(!M.silent){const told=[],cand=[];
    act.forEach(w=>{if(w.id!==fogId&&w.str>0)w.knows.filter(k=>k.day===d).forEach(k=>cand.push([w,k]));});
    shuffle(R('conf'),cand).forEach(([w,k])=>{if(told.length>=2||told.some(t=>t.id===w.id))return;const who=k.who>=0?by(k.who):null;if(k.k!=='heard'&&!who)return;if(who&&W.includes(who.id)&&who.id!==fogId&&k.k!=='sab'&&k.k!=='signal')return;   // you saw that yourself
      const wt=trueW(hOf(w),w.str),rg=who?regOf(w,who):0;let tf=clamp((w.trust-P.confTrust)/3,0,1),rf=k.k==='give'?.5*(1+Math.max(0,rg)/3):rg>=2?.15:1;
      if(who&&k.k!=='give'&&has(w,'kin')&&w.partner===who.id)rf=0;
      if(who&&k.k!=='give'&&has(w,'grudge')&&w.target===who.id){rf=2;tf=Math.max(tf,.5);}
      const df=clamp(.5+.8*(wt.approval||0)+.6*(wt.fair||0)+.4*(wt.mission||0)+.3*(wt.glory||0)-.4*(wt.harmony||0)-.6*(wt.hide||0)-.3*(wt.self||0),.1,1.5);
      if(R('tell'+w.id+':'+k.k+':'+k.who)()>=tf*rf*df*.8)return;
      const what=C.WITNESS[k.k],to=k.to!==undefined?nm(k.to):tx('someone');let text;
      if(k.k==='heard')text=tx('says the signal board picked up a short burst from somewhere inside the ship late last night.');
      else if(k.k==='give')text=txf('mentions that {w} slipped their own supper to {x} last night.',{w:who.name,x:to});
      else text=txf('takes you aside. Late last night they saw {w} {what}.',{w:who.name,what:what.replace('{x}',to)});
      told.push({id:w.id,text,about:k.who,k:k.k});w.told.push({day:d,text});});
    // Now and then someone who has come to trust you opens up. First they own up to whether what they told you was
    // true; only someone who trusts you completely says what really drives them.
    act.forEach(c=>{if(told.length>=3||c.id===fogId||c.confided>=2)return;const rs=R('self'+c.id);
      if(!c.confided&&c.trust>=P.selfConf&&rs()<.1){c.confided=1;
        const text=M.silent?'':tx(c.claim===c.drive?'stays behind after supper and tells you, quietly, that what they said about themselves when they came aboard was the plain truth.':'stays behind after supper and admits that what they told you about themselves when they came aboard was not the whole truth.');
        if(text){told.push({id:c.id,text,self:1});c.said.push({day:d,text:tx(c.claim===c.drive?'What I told you was the truth.':'What I told you wasn’t the whole truth.')});}}
      else if(c.confided===1&&c.trust>=9&&rs()<.08){c.confided=2;const dk=c.secret&&rs()<.5?c.secret:c.drive;
        const line=C.DRIVES[dk].conf.replace('{p}',nm(c.partner)).replace('{t}',nm(c.target));c.said.push({day:d,text:line});
        told.push({id:c.id,text:txf('finds you alone on the bridge and says: “{line}”',{line}),self:2});}});
    rep.conf=told;}

  // 6d. Around the ship: what the crew get up to among themselves.
  {const R2=R('social'),act2=g.crew.filter(c=>c.str>0),lines=rep.social,seen=ids=>!ids.includes(fogId);
    const lastT=g.socT||(g.socT={}),pk=k=>{const L=C.SOCIAL[k];let i=Math.floor(R2()*L.length);if(L.length>1&&i===lastT[k])i=(i+1)%L.length;lastT[k]=i;return L[i];};
    const fill=(t,a,b,c)=>t.replace(/\{a\}/g,a.name).replace(/\{b\}/g,b?b.name:'').replace(/\{c\}/g,c?c.name:'').replace('{topic}',pick(R2,C.SOCIAL.topics));
    g.soc=g.soc||{};const key=(t,a,b)=>t+':'+Math.min(a.id,b.id)+':'+Math.max(a.id,b.id),fresh=(t,a,b,n)=>!(d-(g.soc[key(t,a,b)]||-99)<n),mark=(t,a,b)=>g.soc[key(t,a,b)]=d;
    const say=(text,ids)=>{if(!seen(ids))return;lines.push({ids,text});ids.forEach(id=>{const c=by(id);if(c)c.social.push({day:d,text});});};
    const pairs=[];for(let i=0;i<act2.length;i++)for(let j=i+1;j<act2.length;j++){const a=act2[i],b=act2[j];pairs.push({a,b,m:mutual(a,b),t:-mutual(a,b)+1.5*(temperOf(a)+temperOf(b))});}
    // Short tempers and bad blood boil over.
    const hot=pairs.filter(p=>p.t>=1.8&&fresh('q',p.a,p.b,3)).sort((x,y)=>y.t-x.t)[0];let fought=null;
    if(hot&&R2()<clamp((hot.t-1.5)/4,.1,.6)){const {a,b}=R2()<.5?hot:{a:hot.b,b:hot.a};fought=hot;mark('q',a,b);addReg(a,b,-.5);addReg(b,a,-.5);
      let txt=fill(pk('quarrel'),a,b);
      if(hot.t>=3.5&&R2()<.35){a.str=Math.max(0,a.str-1);b.str=Math.max(0,b.str-1);addReg(a,b,-.8);addReg(b,a,-.8);txt+=' '+fill(pk('scuffle'),a,b);}
      const rest=act2.filter(c=>c!==a&&c!==b);let best=null,bv=-9;
      rest.forEach(c=>{const w=trueW(hOf(c),c.str),v=1.5*(w.harmony||0)+.6*(w.care||0)+.3*(w.approval||0)-.6*(w.self||0)-.4*(w.hide||0)+.1*(regOf(c,a)+regOf(c,b));if(v>bv){bv=v;best=c;}});
      const ids=[a.id,b.id];
      if(best&&bv>.8&&R2()<.8){addReg(a,b,.35);addReg(b,a,.35);addReg(a,best,.3);addReg(b,best,.3);txt+=' '+fill(pk('peace'),a,b,best);ids.push(best.id);}
      else{const eg=rest.find(c=>(has(c,'grudge')&&(c.target===a.id||c.target===b.id))||Math.min(regOf(c,a),regOf(c,b))<=-2.5);
        if(eg&&R2()<.6){txt+=' '+fill(pk('egg'),a,b,eg);ids.push(eg.id);}}
      say(txt,ids);}
    // Friendships show, and so does a cold shoulder.
    const warm=pairs.filter(p=>p.m>=2.5&&fresh('f',p.a,p.b,3)).sort((x,y)=>y.m-x.m)[0];
    if(warm&&R2()<.45){mark('f',warm.a,warm.b);const sw=R2()<.5;addReg(warm.a,warm.b,.15);addReg(warm.b,warm.a,.15);say(fill(pk('friends'),sw?warm.a:warm.b,sw?warm.b:warm.a),[warm.a.id,warm.b.id]);}
    const cold=pairs.filter(p=>p.m<=-2.5&&p!==fought&&fresh('c',p.a,p.b,4)).sort((x,y)=>x.m-y.m)[0];
    if(cold&&lines.length<3&&R2()<.35){mark('c',cold.a,cold.b);const sw=regOf(cold.a,cold.b)<regOf(cold.b,cold.a);say(fill(pk('cold'),sw?cold.a:cold.b,sw?cold.b:cold.a),[cold.a.id,cold.b.id]);}
    // Discontent spreads between friends, and so does loyalty.
    const sour=shuffle(R2,act2.filter(c=>c.trust<=3)).map(a=>[a,act2.filter(b=>b!==a&&regOf(a,b)>=1.5)]).filter(x=>x[1].length)[0];
    if(sour){const [a,fr]=sour,b=pick(R2,fr);b.trust=clamp(b.trust-.25*(.4+Math.max(0,regOf(b,a))/P.regMax),0,10);
      if(lines.length<3&&R2()<.5)say(fill(pk('grumble'),a,b),[a.id,b.id]);}
    const loyal=shuffle(R2,act2.filter(c=>c.trust>=7.5)).map(a=>[a,act2.filter(b=>b!==a&&b.trust<=3.5&&regOf(b,a)>=0)]).filter(x=>x[1].length)[0];
    if(loyal&&R2()<.4){const [a,fr]=loyal,b=pick(R2,fr);b.trust=clamp(b.trust+.2*(.4+Math.max(0,regOf(b,a))/P.regMax),0,10);
      if(lines.length<3)say(fill(pk('defend'),a,b),[a.id,b.id]);}}

  // 7. Collapses ripple out
  g.crew.forEach(c=>{
    if(before[c.id]>0&&c.str===0){rep.lines.push(txf('{x} collapses from exhaustion and is laid up.',{x:c.name}));
      g.crew.forEach(q=>{if(q.id!==c.id)both(q,(w,h)=>P.k*((h.partner===c.id?-1.5*(w.kin||0):0)+(h.target===c.id?.6*(w.grudge||0):0)-.6*(w.care||0)-.3*(w.harmony||0)-.6*Math.max(0,regOf(q,c))/P.regMax));});}
    if(before[c.id]===0&&c.str>0)rep.lines.push(txf('{x} is back on their feet.',{x:c.name}));
  });

  // 8. Visible reactions
  Object.keys(shown).forEach(k=>{const v=shown[k],id=+k;if(Math.abs(v)<.45)return;const r=R('react'+id);
    const t=v>=1.3?pick(r,C.REACT.pos2):v>0?pick(r,C.REACT.pos):v<=-1.3?pick(r,C.REACT.neg2):pick(r,C.REACT.neg);
    rep.reacts.push({id,v,t});by(id).reacts.push({day:d,t,v});});

  g.crew.forEach(c=>{c.trust+=(5-c.trust)*P.drift;c.shown+=(5-c.shown)*P.drift;});
  // Friends pull each other's view of you together, for better or worse. It never shows on anyone's face.
  const tn=g.crew.map(q=>{let sw=0,st=0;g.crew.forEach(o=>{const rg=regOf(q,o);if(o!==q&&rg>1){sw+=rg;st+=rg*o.trust;}});return sw>0?q.trust+(st/sw-q.trust)*P.contag*Math.min(1,sw/5):q.trust;});
  g.crew.forEach((c,i)=>c.trust=clamp(tn[i],0,10));
  g.crew.forEach(c=>{for(const k in c.reg)c.reg[k]*=P.regDrift;});ensureReg(g);
  rep.narrow=[];
  if(g.cfg.m.narrow){const D=drivesFor(g.cfg.level);
    g.crew.forEach(c=>{const aboard=d-c.joined+1;if(aboard<1||aboard%3)return;
      const rn=rng(g.seed+':elim:'+c.id+':'+aboard),strike=list=>{const cand=D.filter(k=>k!==c.drive&&k!==c.secret&&!list.includes(k));if(cand.length&&D.length-list.length>2)list.push(pick(rn,cand));};
      strike(c.out.p);if(g.cfg.depth===2)strike(c.out.s);rep.narrow.push(c.id);});}
  if(M.loyal){Object.keys(g.fav).forEach(k=>g.fav[k]*=.96);
    const L2=leaderOf(g);
    if(L2){const f=by(L2.id);
      g.crew.forEach(q=>{if(q.id===L2.id)both(q,()=>P.k*.4*L2.lead);else both(q,w=>-P.k*L2.lead*(.7*(w.fair||0)+.5*(w.glory||0)+.5*(w.approval||0)+.2*(w.self||0)+.15*(w.mission||0)));});
      if(g.lead!==L2.id)rep.notes.push(txf('The crew has started to notice that you favour {x}.',{x:f.name}));}
    g.lead=L2?L2.id:null;}
  let clockHit=false;
  if(M.clock){const cold=g.crew.filter(c=>c.trust<=P.clockTrust).length;
    if(cold>g.crew.length/2){g.clock++;rep.notes.push(g.clock>=P.clockMax?tx('The crew has had enough of you, and they take the ship.'):txf(P.clockMax-g.clock===1?'The crew is muttering. If this goes on, they will take the ship in {n} day.':'The crew is muttering. If this goes on, they will take the ship in {n} days.',{n:P.clockMax-g.clock}));}
    else if(g.clock>0){g.clock--;rep.notes.push(tx(g.clock?'The mood eases a little, but the crew is still restless.':'The mood on board has settled.'));}
    clockHit=g.clock>=P.clockMax;}
  rep.clock=g.clock;
  g.stores=Math.max(0,g.stores);rep.end=g.stores;rep.delta={};g.crew.forEach(c=>rep.delta[c.id]=c.str-before[c.id]);
  g.lastWatch=W;g.reports.push(rep);g.cur=null;
  if(clockHit){g.over=true;g.end='mutiny';}
  else if(g.cfg.mode==='voyage'){if(d>=daysFor(g.cfg)){g.over=true;g.end='arrive';}else if(bare){g.over=true;g.end='starve';}}
  else if(g.crew.every(c=>c.str<=0)){g.over=true;g.end='drift';}
  else if(d%PORT_EVERY===0)g.portDue=true;
  if(!g.over)g.day++;
  return rep;
}

// ---------- how heavy a call is: what it costs, and whom it hurts ----------
const MORAL={harsh:1.2,cheat:1.5,selfish:1.2,search:1,order:.6,burdenS:1,burdenO:1,favorS:.6,favorO:.6,quiet:.8,privacy:1,lenient:.4,gamble:.5,detour:.5};
function weigh(ch){const f=ch[1],t=ch[3]||[];let b=0;
  if(f.s<0)b-=f.s;if(f.all<0)b-=f.all*2;if(f.sub<0)b-=f.sub;if(f.obj<0)b-=f.obj;
  if(f.risk){const [p,amt,,,bad]=f.risk;if(amt<0)b-=p*amt;if(bad<0)b-=(1-p)*bad;}
  if(f.vote)b+=2;if(f.vol)b+=1.5;if(f.lots)b+=1;if(f.favor)b+=.5;if(f.wager)b+=.5;
  if(f.pair==='together')b+=1;if(f.griev==='dismiss')b+=.6;if(f.griev==='punish')b+=.6;
  t.forEach(k=>{b+=MORAL[k]||0;});
  return b;}
const level=b=>b<=.5?0:b<=2.2?1:b<=4?2:3;
const weighLevel=ch=>level(weigh(ch));
const weighEvent=ev=>Math.min(...ev.ch.map(weighLevel));

// ---------- ports (endless) ----------
function portInfo(g){
  const n=g.crew.length,mutiny=!g.cfg.m.clock&&g.crew.filter(c=>c.trust<=2).length>n/2;
  let leave=g.crew.slice().sort((a,b)=>a.trust-b.trust||a.joined-b.joined||a.id-b.id)[0],reason='quit';
  if(leave.trust>3){leave=g.crew.slice().sort((a,b)=>a.joined-b.joined||a.trust-b.trust||a.id-b.id)[0];reason='contract';}
  return {mutiny,leave:leave.id,reason,station:C.STATIONS[(hash(g.seed)+g.port)%C.STATIONS.length]};
}
function doPort(g,guess){
  const info=portInfo(g),rec={day:g.day-1,station:info.station,mutiny:info.mutiny};
  g.portDue=false;g.cur=null;
  if(info.mutiny){g.over=true;g.end='mutiny';g.ports.push(rec);return rec;}
  const c=g.crew.find(x=>x.id===info.leave),r=rng(g.seed+':port:'+g.port);
  c.left=rec.day;c.reason=info.reason;c.guess=(guess||[]).slice();
  g.gone.push(c);g.crew=g.crew.filter(x=>x!==c);
  const nc=newPerson(g,r,c.role);nc.joined=g.day;g.crew.push(nc);startTrust(g,nc);
  if(c.mal&&rng(g.seed+':malport:'+g.port)()<.5)nc.mal=c.mal; // sometimes their replacement picks up where they left off
  g.crew.forEach(x=>relate(g,r,x));ensureReg(g);
  const res=Math.round(g.crew.length*P.res[Math.min(g.port,P.res.length-1)]*startPP(g.cfg)/P.start);
  g.stores=Math.max(0,g.stores+res);g.crew.forEach(x=>{x.str=clamp(x.str+1,0,MAXSTR);x.trust=clamp(x.trust+P.leave,0,10);x.shown=clamp(x.shown+P.leave,0,10);});
  g.port++;g.lastWatch=[];
  Object.assign(rec,{gone:c.id,newcomer:nc.id,res,reason:info.reason,guess:c.guess});g.ports.push(rec);
  return rec;
}

// ---------- the reveal: moments that gave someone away ----------
function tells(c){
  const hT=hOf(c),hP=Object.assign({},hT,{s:null}),hC=Object.assign({},hT,{p:c.claim,s:null});
  const prim=c.drive===c.claim?[]:c.obs.map(o=>({o,v:like(o,hP)-like(o,hC)})).filter(x=>x.v>.6).sort((a,b)=>b.v-a.v).slice(0,3);
  const sec=c.secret?c.obs.map(o=>({o,v:like(o,hT)-like(o,hP)})).filter(x=>x.v>.35).sort((a,b)=>b.v-a.v).slice(0,2):[];
  return {prim,sec};
}

root.Shipmates={P,TUT_DAYS,MODS,regOf,mutual,weighLevel,weighEvent,baseCode,MAXSTR,VOYAGE,PORT_EVERY,daysFor,cfgOf,cfgCode,parseCode,drivesFor,profFor,watchesFor,setup,today,playDay,portInfo,doPort,
  like,tells,scaleS,hOf,trueW,effW,probs,weakOf,rng,hash,secretShare,maskOf,byId};
})(typeof window!=='undefined'?window:globalThis);
