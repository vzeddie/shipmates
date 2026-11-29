(function(root){
'use strict';
const SKIN=['#f4cfae','#e0ab80','#c4895c','#9a6642','#704630','#f0bd98'];
const HAIR=['#2a2326','#5a3a26','#a8642f','#d9b25a','#8f8f99','#7b3f6b','#2f5f66','#b8463c','#e6e1d3'];
const ACC=['#b8474a','#2f6f8f','#caa23c','#58b59a','#d8574f','#8e6bd1'];
const W=18,H=26;
const dim=(hex,f)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*f))).toString(16).padStart(2,'0')).join('');
function build(c,pose,tired){
  const skin=SKIN[c.skin%SKIN.length],hair=HAIR[c.hair%HAIR.length],style=c.style%8,acc=c.acc%7,wide=c.wide?1:0;
  const suit=c.role.color,belt=['#3b3140','#6b4b2f','#2f4550'][c.id%3],ac=ACC[(c.id*7+c.hair)%ACC.length];
  const g=Array.from({length:H},()=>Array(W).fill(null));
  const R=(x,y,w,h,col)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(j>=0&&j<H&&i>=0&&i<W)g[j][i]=col;};
  const b=pose?1:0;
  if(style===1||style===5)R(4,4+b,10,style===5?11:8,dim(hair,.8));
  R(5,3+b,8,9,skin);R(4,6+b,1,3,skin);R(13,6+b,1,3,skin);
  R(7,12+b,4,1,dim(skin,.8));
  R(5-wide,13+b,8+wide*2,7-b,suit);R(5-wide,18,8+wide*2,1,belt);R(8,13+b,2,2,dim(suit,1.3));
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
  const out=g.map(r=>r.slice());
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!g[y][x]&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>g[y+dy]&&g[y+dy][x+dx]))out[y][x]='#15111c';
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x2=cv.getContext('2d');
  out.forEach((row,y)=>row.forEach((col,x)=>{if(col){x2.fillStyle=col;x2.fillRect(x,y,1,1);}}));
  return cv;
}
const cache={};
function sprite(c,pose,tired){const k=[c.id,c.name,c.role.id,pose,tired?1:0].join('|');return cache[k]||(cache[k]=build(c,pose,tired));}
function cat(ctx,x,y,t){const o='#15111c',f='#c98a4b';const R=(a,b,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x+a,y+b,w,h);};
  R(0,3,8,5,o);R(1,4,6,3,f);R(6,0,6,6,o);R(7,1,1,1,f);R(10,1,1,1,f);R(7,2,4,3,f);R(8,3,1,1,o);R(10,3,1,1,o);R(-2,t%40<20?0:1,2,5,o);R(1,8,2,1,o);R(5,8,2,1,o);}
root.Sprites={sprite,cat,W,H};
})(window);
