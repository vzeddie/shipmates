(function(root){
'use strict';
const SKIN=['#f4cfae','#e0ab80','#c4895c','#9a6642','#704630','#f0bd98'];
const HAIR=['#2a2326','#5a3a26','#a8642f','#d9b25a','#8f8f99','#7b3f6b','#2f5f66','#b8463c','#e6e1d3'];
const ACC=['#b8474a','#2f6f8f','#caa23c','#58b59a','#d8574f','#8e6bd1'];
const W=18,H=26;
// Enamel pins have a dark black-nickel edge so they stand out from the felt, with a faint sheen along the top and bottom.
// Each crewmate also has gold, silver or rose gold detail at the neck and belt: [lit, face, shaded].
const EDGE=['#2e2640','#15101c','#0b0810'];
const METAL=[['#f0d172','#d0a443','#8a6120'],['#e3e8f1','#b4bccb','#727b8f'],['#f6c3b5','#d99888','#94594e']];
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const dim=(hex,f)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*f))).toString(16).padStart(2,'0')).join('');
function build(c,pose,tired,look){
  const pin=look==='felt',mt=METAL[c.id%METAL.length];
  const skin=SKIN[c.skin%SKIN.length],hair=HAIR[c.hair%HAIR.length],style=c.style%8,acc=c.acc%7,wide=c.wide?1:0;
  const suit=c.role.color,belt=['#3b3140','#6b4b2f','#2f4550'][c.id%3],ac=ACC[(c.id*7+c.hair)%ACC.length];
  const g=Array.from({length:H},()=>Array(W).fill(null));
  const R=(x,y,w,h,col)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(j>=0&&j<H&&i>=0&&i<W)g[j][i]=col;};
  const b=pose?1:0;
  if(style===1||style===5)R(4,4+b,10,style===5?11:8,dim(hair,.8));
  R(5,3+b,8,9,skin);R(4,6+b,1,3,skin);R(13,6+b,1,3,skin);
  R(7,12+b,4,1,pin?mt[1]:dim(skin,.8));
  R(5-wide,13+b,8+wide*2,7-b,suit);R(5-wide,18,8+wide*2,1,pin?mt[1]:belt);R(8,13+b,2,2,dim(suit,1.3));
  R(3-wide,13+b,2,5,dim(suit,.82));R(13+wide,13+b,2,5,dim(suit,.82));
  R(3-wide,18+b,2,2,skin);R(13+wide,18+b,2,2,skin);
  R(6,20,2,4,dim(suit,.6));R(10,20,2,4,dim(suit,.6));
  R(5,24,3,2,'#3a3440');R(10,24,3,2,'#3a3440');
  if(style===0){R(5,2+b,8,3,hair);R(5,5+b,1,2,hair);}
  if(style===1){R(5,2+b,8,3,hair);R(4,4+b,2,5,hair);R(12,4+b,2,5,hair);}
  if(style===2){R(5,2+b,8,2,hair);R(7,0+b,4,2,hair);}
  if(style===3){R(6,3+b,6,1,dim(skin,.85));}
  if(style===4){R(4,1+b,10,4,hair);R(3,3+b,2,4,hair);R(13,3+b,2,4,hair);R(6,0+b,2,1,hair);R(10,0+b,2,1,hair);}
  if(style===5){R(5,2+b,8,3,hair);R(5,5+b,3,1,hair);}
  if(style===6){R(8,0+b,2,5,hair);R(7,2+b,4,2,hair);}
  if(style===7){R(5,2+b,8,3,hair);R(12,4+b,2,2,hair);R(13,6+b,2,4,hair);}
  const eyeY=7+b;
  if(tired){R(6,eyeY+1,2,1,'#231c26');R(10,eyeY+1,2,1,'#231c26');R(6,eyeY+2,2,1,dim(skin,.75));R(10,eyeY+2,2,1,dim(skin,.75));}
  else{R(6,eyeY,2,2,'#231c26');R(10,eyeY,2,2,'#231c26');R(6,eyeY,1,1,'#ffffff');R(10,eyeY,1,1,'#ffffff');}
  R(8,10+b,2,1,tired?dim(skin,.55):'#8a3f45');if(!tired&&c.id%2){R(7,9+b,1,1,'#e58f86');R(10,9+b,1,1,'#e58f86');}
  if(acc===0){const m='#3d3550';R(5,eyeY-1,4,1,m);R(9,eyeY-1,4,1,m);R(5,eyeY,1,2,m);R(8,eyeY,2,1,m);R(12,eyeY,1,2,m);R(6,eyeY+2,2,1,m);R(10,eyeY+2,2,1,m);}
  if(acc===1){R(5,2+b,8,3,ac);R(4,5+b,10,1,dim(ac,.7));}
  if(acc===2&&style!==5){R(5,10+b,3,2,hair);R(10,10+b,3,2,hair);R(6,11+b,6,2,hair);}
  if(acc===3){R(5,12+b,8,2,ac);R(11,14+b,2,3,ac);}
  if(acc===4){R(3,5+b,2,4,'#4a4f66');R(13,5+b,2,4,'#4a4f66');R(5,2+b,8,1,'#4a4f66');}
  if(acc===5){R(5,4+b,8,1,ac);}
  if(pin){ // a glint on the epoxy, on the head and on the suit
    const gl=(x,y,t)=>{if(g[y]&&g[y][x])g[y][x]=mix(g[y][x],'#ffffff',t);};
    gl(6,5+b,.5);gl(6,14+b,.6);gl(6,15+b,.6);gl(7,14+b,.3);
  }
  const out=g.map(r=>r.slice());
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!g[y][x]&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>g[y+dy]&&g[y+dy][x+dx]))
    // The raised edge catches the light along its top, is in shade along its bottom, and is plain metal at the sides.
    out[y][x]=pin?(g[y+1]&&g[y+1][x]?EDGE[0]:g[y-1]&&g[y-1][x]?EDGE[2]:EDGE[1]):'#15111c';
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x2=cv.getContext('2d');
  out.forEach((row,y)=>row.forEach((col,x)=>{if(col){x2.fillStyle=col;x2.fillRect(x,y,1,1);}}));
  return cv;
}
const cache={},shades={};
function sprite(c,pose,tired,look){const k=[c.id,c.name,c.role.id,pose,tired?1:0,look||''].join('|');return cache[k]||(cache[k]=build(c,pose,tired,look));}
// The same shape in a flat translucent dark, which sits behind a pin like the shadow of something raised off the felt.
function shadow(c,pose,tired,look){const k=[c.id,c.name,c.role.id,pose,tired?1:0,look||''].join('|');if(shades[k])return shades[k];
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  x.drawImage(sprite(c,pose,tired,look),0,0);x.globalCompositeOperation='source-in';x.fillStyle='rgba(14,6,26,.5)';x.fillRect(0,0,W,H);return shades[k]=cv;}

// Crew hop now and then, whichever look is in use. This is pure arithmetic on the frame count, so it
// never touches the seeded simulation. Each crewmate has their own rhythm and an offset, so they don't
// all go at once, and every third time they do a quick double hop. Someone worn out hops lower.
// popAt is the frame a crewmate was just picked on, which gets a bigger hop right away.
const HOP=10;
const arc=(p,len,peak)=>p<0||p>=len?null:Math.round(4*(p/len)*(1-p/len)*peak);
function hop(i,frame,tired,popAt){
  if(popAt!=null){const d=frame-popAt;
    if(d>=0&&d<HOP)return {y:arc(d,HOP,tired?3:6),air:true};
    if(d===HOP)return {y:0,air:false,squash:true};}
  const period=132+((i*37)%88),t=frame+i*23,cycle=Math.floor(t/period),p=t%period,dbl=(cycle+i)%3===0,peak=tired?2:5;
  const len=dbl?8:HOP,pk=dbl?peak*.8:peak;
  let h=arc(p,len,pk);if(h===null&&dbl)h=arc(p-(len+1),len,pk);
  if(h!==null)return {y:h,air:true};
  const end=dbl?2*len+1:len;
  return {y:0,air:false,squash:p===end||p===period-1};
}
// The cat is a pin too in the felt look. paintCat takes a rectangle painter, so the same shape can be filled flat for its shadow.
function paintCat(R,t,pin){
  const o=pin?EDGE[1]:'#15111c',f=pin?'#f2a350':'#c98a4b',ty=t%40<20?0:1;
  R(0,3,8,5,o);R(1,4,6,3,f);R(6,0,6,6,o);R(7,1,1,1,f);R(10,1,1,1,f);R(7,2,4,3,f);R(8,3,1,1,o);R(10,3,1,1,o);R(-2,ty,2,5,o);R(1,8,2,1,o);R(5,8,2,1,o);
  if(pin){R(7,1,1,1,'#f4b0aa');R(10,1,1,1,'#f4b0aa');R(9,4,1,1,'#f4b0aa');   // pink ears and nose
    R(-1,ty+1,1,3,f);R(2,4,2,1,'#ffe9bd');R(6,4,1,2,'#ffd75e');}   // an orange tail, a glint on the back, and a gold collar
}
const catShades=[];
function catShadow(t){const k=t%40<20?0:1;if(catShades[k])return catShades[k];
  const cv=document.createElement('canvas');cv.width=16;cv.height=12;const x=cv.getContext('2d');x.fillStyle='#0e061a';
  paintCat((a,b,w,h)=>x.fillRect(a+3,b,w,h),k?20:0,true);return catShades[k]=cv;}
function cat(ctx,x,y,t,look){const pin=look==='felt';
  if(pin){ctx.globalAlpha=.5;ctx.drawImage(catShadow(t),x-2,y+1);ctx.globalAlpha=1;}
  paintCat((a,b,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x+a,y+b,w,h);},t,pin);}
root.Sprites={sprite,shadow,hop,cat,W,H};
})(window);
