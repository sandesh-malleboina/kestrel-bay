'use strict';
/* GLSL. World units: 1 unit = 10 cm, x right, y down. uCam.xy = camera centre, uCam.z = lean factor.
   A point at height h is drawn at p + (p - cam) * h * K, which fakes a perspective camera overhead. */
const SH_HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform vec4 uCam;uniform vec2 uView;uniform vec2 uRes;uniform float uT;
#define HMAX 620.0
vec2 toClip(vec2 w){vec2 s=(w-uCam.xy)/uView;return vec2(s.x,-s.y);}
vec2 lean(vec2 p,float h){return p+(p-uCam.xy)*h*uCam.z;}
float zOf(float h){return .98-h/HMAX*1.9;}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
/* light buffer lookup: summed colour, and the average horizontal direction towards the lights */
const SH_LIGHT=`
uniform sampler2D uL0,uL1;
void getLight(vec2 uv,out vec3 Lc,out vec2 D){Lc=texture(uL0,uv).rgb;vec4 e=texture(uL1,uv);D=e.b>1e-4?clamp((e.rg/e.b-.5)*2.,-1.,1.):vec2(0.);}
`;
/* wet ground: rain rings, sea waves, and how mirror-like the ground is at a world point */
const SH_SURF=`
uniform sampler2D uB,uDet;uniform vec2 uWorld;
vec2 ripple(vec2 p){vec2 acc=vec2(0.);for(int i=0;i<2;i++){float fi=float(i);vec2 g=p/(i==0?11.:6.5)+fi*7.3;vec2 c=floor(g),f=fract(g)-.5;
  float h=hash(c+fi*13.1);float ph=fract(uT*(.8+h*.7)+h*10.);vec2 o=(vec2(hash(c+3.1),hash(c+7.7))-.5)*.5;vec2 dv=f-o;float r=length(dv)+1e-4;
  float x=r-ph*.42;acc+=dv/r*sin(x*60.)*smoothstep(.045,0.,abs(x))*(1.-ph)*(1.-ph);}return acc*.6;}
vec2 seaN(vec2 W){vec2 a=texture(uDet,W/140.+uT*vec2(.011,.006)).rg-.5;vec2 b=texture(uDet,W.yx/63.-uT*vec2(.017,.012)).rg-.5;vec2 c=texture(uDet,W/23.+uT*vec2(.03,-.02)).rg-.5;return a*1.1+b*.8+c*.4;}
vec3 surfAt(vec2 W){vec4 Bd=texture(uB,W/uWorld);vec4 d2=texture(uDet,W.yx/193.+.37);float pud=smoothstep(.56,.74,Bd.g+(d2.a-.5)*.3);float sea=smoothstep(.46,.54,Bd.a);
  float gloss=max(mix(.1+Bd.g*.42,1.,pud),sea);vec2 n=(texture(uDet,W/47.).rg-.5)*.5*(1.-pud*.85)+ripple(W)*max(pud,sea)*.7+seaN(W)*sea;return vec3(n,gloss);}
`;
const SRC={};
/* ---- lights into the half-resolution light buffer ---- */
SRC.light=[`in vec2 aQ;in vec4 iPR;in vec4 iCol;in vec2 iDir;out vec2 vW;flat out vec4 vPR;flat out vec4 vCol;flat out vec2 vDir;
void main(){bool cone=iCol.w>-.99;vec2 ctr=iPR.xy+(cone?iDir*iPR.z*.5:vec2(0.));float hs=cone?iPR.z*.56:iPR.z;vec2 w=ctr+aQ*hs;vW=w;vPR=iPR;vCol=iCol;vDir=iDir;gl_Position=vec4(toClip(w),0.,1.);}`,
`in vec2 vW;flat in vec4 vPR;flat in vec4 vCol;flat in vec2 vDir;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec2 d=vPR.xy-vW;float dist=length(d)+1e-3;float a=clamp(1.-dist/vPR.z,0.,1.);a=a*a/(1.+dist*dist/(vPR.w*vPR.w*2.2));
  if(vCol.w>-.99){float c=dot(-d/dist,vDir);float cf=smoothstep(vCol.w,vCol.w+.1,c);a*=max(cf,smoothstep(34.,0.,dist)*.5);}
  o0=vec4(vCol.rgb*a,1.);vec2 Dd=d/dist*(dist/sqrt(dist*dist+vPR.w*vPR.w));float w=a*dot(vCol.rgb,vec3(.3,.5,.2))*.25;o1=vec4((Dd*.5+.5)*w,w,1.);}`,
['aQ','iPR','iCol','iDir']];
/* ---- ground: one full-screen pass over the baked town ---- */
SRC.ground=[`in vec2 aQ;void main(){gl_Position=vec4(aQ,.98,1.);}`,
SH_LIGHT+SH_SURF+`uniform sampler2D uA,uTrk;uniform vec3 uAmb,uSky;out vec4 o;
void main(){vec2 suv=gl_FragCoord.xy/uRes;vec2 W=uCam.xy+(suv*2.-1.)*uView*vec2(1.,-1.);vec2 uv=W/uWorld;
  vec4 A=texture(uA,uv),Bd=texture(uB,uv);vec2 px=1./vec2(textureSize(uB,0));
  float hx=texture(uB,uv+vec2(px.x,0.)).r-Bd.r,hy=texture(uB,uv+vec2(0.,px.y)).r-Bd.r;
  vec4 d1=texture(uDet,W/47.),d2=texture(uDet,W.yx/193.+.37);
  vec2 n=-vec2(hx,hy)*7.+(d1.rg-.5)*.6+(d2.rg-.5)*.3;
  vec3 alb=A.rgb*(.75+.5*d1.b)*(.86+.28*d2.b);
  float wear=.45+.55*smoothstep(.25,.6,d2.a*.6+d1.a*.5);
  float fw=fwidth(A.a)*.75+.02;float pw=smoothstep(.5-fw,.5+fw,A.a)*wear;alb=mix(alb,vec3(.42,.42,.40)*(.8+.3*d1.b),pw);
  float fy=fwidth(Bd.b)*.75+.02;float py=smoothstep(.5-fy,.5+fy,Bd.b)*wear;alb=mix(alb,vec3(.45,.30,.03)*(.8+.3*d1.b),py);
  vec2 tk=texture(uTrk,uv).rg;float wet=Bd.g;float pud=smoothstep(.56,.74,wet+(d2.a-.5)*.3)*(1.-tk.g*.85);
  float gloss=mix(.1+wet*.42,1.,pud)*(1.-tk.g*.8);alb*=(1.-tk.g*.3)*mix(1.,.5,wet)*(1.-.4*pud)*(1.-tk.r*.85);
  n=n*(1.-pud*.85)+ripple(W)*pud*.7;
  float sea=smoothstep(.46,.54,Bd.a);
  if(sea>0.){float dep=clamp((Bd.a-.5)*2.,0.,1.);vec3 sc=mix(vec3(.02,.06,.065),vec3(.004,.012,.022),smoothstep(0.,.7,dep));
    vec2 sn=seaN(W)*(.5+dep)+ripple(W)*.5;float wv=sin(dep*24.-uT*1.3+(d2.b-.5)*6.)*.5+.5;
    float foam=clamp(smoothstep(.72,1.,wv)*smoothstep(.55,0.,dep)*(.5+.5*d1.a)+smoothstep(.12,0.,dep)*.85,0.,1.);
    sc=mix(sc,vec3(.34,.4,.42),foam*.8);alb=mix(alb,sc,sea);n=mix(n,sn,sea);gloss=mix(gloss,1.-foam*.7,sea);}
  vec3 N=normalize(vec3(n,1.));vec3 Lc;vec2 D;getLight(suv,Lc,D);
  float diff=max(0.,1.+dot(N.xy,D)*2.4);vec3 col=alb*(uAmb+Lc*diff);
  vec3 Hh=normalize(vec3(D*1.5,1.));float sp=pow(max(dot(N,Hh),0.),mix(14.,120.,gloss));
  col+=Lc*sp*gloss*(.2+1.3*length(D))+uSky*gloss*.55+Lc*pow(max(dot(N,Hh),0.),22.)*sea*1.1;
  o=vec4(col,1.);}`,['aQ']];
/* ---- buildings: walls with procedural windows, roofs, small props; mode 1 draws their mirror image in wet ground ---- */
SRC.build=[`in vec2 aPos;in vec3 aHUV;in vec2 aN;in vec3 aM;in vec3 aCol;uniform int uMode;
out vec2 vUV;out vec2 vNrm;out vec3 vM;out vec3 vCol;out vec2 vLuv;out vec2 vW;out float vH;
void main(){float h=aHUV.x;vH=h;bool wall=aM.x<.5||(aM.x>1.5&&aM.x<2.5);float facing=dot(aN,uCam.xy-aPos);
  vUV=aHUV.yz;vNrm=aN;vM=aM;vCol=aCol;vec2 gp=aPos+(wall?aN*14.:vec2(0.));vLuv=toClip(gp)*.5+.5;vW=aPos;
  if(uMode==1){if(!wall||facing<=0.||aM.x>1.5){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec2 q=aPos-(aPos-uCam.xy)*h*uCam.z*2.4;vW=q;gl_Position=vec4(toClip(q),zOf(0.)-.001,1.);return;}
  if(wall&&facing<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  gl_Position=vec4(toClip(lean(aPos,h)),zOf(h),1.);}`,
SH_LIGHT+SH_SURF+`in vec2 vUV;in vec2 vNrm;in vec3 vM;in vec3 vCol;in vec2 vLuv;in vec2 vW;in float vH;uniform int uMode;uniform vec3 uAmb,uSky;out vec4 o;
const vec3 NEON[6]=vec3[6](vec3(1.,.12,.4),vec3(.08,.8,1.),vec3(1.,.5,.08),vec3(.55,.28,1.),vec3(.15,1.,.45),vec3(1.,.85,.25));
float gB=0.;
vec3 wallShade(vec2 uv,float seed,float style,vec3 tint,out vec3 em,out float spec){
  em=vec3(0.);spec=.12;vec4 dt=texture(uDet,uv/61.);vec3 alb=tint*(.8+.4*dt.b);
  alb*=.72+.28*smoothstep(.2,.8,hash(vec2(floor(uv.x/3.),seed))*.5+.5*dt.a);
  if(style>3.5){if(style<4.5){alb*=.75+.25*step(.5,fract(uv.x/5.));}else{alb=mix(vec3(.6),vec3(.5,.04,.03),step(.5,fract(uv.y/70.)))*(.8+.3*dt.b);}return alb;}
  bool office=style>1.5&&style<2.5;float fh=office?34.:30.;float ww=style<.5?24.:style<1.5?26.:office?12.:44.;
  float fl=floor(uv.y/fh);vec2 f=vec2(fract(uv.x/ww),fract(uv.y/fh));vec2 cell=vec2(floor(uv.x/ww),fl);
  if(style>.5&&style<1.5&&fl<1.){float sx=fract(uv.x/64.);float r=hash(vec2(floor(uv.x/64.),seed));
    float g=smoothstep(.06,.1,f.y)*smoothstep(.78,.72,f.y)*smoothstep(.03,.06,sx)*smoothstep(.97,.94,sx);
    vec3 sc=mix(vec3(1.,.8,.5),vec3(.65,.88,1.),step(.5,r));em=sc*g*(r>.15?1.5:.04);alb=mix(alb,vec3(.02),g);spec=mix(spec,.9,g);
    float sign=smoothstep(.81,.84,f.y)*smoothstep(.99,.96,f.y)*step(.12,sx)*step(sx,.88);
    vec3 nc=NEON[int(mod(floor(r*6.)+floor(seed*5.),6.))];float flick=.8+.2*step(.07,fract(uT*(.7+r)+r*9.));em+=nc*sign*2.4*flick;return alb;}
  float wx0=office?.07:.2;float ee=.04+gB*.26;float win=smoothstep(wx0-gB*.1,wx0+ee,f.x)*smoothstep(1.-wx0+gB*.1,1.-wx0-ee,f.x)*smoothstep(.25-gB*.15,.25+ee,f.y)*smoothstep(.8+gB*.15,.8-ee,f.y);
  if(style>2.5)win*=step(.8,hash(cell+seed+3.));
  float lc=office?floor(uv.x/36.):cell.x;float r=hash(vec2(lc,fl)+seed*17.);float lit=step(office?.6:.72,r);
  vec3 wc=office?mix(vec3(.7,.86,1.),vec3(1.,.93,.78),step(.6,fract(r*7.))):mix(vec3(1.,.66,.3),vec3(1.,.86,.62),fract(r*13.));
  if(fract(r*31.)>.93)wc=vec3(.4,.6,1.)*(.7+.3*sin(uT*9.+r*40.));
  em=wc*win*lit*1.15*(.55+.45*fract(r*5.));alb=mix(alb,vec3(.012,.018,.03),win);spec=mix(spec,.9,win);return alb;}
void main(){float type=vM.x,seed=vM.y,style=vM.z;vec3 em;float sp;
  if(uMode==1){gB=1.;vec3 s=surfAt(vW);wallShade(vUV+s.xy*vec2(14.,22.),seed,style,vCol,em,sp);
    float fade=exp(-vUV.y/130.)*smoothstep(330.,160.,vUV.y);o=vec4(em*s.z*fade*.6,0.);return;}
  vec3 Lc;vec2 D;getLight(vLuv,Lc,D);vec3 col;
  if(type<.5){vec3 alb=wallShade(vUV,seed,style,vCol,em,sp);float ndl=.22+.95*max(dot(vNrm,D),0.);
    col=alb*(uAmb*1.3+Lc*ndl*exp(-vUV.y/85.))+em+uSky*sp*.3;}
  else if(type<1.5){vec2 sz=vNrm;float d=min(min(vUV.x,sz.x-vUV.x),min(vUV.y,sz.y-vUV.y));
    vec4 dt=texture(uDet,vW/43.+seed),d2=texture(uDet,vW.yx/157.+seed);float par=smoothstep(6.5,5.5,d);
    vec3 alb=vCol*.5*(.7+.6*dt.b);alb=mix(alb,vCol*.85*(.8+.3*dt.b),par);alb*=.55+.45*smoothstep(5.,18.,d)+par*.45;
    float pud=smoothstep(.6,.72,d2.a)*(1.-par);
    vec2 cs=vUV/38.;vec2 ci=floor(cs),cf=fract(cs)-.5;float rh=hash(ci+seed*31.);float inside=step(22.,d);vec3 emr=vec3(0.);
    float seam=smoothstep(.47,.5,max(abs(cf.x),abs(cf.y)));alb*=1.-seam*.3*inside;
    if(rh>.9){float sk=smoothstep(.34,.3,abs(cf.x))*smoothstep(.2,.16,abs(cf.y))*inside;alb=mix(alb,vec3(.02),sk);emr=vec3(1.,.8,.5)*sk*(.08+.22*fract(rh*17.))*(.55+.45*step(.12,abs(fract(cf.x*5.)-.5)));}
    else if(rh>.78){float vr=length(cf);float vent=smoothstep(.22,.19,vr)*inside;alb=mix(alb,vCol*(vr<.13?.12:.75),vent);}
    col=alb*(uAmb*2.1+Lc*.6*exp(-vH/90.))*(1.-pud*.4)+uSky*pud*.8+emr;}
  else if(type<2.5){vec3 alb=vCol*(.7+.4*texture(uDet,vUV/37.).b);col=alb*(uAmb*1.5+Lc*.5*exp(-vUV.y/85.));}
  else{float rib=.78+.22*step(.5,fract((vNrm.x>vNrm.y?vUV.x:vUV.y)/4.5));col=vCol*rib*(.75+.35*texture(uDet,vW/29.).b)*(uAmb*2.1+Lc*.8*exp(-vH/120.))+uSky*.12;}
  o=vec4(col,1.);}`,['aPos','aHUV','aN','aM','aCol']];
/* ---- lit sprites from the atlas: cars, people, umbrellas, tree canopies, boats ---- */
SRC.sprite=[`in vec2 aQ;in vec4 iPH;in vec4 iSz;in vec4 iUV;in vec4 iTint;out vec2 vUV;out vec2 vRot;out vec2 vLuv;out vec3 vTint;out vec2 vFl;
void main(){float rot=iPH.w+iTint.w*sin(uT*1.3+iPH.x*.05+iPH.y*.07)*.07;float c=cos(rot),s=sin(rot);vec2 l=aQ*iSz.xy;vec2 w=iPH.xy+vec2(l.x*c-l.y*s,l.x*s+l.y*c);
  vec2 p=lean(iPH.xy,iPH.z)+(w-iPH.xy)*(1.+iPH.z*uCam.z);gl_Position=vec4(toClip(p),zOf(iPH.z)-.0005,1.);
  vUV=mix(iUV.xy,iUV.zw,aQ*.5+.5);vRot=vec2(c,s);vLuv=toClip(w)*.5+.5;vTint=iTint.rgb;vFl=iSz.zw;}`,
SH_LIGHT+`in vec2 vUV;in vec2 vRot;in vec2 vLuv;in vec3 vTint;in vec2 vFl;uniform sampler2D uAtl,uAtlN;uniform vec3 uAmb,uSky;out vec4 o;
void main(){vec4 A=texture(uAtl,vUV);if(A.a<.004)discard;if(vFl.x>.5){o=vec4(vTint*A.a*vFl.y,A.a*vFl.y);return;}
  vec4 Nn=texture(uAtlN,vUV);vec3 alb=mix(A.rgb,A.rgb*vTint*2.,Nn.a);
  vec2 n=(Nn.rg-.5)*2.;n=vec2(n.x*vRot.x-n.y*vRot.y,n.x*vRot.y+n.y*vRot.x);vec3 N=normalize(vec3(n*1.7,1.));
  vec3 Lc;vec2 D;getLight(vLuv,Lc,D);float diff=max(0.,1.+dot(N.xy,D)*1.7);vec3 col=alb*(uAmb*1.25+Lc*diff*.8);
  vec3 Hh=normalize(vec3(D*1.5,1.));float sp=pow(max(dot(N,Hh),0.),36.);
  col+=(Lc*sp*1.2*(.3+length(D))+uSky*(1.-N.z)*1.6)*Nn.b*A.a;o=vec4(col*vFl.y,A.a*vFl.y);}`,['aQ','iPH','iSz','iUV','iTint']];
/* ---- glows: lamp heads, headlights, beams, mist; mode 1 draws their stretched mirror image in wet ground ---- */
SRC.glow=[`in vec2 aQ;in vec4 iPH;in vec4 iSz;in vec4 iCol;uniform int uMode;out vec2 vQ;out vec4 vCol;out vec2 vW;out float vType;out vec2 vLuv;
void main(){vQ=aQ;vCol=iCol;vType=iSz.z;float c=cos(iPH.w),s=sin(iPH.w);vec2 c0=iPH.xy;
  if(uMode==1){if(iSz.z>1.5||iPH.z<1.){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec2 rd=c0-uCam.xy;float rl=length(rd)+1e-3;rd/=rl;float ll=rl*iPH.z*uCam.z;vec2 cr=c0-rd*ll*.9;
    vec2 w=cr+rd*aQ.y*(iSz.y*2.4+ll*1.4+8.)+vec2(-rd.y,rd.x)*aQ.x*iSz.x*.85;vW=w;vLuv=toClip(w)*.5+.5;gl_Position=vec4(toClip(w),zOf(0.)-.001,1.);return;}
  vec2 l=aQ*iSz.xy;vec2 w=c0+vec2(l.x*c-l.y*s,l.x*s+l.y*c);vec2 p=lean(c0,iPH.z)+(w-c0)*(1.+iPH.z*uCam.z);
  vW=w;vLuv=toClip(p)*.5+.5;gl_Position=vec4(toClip(p),zOf(iPH.z)-.002,1.);}`,
SH_LIGHT+SH_SURF+`in vec2 vQ;in vec4 vCol;in vec2 vW;in float vType;in vec2 vLuv;uniform int uMode;uniform vec3 uAmb;out vec4 o;
void main(){vec2 q=vQ;float gk=1.;
  if(uMode==1){vec3 s=surfAt(vW);q+=s.xy*.6;gk=s.z*.75;}
  float r=length(q),a;
  if(vType<.5)a=pow(max(1.-r,0.),2.5);
  else if(vType<1.5)a=pow(max(1.-r,0.),3.)*.55+smoothstep(.2,0.,r)*1.9;
  else if(vType<2.5){float x=q.x*.5+.5;float wd=mix(.05,1.,x);a=smoothstep(1.,0.,abs(q.y)/wd)*pow(1.-x,1.5)*smoothstep(0.,.04,x);}
  else if(vType<3.5)a=smoothstep(1.,.25,abs(q.x))*smoothstep(1.,.55,abs(q.y));
  else if(vType<4.5){a=pow(max(1.-r,0.),1.6);vec3 Lc;vec2 D;getLight(vLuv,Lc,D);a*=vCol.a;o=vec4((uAmb*2.+Lc*.9)*vCol.rgb*a,a);return;}
  else{float core=smoothstep(.2,.1,abs(q.y))*smoothstep(.93,.88,abs(q.x));a=core*1.6+pow(max(1.-length(q*vec2(.95,1.)),0.),2.)*.5;}
  o=vec4(vCol.rgb*a*vCol.a*gk,0.);}`,['aQ','iPH','iSz','iCol']];
/* ---- rain: every drop is computed in the vertex shader from its instance number; no CPU work ---- */
SRC.rain=[`in vec2 aQ;uniform sampler2D uL0;uniform vec2 uWind;uniform float uTile;uniform int uMode;out vec3 vCol;out float vE;
void main(){float id=float(gl_InstanceID);vec2 r=vec2(hash(vec2(id,1.7)),hash(vec2(id,9.2)));vec2 gp=r*uTile;gp+=uTile*floor((uCam.xy-gp)/uTile+.5);
  float spd=1.1+hash(vec2(id,4.4))*.5;float ph=fract(uT*spd+hash(vec2(id,2.3)));float h=(1.-ph)*300.;
  vec3 L=textureLod(uL0,toClip(gp)*.5+.5,0.).rgb;vE=aQ.y;
  if(uMode==0){float t=aQ.x*.5+.5;float hh=h+t*30.;vec2 p0=toClip(lean(gp+uWind*h,h)),p1=toClip(lean(gp+uWind*(h+30.),h+30.));
    vec2 dv=(p1-p0)*uRes;float dl=length(dv);vec2 dir=dl>1e-4?dv/dl:vec2(0.,1.);vec2 nr=vec2(-dir.y,dir.x)/uRes*1.5;
    gl_Position=vec4(mix(p0,p1,t)+nr*aQ.y,zOf(hh),1.);vCol=(vec3(.05,.06,.085)+L*.5)*smoothstep(0.,.08,ph)*.6;}
  else{float k=clamp((ph-.9)/.1,0.,1.);float sz=2.+k*7.;gl_Position=vec4(toClip(gp+aQ*sz),zOf(0.)-.001,1.);vCol=(vec3(.03,.035,.05)+L*.45)*(ph>.9?1.-k:0.);vE=length(aQ);}}`,
`in vec3 vCol;in float vE;uniform int uMode;out vec4 o;void main(){float a=uMode==0?1.-abs(vE):smoothstep(1.,.75,vE)*smoothstep(.45,.7,vE);o=vec4(vCol*a,0.);}`,['aQ']];
/* ---- tyre tracks painted into a world-sized texture ---- */
SRC.track=[`in vec2 aQ;in vec4 iPS;in vec2 iC;uniform vec2 uWorld;out vec2 vQ;out vec2 vC;
void main(){vQ=aQ;vC=iC;vec2 w=iPS.xy+aQ*iPS.zw;gl_Position=vec4(w/uWorld*2.-1.,0.,1.);}`,
`in vec2 vQ;in vec2 vC;uniform float uFlat;out vec4 o;void main(){float a=max(uFlat,smoothstep(1.,.3,length(vQ)));o=vec4(vC*a,0.,1.);}`,['aQ','iPS','iC']];
/* ---- bloom and the final image ---- */
const SH_FS=`in vec2 aQ;out vec2 vUV;void main(){vUV=aQ*.5+.5;gl_Position=vec4(aQ,0.,1.);}`;
SRC.down=[SH_FS,`in vec2 vUV;uniform sampler2D uTex;uniform vec2 uTexel;uniform float uThresh;out vec4 o;
void main(){vec3 c=(texture(uTex,vUV+uTexel*vec2(-1.,-1.)).rgb+texture(uTex,vUV+uTexel*vec2(1.,-1.)).rgb+texture(uTex,vUV+uTexel*vec2(-1.,1.)).rgb+texture(uTex,vUV+uTexel*vec2(1.,1.)).rgb)*.25;
  if(uThresh>0.){float b=max(c.r,max(c.g,c.b));c*=smoothstep(uThresh,uThresh*2.5,b);c=min(c,vec3(12.));}o=vec4(c,1.);}`,['aQ']];
SRC.up=[SH_FS,`in vec2 vUV;uniform sampler2D uTex;uniform vec2 uTexel;uniform float uK;out vec4 o;
void main(){vec3 c=(texture(uTex,vUV+uTexel*vec2(-1.,-1.)).rgb+texture(uTex,vUV+uTexel*vec2(1.,-1.)).rgb+texture(uTex,vUV+uTexel*vec2(-1.,1.)).rgb+texture(uTex,vUV+uTexel*vec2(1.,1.)).rgb)*.25;o=vec4(c*uK,1.);}`,['aQ']];
SRC.final=[SH_FS,`in vec2 vUV;uniform sampler2D uScene,uBloom;uniform float uExp,uBloomK;out vec4 o;
void main(){vec3 c=texture(uScene,vUV).rgb+texture(uBloom,vUV).rgb*uBloomK;vec2 q=vUV-.5;c*=1.-dot(q,q)*1.15;
  c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.1);
  c=pow(max(c,0.),vec3(1./2.2));c+=(hash(gl_FragCoord.xy+fract(uT)*61.)-.5)*.02;o=vec4(c,1.);}`,['aQ']];
const PR={};
function initPrograms(){for(const k in SRC){const[vs,fs,at]=SRC[k];PR[k]=mkProgram(k,SH_HEAD+vs,SH_HEAD+fs,at)}}
