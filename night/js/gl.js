'use strict';
/* WebGL2 helpers: context, programs, textures, render targets, vertex arrays */
const $=id=>document.getElementById(id);
const cv=$('g');
function fail(msg){const e=$('err');e.textContent=msg;e.style.display='block';throw new Error(msg)}
addEventListener('error',e=>{const el=$('err');if(el&&!el.textContent){el.textContent='Error: '+e.message+' ('+(e.filename||'').split('/').pop()+':'+e.lineno+')';el.style.display='block'}});
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'});
if(!gl)fail('This game needs WebGL 2, which this browser or device does not offer.');
const HDR=!!gl.getExtension('EXT_color_buffer_float');
const MAXTEX=gl.getParameter(gl.MAX_TEXTURE_SIZE);
function mkShader(type,src,name){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);console.error(name+'\n'+log+'\n'+src.split('\n').map((l,i)=>(i+1)+': '+l).join('\n'));fail('Shader "'+name+'" failed:\n'+log)}return s}
function mkProgram(name,vs,fs,attrs){const p=gl.createProgram();gl.attachShader(p,mkShader(gl.VERTEX_SHADER,vs,name+'.vs'));gl.attachShader(p,mkShader(gl.FRAGMENT_SHADER,fs,name+'.fs'));
  (attrs||[]).forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))fail('Link "'+name+'" failed:\n'+gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const inf=gl.getActiveUniform(p,i);u[inf.name.replace('[0]','')]=gl.getUniformLocation(p,inf.name)}
  return{p,u,name}}
const FMT={rgba8:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE],srgb8:[gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE],rgba16f:[gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT],rg8:[gl.RG8,gl.RG,gl.UNSIGNED_BYTE]};
function mkTex(w,h,o){o=o||{};const f=FMT[o.fmt||'rgba8'],t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!o.premult);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  if(o.src)gl.texImage2D(gl.TEXTURE_2D,0,f[0],f[1],f[2],o.src);else gl.texImage2D(gl.TEXTURE_2D,0,f[0],w,h,0,f[1],f[2],o.data||null);
  const wrap=o.repeat?gl.REPEAT:gl.CLAMP_TO_EDGE,lin=o.nearest?gl.NEAREST:gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,lin);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:lin);
  if(o.mip)gl.generateMipmap(gl.TEXTURE_2D);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);return t}
/* render target with n colour attachments and optional depth */
function mkTarget(w,h,fmts,depth){const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  const tex=fmts.map((f,i)=>{const t=mkTex(w,h,{fmt:f});gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0);return t});
  gl.drawBuffers(fmts.map((f,i)=>gl.COLOR_ATTACHMENT0+i));let rb=null;
  if(depth){rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)}
  const st=gl.checkFramebufferStatus(gl.FRAMEBUFFER);if(st!==gl.FRAMEBUFFER_COMPLETE)fail('Framebuffer incomplete: '+st);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{fb,tex,rb,w,h}}
function freeTarget(t){if(!t)return;gl.deleteFramebuffer(t.fb);t.tex.forEach(x=>gl.deleteTexture(x));if(t.rb)gl.deleteRenderbuffer(t.rb)}
function useTarget(t){gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.fb:null);gl.viewport(0,0,t?t.w:cv.width,t?t.h:cv.height)}
const quadBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
/* vertex array: list of {buf,stride(floats),div,attrs:[[loc,size,offset(floats)]]} */
function mkVAO(bufs){const v=gl.createVertexArray();gl.bindVertexArray(v);
  for(const b of bufs){gl.bindBuffer(gl.ARRAY_BUFFER,b.buf);for(const[loc,size,off]of b.attrs){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,b.stride*4,off*4);gl.vertexAttribDivisor(loc,b.div||0)}}
  gl.bindVertexArray(null);return v}
/* an instanced batch: unit quad + per-instance floats, refilled each frame */
function mkBatch(max,stride,attrs){const data=new Float32Array(max*stride),buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  const vao=mkVAO([{buf:quadBuf,stride:2,attrs:[[0,2,0]]},{buf,stride,div:1,attrs}]);
  return{data,buf,vao,stride,max,n:0,
    reset(){this.n=0},
    push(...v){if(this.n>=this.max)return;this.data.set(v,this.n*this.stride);this.n++},
    upload(){if(this.n){gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.data,0,this.n*this.stride)}},
    draw(first,count){if(count===undefined){first=0;count=this.n}if(count<=0)return;gl.bindVertexArray(this.vao);
      if(first){gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);for(const[loc,size,off]of attrs)gl.vertexAttribPointer(loc,size,gl.FLOAT,false,this.stride*4,(first*this.stride+off)*4)}
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
      if(first){for(const[loc,size,off]of attrs)gl.vertexAttribPointer(loc,size,gl.FLOAT,false,this.stride*4,off*4)}}}}
function bindTex(unit,t){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t)}
