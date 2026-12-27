'use strict';
/* Everything visual is generated here at load: the detail texture and the town's ground,
   baked once into two big textures (A: colour + white paint, B: height, wetness, yellow paint, sea). */
const BK={};
let _bs=7771;const brnd=()=>(_bs=_bs*16807%2147483647)/2147483647,br=(a,b)=>a+brnd()*(b-a);
const tick=()=>new Promise(r=>setTimeout(r,0));
function tileNoise(n,oct,base){const out=new Float32Array(n*n);let amp=1,tot=0;
  for(let o=0;o<oct;o++){const g=base<<o,grid=new Float32Array(g*g);for(let i=0;i<g*g;i++)grid[i]=brnd();
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const fx=x/n*g,fy=y/n*g,x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),x1=(x0+1)%g,y1=(y0+1)%g;
      const a=grid[y0*g+x0],b=grid[y0*g+x1],c=grid[y1*g+x0],d=grid[y1*g+x1];out[y*n+x]+=amp*(a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy)}
    tot+=amp;amp*=.55}
  for(let i=0;i<n*n;i++)out[i]/=tot;return out}
function mkDetail(){const n=256,h=tileNoise(n,6,8),v=tileNoise(n,5,4),lo=tileNoise(n,4,2),px=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){const s=brnd();h[i]=h[i]*.55+s*.45;v[i]=v[i]*.6+brnd()*.4}
  let mn=1,mx=0;for(let i=0;i<n*n;i++){mn=Math.min(mn,lo[i]);mx=Math.max(mx,lo[i])}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,dx=h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n],dy=h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x];
    px[i*4]=cl(128-dx*150,0,255);px[i*4+1]=cl(128-dy*150,0,255);px[i*4+2]=cl(v[i]*255,0,255);px[i*4+3]=cl((lo[i]-mn)/(mx-mn)*255,0,255)}
  return mkTex(n,n,{data:px,repeat:true,mip:true})}
/* small tiling pattern drawn at 2 px per unit */
function mkPat(ctx,units,base,fn){const c=document.createElement('canvas');c.width=c.height=units*2;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,c.width,c.height);g.scale(2,2);fn(g,units);
  const p=ctx.createPattern(c,'repeat');p.setTransform(new DOMMatrix().scale(.5));return p}
const speck=(g,u,n,cols,a0,a1,s0,s1)=>{for(let i=0;i<n;i++){g.globalAlpha=br(a0,a1);g.fillStyle=cols[brnd()*cols.length|0];const s=br(s0,s1);g.fillRect(br(0,u),br(0,u),s,s)}g.globalAlpha=1};
const grid=(g,u,step,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();for(let k=0;k<=u;k+=step){g.moveTo(k,0);g.lineTo(k,u);g.moveTo(0,k);g.lineTo(u,k)}g.stroke()};
function colourPats(c){return{
  forest:mkPat(c,96,'#131c12',(g,u)=>{for(let i=0;i<90;i++){g.globalAlpha=br(.3,.7);g.fillStyle=['#1a2a18','#0e160d','#22331d','#162214'][brnd()*4|0];g.beginPath();g.arc(br(0,u),br(0,u),br(5,13),0,7);g.fill()}g.globalAlpha=1}),
  concrete:mkPat(c,120,'#4b4c4e',(g,u)=>{speck(g,u,1400,['#5a5b5c','#3c3d3f','#66666a'],.1,.35,.5,2.2);for(let i=0;i<6;i++){g.globalAlpha=.12;g.fillStyle='#232325';g.beginPath();g.arc(br(0,u),br(0,u),br(8,22),0,7);g.fill()}g.globalAlpha=1;grid(g,u,60,'rgba(20,20,22,.55)',1)}),
  sand:mkPat(c,96,'#8c7850',(g,u)=>{speck(g,u,2200,['#a08a60','#766341','#b09a70','#6a5a3c'],.15,.5,.5,1.6)}),
  grass:mkPat(c,64,'#2c4424',(g,u)=>{speck(g,u,1500,['#36522a','#223a1c','#405e30','#1c2f18'],.2,.6,.6,2.4)}),
  wood:mkPat(c,72,'#5b4631',(g,u)=>{for(let x=0;x<u;x+=9){g.fillStyle=['#5f4933','#524029','#66503a','#4a3a26'][brnd()*4|0];g.fillRect(x,0,9,u);g.fillStyle='rgba(12,8,4,.8)';g.fillRect(x,0,1,u);for(let k=0;k<3;k++)g.fillRect(x,br(0,u),9,.8)}speck(g,u,500,['#3a2c1c','#77603f'],.1,.3,.5,3)}),
  pave:mkPat(c,64,'#6c6c69',(g,u)=>{for(let y=0;y<u;y+=16)for(let x=0;x<u;x+=16){g.globalAlpha=br(0,.16);g.fillStyle=brnd()<.5?'#3d3d3b':'#8d8d88';g.fillRect(x,y,16,16)}g.globalAlpha=1;speck(g,u,700,['#7c7c78','#565654'],.1,.3,.5,1.8);grid(g,u,16,'rgba(26,26,26,.5)',.7)}),
  asphalt:mkPat(c,128,'#43444a',(g,u)=>{speck(g,u,4200,['#55565c','#313237','#62636a','#3a3b40'],.15,.5,.5,1.7);for(let i=0;i<10;i++){g.globalAlpha=.1;g.fillStyle=brnd()<.5?'#111113':'#3c3d42';g.beginPath();g.arc(br(0,u),br(0,u),br(10,30),0,7);g.fill()}g.globalAlpha=1}),
  rock:mkPat(c,64,'#38383b',(g,u)=>{for(let i=0;i<60;i++){g.globalAlpha=br(.4,.9);g.fillStyle=['#47474b','#2a2a2d','#55555a'][brnd()*3|0];g.beginPath();g.arc(br(0,u),br(0,u),br(3,9),0,7);g.fill()}g.globalAlpha=1})}}
function heightPats(c){const gp=(u,base,fn)=>mkPat(c,u,base,fn);return{
  rough:gp(64,'#909090',(g,u)=>speck(g,u,900,['#a8a8a8','#7a7a7a'],.2,.6,1,3)),
  slab:gp(64,'#989898',(g,u)=>grid(g,u,16,'#5c5c5c',1.2)),big:gp(120,'#8c8c8c',(g,u)=>grid(g,u,60,'#5a5a5a',1.4)),
  plank:gp(72,'#969696',(g,u)=>{for(let x=0;x<u;x+=9){g.fillStyle='#4a4a4a';g.fillRect(x,0,1.3,u);g.fillStyle=brnd()<.5?'#9c9c9c':'#909090';g.fillRect(x+1.3,0,7.7,u)}}),
  sand:gp(96,'#767676',(g,u)=>{g.strokeStyle='#7f7f7f';g.lineWidth=3;for(let y=0;y<u;y+=12){g.beginPath();for(let x=0;x<=u;x+=8)g.lineTo(x,y+Math.sin(x/96*6.283*2)*3);g.stroke()}speck(g,u,500,['#8c8c8c','#666666'],.25,.5,2,5)}),
  lump:gp(96,'#808080',(g,u)=>{for(let i=0;i<90;i++){g.globalAlpha=.6;g.fillStyle=brnd()<.5?'#b4b4b4':'#5a5a5a';g.beginPath();g.arc(br(0,u),br(0,u),br(4,11),0,7);g.fill()}g.globalAlpha=1})}}
const seaSub=c=>{coastPath(c);c.lineTo(2700,-400);c.lineTo(3400,-400);c.lineTo(3400,2400);c.lineTo(-400,2400);c.lineTo(-400,1545);c.closePath()};
const MAJOR=new Set([0,1,2,3,6,7,8,9,10,11,21,22,23,24,25,26]);
function edgePath(c,major){c.beginPath();for(const e of E)if(MAJOR.has(e.i)===major){c.moveTo(e.pts[0][0],e.pts[0][1]);for(let i=1;i<e.pts.length;i++)c.lineTo(e.pts[i][0],e.pts[i][1])}}
const rrect=(c,x,y,w,h,r)=>{c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)};
function mkDecals(){const o={},D={patch:[],crack:[],hole:[],oil:[],pud:[]};
  const rp=lat=>{const e=E[brnd()*E.length|0];edgePos(e,br(30,e.len-30),1,o);const l=br(-lat,lat);return[o.x-o.ty*l,o.y+o.tx*l,Math.atan2(o.ty,o.tx)]};
  for(let i=0;i<70;i++)D.patch.push([...rp(22),br(26,70),br(12,30),brnd()<.6]);
  for(let i=0;i<110;i++){const[x,y]=rp(34),pts=[[x,y]];let a=br(0,6.28);for(let k=0;k<br(3,7);k++){a+=br(-.9,.9);const l=pts[pts.length-1];pts.push([l[0]+Math.cos(a)*br(5,14),l[1]+Math.sin(a)*br(5,14)])}D.crack.push(pts)}
  for(let i=0;i<34;i++)D.hole.push(rp(24));for(let i=0;i<60;i++)D.oil.push([...rp(22),br(5,13)]);
  for(let i=0;i<170;i++)D.pud.push([...rp(36),br(12,38),br(.5,1)]);
  for(let i=0;i<26;i++)D.pud.push([br(LOT[0],LOT[0]+LOT[2]),br(LOT[1],LOT[1]+LOT[3]),0,br(14,40),1],[br(APRON[0]+20,APRON[0]+APRON[2]-20),br(APRON[1]+20,APRON[1]+APRON[3]-20),0,br(16,46),1]);
  return D}
function landBase(c,col){ /* shared outlines: paved town, sand, park, apron, breakwater, pier */
  c.fillStyle=col.forest;c.fillRect(-20,-20,WW+40,WH+40);
  c.fillStyle=col.concrete;c.beginPath();c.moveTo(136,78);c.lineTo(2364,78);c.lineTo(2364,1250);for(let i=BP.length-1;i>=0;i--)c.lineTo(BP[i][0],BP[i][1]);c.lineTo(136,1330);c.closePath();c.fill();
  c.fillStyle=col.sand;c.beginPath();c.moveTo(-60,1300);c.lineTo(136,1300);for(const p of BP)c.lineTo(p[0],p[1]);c.lineTo(2380,1250);c.lineTo(2380,1300);c.lineTo(2760,1300);c.lineTo(2760,1990);c.lineTo(-60,1990);c.closePath();c.fill();
  if(col.wetSand){c.strokeStyle=col.wetSand;c.lineWidth=70;c.beginPath();coastPath(c);c.stroke()}
  c.fillStyle=col.grass;rrect(c,PARK[0],PARK[1],PARK[2],PARK[3],26);c.fill();
  c.strokeStyle=col.path;c.lineWidth=14;c.lineCap='round';c.beginPath();c.moveTo(PARK[0]+8,580);c.lineTo(PARK[0]+PARK[2]-8,580);c.moveTo(480,PARK[1]+8);c.lineTo(480,PARK[1]+PARK[3]-8);c.ellipse(POND.x,POND.y,POND.rx+20,POND.ry+20,0,0,6.2832);c.stroke();
  c.fillStyle=col.apron;c.fillRect(APRON[0],APRON[1],APRON[2],APRON[3]);
  c.strokeStyle=col.rock;c.lineWidth=46;c.beginPath();c.moveTo(BREAK[0][0],BREAK[0][1]);c.lineTo(BREAK[1][0],BREAK[1][1]);c.stroke();c.fillStyle=col.rock;c.beginPath();c.arc(BREAK[1][0],BREAK[1][1],46,0,7);c.fill();
  c.fillStyle=col.pave;c.fillRect(1196,1440,208,60);c.fillStyle=col.wood;for(const p of PIER)c.fillRect(p[0],p[1],p[2],p[3]);
  c.lineJoin=c.lineCap='round'}
function drawAlbedo(c,P,D){
  landBase(c,{forest:P.forest,concrete:P.concrete,sand:P.sand,wetSand:'rgba(34,27,18,.3)',grass:P.grass,path:'#5b5446',apron:P.concrete,rock:P.rock,pave:P.pave,wood:P.wood});
  roadsPath(c,1);c.strokeStyle=P.pave;c.lineWidth=RW+2*SWK;c.stroke();c.strokeStyle='#85857f';c.lineWidth=RW+7;c.stroke();c.strokeStyle='#222226';c.lineWidth=RW;c.stroke();c.strokeStyle=P.asphalt;c.lineWidth=RW-12;c.stroke();
  c.fillStyle=P.asphalt;c.fillRect(LOT[0],LOT[1],LOT[2],LOT[3]);
  for(const[x,y,a,w,h,dark]of D.patch){c.save();c.translate(x,y);c.rotate(a);c.fillStyle=dark?'rgba(14,14,16,.42)':'rgba(96,96,100,.13)';c.fillRect(-w/2,-h/2,w,h);c.restore()}
  for(const[x,y,,r]of D.oil){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(6,6,8,.55)');g.addColorStop(1,'rgba(6,6,8,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  c.strokeStyle='rgba(6,6,7,.75)';c.lineWidth=.9;for(const p of D.crack){c.beginPath();c.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)c.lineTo(p[i][0],p[i][1]);c.stroke()}
  for(const[x,y]of D.hole){c.fillStyle='#161618';c.beginPath();c.arc(x,y,4.6,0,7);c.fill();c.strokeStyle='#45454a';c.lineWidth=1;c.stroke()}
  c.fillStyle='#0b0f10';c.beginPath();c.ellipse(POND.x,POND.y,POND.rx,POND.ry,0,0,7);c.fill();
  for(const[x,y,w,h]of POOLS){c.fillStyle='#8f8f88';c.fillRect(x-7,y-7,w+14,h+14);c.fillStyle='#0c3a44';c.fillRect(x,y,w,h)}
  c.shadowColor='rgba(0,0,0,.9)';c.shadowBlur=17*BK.s;c.fillStyle='#000';
  for(const b of BLD)c.fillRect(b.x,b.y,b.w,b.h);for(const b of BOXES)if(b.solid)c.fillRect(b.x,b.y,b.w,b.h);
  c.shadowBlur=12*BK.s;c.fillStyle='rgba(0,0,0,.5)';for(const t of TREES){c.beginPath();c.arc(t.x,t.y,t.palm?7:t.r*.7,0,7);c.fill()}
  c.shadowBlur=0;c.shadowColor='transparent'}
function drawHeight(c,H,D){
  landBase(c,{forest:H.lump,concrete:H.big,sand:H.sand,grass:H.rough,path:'#8a8a8a',apron:H.big,rock:H.lump,pave:H.slab,wood:H.plank});
  roadsPath(c,1);c.strokeStyle=H.slab;c.lineWidth=RW+2*SWK;c.stroke();c.strokeStyle='#a4a4a4';c.lineWidth=RW+7;c.stroke();c.strokeStyle='#6a6a6a';c.lineWidth=RW+1;c.stroke();
  c.fillStyle='#6a6a6a';c.fillRect(LOT[0],LOT[1],LOT[2],LOT[3]);
  for(const[x,y,a,w,h,dark]of D.patch){c.save();c.translate(x,y);c.rotate(a);c.fillStyle=dark?'#707070':'#666666';c.fillRect(-w/2,-h/2,w,h);c.restore()}
  c.strokeStyle='#484848';c.lineWidth=1.2;for(const p of D.crack){c.beginPath();c.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)c.lineTo(p[i][0],p[i][1]);c.stroke()}
  for(const[x,y]of D.hole){c.fillStyle='#5e5e5e';c.beginPath();c.arc(x,y,4.6,0,7);c.fill();c.strokeStyle='#7c7c7c';c.lineWidth=1.2;c.stroke()}
  for(const[x,y,w,h]of POOLS){c.fillStyle='#a0a0a0';c.fillRect(x-7,y-7,w+14,h+14)}}
function drawWet(c,D){const g=v=>'rgb('+v+','+v+','+v+')';
  landBase(c,{forest:g(40),concrete:g(72),sand:g(58),wetSand:g(150),grass:g(40),path:g(92),apron:g(118),rock:g(120),pave:g(98),wood:g(112)});
  roadsPath(c,1);c.strokeStyle=g(98);c.lineWidth=RW+2*SWK;c.stroke();c.strokeStyle=g(196);c.lineWidth=RW;c.stroke();c.strokeStyle=g(124);c.lineWidth=RW-13;c.stroke();
  c.fillStyle=g(132);c.fillRect(LOT[0],LOT[1],LOT[2],LOT[3]);
  for(const[x,y,,r,k]of D.pud){const gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,'+k+')');gr.addColorStop(.6,'rgba(255,255,255,'+k*.7+')');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;c.save();c.translate(x,y);c.scale(1.5,1);c.translate(-x,-y);c.fillRect(x-r,y-r,2*r,2*r);c.restore()}}
function drawWhite(c){c.fillStyle='#000';c.fillRect(-20,-20,WW+40,WH+40);c.lineJoin=c.lineCap='round';
  roadsPath(c,0);c.strokeStyle='#fff';c.lineWidth=RW-9;c.stroke();c.strokeStyle='#000';c.lineWidth=RW-12.4;c.stroke();
  c.lineCap='butt';edgePath(c,false);c.strokeStyle='#fff';c.lineWidth=1.7;c.setLineDash([14,18]);c.stroke();c.setLineDash([]);
  const o={};for(const n of NODES)if(n.adj.length>=3){c.fillStyle='#000';c.beginPath();c.arc(n.x,n.y,70,0,7);c.fill()}
  c.fillStyle='#fff';for(const n of NODES)if(n.adj.length>=3)for(const{e,s}of n.adj){edgePos(e,60,s,o);c.save();c.translate(o.x,o.y);c.rotate(Math.atan2(o.ty,o.tx));for(let k=0;k<7;k++)c.fillRect(-8,-31.5+k*9.4,16,4.8);c.fillRect(15,-37,3,36);c.restore()}
  for(let i=0;i<=7;i++){const x=LOT[0]+8+i*44;c.fillRect(x-22.8,LOT[1]+6,1.6,52);c.fillRect(x-22.8,LOT[1]+LOT[3]-58,1.6,52)}}
function drawYellow(c){c.fillStyle='#000';c.fillRect(-20,-20,WW+40,WH+40);c.lineJoin='round';c.lineCap='butt';
  edgePath(c,true);c.strokeStyle='#fff';c.lineWidth=5.4;c.stroke();c.strokeStyle='#000';c.lineWidth=1.8;c.stroke();
  for(const n of NODES)if(n.adj.length>=3){c.fillStyle='#000';c.beginPath();c.arc(n.x,n.y,70,0,7);c.fill()}
  c.fillStyle='#fff';c.fillRect(2684,340,3,950);for(let y=344;y<1290;y+=22)c.fillRect(2690,y,6,11)}
function drawSea(c){const g=v=>'rgb('+(v|0)+','+(v|0)+','+(v|0)+')';c.fillStyle='#000';c.fillRect(-20,-20,WW+40,WH+40);c.lineJoin=c.lineCap='round';
  c.save();c.beginPath();seaSub(c);c.clip();c.fillStyle='#fff';c.fillRect(-20,-20,WW+40,WH+40);
  for(let d=120;d>=3;d-=3){c.strokeStyle=g(128+127*d/120);c.lineWidth=2*d;c.beginPath();seaSub(c);c.stroke()}c.restore();
  c.save();c.beginPath();c.rect(-500,-500,4200,3200);seaSub(c);c.clip('evenodd');for(let d=36;d>=2;d-=2){c.strokeStyle=g(128*(1-d/36));c.lineWidth=2*d;c.beginPath();seaSub(c);c.stroke()}c.restore();
  c.save();c.translate(POND.x,POND.y);c.scale(1,POND.ry/POND.rx);const gr=c.createRadialGradient(0,0,0,0,0,POND.rx+8);gr.addColorStop(0,g(215));gr.addColorStop(.75,g(160));gr.addColorStop(.92,g(128));gr.addColorStop(1,g(0));c.fillStyle=gr;c.beginPath();c.arc(0,0,POND.rx+8,0,7);c.fill();c.restore();
  c.fillStyle=g(192);for(const[x,y,w,h]of POOLS)c.fillRect(x,y,w,h);
  c.fillStyle='#000';c.fillRect(1196,1440,208,60);for(const p of PIER)c.fillRect(p[0],p[1],p[2],p[3]);
  c.strokeStyle='#000';c.lineWidth=46;c.beginPath();c.moveTo(BREAK[0][0],BREAK[0][1]);c.lineTo(BREAK[1][0],BREAK[1][1]);c.stroke();c.beginPath();c.arc(BREAK[1][0],BREAK[1][1],46,0,7);c.fill()}
async function bakeGround(progress){
  const lowEnd=matchMedia('(pointer:coarse)').matches||(navigator.deviceMemory&&navigator.deviceMemory<=4);
  const s=BK.s=Math.min(lowEnd?.8:1.4,(Math.min(MAXTEX,4096)-2)/WW),CW=Math.round(WW*s),CH=Math.round(WH*s);
  const mk=()=>{const c=document.createElement('canvas');c.width=CW;c.height=CH;const g=c.getContext('2d',{willReadFrequently:true});g.setTransform(s,0,0,s,0,0);return g};
  const A=new Uint8Array(CW*CH*4),B=new Uint8Array(CW*CH*4),g=mk(),D=mkDecals();
  const pack=(dst,ch,rgb)=>{const STR=256;for(let y=0;y<CH;y+=STR){const h=Math.min(STR,CH-y),d=g.getImageData(0,y,CW,h).data,o=y*CW*4;
    if(rgb)for(let i=0;i<d.length;i+=4){dst[o+i]=d[i];dst[o+i+1]=d[i+1];dst[o+i+2]=d[i+2]}else for(let i=0;i<d.length;i+=4)dst[o+i+ch]=d[i]}};
  const stage=async(name,p,fn,dst,ch,rgb)=>{progress(p,name);await tick();g.save();fn();g.restore();pack(dst,ch,rgb)};
  await stage('Laying roads and pavements',.08,()=>drawAlbedo(g,colourPats(g),D),A,0,true);
  await stage('Painting road markings',.3,()=>drawWhite(g),A,3);
  await stage('Raising kerbs and paving',.42,()=>drawHeight(g,heightPats(g),D),B,0);
  await stage('Flooding the gutters',.54,()=>drawWet(g,D),B,1);
  await stage('Painting centre lines',.64,()=>drawYellow(g),B,2);
  await stage('Filling the sea',.74,()=>drawSea(g),B,3);
  SGW=Math.ceil(WW/SGS);SGH=Math.ceil(WH/SGS);const sc=document.createElement('canvas');sc.width=SGW;sc.height=SGH;const sg=sc.getContext('2d',{willReadFrequently:true});
  sg.drawImage(g.canvas,0,0,SGW,SGH);const sd=sg.getImageData(0,0,SGW,SGH).data;seaGrid=new Uint8Array(SGW*SGH);for(let i=0;i<SGW*SGH;i++)seaGrid[i]=sd[i*4];
  progress(.82,'Uploading the town');await tick();
  BK.texA=mkTex(CW,CH,{fmt:'srgb8',data:A,mip:true});BK.texB=mkTex(CW,CH,{data:B,mip:true});BK.texDet=mkDetail();g.canvas.width=g.canvas.height=1}
