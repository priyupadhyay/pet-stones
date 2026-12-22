// Shared parts: faceted geometry, light through the day, and the lens.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export {T};
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export const back=t=>{t=clamp(t);const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)}; // grows a little past its size, then settles

export function paint(g,color,{top=null,jit=.05,flat=true,r=Math.random}={}){
 g=g.index?g.toNonIndexed():g;if(flat)g.computeVertexNormals();
 const p=g.attributes.position,a=new T.Color(color),b=new T.Color(top||color),c=new Float32Array(p.count*3),k=new T.Color();
 g.computeBoundingBox();const y0=g.boundingBox.min.y,h=Math.max(.001,g.boundingBox.max.y-y0);
 for(let i=0;i<p.count;i+=3){const j=1+(r()-.5)*2*jit;for(let v=i;v<i+3;v++){k.copy(a).lerp(b,(p.getY(v)-y0)/h).multiplyScalar(j);c.set([k.r,k.g,k.b],v*3)}}
 g.setAttribute('color',new T.BufferAttribute(c,3));for(const n of Object.keys(g.attributes))if(!['position','normal','color'].includes(n))g.deleteAttribute(n);return g}
export const put=(g,x=0,y=0,z=0,ry=0,s=1,rx=0,rz=0)=>g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),typeof s==='number'?new T.Vector3(s,s,s):new T.Vector3(...s)));
export const join=parts=>mergeGeometries(parts);
export const box=(w,h,d,c,o={})=>paint(new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*(o.round??.18)),c,{flat:false,jit:0,...o});
export const cyl=(a,b,h,c,n=10,o={})=>paint(new T.CylinderGeometry(a,b,h,n),c,{jit:0,flat:false,...o});
export const ball=(r,c,d=2,o={})=>paint(new T.IcosahedronGeometry(r,d),c,{jit:.02,flat:false,...o});
export const solid=(o={})=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...o});
export const shared=solid();
export function mesh(parts,mat=shared,shadow=true){const m=new T.Mesh(Array.isArray(parts)?join(parts):parts,mat);m.castShadow=m.receiveShadow=shadow;return m}
const M=new T.Matrix4,Q=new T.Quaternion,E=new T.Euler,P=new T.Vector3,Z=new T.Vector3;

function radial(stops){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);stops.forEach(([o,a])=>g.addColorStop(o,`rgba(255,255,255,${a})`));x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)}
const soft=radial([[0,1],[.35,.62],[.7,.16],[1,0]]);
const flat=()=>new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
export const contactMat=new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,opacity:.5});
export function contacts(spots){const m=new T.InstancedMesh(flat(),contactMat,spots.length);spots.forEach(([x,z,r,d=1],i)=>m.setMatrixAt(i,new T.Matrix4().compose(new T.Vector3(x,.012,z),new T.Quaternion(),new T.Vector3(r*2,1,r*2*d))));m.renderOrder=2;m.frustumCulled=false;return m}
export function words(w,h,font,draw0){ // a sheet of type that stands in the world
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;let was=null;
 return{t,set(s,color='#fff'){if(s+color===was)return;was=s+color;x.clearRect(0,0,w,h);x.font=font;x.fillStyle=color;x.textAlign='center';x.textBaseline='alphabetic';draw0(x,s);t.needsUpdate=true}}}

// Small bright bits that fly up when an agent finishes something.
export class Bits{constructor(n,colors,size=.09){this.m=new T.InstancedMesh(new T.TetrahedronGeometry(size),new T.MeshLambertMaterial({side:T.DoubleSide}),n);this.m.frustumCulled=false;this.p=[...Array(n)].map(()=>({life:0}));this.colors=colors.map(c=>new T.Color(c));this.k=0;this.p.forEach((_,i)=>{this.m.setColorAt(i,this.colors[i%colors.length]);this.m.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0))})}
 burst(x,y,z,n=40){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=.5+Math.random()*1.5;Object.assign(this.p[this.k++%this.p.length],{x,y,z,vx:Math.cos(a)*s,vy:3+Math.random()*3,vz:Math.sin(a)*s,life:1,r:Math.random()*6})}}
 step(dt){let any=false;this.p.forEach((p,i)=>{if(p.life<=0)return;any=true;p.life-=dt*.38;p.vy-=dt*4.6;p.vx*=1-dt*.8;p.x+=p.vx*dt;p.y=Math.max(.04,p.y+p.vy*dt);p.z+=p.vz*dt;p.r+=dt*5;const s=Math.max(0,Math.min(1,p.life*3));M.compose(P.set(p.x,p.y,p.z),Q.setFromEuler(E.set(p.r,p.r*.7,0)),Z.set(s,s,s));this.m.setMatrixAt(i,M)});if(any)this.m.instanceMatrix.needsUpdate=true}}
// Light through the day. Rows of [hour, ground, sun, sun strength, sky fill, ground fill, fill strength, ink, night 0..1].
export function daylight(keys,h,flip=.01){let i=1;while(i<keys.length-1&&keys[i][0]<h)i++;const a=keys[i-1],b=keys[i],t=smooth((h-a[0])/(b[0]-a[0]));return a.slice(1).map((v,j)=>typeof v==='number'?mix(v,b[j+1],t):new T.Color(v).lerp(new T.Color(b[j+1]),j===6?smooth((t-.5+flip/2)/flip):t))}

const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Lens{
 constructor(canvas){const r=this.r=new T.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:location.search.includes('film'),powerPreference:'high-performance',depth:false,stencil:false});r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.outputColorSpace=T.LinearSRGBColorSpace;r.autoClear=true;r.localClippingEnabled=true;
  this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new T.Mesh(new T.PlaneGeometry(2,2));this.sc=new T.Scene();this.sc.add(this.quad);
  const m=(f,u)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'precision highp float;varying vec2 u;\n'+f,uniforms:u,depthTest:false,depthWrite:false});
  this.pre=m(`uniform sampler2D c,d;uniform vec2 px;uniform float near,far,focus,range,power;
   float z(vec2 p){float v=texture2D(d,p).x;return near*far/(far-v*(far-near));}
   float coc(vec2 p){float q=z(p),e=q-focus;e=sign(e)*max(0.,abs(e)-range);return clamp(e/q*power,-1.,1.);}
   void main(){vec3 s=vec3(0.);float k=0.,m=0.;for(int i=0;i<4;i++){vec2 o=u+px*(vec2(float(i%2),float(i/2))-.5);s+=min(texture2D(c,o).rgb,vec3(3.));float q=coc(o);k+=q;m=min(m,q);}k*=.25;gl_FragColor=vec4(s*.25,m<-.05?m:k);}`,
   {c:{},d:{},px:{value:new T.Vector2},near:{value:1},far:{value:90},focus:{value:20},range:{value:1},power:{value:3}});
  this.blur=m(`uniform sampler2D t;uniform vec2 px;uniform float R;
   void main(){vec4 c=texture2D(t,u);float cc=max(c.a,0.),wf=.02,wn=0.,al=0.;vec3 f=c.rgb*.02,n=vec3(0.);
   float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;
   for(int i=0;i<28;i++){float r=sqrt((float(i)+.5)/28.),a=float(i)*2.39996+j*.12;vec4 s=texture2D(t,u+vec2(cos(a),sin(a))*r*R*px);
    float b=smoothstep(r-.14,r+.04,min(max(s.a,0.),cc+.02));f+=s.rgb*b;wf+=b;float q=max(-s.a,0.),g=smoothstep(r-.14,r+.04,q);n+=s.rgb*g;wn+=g;al+=g/max(.06,q*q);}
   al=clamp(al/28.*1.15,0.,1.);gl_FragColor=vec4(mix(f/wf,n/max(wn,.001),al),max(al,smoothstep(.04,.26,cc)));}`,{t:{},px:{value:new T.Vector2},R:{value:15}});
  this.out=m(`uniform sampler2D c,b;uniform vec2 px,asp;uniform float seed,fade,lift,mist,use;uniform vec3 tint,haze;
   void main(){vec4 q=vec4(0.);for(int i=0;i<4;i++)q+=texture2D(b,u+px*(vec2(float(i%2),float(i/2))-.5)*1.6);q*.25;q*=.25;
   vec3 s=mix(texture2D(c,u).rgb,q.rgb,q.a*use);vec2 p=(u-vec2(.5,.52))*asp;float v=smoothstep(.25,1.15,length(p));
   s*=mix(vec3(1.),tint,v*.42);s+=.8*lift*(1.-smoothstep(0.,.9,length((u-vec2(.62,.8))*asp)))*vec3(1.,.93,.82);
   float hz=.62*(1.-smoothstep(.1,.62,length((u-vec2(.04,1.))*vec2(1.,1.15))))+.5*(1.-smoothstep(.05,.42,length((u-vec2(.98,1.))*vec2(1.,1.))))+.4*(1.-smoothstep(.02,.34,length((u-vec2(.06,0.))*vec2(.8,1.5))));hz+=.7*smoothstep(.3,1.2,mist)*(1.-smoothstep(.05,.42,length((u-vec2(.94,0.))*vec2(.8,1.5))));s=mix(s,haze,min(1.,hz*mist));
   s=s/(1.+max(vec3(0.),s-.82)*.7);s=mix(s*12.92,1.055*pow(max(s,vec3(.0001)),vec3(.41666))-.055,step(.0031308,s));
   float n=fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453);s+=(n-.5)*.005;gl_FragColor=vec4(s*fade,1.);}`,
   {c:{},b:{},px:{value:new T.Vector2},asp:{value:new T.Vector2(1,1)},seed:{value:0},use:{value:1},fade:{value:1},lift:{value:.05},mist:{value:1},tint:{value:new T.Color(.6,.6,.7)},haze:{value:new T.Color}});}
 size(w,h,scale){const W=Math.round(w*scale),H=Math.round(h*scale);this.r.setPixelRatio(1);this.r.setSize(W,H,false);const mk=(a,b,o)=>new T.WebGLRenderTarget(a,b,{type:T.HalfFloatType,depthBuffer:false,...o});
  for(const k of['full','half','soft'])this[k]?.dispose();const F={type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace}; // 8-bit colour: on an old phone this is most of the frame rate
  this.full=mk(W,H,{depthBuffer:true,samples:4,depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType),...F});const a=Math.round(W*.36),b=Math.round(H*.36);this.half=mk(a,b);this.soft=mk(a,b);
  this.pre.uniforms.px.value.set(1/W,1/H);this.blur.uniforms.px.value.set(1/a,1/b);this.blur.uniforms.R.value=a*.03;this.out.uniforms.px.value.set(1/a,1/b);this.out.uniforms.asp.value.set(Math.max(1,w/h)*.8,1)}
 pass(m,to){this.quad.material=m;this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
 render(scene,cam,f,to=null){const r=this.r,p=this.pre.uniforms,o=this.out.uniforms;r.setRenderTarget(this.full);r.render(scene,cam);
  const soft=f.power>.06;o.use.value=soft?1:0;if(soft){p.c.value=this.full.texture;p.d.value=this.full.depthTexture;p.near.value=cam.near;p.far.value=cam.far;p.focus.value=f.at;p.range.value=f.range;p.power.value=f.power;this.pass(this.pre,this.half);
  this.blur.uniforms.t.value=this.half.texture;this.pass(this.blur,this.soft)}o.c.value=this.full.texture;o.b.value=this.soft.texture;o.seed.value=f.seed;o.fade.value=f.fade;o.lift.value=f.lift;o.mist.value=f.mist;o.tint.value.copy(f.tint);o.haze.value.copy(f.haze);this.pass(this.out,to)}}
