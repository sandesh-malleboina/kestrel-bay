'use strict';
/* The town: road graph, coast, buildings, lamps, trees, colliders. All in world units (10 cm). */
const WW=2900,WH=1920,RW=80,SWK=24,LANE=20;
let _seed=20261212;const rnd=()=>(_seed=_seed*16807%2147483647)/2147483647;
const rr=(a,b)=>a+rnd()*(b-a),pick=a=>a[rnd()*a.length|0],cl=(v,a,b)=>v<a?a:v>b?b:v,wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
const NODES=[[200,300],[760,300],[1300,300],[1840,300],[2300,300],[760,580],[1300,580],[1840,580],[200,860],[760,860],[1300,860],[1840,860],[2300,860],[200,1330],[760,1432],[1300,1390],[1840,1385],[2300,1250]].map(([x,y],i)=>({x,y,i,adj:[]}));
const BP=[[200,1330],[480,1398],[760,1432],[1030,1425],[1300,1390],[1570,1392],[1840,1385],[2090,1335],[2300,1250]];
function crSeg(i,n){const p0=BP[i-1]||[2*BP[i][0]-BP[i+1][0],2*BP[i][1]-BP[i+1][1]],p1=BP[i],p2=BP[i+1],p3=BP[i+2]||[2*p2[0]-p1[0],2*p2[1]-p1[1]],o=[];
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;o.push([0,1].map(c=>.5*(2*p1[c]+(p2[c]-p0[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t2+(3*p1[c]-p0[c]-3*p2[c]+p3[c])*t3)))}return o}
const beachPts=k=>[...crSeg(k,7),...crSeg(k+1,7),BP[k+2]];
const E=[];
function addEdge(a,b,pts){pts=pts||[[NODES[a].x,NODES[a].y],[NODES[b].x,NODES[b].y]];const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const e={a,b,pts,cum,len:cum[cum.length-1],i:E.length};E.push(e);NODES[a].adj.push({e,s:1});NODES[b].adj.push({e,s:-1})}
[[0,1],[1,2],[2,3],[3,4],[5,6],[6,7],[8,9],[9,10],[10,11],[11,12],[0,8],[8,13],[1,5],[5,9],[9,14],[2,6],[6,10],[10,15],[3,7],[7,11],[11,16],[4,12],[12,17]].forEach(([a,b])=>addEdge(a,b));
addEdge(13,14,beachPts(0));addEdge(14,15,beachPts(2));addEdge(15,16,beachPts(4));addEdge(16,17,beachPts(6));
const SPURS=[[[2300,860],[2440,860]],[[1300,1390],[1300,1470]]];
/* point and tangent at distance d along an edge, travelling in direction s (1 = a to b) */
function edgePos(e,d,s,o){let dd=cl(s>0?d:e.len-d,0,e.len),k=1;while(k<e.cum.length-1&&e.cum[k]<dd)k++;
  const p=e.pts[k-1],q=e.pts[k],sl=e.cum[k]-e.cum[k-1]||1,t=(dd-e.cum[k-1])/sl;o.x=p[0]+(q[0]-p[0])*t;o.y=p[1]+(q[1]-p[1])*t;o.tx=(q[0]-p[0])/sl*s;o.ty=(q[1]-p[1])/sl*s;return o}
const COAST=[[-60,1545],[250,1562],[650,1618],[1050,1610],[1300,1580],[1600,1588],[1950,1562],[2250,1490],[2480,1392],[2700,1335]];
function coastPath(c){c.moveTo(COAST[0][0],COAST[0][1]);for(let i=1;i<COAST.length-1;i++){const p=COAST[i],q=COAST[i+1];c.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2)}const l=COAST[COAST.length-1];c.lineTo(l[0],l[1])}
function seaPath(c){c.beginPath();coastPath(c);c.lineTo(2700,-60);c.lineTo(2960,-60);c.lineTo(2960,1980);c.lineTo(-60,1980);c.closePath()}
function roadsPath(c,spurs){c.beginPath();for(const e of E){c.moveTo(e.pts[0][0],e.pts[0][1]);for(let i=1;i<e.pts.length;i++)c.lineTo(e.pts[i][0],e.pts[i][1])}
  if(spurs)for(const s of SPURS){c.moveTo(s[0][0],s[0][1]);c.lineTo(s[1][0],s[1][1])}}
const PIER=[[1262,1454,76,380],[1196,1744,208,104]],BREAK=[[2500,1385],[2560,1520]],POND={x:480,y:560,rx:92,ry:60},PARK=[264,364,432,432],APRON=[2364,330,336,970],LOT=[1904,560,332,236];
const POOLS=[[424,1096,112,124],[1510,1150,120,96]];
/* ---- buildings ---- */
const T_RES=[[.42,.36,.30],[.36,.27,.23],[.30,.32,.34],[.44,.42,.36],[.28,.22,.20],[.33,.37,.35],[.40,.30,.24]],T_OFF=[[.20,.23,.27],[.27,.29,.32],[.15,.17,.21],[.24,.22,.20]],T_IND=[[.30,.31,.30],[.34,.27,.20],[.26,.28,.31]],T_BOX=[[.5,.12,.08],[.1,.24,.45],[.12,.34,.2],[.55,.4,.08],[.38,.38,.4],[.45,.2,.1]];
const BLD=[],BOXES=[];
function lot(x,y,w,h,ht,style){const b={x,y,w,h,ht,style,seed:rnd(),tint:pick(style===2?T_OFF:style>=3?T_IND:T_RES)};BLD.push(b);return b}
function split(x0,y0,x1,y1,n,gap,hts,styles){const ws=[];let tot=0;for(let i=0;i<n;i++){ws.push(rr(.8,1.25));tot+=ws[i]}let x=x0;const span=x1-x0-gap*(n-1);
  for(let i=0;i<n;i++){const w=span*ws[i]/tot;lot(Math.round(x),y0,Math.round(w),y1-y0,Math.round(rr(hts[0],hts[1])/10)*10,pick(styles));x+=w+gap}}
split(824,364,1236,516,3,12,[190,370],[1,2,2,1]);split(1364,364,1776,516,3,12,[170,350],[2,1,1,2]);
split(824,644,1236,796,3,12,[170,330],[1,1,2]);split(1364,644,1776,796,4,12,[150,300],[1,2,1]);
split(264,96,744,236,3,14,[70,150],[0,1,0]);split(778,96,1284,236,4,14,[80,170],[1,0,1]);split(1318,96,1824,236,4,14,[80,170],[1,1,0]);split(1858,96,2340,236,3,14,[60,140],[0,1,3]);
lot(264,924,432,104,150,1);lot(264,1050,134,212,120,0);lot(562,1050,134,212,130,0);
split(824,924,1236,1110,3,14,[90,180],[1,0,1]);split(824,1128,1236,1326,2,14,[80,150],[0,0,1]);
split(1364,924,1776,1100,3,14,[100,190],[1,1,0]);lot(1364,1120,120,196,110,0);lot(1656,1120,120,196,120,0);
split(1904,924,2236,1050,2,14,[70,120],[1,0]);split(1904,1068,2236,1196,2,14,[60,100],[0,3]);
lot(1904,364,332,172,110,1).mall=1;lot(300,400,44,32,36,1);lot(1262,1768,76,58,70,1);
lot(2410,360,250,150,95,3);lot(2410,1110,190,150,80,3);
for(let cx=0;cx<2;cx++)for(let k=0;k<13;k++){if(k===4||k===9||rnd()<.2)continue;const n=1+(rnd()*3|0);BOXES.push({x:2410+cx*136,y:566+k*38,w:122,h:26,h0:0,ht:26*n,style:4,seed:rnd(),tint:pick(T_BOX),solid:1})}
/* crane, roof plant, lighthouse */
BOXES.push({x:2648,y:610,w:14,h:14,h0:0,ht:300,style:4,seed:.3,tint:[.5,.38,.06],solid:1},{x:2648,y:770,w:14,h:14,h0:0,ht:300,style:4,seed:.4,tint:[.5,.38,.06],solid:1},
  {x:2560,y:606,w:230,h:12,h0:282,ht:300,style:4,seed:.5,tint:[.5,.38,.06]},{x:2560,y:776,w:230,h:12,h0:282,ht:300,style:4,seed:.6,tint:[.5,.38,.06]},{x:2644,y:606,w:22,h:182,h0:300,ht:316,style:4,seed:.7,tint:[.45,.34,.06]});
const GLOWS=[],LIGHTS=[],TREES=[],POLES=[];
for(const b of BLD){const area=b.w*b.h;if(area<5000)continue;const n=area>20000?3:area>10000?2:1;
  for(let i=0;i<n;i++){const w=rr(14,30),h=rr(12,24);BOXES.push({x:b.x+rr(10,b.w-w-10),y:b.y+rr(10,b.h-h-10),w,h,h0:b.ht,ht:b.ht+rr(9,18),style:4,seed:rnd(),tint:[.3,.31,.33]})}
  if(b.ht>=250){GLOWS.push({x:b.x+b.w/2,y:b.y+b.h/2,h:b.ht+30,sx:9,sy:9,type:1,col:[1,.1,.08],k:1.6,blink:rr(1,3)});BOXES.push({x:b.x+b.w/2-2,y:b.y+b.h/2-2,w:4,h:4,h0:b.ht,ht:b.ht+30,style:4,seed:.1,tint:[.3,.3,.3]})}
  if(b.style===1&&rnd()<.5&&b.ht>60){const nc=pick(NEONS=[[1,.12,.4],[.08,.8,1],[1,.5,.08],[.55,.28,1],[.15,1,.45],[1,.85,.25]]),horiz=b.w>b.h;
    const hl=Math.min(58,(horiz?b.w:b.h)*.36);GLOWS.push({x:b.x+b.w/2,y:b.y+b.h/2,h:b.ht+16,sx:hl,sy:9,rot:horiz?0:1.5708,type:5,col:nc,k:1.8});BOXES.push({x:b.x+b.w/2-(horiz?hl:1.5),y:b.y+b.h/2-(horiz?1.5:hl),w:horiz?hl*2:3,h:horiz?3:hl*2,h0:b.ht,ht:b.ht+12,style:4,seed:.2,tint:[.12,.12,.13]})}}
var NEONS;
/* shopfront spill light around commercial buildings */
for(const b of BLD)if(b.style===1){const nc=pick(NEONS),per=[[b.x,b.y-16,b.x+b.w,b.y-16],[b.x+b.w+16,b.y,b.x+b.w+16,b.y+b.h],[b.x+b.w,b.y+b.h+16,b.x,b.y+b.h+16],[b.x-16,b.y+b.h,b.x-16,b.y]];
  for(const[ax,ay,bx,by]of per){const len=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.round(len/95));for(let i=0;i<n;i++){const t=(i+.5)/n,mixn=rnd()<.5?nc:pick(NEONS);
    LIGHTS.push({x:ax+(bx-ax)*t,y:ay+(by-ay)*t,r:120,h:30,col:[mixn[0]*.32+.26,mixn[1]*.32+.2,mixn[2]*.32+.12]})}}}
/* street lamps along every road */
const _p={};
function lamp(hx,hy,px,py,h,r,col,k){LIGHTS.push({x:hx,y:hy,r,h,col:col.map(c=>c*k),flick:rnd()<.04?rr(3,9):0});GLOWS.push({x:hx,y:hy,h,sx:15,sy:15,type:1,col,k:1.5,lamp:LIGHTS.length-1});if(px!==null)POLES.push({x:px,y:py,h})}
for(const e of E){let side=rnd()<.5?1:-1;for(let d=85;d<e.len-70;d+=172){edgePos(e,d,1,_p);const cool=_p.y<900&&_p.x>700&&_p.x<1900;
  lamp(_p.x-_p.ty*side*26,_p.y+_p.tx*side*26,_p.x-_p.ty*side*47,_p.y+_p.tx*side*47,62,255,cool?[.78,.9,1]:[1,.62,.26],cool?1.25:1.4);side=-side}}
for(let y=1490;y<1740;y+=84)for(const x of[1270,1330])lamp(x,y,x,y,34,150,[1,.74,.42],1.1);
for(const[x,y]of[[1206,1754],[1394,1754],[1206,1838],[1394,1838]])lamp(x,y,x,y,34,150,[1,.74,.42],1.1);
for(const[x,y]of[[300,480],[390,700],[480,420],[480,680],[600,460],[650,640],[560,770],[330,600]])lamp(x,y,x,y,38,150,[1,.78,.5],1.05);
for(const[x,y]of[[2395,545],[2395,905],[2688,470],[2688,1010],[2540,1085]])lamp(x,y,x,y,190,400,[.8,.9,1],.8);
for(const[x,y]of[[1990,640],[2150,640],[1990,740],[2150,740]])lamp(x,y,x,y,84,260,[.8,.9,1],.8);
for(const[x,y,w,h]of POOLS){LIGHTS.push({x:x+w/2,y:y+h/2,r:150,h:26,col:[.08,.7,.85]});GLOWS.push({x:x+w/2,y:y+h/2,h:0,sx:w/2+4,sy:h/2+4,type:3,col:[.04,.5,.62],k:.38,flat:1})}
/* trees: park, boulevard, palms on the beach road, forest edge */
function tree(x,y,r,h,palm){TREES.push({x,y,r,h,palm,rot:rr(0,6.28)})}
for(let i=0;i<60&&TREES.length<26;i++){const x=rr(290,670),y=rr(390,770),dx=(x-POND.x)/(POND.rx+34),dy=(y-POND.y)/(POND.ry+34);if(dx*dx+dy*dy<1||Math.abs(x-480)<22||Math.abs(y-580)<22)continue;tree(x,y,rr(26,40),rr(55,85),0)}
for(let x=300;x<2240;x+=186){if(Math.abs(x-760)<110||Math.abs(x-1300)<110||Math.abs(x-1840)<110)continue;tree(x,860-52,27,66,0);tree(x+70,860+52,27,66,0)}
{const e=[E[23],E[24],E[25],E[26]];for(const ed of e)for(let d=50;d<ed.len-40;d+=118){edgePos(ed,d,1,_p);if(Math.abs(_p.x-1300)<90)continue;tree(_p.x-_p.ty*86+rr(-6,6),_p.y+_p.tx*86+rr(-6,6),rr(42,52),rr(80,105),1)}}
for(let x=30;x<2380;x+=rr(50,80))tree(x,rr(14,62),rr(30,46),rr(70,110),0);
for(let y=90;y<1300;y+=rr(50,80))tree(rr(20,100),y,rr(30,46),rr(70,110),0);
for(const[x,y]of[[410,1080],[548,1080],[410,1236],[548,1236],[1500,1136],[1640,1260],[1236,1480],[1364,1480]])tree(x,y,44,88,1);
/* parked cars, boats */
const PARKED0=[],BOATS=[];
for(let i=0;i<7;i++)for(const[y,a]of[[592,Math.PI/2],[766,-Math.PI/2]]){if(rnd()<.55)PARKED0.push({x:1930+i*44,y,a})}
for(const[x,y,a]of[[2395,700,1.57],[2395,760,1.57],[2620,1080,0],[230,1010,0]])PARKED0.push({x,y,a});
for(const[x,y,rot]of[[2738,450,1.57],[2738,900,1.62],[2740,1140,1.5],[1440,1800,.1],[1150,1790,3.0],[2470,1480,.6]]){BOATS.push({x,y,rot});LIGHTS.push({x,y,r:90,h:20,col:[.9,.7,.4]});GLOWS.push({x,y,h:16,sx:5,sy:5,type:1,col:[1,.8,.5],k:1.2})}
/* traffic signals at junctions with three or more roads */
const SIGNALS=[];
for(const n of NODES)if(n.adj.length>=3){n.sigOff=rr(0,14);for(const{e,s}of n.adj){edgePos(e,58,s,_p);/* s=1: leaving node a; approach comes the other way */
  const ax=-_p.tx,ay=-_p.ty;SIGNALS.push({n,x:_p.x-ay*46,y:_p.y+ax*46,horiz:Math.abs(ax)>Math.abs(ay)})}}
function sigState(n,horiz,t){const c=(t+n.sigOff)%14.4;const g=horiz?c<6:c>=7.2&&c<13.2,yl=horiz?c>=6&&c<7.2:c>=13.2;return g?0:yl?1:2}
/* ---- colliders in a coarse grid ---- */
const CELL=240,GW=Math.ceil(WW/CELL),GH=Math.ceil(WH/CELL),GRID=Array.from({length:GW*GH},()=>[]),COLL=[];
function addColl(c){COLL.push(c);const x0=c.r?c.x-c.r:c.x,x1=c.r?c.x+c.r:c.x+c.w,y0=c.r?c.y-c.r:c.y,y1=c.r?c.y+c.r:c.y+c.h;
  for(let gy=cl(Math.floor((y0-24)/CELL),0,GH-1);gy<=cl(Math.floor((y1+24)/CELL),0,GH-1);gy++)for(let gx=cl(Math.floor((x0-24)/CELL),0,GW-1);gx<=cl(Math.floor((x1+24)/CELL),0,GW-1);gx++)GRID[gy*GW+gx].push(c)}
for(const b of BLD)addColl({x:b.x,y:b.y,w:b.w,h:b.h});for(const b of BOXES)if(b.solid)addColl({x:b.x,y:b.y,w:b.w,h:b.h});
for(const t of TREES)if(t.y>80&&t.x>120)addColl({x:t.x,y:t.y,r:t.palm?4:6});
addColl({x:2560,y:1520,r:22});
let seaGrid=null,SGW=0,SGH=0;const SGS=8;
function seaAt(x,y){if(!seaGrid)return 0;const gx=cl(x/SGS|0,0,SGW-1),gy=cl(y/SGS|0,0,SGH-1);return seaGrid[gy*SGW+gx]}
function hitWorld(o,r){let n=null;const gx=cl(o.x/CELL|0,0,GW-1),gy=cl(o.y/CELL|0,0,GH-1);
  for(const q of GRID[gy*GW+gx]){
    if(q.r){const dx=o.x-q.x,dy=o.y-q.y,d=Math.hypot(dx,dy)||1e-3,m=r*.6+q.r;if(d<m){n=[dx/d,dy/d];o.x=q.x+n[0]*m;o.y=q.y+n[1]*m}continue}
    const cx=cl(o.x,q.x,q.x+q.w),cy=cl(o.y,q.y,q.y+q.h),dx=o.x-cx,dy=o.y-cy,d=Math.hypot(dx,dy);if(d>=r)continue;
    if(d>0){n=[dx/d,dy/d];o.x=cx+n[0]*r;o.y=cy+n[1]*r}
    else{const e=[o.x-q.x,q.x+q.w-o.x,o.y-q.y,q.y+q.h-o.y],k=e.indexOf(Math.min(...e));n=[[-1,0],[1,0],[0,-1],[0,1]][k];if(k===0)o.x=q.x-r;else if(k===1)o.x=q.x+q.w+r;else if(k===2)o.y=q.y-r;else o.y=q.y+q.h+r}}
  if(o.x<130){o.x=130;n=[1,0]}if(o.y<70){o.y=70;n=[0,1]}if(o.x>WW-30){o.x=WW-30;n=[-1,0]}if(o.y>WH-30){o.y=WH-30;n=[0,-1]}
  const s=seaAt(o.x,o.y);if(s>168){const gxn=seaAt(o.x+SGS,o.y)-seaAt(o.x-SGS,o.y),gyn=seaAt(o.x,o.y+SGS)-seaAt(o.x,o.y-SGS),gl2=Math.hypot(gxn,gyn)||1;n=[-gxn/gl2,-gyn/gl2];o.x+=n[0]*2.5;o.y+=n[1]*2.5}
  return n}
/* ---- static geometry for buildings and props: 13 floats a vertex ---- */
function buildGeometry(){const v=[];
  const wall=(ax,ay,bx,by,h0,h1,nx,ny,type,seed,style,c,u0)=>{const u1=u0+Math.hypot(bx-ax,by-ay),V=(x,y,h,u)=>v.push(x,y,h,u,h,nx,ny,type,seed,style,c[0],c[1],c[2]);
    V(ax,ay,h0,u0);V(bx,by,h0,u1);V(bx,by,h1,u1);V(ax,ay,h0,u0);V(bx,by,h1,u1);V(ax,ay,h1,u0);return u1};
  const box=(x,y,w,h,h0,h1,style,seed,c,prop)=>{const x1=x+w,y1=y+h,tw=prop?2:0;let u=seed*200|0;
    u=wall(x,y,x1,y,h0,h1,0,-1,tw,seed,style,c,u);u=wall(x1,y,x1,y1,h0,h1,1,0,tw,seed,style,c,u);u=wall(x1,y1,x,y1,h0,h1,0,1,tw,seed,style,c,u);wall(x,y1,x,y,h0,h1,-1,0,tw,seed,style,c,u);
    const R=(px,py)=>v.push(px,py,h1,px-x,py-y,w,h,prop?3:1,seed,style,c[0],c[1],c[2]);R(x,y);R(x1,y);R(x1,y1);R(x,y);R(x1,y1);R(x,y1)};
  const prism=(cx,cy,r,n,h0,h1,style,seed,c,prop)=>{for(let k=0;k<n;k++){const a0=k/n*6.2832,a1=(k+1)/n*6.2832,am=(a0+a1)/2,ax=cx+Math.cos(a0)*r,ay=cy+Math.sin(a0)*r,bx=cx+Math.cos(a1)*r,by=cy+Math.sin(a1)*r;
      wall(ax,ay,bx,by,h0,h1,Math.cos(am),Math.sin(am),prop?2:0,seed,style,c,k*r*.5);
      for(const[px,py]of[[cx,cy],[ax,ay],[bx,by]])v.push(px,py,h1,px-cx+r,py-cy+r,2*r,2*r,prop?3:1,seed,style,c[0],c[1],c[2])}};
  for(const b of BLD)box(b.x,b.y,b.w,b.h,0,b.ht,b.style,b.seed,b.tint,0);
  for(const b of BOXES)box(b.x,b.y,b.w,b.h,b.h0,b.ht,b.style,b.seed,b.tint,1);
  for(const p of POLES)box(p.x-1.6,p.y-1.6,3.2,3.2,0,p.h,4,.2,[.16,.17,.18],1);
  for(const t of TREES)if(!(t.y<80||t.x<120))box(t.x-2,t.y-2,4,4,0,t.h-6,4,.2,t.palm?[.2,.16,.1]:[.12,.1,.08],1);
  prism(2560,1520,20,10,0,300,5,.5,[.6,.6,.6],0);prism(2560,1520,27,10,286,296,4,.5,[.2,.2,.22],1);
  return new Float32Array(v)}
/* small flat map for the HUD */
function drawMiniBase(c,w,h){const s=w/WW;c.setTransform(s,0,0,s,0,0);c.fillStyle='#1b2230';c.fillRect(0,0,WW,WH);c.fillStyle='#2a2f36';c.fillRect(140,80,2560,1400);
  c.fillStyle='#4a4334';c.beginPath();c.moveTo(-60,1330);for(const p of BP)c.lineTo(p[0],p[1]+60);c.lineTo(2700,1300);c.lineTo(2700,1990);c.lineTo(-60,1990);c.fill();
  c.fillStyle='#10202c';seaPath(c);c.fill();c.fillStyle='#23381f';c.fillRect(PARK[0],PARK[1],PARK[2],PARK[3]);c.fillStyle='#3b3f47';c.fillRect(APRON[0],APRON[1],APRON[2],APRON[3]);
  c.fillStyle='#5a4a36';for(const p of PIER)c.fillRect(p[0],p[1],p[2],p[3]);c.fillStyle='#3d4350';for(const b of BLD)c.fillRect(b.x,b.y,b.w,b.h);
  c.strokeStyle='#8b93a3';c.lineWidth=RW*.8;c.lineCap=c.lineJoin='round';roadsPath(c,1);c.stroke();c.setTransform(1,0,0,1,0,0)}
