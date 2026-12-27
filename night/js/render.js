'use strict';
/* Renderer. Per frame: (1) lights into a half-size buffer, (2) buildings first with depth, then the ground only
   where nothing covers it, then reflections, sprites, glows and rain, (3) bloom on shrinking buffers, (4) tone map. */
const R={scale:1,rain:900,frame:0},LEAN=.0008;
let bLight,bSprite,bGlow,bMist,bTrack;
function initRender(){const SM={uL0:0,uL1:1,uA:2,uB:3,uDet:4,uTrk:5,uAtl:6,uAtlN:7,uTex:8,uScene:8,uBloom:9};
  for(const k in PR){gl.useProgram(PR[k].p);for(const s in SM)if(PR[k].u[s])gl.uniform1i(PR[k].u[s],SM[s])}
  const geo=buildGeometry(),gb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,gb);gl.bufferData(gl.ARRAY_BUFFER,geo,gl.STATIC_DRAW);
  R.geoVAO=mkVAO([{buf:gb,stride:13,attrs:[[0,2,0],[1,3,2],[2,2,5],[3,3,7],[4,3,10]]}]);R.geoN=geo.length/13;
  R.quadVAO=mkVAO([{buf:quadBuf,stride:2,attrs:[[0,2,0]]}]);
  const A4=[[1,4,0],[2,4,4],[3,4,8]];
  bLight=mkBatch(640,10,[[1,4,0],[2,4,4],[3,2,8]]);bSprite=mkBatch(900,16,[[1,4,0],[2,4,4],[3,4,8],[4,4,12]]);
  bGlow=mkBatch(1400,12,A4);bMist=mkBatch(400,12,A4);bTrack=mkBatch(600,6,[[1,4,0],[2,2,4]]);
  R.fadeB=mkBatch(1,6,[[1,4,0],[2,2,4]]);R.fadeB.push(WW/2,WH/2,WW/2,WH/2,0,2/255);R.fadeB.upload();
  R.trk=mkTarget(WW>>1,WH>>1,['rg8']);useTarget(R.trk);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);useTarget(null);
  for(const l of LIGHTS)l.k=1;TREES.sort((a,b)=>a.h-b.h)}
function resizeTargets(){const w=cv.width,h=cv.height,f=HDR?'rgba16f':'rgba8';freeTarget(R.hdr);freeTarget(R.L);(R.bl||[]).forEach(freeTarget);
  R.hdr=mkTarget(w,h,[f],true);R.L=mkTarget(Math.max(2,w>>1),Math.max(2,h>>1),[f,f]);R.bl=[];let bw=w,bh=h;
  for(let i=0;i<5;i++){bw=Math.max(2,bw>>1);bh=Math.max(2,bh>>1);R.bl.push(mkTarget(bw,bh,[f]))}}
function setCommon(p,view,w,h){gl.useProgram(p.p);const u=p.u,f=S.flash;if(u.uCam)gl.uniform4f(u.uCam,view.cx,view.cy,LEAN,0);if(u.uView)gl.uniform2f(u.uView,view.hx,view.hy);
  if(u.uRes)gl.uniform2f(u.uRes,w,h);if(u.uT)gl.uniform1f(u.uT,S.T%3600);if(u.uWorld)gl.uniform2f(u.uWorld,WW,WH);
  if(u.uAmb)gl.uniform3f(u.uAmb,.024+f*.5,.031+f*.55,.05+f*.7);if(u.uSky)gl.uniform3f(u.uSky,.014+f*.25,.018+f*.27,.03+f*.32)}
function gather(view){const T=S.T,cx=view.cx,cy=view.cy,hx=view.hx,hy=view.hy,vis=(x,y,m)=>Math.abs(x-cx)<hx+m&&Math.abs(y-cy)<hy+m;
  bLight.reset();bSprite.reset();bGlow.reset();bMist.reset();
  for(const l of LIGHTS)if(vis(l.x,l.y,l.r)){let k=1;if(l.flick){k=Math.sin(T*l.flick*3.1)+Math.sin(T*l.flick*7.7)>1.1?.12:1}l.k=k;bLight.push(l.x,l.y,l.r,l.h,l.col[0]*k,l.col[1]*k,l.col[2]*k,-2,0,0)}
  for(const g of GLOWS)if(vis(g.x,g.y,170)){let k=g.k;if(g.lamp!==undefined){k*=LIGHTS[g.lamp].k;bGlow.push(g.x,g.y,g.h,0,56,56,0,0,g.col[0],g.col[1],g.col[2],k*.11)}
    if(g.blink)k*=Math.sin(T*g.blink*2)>.2?1:.04;bGlow.push(g.x,g.y,g.h,g.rot||0,g.sx,g.sy,g.type,0,g.col[0],g.col[1],g.col[2],k)}
  for(const s of SIGNALS)if(vis(s.x,s.y,90)){const st=sigState(s.n,s.horiz,T),c=st===0?[.1,1,.35]:st===1?[1,.7,.1]:[1,.08,.06];
    bGlow.push(s.x,s.y,44,0,6,6,1,0,c[0],c[1],c[2],1.5);bLight.push(s.x,s.y,90,40,c[0]*.45,c[1]*.45,c[2]*.45,-2,0,0)}
  {const a=T*.45,dx=Math.cos(a),dy=Math.sin(a),lx=2560,ly=1520;if(vis(lx,ly,1000)){bLight.push(lx,ly,950,170,1.2,1.12,.95,.955,dx,dy);
    bGlow.push(lx,ly,306,0,20,20,1,0,1,.95,.8,2.2);bGlow.push(lx+dx*270,ly+dy*270,306,a,270,60,2,0,1,.95,.8,.2)}}
  const B=AT.sp.blob,cars=[];for(const c of parked)if(vis(c.x,c.y,60))cars.push(c);for(const c of traffic)if(vis(c.x,c.y,340))cars.push(c);for(const c of cops)if(vis(c.x,c.y,360))cars.push(c);if(P.car)cars.push(P.car);
  for(const b of BOATS)if(vis(b.x,b.y,80)){const sp=AT.sp.boat;bSprite.push(b.x+Math.sin(T*.7+b.x)*1.5,b.y+Math.cos(T*.6+b.y)*1.5,3,b.rot+Math.sin(T*.5+b.x)*.03,sp.hx,sp.hy,0,1,sp.u0,sp.v0,sp.u1,sp.v1,1,1,1,0)}
  for(const c of cars){const sp=AT.sp[c.type];bSprite.push(c.x+2,c.y+3,0,c.a,sp.L*.64,sp.W*.84,1,.66,B.u0,B.v0,B.u1,B.v1,0,0,0,0)}
  for(const c of cars){const sp=AT.sp[c.type],fx=Math.cos(c.a),fy=Math.sin(c.a),hl=sp.L/2,hw=sp.W/2,me=c===P.car;
    bSprite.push(c.x,c.y,7,c.a,sp.hx,sp.hy,0,1,sp.u0,sp.v0,sp.u1,sp.v1,c.col[0],c.col[1],c.col[2],0);
    if(c.kind==='parked')continue;const k=me?1.2:1;
    bLight.push(c.x+fx*(hl-2),c.y+fy*(hl-2),me?340:290,55,1.3*k,1.2*k,k,.86,fx,fy);
    bLight.push(c.x-fx*(hl+4),c.y-fy*(hl+4),c.brake?100:60,16,c.brake?1.1:.4,.03,.02,-2,0,0);
    bGlow.push(c.x+fx*(hl+85),c.y+fy*(hl+85),7,c.a,85,38,2,0,1,.93,.8,.04);
    for(const sy of[-1,1]){bGlow.push(c.x+fx*(hl-1)-fy*sy*(hw-4.6),c.y+fy*(hl-1)+fx*sy*(hw-4.6),7,0,6.5,6.5,1,0,1,.95,.8,1.5);
      bGlow.push(c.x-fx*(hl-1)-fy*sy*(hw-4.4),c.y-fy*(hl-1)+fx*sy*(hw-4.4),7,0,4.6,4.6,1,0,1,.06,.04,c.brake?2.6:.8)}
    if(c.kind==='cop'){const ph=(T*2.6+c.x*.013)%1<.5,r=ph?1:0,b=ph?0:1;bLight.push(c.x,c.y,360,42,2.2*r+.05,.1,2.4*b+.05,-2,0,0);
      bGlow.push(c.x+fy*4,c.y-fx*4,10,0,15,15,1,0,1,.05,.05,3*r+.1);bGlow.push(c.x-fy*4,c.y+fx*4,10,0,15,15,1,0,.1,.2,1,3*b+.1)}}
  const ps=AT.sp.ped,us=AT.sp.umb;
  for(const p of peds)if(vis(p.x,p.y,40))bSprite.push(p.x,p.y,2,p.a,ps.hx,ps.hy,0,1,ps.u0,ps.v0,ps.u1,ps.v1,p.col[0],p.col[1],p.col[2],0);
  if(!P.car){bSprite.push(P.x,P.y,2,P.a,ps.hx*1.15,ps.hy*1.15,0,1,ps.u0,ps.v0,ps.u1,ps.v1,.75,.1,.05,0);bLight.push(P.x,P.y,95,30,.5,.45,.38,-2,0,0);bGlow.push(P.x,P.y,3,0,20,20,0,0,1,.3,.2,.22)}
  if(P.near)bGlow.push(P.near.x,P.near.y,8,0,34,34,0,0,.6,.8,1,.16);
  for(const p of peds)if(p.umb&&vis(p.x,p.y,40))bSprite.push(p.x+Math.cos(p.a)*1.5,p.y+Math.sin(p.a)*1.5,19,p.a+p.sp,us.hx,us.hy,0,1,us.u0,us.v0,us.u1,us.v1,p.ucol[0],p.ucol[1],p.ucol[2],0);
  for(const t of TREES)if(vis(t.x,t.y,t.r+140)){const sp=t.palm?AT.sp.palm:AT.sp.tree,k=t.r/(t.palm?50:40);bSprite.push(t.x,t.y,t.h,t.rot,sp.hx*k,sp.hy*k,0,1,sp.u0,sp.v0,sp.u1,sp.v1,1,1,1,t.palm?1:.5)}
  for(const q of PARTS){const f=q.life/q.max;if(q.add)bGlow.push(q.x,q.y,q.h,0,q.size,q.size,0,0,q.col[0],q.col[1],q.col[2],q.a*f);else bMist.push(q.x,q.y,q.h,0,q.size,q.size,4,0,q.col[0],q.col[1],q.col[2],q.a*f)}}
function fsQuad(){gl.bindVertexArray(R.quadVAO);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
function render(view){const w=cv.width,h=cv.height;gather(view);bLight.upload();bSprite.upload();bGlow.upload();bMist.upload();
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  /* tyre tracks: skid rubber in red (stays), displaced water in green (fades) */
  bTrack.reset();for(let i=0;i<TRK.length&&bTrack.n<bTrack.max;i+=6)bTrack.push(TRK[i],TRK[i+1],TRK[i+2],TRK[i+3],TRK[i+4],TRK[i+5]);TRK.length=0;
  const fade=(R.frame++%8)===0;
  if(bTrack.n||fade){useTarget(R.trk);gl.useProgram(PR.track.p);gl.uniform2f(PR.track.u.uWorld,WW,WH);
    if(fade){gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT);gl.uniform1f(PR.track.u.uFlat,1);R.fadeB.draw();gl.blendEquation(gl.FUNC_ADD)}
    gl.uniform1f(PR.track.u.uFlat,0);bTrack.upload();bTrack.draw()}
  /* 1: lights */
  useTarget(R.L);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);setCommon(PR.light,view,R.L.w,R.L.h);bLight.draw();
  bindTex(0,R.L.tex[0]);bindTex(1,R.L.tex[1]);bindTex(2,BK.texA);bindTex(3,BK.texB);bindTex(4,BK.texDet);bindTex(5,R.trk.tex[0]);bindTex(6,AT.tex);bindTex(7,AT.texN);
  /* 2: scene */
  useTarget(R.hdr);gl.depthMask(true);gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);
  setCommon(PR.build,view,w,h);gl.uniform1i(PR.build.u.uMode,0);gl.bindVertexArray(R.geoVAO);gl.drawArrays(gl.TRIANGLES,0,R.geoN);
  gl.depthMask(false);setCommon(PR.ground,view,w,h);fsQuad();
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.useProgram(PR.build.p);gl.uniform1i(PR.build.u.uMode,1);gl.bindVertexArray(R.geoVAO);gl.drawArrays(gl.TRIANGLES,0,R.geoN);
  setCommon(PR.glow,view,w,h);gl.uniform1i(PR.glow.u.uMode,1);bGlow.draw();
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);setCommon(PR.sprite,view,w,h);bSprite.draw();
  gl.useProgram(PR.glow.p);gl.uniform1i(PR.glow.u.uMode,2);bMist.draw();
  gl.blendFunc(gl.ONE,gl.ONE);gl.uniform1i(PR.glow.u.uMode,0);bGlow.draw();
  setCommon(PR.rain,view,w,h);gl.uniform2f(PR.rain.u.uWind,.16,.09);gl.uniform1f(PR.rain.u.uTile,Math.max(view.hx,view.hy)*2.7);
  gl.bindVertexArray(R.quadVAO);gl.uniform1i(PR.rain.u.uMode,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,R.rain);gl.uniform1i(PR.rain.u.uMode,1);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,R.rain>>1);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  /* 3: bloom, down then back up */
  const D=PR.down,U=PR.up;gl.useProgram(D.p);let src=R.hdr;
  for(let i=0;i<R.bl.length;i++){useTarget(R.bl[i]);bindTex(8,src.tex[0]);gl.uniform2f(D.u.uTexel,1/src.w,1/src.h);gl.uniform1f(D.u.uThresh,i?0:(HDR?1.05:.8));fsQuad();src=R.bl[i]}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(U.p);gl.uniform1f(U.u.uK,.85);
  for(let i=R.bl.length-1;i>0;i--){useTarget(R.bl[i-1]);bindTex(8,R.bl[i].tex[0]);gl.uniform2f(U.u.uTexel,.5/R.bl[i].w,.5/R.bl[i].h);fsQuad()}
  gl.disable(gl.BLEND);
  /* 4: to the screen */
  useTarget(null);const F=PR.final;gl.useProgram(F.p);bindTex(8,R.hdr.tex[0]);bindTex(9,R.bl[0].tex[0]);gl.uniform1f(F.u.uExp,R.exp||1.25);gl.uniform1f(F.u.uBloomK,R.bloomK||.55);gl.uniform1f(F.u.uT,S.T%3600);fsQuad();
  gl.bindVertexArray(null)}
