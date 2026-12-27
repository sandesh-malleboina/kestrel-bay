'use strict';
/* Game state and rules: driving, traffic on the road graph, people, police. No drawing here. */
const keys={},K=(...a)=>a.some(k=>keys[k]);
const CARC=[[.5,.05,.04],[.55,.4,.04],[.04,.16,.48],[.46,.46,.46],[.035,.04,.05],[.04,.3,.28],[.22,.1,.42],[.5,.18,.03],[.1,.26,.09],[.4,.38,.33]];
const CTYPE=['car_sedan','car_sedan','car_suv','car_pickup'];
const UMBC=[[.6,.06,.06],[.05,.2,.55],[.6,.45,.05],[.05,.05,.06],[.45,.45,.45],[.08,.4,.3],[.5,.15,.4]];
const mkCar=(x,y,a,kind,col,type)=>({x,y,a,vx:0,vy:0,kind,col:col||pick(CARC),type:type||pick(CTYPE),stun:0,brake:0,slip:0,fw:0});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const P={x:1000,y:880,a:0,vx:0,vy:0,car:null,near:null,walk:0};P.car=mkCar(P.x,P.y,0,'player',[.62,.07,.03],'car_sport');
const traffic=[],parked=[],cops=[],peds=[],PARTS=[],TRK=[],_o={};
const S={heat:0,evadeT:0,bustT:0,crashCD:0,started:false,overT:0,T:0,flash:0,flashT:0,nextFlash:14,toast:null};
const toast=m=>{S.toast=m};
function addHeat(n,m){S.heat=Math.min(5,S.heat+n);S.evadeT=0;toast(m)}
/* next hop between junctions, for police path-finding */
const NEXT=NODES.map(()=>new Int8Array(NODES.length).fill(-1));
for(const src of NODES){const seen=new Set([src.i]),q=[[src.i,-1]];while(q.length){const[n,first]=q.shift();for(const{e,s}of NODES[n].adj){const m=s>0?e.b:e.a;if(seen.has(m))continue;seen.add(m);const f=first<0?m:first;NEXT[src.i][m]=f;q.push([m,f])}}}
const nearNode=(x,y)=>{let b=0,bd=1e9;for(const n of NODES){const d=Math.hypot(n.x-x,n.y-y);if(d<bd){bd=d;b=n.i}}return b};
function beachY(x){for(let i=1;i<BP.length;i++)if(x<=BP[i][0]){const p=BP[i-1],q=BP[i];return p[1]+(q[1]-p[1])*(x-p[0])/(q[0]-p[0])}return x<BP[0][0]?BP[0][1]:1250}
const onSand=(x,y)=>y>beachY(x)+66&&!(x>1196&&x<1404&&y>1440)&&x<2380;
function placeT(t){edgePos(t.e,t.d,t.s,_o);t.hx=_o.tx;t.hy=_o.ty;return[_o.x-_o.ty*LANE,_o.y+_o.tx*LANE]}
function spawnT(far){for(let n=0;n<20;n++){const t=mkCar(0,0,0,'traffic');t.e=pick(E);t.s=rnd()<.5?1:-1;t.d=rr(0,t.e.len);t.sp=rr(95,150);t.cur=t.sp;t.wait=0;t.ghost=0;[t.x,t.y]=placeT(t);t.a=Math.atan2(t.hy,t.hx);
  if(!far||Math.hypot(t.x-P.x,t.y-P.y)>800)return t}return null}
function nextEdge(t,straight){const node=NODES[t.s>0?t.e.b:t.e.a],opts=node.adj.filter(o=>o.e!==t.e);if(!opts.length){t.s=-t.s;t.d=0;return}
  let c=pick(opts);if(straight&&rnd()<.55){let best=-2;for(const o of opts){edgePos(o.e,5,o.s,_o);const dp=_o.tx*t.hx+_o.ty*t.hy;if(dp>best){best=dp;c=o}}}t.e=c.e;t.s=c.s;t.d=0}
function initSim(){for(let n=0;n<32;n++)traffic.push(spawnT(false));
  for(const p of PARKED0)parked.push(mkCar(p.x,p.y,p.a,'parked'));
  for(let n=0;n<70;n++){const p={e:pick(E),s:rnd()<.5?1:-1,side:rnd()<.5?1:-1,sp:rr(20,40),col:pick(CARC),umb:rnd()<.62,ucol:pick(UMBC),ox:0,oy:0,bub:0,x:0,y:0,a:0,hx:1,hy:0};p.d=rr(0,p.e.len);peds.push(p)}}
function hitRects(o,r){return hitWorld(o,r)}
function drive(c,thr,st,hb,dt,max){const fx=Math.cos(c.a),fy=Math.sin(c.a),rx=-fy,ry=fx;let fw=c.vx*fx+c.vy*fy,lt=c.vx*rx+c.vy*ry;
  const sea=seaAt(c.x,c.y),sand=sea<128&&onSand(c.x,c.y);c.wet=sea>132;c.sand=sand;
  if(thr>0)fw+=(fw<0?900:430)*thr*dt;else if(thr<0)fw-=(fw>0?700:260)*-thr*dt;else fw*=Math.exp(-.9*dt);
  if(sand){fw*=Math.exp(-.7*dt);max*=.72}if(c.wet){fw*=Math.exp(-3.5*dt);lt*=Math.exp(-3*dt)}
  fw=cl(fw,-170,max);lt*=Math.exp(-(hb?1.6:sand?4:8.5)*dt);if(hb)fw*=Math.exp(-1.1*dt);
  c.brake=thr<0&&fw>8?1:0;c.slip=Math.abs(lt);c.fw=fw;
  c.a+=st*(hb?3.3:2.5)*cl(fw/140,-1,1)*dt;c.vx=fx*fw+rx*lt;c.vy=fy*fw+ry*lt;c.x+=c.vx*dt;c.y+=c.vy*dt;
  const n=hitRects(c,16);if(n){const vn=c.vx*n[0]+c.vy*n[1];if(vn<0){if(vn<-120)sparks(c.x-n[0]*14,c.y-n[1]*14,6);c.vx-=n[0]*vn*1.4;c.vy-=n[1]*vn*1.4}c.vx*=.8;c.vy*=.8}}
function bump(a,b,both,D){D=D||32;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=D||d===0)return 0;
  const nx=dx/d,ny=dy/d,o=D-d,rv=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
  if(both){a.x-=nx*o/2;a.y-=ny*o/2;b.x+=nx*o/2;b.y+=ny*o/2}else{a.x-=nx*o;a.y-=ny*o}
  if(rv>0){if(both){const j=.65*rv;a.vx-=nx*j;a.vy-=ny*j;b.vx+=nx*j;b.vy+=ny*j}else{a.vx-=nx*rv*1.3;a.vy-=ny*rv*1.3}if(rv>130)sparks(a.x+nx*16,a.y+ny*16,8)}
  return rv}
const ahead=(t,o)=>{const rx=o.x-t.x,ry=o.y-t.y,al=rx*t.hx+ry*t.hy,sd=-rx*t.hy+ry*t.hx;return al>8&&al<60&&Math.abs(sd)<20};
/* particles: spray, smoke, sand, sparks */
function part(x,y,vx,vy,life,size,grow,col,a,h,add){if(PARTS.length<340)PARTS.push({x,y,vx,vy,life,max:life,size,grow,col,a,h:h||4,add:add||0})}
function sparks(x,y,n){for(let i=0;i<n;i++){const a=rnd()*6.28,s=rr(60,220);part(x,y,Math.cos(a)*s,Math.sin(a)*s,rr(.15,.4),rr(1.5,3),-2,[1,.6,.2],3,6,1)}}
function carFx(c,dt,view){const sp=Math.hypot(c.vx,c.vy);if(sp<12)return;if(Math.abs(c.x-view.cx)>view.hx+80||Math.abs(c.y-view.cy)>view.hy+80)return;
  const fx=Math.cos(c.a),fy=Math.sin(c.a);
  for(const sy of[-1,1]){const wx=c.x-fx*14-fy*sy*8,wy=c.y-fy*14+fx*sy*8;
    const skid=cl((c.slip-55)/160,0,1);
    if(c.sand)TRK.push(wx,wy,2.6,2.6,.22,0);else if(!c.wet){if(skid>.05)TRK.push(wx,wy,2.6,2.6,skid*.35,0);if(sp>30)TRK.push(wx,wy,3,3,0,.2)}
    if(rnd()<dt*(c.wet?40:c.sand?sp/12:skid>.3?26:sp>170?sp/26:0)){const j=()=>rr(-22,22);
      if(c.wet)part(wx,wy,j()*2,j()*2,rr(.4,.8),rr(5,9),18,[.75,.85,.9],.5,5);
      else if(c.sand)part(wx,wy,-c.vx*.15+j(),-c.vy*.15+j(),rr(.4,.9),rr(4,8),14,[.5,.42,.28],.4,4);
      else if(skid>.3)part(wx,wy,j(),j(),rr(.5,1.1),rr(5,9),22,[.7,.7,.72],.3,5);
      else part(wx,wy,c.vx*.12+j(),c.vy*.12+j(),rr(.35,.7),rr(5,8),30,[.6,.66,.72],.2,5)}}}
function spawnCop(){for(let n=0;n<30;n++){const nd=pick(NODES),d=Math.hypot(nd.x-P.x,nd.y-P.y);
  if(d>650&&d<1300){const c=mkCar(nd.x,nd.y,Math.atan2(P.y-nd.y,P.x-nd.x),'cop',[1,1,1],'car_police');c.wp=null;c.stuck=0;c.rev=0;cops.push(c);return}}}
function copAI(c,dt){let wx=P.x,wy=P.y;
  if(Math.hypot(P.x-c.x,P.y-c.y)<230)c.wp=null;
  else{if(!c.wp||Math.hypot(c.wp[0]-c.x,c.wp[1]-c.y)<48){const i=nearNode(c.x,c.y),j=nearNode(P.x,P.y),ni=NODES[i];
      if(c.wp||Math.hypot(ni.x-c.x,ni.y-c.y)<48){const k=i===j?-1:NEXT[i][j];c.wp=k<0?[P.x,P.y]:[NODES[k].x,NODES[k].y]}else c.wp=[ni.x,ni.y]}
    wx=c.wp[0];wy=c.wp[1]}
  const fw=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a),da=wrapA(Math.atan2(wy-c.y,wx-c.x)-c.a);
  let thr=Math.abs(da)<1?1:fw>140?-.5:.6,st=cl(da*2.4,-1,1);
  if(c.wp&&Math.hypot(wx-c.x,wy-c.y)<120&&fw>280)thr=-.4;
  if(c.rev>0){c.rev-=dt;thr=-1;st=-st}
  drive(c,thr,st,false,dt,470);
  if(Math.hypot(c.vx,c.vy)<25&&c.rev<=0){c.stuck+=dt;if(c.stuck>1.4){c.rev=.9;c.stuck=0}}else c.stuck=0}
function busted(){S.heat=0;cops.length=0;S.bustT=0;S.evadeT=0;if(P.car){const c=P.car;c.kind='parked';c.vx=c.vy=0;parked.push(c);P.car=null}
  P.x=1300;P.y=806;S.overT=2.6;S.busted=1}
function act(){if(!S.started||S.overT>0)return;
  if(P.car){const c=P.car;if(Math.hypot(c.vx,c.vy)>80){toast('Slow down to get out');return}
    c.kind='parked';c.vx=c.vy=0;c.brake=0;parked.push(c);P.car=null;P.x=c.x+Math.sin(c.a)*28;P.y=c.y-Math.cos(c.a)*28;hitRects(P,9);return}
  const c=P.near;if(!c)return;
  if(c.kind==='traffic'){traffic.splice(traffic.indexOf(c),1);addHeat(1,'Car taken. Someone called it in.')}else parked.splice(parked.indexOf(c),1);
  c.kind='player';P.car=c}
function update(dt,view){S.T+=dt;const T=S.T,ctl=S.started&&S.overT<=0;
  const up=ctl&&K('w','arrowup'),dn=ctl&&K('s','arrowdown'),lf=ctl&&K('a','arrowleft'),rt=ctl&&K('d','arrowright'),hb=ctl&&K(' ');
  if(P.car){const c=P.car;drive(c,(up?1:0)-(dn?1:0),(rt?1:0)-(lf?1:0),hb,dt,540);P.x=c.x;P.y=c.y;P.a=c.a;carFx(c,dt,view)}
  else{const mx=(rt?1:0)-(lf?1:0),my=(dn?1:0)-(up?1:0),m=Math.hypot(mx,my);if(m){const sp=hb?240:140;P.x+=mx/m*sp*dt;P.y+=my/m*sp*dt;P.a=Math.atan2(my,mx);P.walk+=dt*sp*.08}hitRects(P,9)}
  for(const c of parked)if(c.vx||c.vy){c.vx*=Math.exp(-3*dt);c.vy*=Math.exp(-3*dt);c.x+=c.vx*dt;c.y+=c.vy*dt;hitRects(c,16);if(Math.abs(c.vx)+Math.abs(c.vy)<3)c.vx=c.vy=0}
  const me=P.car||P;
  for(const t of traffic){let bl=false;const rem=t.e.len-t.d,node=NODES[t.s>0?t.e.b:t.e.a];
    if(t.ghost>0)t.ghost-=dt;else{if(ahead(t,me))bl=true;for(const o of cops)if(!bl&&ahead(t,o))bl=true;for(const o of traffic)if(!bl&&o!==t&&ahead(t,o))bl=true}
    if(bl){t.wait+=dt;if(t.wait>3.5){t.ghost=1.5;t.wait=0}}else t.wait=0;
    if(node.adj.length>=3&&rem>54&&rem<84&&sigState(node,Math.abs(t.hx)>Math.abs(t.hy),T)!==0)bl=true;
    if(t.stun>0){t.stun-=dt;bl=true}
    const was=t.cur;t.cur=bl?t.cur*Math.exp(-6*dt):t.cur+(t.sp-t.cur)*Math.min(1,dt*1.3);t.brake=bl&&(was>6||t.cur<3)?1:0;t.d+=t.cur*dt;
    if(t.d>=t.e.len)nextEdge(t,true);
    const[tx,ty]=placeT(t),k=Math.min(1,dt*7);t.x+=(tx-t.x)*k;t.y+=(ty-t.y)*k;t.a+=wrapA(Math.atan2(t.hy,t.hx)-t.a)*Math.min(1,dt*6);t.vx=t.hx*t.cur;t.vy=t.hy*t.cur;t.slip=0;t.wet=t.sand=false;carFx(t,dt,view)}
  if(traffic.length<32&&rnd()<dt){const t=spawnT(true);if(t)traffic.push(t)}
  S.crashCD-=dt;
  if(cops.length<Math.min(S.heat,4)&&rnd()<dt*1.2)spawnCop();
  for(let n=cops.length-1;n>=0;n--){const c=cops[n],d=dist(c,P);if((S.heat===0&&d>700)||d>1900){cops.splice(n,1);continue}copAI(c,dt);carFx(c,dt,view)}
  for(let a=0;a<cops.length;a++){for(let b=a+1;b<cops.length;b++)bump(cops[a],cops[b],true);for(const t of traffic)bump(cops[a],t,false);for(const p of parked)bump(cops[a],p,true)}
  if(P.car){const c=P.car;
    for(const t of traffic){const rv=bump(c,t,false);if(rv>170&&S.crashCD<=0){t.stun=2;addHeat(1,'Crash reported. Police are coming.');S.crashCD=3}}
    for(const p of parked)bump(c,p,true);
    for(const t of cops){const rv=bump(c,t,true);if(rv>140&&S.crashCD<=0){addHeat(1,'You rammed a police car');S.crashCD=3}}}
  else for(const t of[...traffic,...parked,...cops])bump(P,t,false,24);
  if(S.heat>0){if(!cops.some(c=>dist(c,P)<520)){S.evadeT+=dt;if(S.evadeT>7){S.heat--;S.evadeT=0;toast(S.heat?'Heat dropping':'You lost them')}}else S.evadeT=0;
    const sp=P.car?Math.hypot(P.car.vx,P.car.vy):0;
    if(ctl&&sp<45&&cops.some(c=>dist(c,P)<62)){S.bustT+=dt;if(S.bustT>2)busted()}else S.bustT=Math.max(0,S.bustT-dt)}
  if(S.overT>0)S.overT-=dt;
  const pc=P.car,psp=pc?Math.hypot(pc.vx,pc.vy):0;
  for(const p of peds){p.d+=p.sp*dt*(p.bub>0?2.6:1);if(p.d>=p.e.len){p.hx=1;nextEdge(p,false)}edgePos(p.e,p.d,p.s,_o);p.hx=_o.tx;p.hy=_o.ty;
    const x=_o.x-_o.ty*p.side*52,y=_o.y+_o.tx*p.side*52;
    if(pc&&psp>80){const dx=x+p.ox-pc.x,dy=y+p.oy-pc.y,d=Math.hypot(dx,dy)||1;if(d<56){p.ox+=dx/d*(56-d);p.oy+=dy/d*(56-d);p.bub=1.2}}
    const k=Math.exp(-1.5*dt);p.ox*=k;p.oy*=k;p.bub-=dt;const nx=x+p.ox,ny=y+p.oy;if(Math.hypot(nx-p.x,ny-p.y)>.03)p.a+=wrapA(Math.atan2(ny-p.y,nx-p.x)-p.a)*Math.min(1,dt*10);p.x=nx;p.y=ny}
  P.near=null;if(!P.car){let bd=52;for(const c of parked.concat(traffic)){const d=dist(c,P);if(d<bd){bd=d;P.near=c}}}
  for(let i=PARTS.length-1;i>=0;i--){const q=PARTS[i];q.life-=dt;if(q.life<=0){PARTS[i]=PARTS[PARTS.length-1];PARTS.pop();continue}q.x+=q.vx*dt;q.y+=q.vy*dt;const k=Math.exp(-2.5*dt);q.vx*=k;q.vy*=k;q.size=Math.max(.5,q.size+q.grow*dt)}
  /* lightning now and then */
  S.nextFlash-=dt;if(S.nextFlash<=0){S.flashT=.5;S.nextFlash=rr(18,45)}
  if(S.flashT>0){S.flashT-=dt;const u=.5-S.flashT;S.flash=Math.max(0,u<.08?u/.08:u<.16?.25:u<.22?1:1-(u-.22)/.28)}else S.flash=0}
