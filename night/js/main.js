'use strict';
/* Boot, camera, HUD, input, and the frame loop with automatic resolution scaling. */
const cam={x:P.x,y:P.y,zoom:1},view={cx:P.x,cy:P.y,hx:400,hy:300};
const isTouch=matchMedia('(pointer:coarse)').matches,mmc=$('mm').getContext('2d'),mmBase=document.createElement('canvas');
let ready=false,last=0,fAvg=16,qT=0;
function resize(){const dpr=Math.min(devicePixelRatio||1,2),cw=innerWidth,chh=innerHeight;
  if(!R.auto){R.scale=Math.min(1,Math.sqrt(2.6e6/(cw*chh*dpr*dpr)));if(isTouch)R.scale=Math.min(R.scale,.8)}
  cv.width=Math.max(2,Math.round(cw*dpr*R.scale));cv.height=Math.max(2,Math.round(chh*dpr*R.scale));if(ready)resizeTargets()}
function updateView(dt){const pc=P.car,vx=pc?pc.vx:0,vy=pc?pc.vy:0,sp=Math.hypot(vx,vy),k=Math.min(1,dt*4);
  cam.x+=(P.x+vx*.3-cam.x)*k;cam.y+=(P.y+vy*.3-cam.y)*k;cam.zoom+=((pc?cl(1-sp/1500,.78,1):1.22)-cam.zoom)*Math.min(1,dt*1.5);
  const vw=cl(innerWidth/1.5,560,1150)/cam.zoom;view.hx=vw/2;view.hy=vw/2*innerHeight/innerWidth;view.cx=cam.x;view.cy=cam.y}
const hud={h:-1,s:'',hint:false};let toastT=0;
function drawHud(dt){if(S.heat!==hud.h){[...$('heat').children].forEach((e,i)=>e.className=i<S.heat?'on':'');hud.h=S.heat}
  const s=P.car?Math.round(Math.hypot(P.car.vx,P.car.vy)*.3)+' km/h':'On foot';if(s!==hud.s){$('spd').textContent=s;hud.s=s}
  const hint=!!P.near&&S.started;if(hint!==hud.hint){$('hint').style.display=hint?'block':'none';hud.hint=hint}
  if(S.toast){$('toast').textContent=S.toast;$('toast').classList.add('show');toastT=2.6;S.toast=null}
  if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').classList.remove('show')}
  if(S.busted){$('big').style.display='grid';S.busted=0}else if(S.overT<=0&&$('big').style.display==='grid')$('big').style.display='none';
  const w=mmBase.width,h=mmBase.height,sc=w/WW;mmc.setTransform(1,0,0,1,0,0);mmc.drawImage(mmBase,0,0);
  for(const c of cops){mmc.fillStyle=(S.T*6|0)%2?'#e4313a':'#2f6fe4';mmc.beginPath();mmc.arc(c.x*sc,c.y*sc,5,0,7);mmc.fill()}
  mmc.translate(P.x*sc,P.y*sc);mmc.rotate(P.a);mmc.fillStyle='#ff6f59';mmc.strokeStyle='#0b0d12';mmc.lineWidth=2;mmc.beginPath();mmc.moveTo(9,0);mmc.lineTo(-6,-6);mmc.lineTo(-3,0);mmc.lineTo(-6,6);mmc.closePath();mmc.stroke();mmc.fill()}
function loop(t){const ms=last?t-last:16,dt=Math.min(.033,ms/1000);last=t;updateView(dt);update(dt,view);render(view);drawHud(dt);
  /* drop the internal resolution if frames run slow */
  fAvg+=(Math.min(ms,100)-fAvg)*.05;qT+=dt;if(qT>2.5&&fAvg>21.5&&R.scale>.45){R.auto=true;R.scale=Math.max(.45,R.scale*.85);R.rain=Math.max(300,R.rain*.8|0);resize();qT=0;fAvg=17}
  requestAnimationFrame(loop)}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(k==='e'&&!e.repeat)act();if(k==='enter'&&ready&&!S.started)begin();keys[k]=true});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
for(const b of document.querySelectorAll('#pad [data-k]')){const k=b.dataset.k,off=()=>{keys[k]=false};
  b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;try{b.setPointerCapture(e.pointerId)}catch(x){}});
  b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)}
$('pe').addEventListener('pointerdown',e=>{e.preventDefault();act()});
if(isTouch)$('hk').textContent='Tap E';
function begin(){S.started=true;$('ov').hidden=true}
$('go').addEventListener('click',begin);
addEventListener('resize',resize);
async function boot(d){const prog=(p,t)=>{$('bar').style.width=Math.round(p*100)+'%';$('stage').textContent=t};
  prog(.02,'Compiling shaders');await tick();initPrograms();
  await bakeGround(prog);prog(.88,'Drawing cars, people and palms');await tick();buildAtlas();
  prog(.94,'Raising the buildings');await tick();initRender();initSim();
  mmBase.width=300;mmBase.height=198;drawMiniBase(mmBase.getContext('2d'),300,198);
  if(d&&typeof d.x==='number'&&!P.car===false){P.car.x=P.x=d.x;P.car.y=P.y=d.y;P.car.a=d.a||0;cam.x=d.x;cam.y=d.y}
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)S.nextFlash=1e9;ready=true;resize();prog(1,HDR?'Ready':'Ready (reduced lighting range on this device)');$('go').disabled=false;
  try{window.claude&&window.claude.hot&&window.claude.hot.snapshot&&window.claude.hot.snapshot(()=>({x:P.x,y:P.y,a:P.a}))}catch(e){}
  requestAnimationFrame(loop)}
const start=d=>boot(d).catch(e=>{console.error(e);const el=$('err');if(!el.textContent){el.textContent='Could not start: '+e.message;el.style.display='block'}});
window.claude&&window.claude.hot&&window.claude.hot.ready?window.claude.hot.ready(start):start(window.claude&&window.claude.hot&&window.claude.hot.data||{});
