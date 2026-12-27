'use strict';
/* Sprite atlas drawn by code: colour, a height map turned into normals, and a mask (shininess, paint tint). */
const AT={sp:{}};
function buildAtlas(){const S=1024,mk=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c.getContext('2d',{willReadFrequently:true})},ca=mk(),ch=mk(),cm=mk();
  ch.fillStyle='#000';ch.fillRect(0,0,S,S);cm.fillStyle='#000';cm.fillRect(0,0,S,S);let px=4,py=4,rowH=0;
  const add=(name,wu,hu,sc,draw)=>{const w=Math.ceil(wu*sc)+8,h=Math.ceil(hu*sc)+8;if(px+w>S-4){px=4;py+=rowH+6;rowH=0}
    for(const c of[ca,ch,cm]){c.save();c.beginPath();c.rect(px,py,w,h);c.clip();c.translate(px+w/2,py+h/2);c.scale(sc,sc)}
    draw(ca,ch,cm);for(const c of[ca,ch,cm])c.restore();
    AT.sp[name]={u0:px/S,v0:py/S,u1:(px+w)/S,v1:(py+h)/S,hx:w/sc/2,hy:h/sc/2};px+=w+6;rowH=Math.max(rowH,h)};
  const G=v=>'rgb('+v+','+v+','+v+')',M=(s,t)=>'rgb('+s+','+t+',0)';
  const rr2=(c,x,y,w,h,r)=>{c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)};
  const bevel=(c,path,top,low,depth)=>{c.fillStyle=G(top);path(c);c.fill();c.save();path(c);c.clip();for(let k=0;k<5;k++){c.strokeStyle=G(Math.round(top-(top-low)*(k+1)/5));c.lineWidth=depth*2*(5-k)/5;path(c);c.stroke()}c.restore()};
  function car(a,h,m,o){const L=o.L,W=o.W,x0=-L/2,y0=-W/2,x1=L/2;
    const body=c=>{c.beginPath();c.moveTo(x0+5,y0);c.lineTo(x1-10,y0);c.quadraticCurveTo(x1,y0,x1,y0+7);c.lineTo(x1,-y0-7);c.quadraticCurveTo(x1,-y0,x1-10,-y0);c.lineTo(x0+5,-y0);c.quadraticCurveTo(x0,-y0,x0,-y0-5);c.lineTo(x0,y0+5);c.quadraticCurveTo(x0,y0,x0+5,y0);c.closePath()};
    for(const sx of[-L*.3,L*.29])for(const sy of[-1,1]){const ty=sy*(W/2+.6)-1.7;a.fillStyle='#070708';a.fillRect(sx-5,ty,10,3.4);m.fillStyle=M(30,0);m.fillRect(sx-5,ty,10,3.4);h.fillStyle=G(70);h.fillRect(sx-5,ty,10,3.4)}
    if(o.police){a.fillStyle='#bdbdbd';body(a);a.fill();a.save();body(a);a.clip();a.fillStyle='#0d1426';a.fillRect(o.c1+2,y0,L,W);a.fillRect(x0,y0,o.c0-x0-2,W);a.restore();m.fillStyle=M(150,0);body(m);m.fill()}
    else{const g=a.createLinearGradient(0,y0,0,-y0);g.addColorStop(0,'#555');g.addColorStop(.2,'#8a8a8a');g.addColorStop(.5,'#9c9c9c');g.addColorStop(.8,'#8a8a8a');g.addColorStop(1,'#555');a.fillStyle=g;body(a);a.fill();m.fillStyle=M(150,255);body(m);m.fill()}
    bevel(h,body,150,60,3.6);
    if(o.stripe){for(const sy of[-2.6,1]){a.fillStyle='#d6d6d6';a.fillRect(x0,sy,L,1.6);m.fillStyle=M(150,0);m.fillRect(x0,sy,L,1.6)}}
    a.strokeStyle='rgba(0,0,0,.28)';a.lineWidth=.5;a.beginPath();a.moveTo(o.c1+1,y0+3);a.lineTo(x1-3,y0+4);a.moveTo(o.c1+1,-y0-3);a.lineTo(x1-3,-y0-4);a.moveTo(o.c0-1.5,y0+2);a.lineTo(o.c0-1.5,-y0-2);a.stroke();
    if(o.bed){a.fillStyle='#161618';rr2(a,x0+2,y0+2.5,o.c0-x0-3,W-5,1.5);a.fill();m.fillStyle=M(40,0);rr2(m,x0+2,y0+2.5,o.c0-x0-3,W-5,1.5);m.fill();h.fillStyle=G(85);rr2(h,x0+2,y0+2.5,o.c0-x0-3,W-5,1.5);h.fill()}
    const cab=c=>rr2(c,o.c0,y0+2,o.c1-o.c0,W-4,4);a.fillStyle='#090e14';cab(a);a.fill();const sg=a.createLinearGradient(o.c0,y0,o.c1,-y0);sg.addColorStop(.3,'rgba(120,150,180,0)');sg.addColorStop(.5,'rgba(120,150,180,.22)');sg.addColorStop(.62,'rgba(120,150,180,0)');a.fillStyle=sg;cab(a);a.fill();
    m.fillStyle=M(255,0);cab(m);m.fill();bevel(h,cab,205,150,2.4);
    const rf=c=>rr2(c,o.c0+(o.bed?2:5.5),y0+3.6,o.c1-o.c0-(o.bed?7:12.5),W-7.2,2.5);a.fillStyle=o.police?'#c4c4c4':'#a6a6a6';rf(a);a.fill();m.fillStyle=M(170,o.police?0:255);rf(m);m.fill();h.fillStyle=G(225);rf(h);h.fill();
    for(const sy of[-1,1]){a.fillStyle='#d8d0aa';rr2(a,x1-3.4,sy*(W/2-4.6)-2.4,3,4.8,1);a.fill();m.fillStyle=M(235,0);m.fillRect(x1-3.4,sy*(W/2-4.6)-2.4,3,4.8);
      a.fillStyle='#5e0a0b';rr2(a,x0+.4,sy*(W/2-4.4)-2.4,2.4,4.8,1);a.fill();m.fillStyle=M(200,0);m.fillRect(x0+.4,sy*(W/2-4.4)-2.4,2.4,4.8);
      a.fillStyle='#777';a.fillRect(o.c1-3,sy*(W/2+1)-1,2.4,2);m.fillStyle=M(120,o.police?0:255);m.fillRect(o.c1-3,sy*(W/2+1)-1,2.4,2);h.fillStyle=G(120);h.fillRect(o.c1-3,sy*(W/2+1)-1,2.4,2)}
    if(o.police){a.fillStyle='#1a1a1c';a.fillRect(-2.5,y0+3,4.4,W-6);a.fillStyle='#6a0d10';a.fillRect(-2,y0+3.6,3.4,W/2-4.4);a.fillStyle='#0d1f6a';a.fillRect(-2,.8,3.4,W/2-4.4);m.fillStyle=M(255,0);m.fillRect(-2.5,y0+3,4.4,W-6);h.fillStyle=G(250);h.fillRect(-2.5,y0+3,4.4,W-6)}
    a.strokeStyle='rgba(0,0,0,.55)';a.lineWidth=.7;body(a);a.stroke()}
  [['car_sedan',{L:46,W:20,c0:-15,c1:9}],['car_suv',{L:48,W:22,c0:-20,c1:10}],['car_pickup',{L:50,W:21,c0:-2,c1:13,bed:1}],['car_sport',{L:45,W:20,c0:-13,c1:6,stripe:1}],['car_police',{L:46,W:20,c0:-15,c1:9,police:1}]]
    .forEach(([n,o])=>{add(n,o.L+4,o.W+6,3,(a,h,m)=>car(a,h,m,o));AT.sp[n].L=o.L;AT.sp[n].W=o.W});
  add('ped',14,14,5,(a,h,m)=>{const el=(c,x,y,rx,ry)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill()};
    a.fillStyle='#8c8c8c';el(a,0,0,3.1,5.2);el(a,1.4,4.6,1.7,1.4);el(a,1.4,-4.6,1.7,1.4);m.fillStyle=M(70,255);el(m,0,0,3.1,5.2);el(m,1.4,4.6,1.7,1.4);el(m,1.4,-4.6,1.7,1.4);
    const g=h.createRadialGradient(0,0,0,0,0,5.4);g.addColorStop(0,G(150));g.addColorStop(1,G(50));h.fillStyle=g;el(h,0,0,3.1,5.2);
    a.fillStyle='#241b14';el(a,.7,0,2.6,2.6);m.fillStyle=M(40,0);el(m,.7,0,2.6,2.6);const g2=h.createRadialGradient(.7,0,0,.7,0,2.7);g2.addColorStop(0,G(230));g2.addColorStop(1,G(140));h.fillStyle=g2;el(h,.7,0,2.6,2.6)});
  add('umb',27,27,4,(a,h,m)=>{for(let k=0;k<8;k++){a.fillStyle=k%2?'#8f8f8f':'#757575';a.beginPath();a.moveTo(0,0);a.arc(0,0,12.6,k*.7854,(k+1)*.7854+.02);a.fill()}
    a.strokeStyle='rgba(0,0,0,.5)';a.lineWidth=.35;for(let k=0;k<8;k++){a.beginPath();a.moveTo(0,0);a.lineTo(Math.cos(k*.7854)*12.6,Math.sin(k*.7854)*12.6);a.stroke()}a.fillStyle='#222';a.beginPath();a.arc(0,0,.9,0,7);a.fill();
    m.fillStyle=M(150,255);m.beginPath();m.arc(0,0,12.6,0,7);m.fill();const g=h.createRadialGradient(0,0,0,0,0,12.8);g.addColorStop(0,G(255));g.addColorStop(.7,G(170));g.addColorStop(1,G(40));h.fillStyle=g;h.beginPath();h.arc(0,0,12.6,0,7);h.fill();
    h.strokeStyle='rgba(255,255,255,.3)';h.lineWidth=.8;for(let k=0;k<8;k++){h.beginPath();h.moveTo(0,0);h.lineTo(Math.cos(k*.7854)*12.6,Math.sin(k*.7854)*12.6);h.stroke()}});
  add('blob',32,32,2,a=>{const g=a.createRadialGradient(0,0,0,0,0,15.5);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.5,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');a.fillStyle=g;a.fillRect(-16,-16,32,32)});
  add('palm',104,104,2.2,(a,h,m)=>{const n=11;for(let pass=0;pass<2;pass++)for(let k=0;k<n;k++){const ang=k/n*6.2832+(pass?.28:0)+brnd()*.2,Lf=(pass?34:48)+brnd()*5,wd=pass?6.5:8;
      const leaf=c=>{c.beginPath();c.moveTo(3,0);c.quadraticCurveTo(Lf*.45,-wd,Lf,0);c.quadraticCurveTo(Lf*.45,wd,3,0);c.closePath()};
      for(const c of[a,h,m]){c.save();c.rotate(ang)}
      const g=a.createLinearGradient(0,0,Lf,0);g.addColorStop(0,pass?'#2d5a2b':'#1c3a1c');g.addColorStop(1,pass?'#3a6c30':'#274c24');a.fillStyle=g;leaf(a);a.fill();
      a.strokeStyle='rgba(6,14,6,.55)';a.lineWidth=.5;for(let x=6;x<Lf-3;x+=3.2){const w=wd*.5*Math.sin(x/Lf*3.14);a.beginPath();a.moveTo(x,-w);a.lineTo(x+1.6,0);a.lineTo(x,w);a.stroke()}
      a.strokeStyle='#557f40';a.lineWidth=.7;a.beginPath();a.moveTo(3,0);a.lineTo(Lf,0);a.stroke();
      const gh=h.createLinearGradient(0,0,Lf,0);gh.addColorStop(0,G(pass?240:200));gh.addColorStop(1,G(pass?110:60));h.fillStyle=gh;leaf(h);h.fill();h.strokeStyle='rgba(255,255,255,.35)';h.lineWidth=1;h.beginPath();h.moveTo(3,0);h.lineTo(Lf,0);h.stroke();
      m.fillStyle=M(110,0);leaf(m);m.fill();for(const c of[a,h,m])c.restore()}
    a.fillStyle='#2a2414';a.beginPath();a.arc(0,0,4.5,0,7);a.fill();h.fillStyle=G(255);h.beginPath();h.arc(0,0,4.5,0,7);h.fill()});
  add('tree',88,88,2.4,(a,h,m)=>{for(let k=0;k<13;k++){const an=k/12*6.2832,rd=k<12?21:0,r=k<12?13:24;for(const[c,f]of[[a,'#0c1c0f'],[h,G(70)],[m,M(25,0)]]){c.fillStyle=f;c.beginPath();c.arc(Math.cos(an)*rd,Math.sin(an)*rd,r,0,7);c.fill()}}
    for(let k=0;k<130;k++){const r0=Math.pow(k/130,.5)*33,an=brnd()*6.2832,x=Math.cos(an)*(33-r0)*1,y=Math.sin(an)*(33-r0),r=br(4,8.5);
      const ga=a.createRadialGradient(x-r*.2,y-r*.2,0,x,y,r);const cc=[['#1f4022','#0d1f10'],['#28502a','#122814'],['#18351c','#0a180c'],['#2e5a2c','#132a14']][brnd()*4|0];ga.addColorStop(0,cc[0]);ga.addColorStop(1,cc[1]);a.fillStyle=ga;a.beginPath();a.arc(x,y,r,0,7);a.fill();
      const g=h.createRadialGradient(x,y,0,x,y,r);const top=110+(r0/33*130|0);g.addColorStop(0,G(top));g.addColorStop(1,G(Math.max(20,top-45)));h.fillStyle=g;h.beginPath();h.arc(x,y,r,0,7);h.fill();m.fillStyle=M(25,0);m.beginPath();m.arc(x,y,r,0,7);m.fill()}});
  add('boat',92,32,2.5,(a,h,m)=>{const hull=c=>{c.beginPath();c.moveTo(-42,-11);c.lineTo(14,-12);c.quadraticCurveTo(38,-9,44,0);c.quadraticCurveTo(38,9,14,12);c.lineTo(-42,11);c.closePath()};
    a.fillStyle='#b4afa2';hull(a);a.fill();a.strokeStyle='#27425e';a.lineWidth=1.6;hull(a);a.stroke();a.fillStyle='#5f4b37';rr2(a,-38,-7.5,50,15,3);a.fill();a.fillStyle='#cfcabd';rr2(a,-8,-6,22,12,2);a.fill();a.fillStyle='#0b1118';rr2(a,8,-5,4.5,10,1);a.fill();
    m.fillStyle=M(120,0);hull(m);m.fill();bevel(h,hull,120,40,3);h.fillStyle=G(215);rr2(h,-8,-6,22,12,2);h.fill()});
  const H=ch.getImageData(0,0,S,S).data,Mk=cm.getImageData(0,0,S,S).data,N=new Uint8Array(S*S*4);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4,xl=x>0?i-4:i,xr=x<S-1?i+4:i,yu=y>0?i-S*4:i,yd=y<S-1?i+S*4:i;
    N[i]=cl(128-(H[xr]-H[xl])*1.1,0,255);N[i+1]=cl(128-(H[yd]-H[yu])*1.1,0,255);N[i+2]=Mk[i];N[i+3]=Mk[i+1]}
  AT.tex=mkTex(S,S,{fmt:'srgb8',src:ca.canvas,premult:true,mip:true});AT.texN=mkTex(S,S,{data:N,mip:true})}
