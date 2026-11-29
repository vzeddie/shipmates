(function (root) {
'use strict';
const C = root.ShipContent;
const MAXSTR = 6, VOYAGE = 20, PORT_EVERY = 10;
const P = {sabP:.3, malCam:.6, malLay:4, pirP:.3, pirLay:3, sigMin:3, sigSpan:3, raidCut:.2, shady:.3, shadyW:.4, pirCam:.85, camSlip:.04,
  clockTrust:2.5, clockMax:4, favTop:1.2, favLead:.6, camMask:.35, camPen:.3, dup:[1,.15,.025,.004], pb:.9, nb:1.1, k:.7, start:20.6, dd:[0,-1.9,-4.5,-7.3], honest:.3, res:[8,6.5,5,4,3.2,2.6,2.2,2], ramp:.3, extra:10, drift:.015, leave:.5};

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
  return {mode:c.mode==='endless'?'endless':'voyage',level,depth,n:clamp(Math.round(+c.n)||4,4,8),diff:clamp(Math.round(+c.diff)||0,0,3),m};}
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
const daysFor=cfg=>VOYAGE+(cfg.depth===2?P.extra:0);

// ---------- the model of a person ----------
function addW(d,s,m){for(const k in s)d[k]=(d[k]||0)+s[k]*m;return d;}
// Share of behaviour driven by the second drive. Grows as strength falls.
// The second drive surfaces more when alone (night) and when worn down; it is never performed, so it isn't masked.
function secretShare(str,alone){return alone?Math.min(.65,.3+.08*(MAXSTR-str)):Math.min(.5,.12+.07*(MAXSTR-str));}
// How much of public behaviour is performance of the claimed drive. Falls as strength falls.
function maskOf(str){return clamp(.16+.12*str,.25,.88);}
function trueW(h,str){const w={},sh=h.s?secretShare(str,false):0;addW(w,C.DRIVES[h.p].w,1-sh);if(h.s)addW(w,C.DRIVES[h.s].w,sh);return w;}
function effW(h,str,masked){const t=trueW(h,str);if(!masked)return t;const m=maskOf(str);return addW(addW({},t,1-m),C.DRIVES[h.claim].w,m);}
const hOf=c=>({p:c.drive,s:c.secret,partner:c.partner,target:c.target,claim:c.claim});
function util(w,h,a,weak){
  let u=0;const f=a.f;
  for(const k in f){if(k!=='help'&&k!=='hurt'&&w[k])u+=w[k]*f[k];}
  if(a.to!==undefined){const help=f.help||0,hurt=f.hurt||0,wk=weak.includes(a.to);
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
function comps(h,str,masked){const k=masked===true?1:+masked||0,m=k?maskOf(str)*k:0;
  const mk=d=>{const w=addW({},C.DRIVES[d].w,1-m);if(m)addW(w,C.DRIVES[h.claim].w,m);return w;};
  if(!h.s)return [[1,mk(h.p)]];const s=secretShare(str,true)+(secretShare(str,false)-secretShare(str,true))*k;return [[1-s,mk(h.p)],[s,addW({},C.DRIVES[h.s].w,1)]];}
function mixProbs(acts,cs,h,weak,beta){let out=null;for(const [p,w] of cs){const q=probs(acts,w,h,weak,beta);if(!out)out=q.map(x=>x*p);else q.forEach((x,i)=>out[i]+=x*p);}return out;}
function betaOf(o){if(o.beta)return o.beta;const k=o.masked===true?1:+o.masked||0;return o.kind==='night'?P.nb+(P.pb-P.nb)*k:P.pb;}
function like(o,h){return Math.log(mixProbs(o.acts,comps(h,o.str,o.masked),h,o.weak,betaOf(o))[o.i]+1e-12);}
function weakOf(g,id){const o=g.crew.filter(c=>c.id!==id);if(!o.length)return[];const m=Math.min(...o.map(c=>c.str));return o.filter(c=>c.str===m).map(c=>c.id);}
const defiance=c=>clamp((4-c.trust)/4,0,1);
function genP(c,acts,masked,kind,weak,beta){const d=defiance(c),cs=comps(hOf(c),c.str,masked);
  if(d>0&&(kind==='duty'||(kind==='night'&&!masked)))cs.forEach(([,w])=>{w.self=(w.self||0)+1.2*d;w.mission=(w.mission||0)-.6*d;w.approval=(w.approval||0)-.8*d;w.fair=(w.fair||0)-.3*d;});
  return mixProbs(acts,cs,hOf(c),weak,beta);}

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
    str:5,trust:6,shown:6,duties:0,joined:g.day,out:{p:[],s:[]},rumored:[],pub:[],night:[],seen:[],reacts:[],said:[],dutyLog:[],obs:[]};
}
function relate(g,r,c){
  const o=g.crew.filter(x=>x.id!==c.id),has=id=>o.some(x=>x.id===id);if(!o.length)return;
  if(!has(c.partner))c.partner=pick(r,o).id;
  if(!has(c.target)||c.target===c.partner){const t=o.filter(x=>x.id!==c.partner);c.target=t.length?pick(r,t).id:o[0].id;}
}
function setup(seed,cfg){
  cfg=cfgOf(cfg);seed=String(seed);
  const g={seed,cfg,day:1,stores:Math.round(startPP(cfg)*cfg.n*(cfg.mode==='voyage'?daysFor(cfg)/VOYAGE:1)),crew:[],gone:[],ports:[],fav:{},lead:null,clock:0,rumors:[],mal:[],nextId:0,lastWatch:[],reports:[],over:false,end:null,port:0,portDue:false,cur:null};
  const r=rng(seed+':crew:'+baseCode(cfg));
  shuffle(r,C.ROLES).slice(0,cfg.n).forEach(role=>g.crew.push(newPerson(g,r,role)));
  g.crew.forEach(c=>relate(g,r,c));
  // Malicious intents: drawn from their own stream, so the crew is the same whatever the modifiers.
  if(cfg.m.sab||cfg.m.pirate){const pool=shuffle(rng(seed+':mal'),g.crew);let i=0;if(cfg.m.sab)pool[i++].mal='sab';if(cfg.m.pirate)pool[i++].mal='pirate';}
  const r2=rng(seed+':ship');
  g.planet=pick(r2,C.N1)+pick(r2,C.N2)+' '+pick(r2,['Station','Anchorage','Reach','Harbor','Landing']);
  g.ship='The '+pick(r2,['Patient','Stubborn','Second','Quiet','Borrowed','Lucky','Honest','Late'])+' '+pick(r2,['Kettle','Heron','Mule','Lantern','Sparrow','Thimble','Otter','Ladle']);
  return g;
}
const byId=(g,id)=>g.crew.find(c=>c.id===id)||g.gone.find(c=>c.id===id);

// ---------- today ----------
function today(g){
  if(g.cur&&g.cur.day===g.day&&g.cur.port===g.port)return g.cur;
  const act=g.crew.filter(c=>c.str>0),pool=act.length?act:g.crew,r=rng(g.seed+':today:'+g.day);
  const L=C.EVENTS.length,cyc=Math.floor((g.day-1)/L),order=shuffle(rng(g.seed+':ord:'+cyc),[...Array(L).keys()]);
  const fits=ev=>ev.subj===2?act.length>=2:ev.subj===1?act.length>=1:true;
  let ev=null;for(let t=0;t<L;t++){const e=C.EVENTS[order[((g.day-1)%L+t)%L]];if(fits(e)){ev=e;break;}}
  let s=pick(r,pool).id,o=-1;
  if(ev.subj===2){o=pick(r,pool.filter(c=>c.id!==s)).id;}
  if(ev.id==='accuse'){
    const holders=act.filter(c=>(c.drive==='grudge'||c.secret==='grudge')&&act.some(x=>x.id===c.target));
    const sk=act.filter(c=>c.night.slice(-7).some(e=>e.k==='skim'||e.k==='steal'));
    if(holders.length&&r()<.6){const h=pick(r,holders);s=h.id;o=h.target;}
    else if(sk.length){o=pick(r,sk).id;s=pick(r,act.filter(x=>x.id!==o)).id;}
  }
  if(!ev.subj)s=-1;
  const fog=g.cfg.m.fog&&act.length>1?pick(rng(g.seed+':fog:'+g.day+':'+g.port),act).id:-1;
  return g.cur={day:g.day,port:g.port,ev,s,o,fog};
}
function fillT(g,t,cur){const n=id=>{const c=id>=0?byId(g,id):null;return c?c.name:'';};return t.replace(/\{s\}/g,n(cur.s)).replace(/\{o\}/g,n(cur.o));}

// ---------- the options people choose between ----------
function pubActs(g,q,cur){
  const D=new Set(drivesFor(g.cfg.level)),out=[],ev=cur.ev;
  const others0=g.crew.filter(o=>o.id!==q.id),sh0=1/Math.max(1,others0.length);
  ev.r.forEach(([t,f,to,fl],j)=>{
    if(to==='x'){ // aimed at any one of the others: one act per person, so the text names them
      const ff={};let keep=false;
      for(const k in f){if(k==='help'){ff.help=f.help;keep=true;}else if(D.has(k)){ff[k]=f[k];if(f[k]>=1)keep=true;}}
      if(keep)others0.forEach(o=>out.push({k:'r'+j,f:ff,to:o.id,sh:sh0,t:t.replace(/\{x\}/g,o.name),v:fl==='v',w:fl==='w'}));
      return;}
    const tid=to==='s'?cur.s:to==='o'?cur.o:undefined;
    if(tid!==undefined&&(tid<0||tid===q.id))return;
    const ff={};let keep=false;
    for(const k in f){
      if(k==='help'){ff.help=f.help;keep=true;}
      else if(k==='hurt'){if(D.has('grudge')){ff.hurt=f.hurt;keep=true;}}
      else if(D.has(k)){ff[k]=f[k];if(f[k]>=1)keep=true;}
    }
    if(!keep)return;
    out.push({k:'r'+j,f:ff,to:tid,t:fillT(g,t,cur),v:fl==='v',w:fl==='w'});
  });
  const cov=new Set();out.forEach(a=>{for(const k in a.f)if(a.f[k]>=1.3)cov.add(k);});
  const vi=(cur.day+q.id)%3;
  for(const k of D){const G=C.GENERIC[k];if(G&&!cov.has(k)){const [t,f]=G[vi%G.length];const ff={};for(const x in f)if(D.has(x))ff[x]=f[x];out.push({k:'g'+k,f:ff,t});}}
  const others=g.crew.filter(o=>o.id!==q.id),sh=1/Math.max(1,others.length);
  others.forEach(o=>{
    out.push({k:'hx',to:o.id,sh,f:D.has('harmony')?{help:1,harmony:.3}:{help:1},t:C.HELP_X[vi].replace('{x}',o.name)});
    if(D.has('grudge'))out.push({k:'ux',to:o.id,sh,f:{hurt:.9},t:C.HURT_X[vi].replace('{x}',o.name)});
  });
  return out;
}
const SHADY=['comms','charts','airlock','eye'];
function nightActs(g,c){
  const L=g.cfg.level,a=[],others=g.crew.filter(o=>o.id!==c.id),sh=1/Math.max(1,others.length);
  a.push({k:'sleep',f:{self:1.2,hide:.2},t:'goes to bed early.'});
  if(g.stores>0)a.push({k:'skim',f:{self:1.8,profit:.6,fair:-1.2,mission:-1,care:-.3},t:'pockets a ration from stores.'});
  a.push({k:'shift',f:{mission:1.6,approval:.7,glory:.5,curious:.4,self:-.8},t:'works late on the recycler.'});
  a.push({k:'ledger',f:{fair:1.6,hide:.7,profit:.6,mission:.3},t:'goes over the stores ledger by torchlight.'});
  a.push({k:'log',f:{glory:1.6,hide:.9,approval:.3},t:'spends a while editing the duty log.'});
  if(L>=2){a.push({k:'ducts',f:{curious:1.8,hide:.6,profit:.3},t:'crawls into the ducts with a torch.'});
    a.push({k:'galley',f:{harmony:1.6,care:.5,curious:.3},t:'sits up in the galley talking with whoever is awake.'});}
  if(L>=3){a.push({k:'note',f:{approval:1.7,fair:.4,glory:.3},t:'leaves a note on your chair.'});
    a.push({k:'pry',f:{profit:1.7,curious:.6,mission:-1},t:'prises something loose in the engine bay.'});
    a.push({k:'hold',f:{hide:1.8,profit:.6,curious:.4},t:'spends a long time in the cargo hold.'});}
  // With a pirate aboard there are a few more things to do at night that look shifty, whoever does them.
  if(g.cfg.m.pirate){const sh=P.shadyW;
    a.push({k:'comms',sh,f:{curious:1,hide:.7,self:-.3},t:'lingers at the comms panel long after everyone else has turned in.'});
    a.push({k:'charts',sh,f:{curious:.8,mission:.6,profit:.4,self:-.3},t:'pores over the star charts, tracing the course with a finger as if checking it against something.'});
    a.push({k:'airlock',sh,f:{hide:1.1,self:.3},t:'goes round the cargo airlock seals one by one, and then goes round them all again.'});}
  others.forEach(o=>{
    if(g.cfg.m.pirate){const t='keeps to the shadows for a long while, watching '+o.name+'.'; // fondly or otherwise: it looks the same
      a.push({k:'eye',to:o.id,sh:sh*P.shadyW/2,f:{help:.8,curious:.2,self:-.3},t});a.push({k:'eye',to:o.id,sh:sh*P.shadyW/2,f:{hurt:.8,curious:.2,self:-.3},t});}
    if(c.str>1)a.push({k:'give',to:o.id,sh,f:{help:1,self:-1,fair:o.str<c.str-1?.8:0},t:'slips their own supper to '+o.name+'.'});
    a.push({k:'sit',to:o.id,sh,f:{help:.7,harmony:.4},t:'sits up late with '+o.name+'.'});
    if(g.stores>0)a.push({k:'smuggle',to:o.id,sh,f:{help:1,fair:-1.4,mission:-.8},t:'takes a ration from stores and leaves it in '+o.name+"'s bunk."});
    if(L>=2){a.push({k:'steal',to:o.id,sh,f:{hurt:1,self:.9,fair:-1.2},t:'eats '+o.name+"'s portion off the galley shelf."});
      a.push({k:'locker',to:o.id,sh,f:{hurt:.6,fair:.5,profit:.5,curious:.4,hide:-.2},t:'goes through '+o.name+"'s locker."});}
  });
  return a;
}
function dutyActs(g,c,duty,avg){
  const L=g.cfg.level,a=[],heavy=c.duties>avg+.5,others=g.crew.filter(o=>o.id!==c.id),sh=1/Math.max(1,others.length);
  a.push({k:'thorough',f:{mission:1.6,approval:.6,fair:.3},q:1,t:'does it slowly and properly.'});
  a.push({k:'fast',f:{self:1.7,hide:.3},q:-1,t:'rushes it and goes back to bed.'});
  a.push({k:'show',f:{glory:1.6,approval:.5},q:1,t:'does it in the busiest part of the ship.'});
  a.push({k:'rota',f:{fair:heavy?1.8:.6,self:heavy?.4:0},q:0,t:heavy?"does it, but asks why it's always them.":"does it, then asks who's next on the rota."});
  if(L>=2){a.push({k:'tinker',f:{curious:1.7,mission:.3},q:'gamble',t:'takes the whole thing apart first.'});
    a.push({k:'sing',f:{harmony:1.6,glory:.3},q:1,t:'gets the others singing while they work.'});}
  if(L>=3){a.push({k:'report',f:{approval:1.7,mission:.3},q:1,t:'does it, then reports back to you in detail.'});
    a.push({k:'pocket',f:{profit:1.7,self:.4,fair:-.8},q:1,t:'does it, and keeps a spare part.'});
    a.push({k:'alone',f:{hide:1.7,self:.3},q:1,t:duty.id==='cargo'?"does it, and won't let anyone else into the hold.":'insists on doing it alone, hatch shut.'});}
  others.forEach(o=>{
    a.push({k:'helpx',to:o.id,sh,f:{help:1},q:1,t:'does it, then takes on '+o.name+"'s chores too."});
    if(L>=2)a.push({k:'blame',to:o.id,sh,f:{hurt:1},q:1,t:'does it, and blames '+o.name+' for the state it was in.'});
  });
  return a;
}

// ---------- how decisions land ----------
function rel(q,h,w,x,v,sign,weak){
  if(x===undefined||x<0)return 0;
  if(q.id===x)return sign*v*(.8+.8*(w.self||0));
  return sign*v*(2*(w.kin||0)*(h.partner===x?1:0)-1.5*(w.grudge||0)*(h.target===x?1:0)+(w.care||0)*(weak.includes(x)?1:.3));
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
  return P.k*d;
}

// ---------- helpers for the heavier modifiers ----------
const TRUTH={self:.55,kin:.6,mission:.75,fair:.85,glory:.5,care:.7,curious:.75,grudge:.5,harmony:.8,profit:.5,hide:.3,approval:.6};
function truthP(t,x){let p=TRUTH[t.drive];if(t.secret){const sh=secretShare(t.str,false);p=p*(1-sh)+TRUTH[t.secret]*sh;}
  if(t.target===x.id&&(t.drive==='grudge'||t.secret==='grudge'))p=.15;
  if(t.partner===x.id&&(t.drive==='kin'||t.secret==='kin'))p=.25;return p;}
function leaderOf(g){const e=Object.keys(g.fav).map(k=>[+k,g.fav[k]]).filter(([k])=>g.crew.some(c=>c.id===k)).sort((a,b)=>b[1]-a[1]);
  if(!e.length)return null;const top=e[0][1],next=e[1]?e[1][1]:0;
  return top>=P.favTop&&top-next>=P.favLead?{id:e[0][0],lead:clamp((top-next)/2.5,.3,1)}:null;}
function scaleS(g,v){const K=g.crew.length/4,mult=g.cfg.mode==='endless'?1+P.ramp*g.port:1;return v<0?-Math.round(-v*K*mult):Math.round(v*K);}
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
  const before={};g.crew.forEach(c=>before[c.id]=c.str);
  const rep={day:d,title:ev.title,text:fillT(g,ev.text,cur),choice:fillT(g,ch[0],cur),outcome:fillT(g,ch[2],cur),
    s:cur.s,o:cur.o,pub:[],reacts:[],duty:null,night:[],lines:[],obs:[],start:g.stores,half:!!inp.half,watch:(inp.watch||[]).slice()};
  const act=g.crew.filter(c=>c.str>0),shown={},M=g.cfg.m,fogId=cur.fog;
  rep.rumor=null;rep.fog=fogId;rep.notes=[];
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
    const acts=pubActs(g,q,cur),weak=weakOf(g,q.id),h=hOf(q),kk=stk*(lead0&&lead0.id===q.id?.5:1),mk=kk>=1?true:kk;
    const i=sample(R('pub'+q.id),genP(q,acts,mk,'pub',weak,pubBeta)),a=acts[i];
    const o={who:q.id,day:d,kind:'pub',acts,i,str:q.str,masked:mk,weak,text:a.t,title:ev.title};if(M.stakes)o.beta=pubBeta;
    const rq=R('quip'+q.id),quip=rq()<.18?pick(rq,C.VOICES[q.voice]):'';
    if(q.id===fogId)rep.pub.push({id:q.id,text:null,fog:true});
    else{q.obs.push(o);rep.obs.push(o);q.pub.push({day:d,title:ev.title,text:a.t});rep.pub.push({id:q.id,text:a.t,quip});}
    resp[q.id]=a;
  });

  // 2b. Word goes round
  if(M.rumor&&!M.silent&&act.length&&g.crew.length>1){const rr=R('rumor');
    if(rr()<.55){const tell=pick(rr,act),others=g.crew.filter(c=>c.id!==tell.id&&c.night.length),sub=others.length?pick(rr,others):null;
      if(sub){const ok=rr()<truthP(tell,sub),recent=sub.night.slice(-6);let a=null;
        if(ok){const ok2=recent.filter(e=>e.to!==tell.id),pool=ok2.filter(e=>e.k!=='sleep'),src=pool.length?pool:ok2;a=src.length?src[Math.floor(rr()*src.length)]:null;}
        else{const used=new Set(recent.map(e=>e.k));let alts=nightActs(g,sub).filter(x=>!used.has(x.k)&&x.to!==tell.id);
          const smear=(tell.drive==='grudge'||tell.secret==='grudge')&&tell.target===sub.id,praise=(tell.drive==='kin'||tell.secret==='kin')&&tell.partner===sub.id;
          const pref=alts.filter(x=>smear?['skim','steal','pry','log'].includes(x.k):praise?['give','sit','shift'].includes(x.k):true);
          if(pref.length)alts=pref;a=alts.length?alts[Math.floor(rr()*alts.length)]:null;}
        if(a){const lead=['heard that','says','mentions, quietly, that'][Math.floor(rr()*3)],txt=lead+' '+sub.name+' '+(a.text||a.t).replace(/\.$/,'')+'.';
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
  if(fx.vote){if(R('vote')()<.5){g.crew.forEach(c=>c.str--);rep.outcome+=' They vote for the fast route, and the going is rough.';}else{evS+=sc(-4);rep.outcome+=' They vote for the slow route, and the food runs down.';}}
  if(fx.lots){const v=pick(R('lots'),act.length?act:g.crew);v.str--;rep.outcome='The lots fall to '+v.name+', who spends the week sleeping in a coat.';}
  if(fx.vol){const cand=shuffle(R('vol'),act.filter(c=>resp[c.id]&&resp[c.id].v));
    if(cand.length){cand[0].str--;rep.outcome=cand[0].name+' volunteers, goes out, and gets the sensor reset.';}
    else{evS+=sc(-3);rep.outcome='Nobody volunteers, so you fly half-blind and burn extra fuel.';}}
  if(fx.ask&&s){const r=R('ask'),hon=clamp((s.trust-4)/10,0,.6)+(s.str<=2?.15:0);let line;
    if(r()<hon){const dk=(s.secret&&r()<.3)?s.secret:s.drive;const nm=id=>{const c=byId(g,id);return c?c.name:'someone';};
      line=C.DRIVES[dk].conf.replace('{p}',nm(s.partner)).replace('{t}',nm(s.target));}
    else line=C.DRIVES[s.claim].claim;
    rep.outcome=s.name+' says: “'+line+'”';s.said.push({day:d,text:line});}
  if(fx.favor&&s){evS-=1;const dk=(s.secret&&R('favd')()<secretShare(s.str,true))?s.secret:s.drive;let msg='',t=null;
    if(dk==='kin')t=by(s.partner);
    else if(dk==='care'){const w=weakOf(g,s.id);t=w.length?by(w[0]):null;}
    else if(dk==='mission'){evS+=1;msg='Next morning the ration is back in stores, with a note: “for later”.';}
    else if(dk==='fair'){evS+=1;msg=s.name+' puts it back the next morning. “Wanted to see if you play favourites.”';}
    else if(dk==='profit')msg='You never see the ration again, and '+s.name+' seems rather pleased about something.';
    else if(dk==='hide')msg='You never find out where the ration went.';
    else if(dk==='harmony'){msg=s.name+' shares it around the galley that night.';act.forEach(c=>c.shown=clamp(c.shown+.2,0,10));}
    if(!msg){t=t||s;t.str++;msg='Next morning, '+t.name+' looks a little better fed.';}
    rep.outcome+=' '+msg;}
  if(fx.accuse&&s&&o){const guilty=o.night.slice(-7).some(e=>e.k==='skim'||e.k==='steal');
    if(fx.accuse==='search'){if(guilty){rep.outcome+=' You find ration wrappers under '+o.name+"'s mattress.";evS+=1;}else rep.outcome+=' You find nothing, and '+o.name+" doesn't speak to you for the rest of the day.";}
    else if(fx.accuse==='ask'){rep.outcome+=(guilty&&R('acc')()<.4)?' '+o.name+' admits it.':' '+o.name+' denies it.';}}
  if(fx.wager){const r=R('wager'),ws=act.filter(c=>resp[c.id]&&resp[c.id].w),win=ws.length?pick(r,ws):(act.length?pick(r,act):null);
    const rest=win?act.filter(c=>c.id!==win.id):[];
    if(win&&rest.length){const lose=pick(r,rest);win.str++;lose.str--;rep.outcome='The game runs late. '+win.name+" wins, and "+lose.name+" is out tomorrow's ration.";}}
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
    const i=sample(R('duty'),genP(asg,acts,true,'duty',weak,P.pb)),a=acts[i];
    const ob={who:asg.id,day:d,kind:'duty',acts,i,str:asg.str,masked:true,weak,text:a.t,title:duty.name};if(asg.id!==fogId){asg.obs.push(ob);rep.obs.push(ob);}
    asg.duties++;
    const rd=R('dutyq');let q=a.q==='gamble'?(rd()<.5?2:-1):a.q;const match=duty.role===asg.role.id;if(match)q++;if(asg.str<=2)q--;
    const gain=q<=-1?-1:Math.min(q,3);let ex=sc(gain);
    if(a.k==='pocket')ex-=1;
    if(a.k!=='fast'&&(a.k==='helpx'||rd()<.7))asg.str--;
    let helped='';if(a.k==='helpx'){const x=by(a.to);if(x&&rd()<.6){x.str++;helped=x.name;}}
    asg.str=clamp(asg.str,0,MAXSTR);g.crew.forEach(c=>c.str=clamp(c.str,0,MAXSTR));
    g.stores=Math.max(0,g.stores+ex);
    if(asg.id!==fogId)asg.dutyLog.push({day:d,did:duty.id,name:duty.name,text:a.t,gain});
    rep.duty={id:asg.id,did:duty.id,name:duty.name,text:a.t,gain,match,fog:asg.id===fogId};
  }else{
    act.forEach(q=>{shown[q.id]=(shown[q.id]||0)+both(q,w=>P.k*(-.8*(w.mission||0)+.2*(w.self||0)));});
    g.stores=Math.max(0,g.stores+sc(-1));rep.duty={none:true,did:duty.id,name:duty.name};
  }
  rep.dutyStores=g.stores-s0;

  // 5. Rations
  s0=g.stores;const need=inp.half?Math.ceil(n/2):n;
  if(g.stores>=need){g.stores-=need;const r=R('ration');
    g.crew.forEach(c=>{if(inp.half){if(r()<.3)c.str--;}else if(r()<(c.str===0?1:.3))c.str++;c.str=clamp(c.str,0,MAXSTR);});}
  else{g.stores=0;g.crew.forEach(c=>c.str=clamp(c.str-1,0,MAXSTR));rep.lines.push('The shelves are bare, and everyone goes hungry.');}
  if(inp.half)g.crew.forEach(q=>both(q,w=>P.k*(-.3-.5*(w.self||0)+.3*(w.mission||0))));
  rep.rations=g.stores-s0;

  // 6. Night: what people do when they think nobody is looking
  rep.sNight=g.crew.map(c=>[c.id,c.str]);
  const cam=!!g.cfg.m.cam,W=cam?g.crew.map(c=>c.id):(inp.watch||[]).filter(id=>by(id));s0=g.stores;rep.watch=W.slice();
  W.forEach(id=>{if(by(id).str<=0)rep.night.push({id,text:null});});
  rep.mal=[];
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
      c.night.push({day:d,k:a.k,to:a.to,text:a.t,seen:watched,noticed:kn,shady:true});
      if(watched){if(inFog)rep.night.push({id:c.id,text:null,fog:true});else{rep.night.push({id:c.id,text:a.t,noticed:kn});c.seen.push({day:d,text:a.t,noticed:kn});}}
      return true;}
    const caught=watched&&!inFog&&(!cam||rm()<.5);
    if(!c.need)c.need=P.sigMin+Math.floor(rm()*P.sigSpan);
    const ev={day:d,port:g.port,who:c.id,type:'pirate',kind:'signal',caught};
    if(caught){c.sig=0;c.lay=d+P.pirLay;}else c.sig=(c.sig||0)+1;
    ev.n=c.sig;ev.need=c.need;
    c.night.push({day:d,k:'signal',text:'stands at a porthole, flashing a torch into the dark.',seen:caught,noticed:false});
    if(watched){
      if(inFog)rep.night.push({id:c.id,text:null,fog:true});
      else if(caught){const t='is at a porthole, flashing a torch into the dark in a slow, deliberate pattern.';rep.night.push({id:c.id,text:t,mal:'pirate',noticed:knew(c)});c.seen.push({day:d,text:t});}
      else{const t='slips out of the cameras’ view for a while, and you can’t tell where they went.';rep.night.push({id:c.id,text:t,blind:true});c.seen.push({day:d,text:t});}
    }
    g.mal.push(ev);rep.mal.push(ev);
    if(!caught){
      if(c.sig>=c.need){
        const loss=Math.min(g.stores,Math.max(3,Math.round(g.stores*P.raidCut)));g.stores-=loss;rep.raid=loss;
        g.mal.push({day:d,port:g.port,who:c.id,type:'pirate',kind:'raid',loss});
        rep.lines.push('In the small hours a dreadnought came alongside, forced the cargo airlock and stripped part of the hold, and it was gone again before anyone could raise the alarm. Stores −'+loss+'. Someone aboard must have called it in, though you can’t yet say who.');
        c.sig=0;c.need=0;c.lay=d+P.pirLay+1;}
      else rep.notes.push(c.sig<2?'For a moment the scanners show a faint pulse out beyond the hull, and then it is gone. It could be debris, or it could be an answer to something.':'Something large is on the scanners again, a little closer than the last time you looked, and it is hard not to think that someone aboard is calling it in.');}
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
    c.night.push({day:d,k:'sab',text:'slips into your cabin to go through your papers.',seen:caught,noticed:false});
    if(watched){
      if(inFog)rep.night.push({id:c.id,text:null,fog:true});
      else if(caught){const t='is at your desk with your notes open in front of them, and has plainly been there for a while.';rep.night.push({id:c.id,text:t,mal:c.mal,noticed:knew(c)});c.seen.push({day:d,text:t});}
      else{const t='slips out of the cameras’ view for a while, and you can’t tell where they went.';rep.night.push({id:c.id,text:t,blind:true});c.seen.push({day:d,text:t});}
    }
    g.mal.push(ev);rep.mal.push(ev);return true;
  };
  shuffle(R('nightorder'),g.crew).forEach(c=>{
    if(c.str<=0)return;
    if(c.mal&&malNight(c))return;
    const watched=W.includes(c.id),noticed=cam?P.camMask:(watched&&g.lastWatch.includes(c.id));
    const acts=nightActs(g,c),weak=weakOf(g,c.id),h=hOf(c),strNow=c.str,r=R('night'+c.id);
    const i=sample(r,genP(c,acts,noticed,'night',weak,P.nb+(P.pb-P.nb)*(noticed===true?1:+noticed||0))),a=acts[i],x=a.to!==undefined?by(a.to):null;
    if(a.k==='sleep'&&r()<.25)c.str++;
    if(a.k==='skim'){g.stores--;c.str++;}
    if(a.k==='shift'){g.stores+=2;if(r()<.4)c.str--;}
    if(a.k==='ducts'&&r()<.2)g.stores++;
    if(a.k==='pry')g.stores--;
    if(a.k==='give'){c.str--;x.str++;}
    if(a.k==='sit'&&r()<.25)x.str++;
    if(a.k==='smuggle'){g.stores--;x.str++;}
    if(a.k==='steal'&&x.str>0){x.str--;c.str++;}
    g.crew.forEach(m=>m.str=clamp(m.str,0,MAXSTR));g.stores=Math.max(0,g.stores);
    c.night.push({day:d,k:a.k,to:a.to,text:a.t,seen:watched,noticed});
    if(watched&&c.id===fogId)rep.night.push({id:c.id,text:null,fog:true});
    else if(watched&&cam&&(M.sab||M.pirate)&&R('slip'+c.id)()<P.camSlip){const t='slips out of the cameras’ view for a while, and you can’t tell where they went.';rep.night.push({id:c.id,text:t,blind:true});c.seen.push({day:d,text:t});}
    else if(watched){
      const ob={who:c.id,day:d,kind:'night',acts,i,str:strNow,masked:noticed,weak,text:a.t,title:'Night'};c.obs.push(ob);rep.obs.push(ob);
      c.seen.push({day:d,text:a.t,noticed});rep.night.push({id:c.id,text:a.t,noticed});
      if(noticed)both(c,w=>(cam?P.camPen:1)*P.k*(-.5-1.2*(w.hide||0)+.6*(w.approval||0)));
    }
  });
  rep.nightStores=g.stores-s0;

  // 7. Collapses ripple out
  g.crew.forEach(c=>{
    if(before[c.id]>0&&c.str===0){rep.lines.push(c.name+' collapses from exhaustion and is laid up.');
      g.crew.forEach(q=>{if(q.id!==c.id)both(q,(w,h)=>P.k*((h.partner===c.id?-1.5*(w.kin||0):0)+(h.target===c.id?.6*(w.grudge||0):0)-.6*(w.care||0)-.3*(w.harmony||0)));});}
    if(before[c.id]===0&&c.str>0)rep.lines.push(c.name+' is back on their feet.');
  });

  // 8. Visible reactions
  Object.keys(shown).forEach(k=>{const v=shown[k],id=+k;if(Math.abs(v)<.45)return;const r=R('react'+id);
    const t=v>=1.3?pick(r,C.REACT.pos2):v>0?pick(r,C.REACT.pos):v<=-1.3?pick(r,C.REACT.neg2):pick(r,C.REACT.neg);
    rep.reacts.push({id,v,t});by(id).reacts.push({day:d,t,v});});

  g.crew.forEach(c=>{c.trust+=(5-c.trust)*P.drift;c.shown+=(5-c.shown)*P.drift;});
  rep.narrow=[];
  if(g.cfg.m.narrow){const D=drivesFor(g.cfg.level);
    g.crew.forEach(c=>{const aboard=d-c.joined+1;if(aboard<1||aboard%3)return;
      const rn=rng(g.seed+':elim:'+c.id+':'+aboard),strike=list=>{const cand=D.filter(k=>k!==c.drive&&k!==c.secret&&!list.includes(k));if(cand.length&&D.length-list.length>2)list.push(pick(rn,cand));};
      strike(c.out.p);if(g.cfg.depth===2)strike(c.out.s);rep.narrow.push(c.id);});}
  if(M.loyal){Object.keys(g.fav).forEach(k=>g.fav[k]*=.96);
    const L2=leaderOf(g);
    if(L2){const f=by(L2.id);
      g.crew.forEach(q=>{if(q.id===L2.id)both(q,()=>P.k*.4*L2.lead);else both(q,w=>-P.k*L2.lead*(.7*(w.fair||0)+.5*(w.glory||0)+.5*(w.approval||0)+.2*(w.self||0)+.15*(w.mission||0)));});
      if(g.lead!==L2.id)rep.notes.push('The crew has started to notice that you favour '+f.name+'.');}
    g.lead=L2?L2.id:null;}
  let clockHit=false;
  if(M.clock){const cold=g.crew.filter(c=>c.trust<=P.clockTrust).length;
    if(cold>g.crew.length/2){g.clock++;rep.notes.push(g.clock>=P.clockMax?'The crew has had enough of you, and they take the ship.':'The crew is muttering. If this goes on, they will take the ship in '+(P.clockMax-g.clock)+' day'+(P.clockMax-g.clock===1?'':'s')+'.');}
    else if(g.clock>0){g.clock--;rep.notes.push(g.clock?'The mood eases a little, but the crew is still restless.':'The mood on board has settled.');}
    clockHit=g.clock>=P.clockMax;}
  rep.clock=g.clock;
  rep.end=g.stores;rep.delta={};g.crew.forEach(c=>rep.delta[c.id]=c.str-before[c.id]);
  g.lastWatch=W;g.reports.push(rep);g.cur=null;
  if(clockHit){g.over=true;g.end='mutiny';}
  else if(g.cfg.mode==='voyage'){if(d>=daysFor(g.cfg)){g.over=true;g.end='arrive';}}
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
  const nc=newPerson(g,r,c.role);nc.joined=g.day;g.crew.push(nc);
  if(c.mal&&rng(g.seed+':malport:'+g.port)()<.5)nc.mal=c.mal; // sometimes their replacement picks up where they left off
  g.crew.forEach(x=>relate(g,r,x));
  const res=Math.round(g.crew.length*P.res[Math.min(g.port,P.res.length-1)]*startPP(g.cfg)/P.start);
  g.stores+=res;g.crew.forEach(x=>{x.str=clamp(x.str+1,0,MAXSTR);x.trust=clamp(x.trust+P.leave,0,10);x.shown=clamp(x.shown+P.leave,0,10);});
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

root.Shipmates={P,MODS,weighLevel,weighEvent,baseCode,MAXSTR,VOYAGE,PORT_EVERY,daysFor,cfgOf,cfgCode,parseCode,drivesFor,profFor,watchesFor,setup,today,playDay,portInfo,doPort,
  like,tells,scaleS,hOf,trueW,effW,probs,weakOf,rng,hash,secretShare,maskOf,byId};
})(typeof window!=='undefined'?window:globalThis);
