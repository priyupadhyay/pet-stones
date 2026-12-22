// Stones: the clock, with today's stone where the colon would be, and everyone who works for you in front of it.
// Rule: nothing is on screen unless it stands for something real. Rock = project, taller with today's output there. Mascot = one agent; its prop = the tool in use.
// Centre stone = today against the best day. Crates = waiting for you. The camera plays short scenes, each about one real thing, with one caption.
import {T,rng,clamp,mix,smooth,back,paint,put,box,cyl,ball,mesh,solid,contacts,words,Bits,join} from './kit.js';
const DARK='#6d1a3a',CORAL='#ea6350',GOLD='#f2b134';
// ---- rock: courses of stone with ledges between them; edges carry a pale worn line
const rockMat=()=>{const m=solid();m.userData.edge={value:new T.Color('#ffc2a6')};m.onBeforeCompile=s=>{s.uniforms.rim=m.userData.edge;
 s.vertexShader='attribute vec3 edge;varying vec3 vE,vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvE=edge;vW=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=`varying vec3 vE,vW;uniform vec3 rim;
 float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
 `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float n=ns(vW*vec3(4.1,1.7,4.1));diffuseColor.rgb*=.84+.32*n;diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,.75,vW.y));
 vec3 w=fwidth(vE),k=smoothstep(w*.2,w*1.3,vE);float ed=(1.-min(min(k.x,k.y),k.z))*smoothstep(.3,.6,n);diffuseColor.rgb=mix(diffuseColor.rgb,rim,ed*.2);`)};return m};
function rock(seed,{h,w,n,sides=6,lean=0,squash=.82,cut=.5}){
 const r=rng(seed),A=[...Array(sides)].map((_,i)=>[(i+(r()-.5)*.62)/sides*6.2832,1+(r()-.5)*.36]),lo=new T.Color(DARK),hi=new T.Color(CORAL),k=new T.Color(),pieces=[],prof=t=>1.05-.42*t-.14*t*t;
 const ring=(t,s,tw,ox,oz,tilt)=>A.map(([a,q])=>{const R=w*prof(t)*q*s,x=Math.cos(a+tw)*R,z=Math.sin(a+tw)*R*squash;return[x+ox+lean*h*t*t,Math.max(0,h*t+tilt*(x*.8+z*.35)),z+oz]});
 const T0=[0];for(let l=0;l<n;l++)T0.push(T0[l]+.6+r()*1.1);const Tn=T0.at(-1),tt=T0.map(v=>v/Tn),TL=tt.map((_,l)=>l===0?0:l===n?cut:(r()-.5)*1.15);
 for(let l=0;l<n;l++){const last=l===n-1,s=1+(r()-.5)*.1,tw=(r()-.5)*.2,ox=(r()-.5)*w*.1,oz=(r()-.5)*w*.1,a=ring(tt[l],s,tw,ox,oz,TL[l]),b=ring(mix(tt[l],tt[l+1],.992),s*(last?.74:.97),tw,ox,oz,TL[l+1]),p=[],c=[],e=[];
  const tri=(v,ee,j,lift)=>v.forEach((q,i)=>{p.push(...q);k.copy(lo).lerp(hi,clamp(q[1]/3.6+.1)).multiplyScalar(j);if(lift)k.lerp(hi,.35);c.push(k.r,k.g,k.b);e.push(...ee[i])});
  for(let i=0;i<sides;i++){const m=(i+1)%sides,j=.72+r()*.5;tri([a[i],b[i],a[m]],[[1,0,0],[1,1,0],[1,0,1]],j);tri([a[m],b[i],b[m]],[[1,0,1],[0,1,1],[0,0,1]],j*(.96+r()*.08))}
  const mid=[0,1,2].map(q=>b.reduce((u,v)=>u+v[q],0)/sides),j=1.06+r()*.12;for(let i=0;i<sides;i++)tri([b[i],mid,b[(i+1)%sides]],[[1,0,1],[1,1,1],[1,0,1]],j,true);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(c),3));g.setAttribute('edge',new T.BufferAttribute(new Float32Array(e),3));g.computeVertexNormals();g.userData.top=mid;pieces.push(g)}return pieces}
const NO=new T.Matrix4().makeScale(0,0,0);
// ---- puffs of dust that roll out along the ground
class Dust{constructor(n){this.mat=new T.MeshLambertMaterial({transparent:true,opacity:.8});this.m=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),this.mat,n);this.m.frustumCulled=false;this.p=[...Array(n)].map(()=>({l:0}));this.i=0;this.p.forEach((_,i)=>this.m.setMatrixAt(i,NO));this.M=new T.Matrix4}
 at(x,z,w=1,n=9,y=.05,big=1){for(let i=0;i<n;i++){const a=Math.random()*6.283,s=.4+Math.random()*.7;Object.assign(this.p[this.i++%this.p.length],{l:1,x:x+(Math.random()-.5)*w*1.6,y,z:z+Math.random()*.25,vx:Math.cos(a)*s*(w*.5+.3),vz:Math.abs(Math.sin(a))*s*.6,s:(.1+Math.random()*.15)*big})}}
 step(dt){this.p.forEach((p,i)=>{if(p.l<=0)return;p.l-=dt*.62;p.vx*=1-dt*1.6;p.vz*=1-dt*1.6;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=dt*.14;const k=p.l>0?p.s*Math.sin(Math.PI*Math.pow(Math.max(0,p.l),1.7))*1.25:0;this.M.makeScale(k,k*.8,k).setPosition(p.x,p.y+k*.4,p.z);this.m.setMatrixAt(i,this.M)});this.m.instanceMatrix.needsUpdate=true}}

// ---- numerals as real solid shapes, cut from the Anton outlines at build time
const cut={};function numeral(ch){return cut[ch]??=(()=>{const p=new T.ShapePath;for(const[k,...v]of DIGITS[ch].d){if(k==='M')p.moveTo(...v);else if(k==='L')p.lineTo(...v);else if(k==='Q')p.quadraticCurveTo(...v);else if(k==='C')p.bezierCurveTo(...v)}
 return new T.ExtrudeGeometry(p.toShapes(),{depth:.5,bevelEnabled:false,curveSegments:14})})()}
const wide=c=>DIGITS[c].w;

// ---- the mascots: one per tool, same proportions, same eyes
const DARKEYE=new T.MeshBasicMaterial({color:'#1f1b22'}),PALE=new T.MeshBasicMaterial({color:'#fff6ea'});
const eyes=(x,y,z,w=.075,h=.16,m=DARKEYE)=>{const one=(H,Y)=>{const g=mesh([-1,1].map(d=>put(box(w,H,.03,'#fff',{round:.1}),d*x,Y,z)),m,false);return g};return[one(h,y),one(.028,y-.03)]};
const KIND={
 'Claude Code'(){const c='#dd7b58',t='#ec9472',part=(w,h,d,x,y,z=0)=>{const m=mesh(box(w,h,d,c,{round:.12,top:t}));m.position.set(x,y,z);return m};return{fixed:[part(.88,.6,.52,0,.5)],arms:[part(.17,.16,.22,-.49,.5),part(.17,.16,.22,.49,.5)],legs:[-.32,-.13,.13,.32].map(x=>part(.11,.24,.15,x,.12)),eyes:eyes(.2,.58,.265)}},
 // The outline and colours follow Google's own Antigravity mark: warm crown, blue legs that flare out.
 'Antigravity'(){const R=[[0,280],[26,274],[52,247],[70,206],[84,150],[100,104],[122,60],[147,25],[152,11],[142,1],[124,3],[104,20],[84,52],[62,92],[38,121],[0,131]],K=1/285,P=[...R,...R.slice(1,-1).reverse().map(([x,y])=>[-x,y])].map(([x,y])=>new T.Vector2(x*K,y*K)),shape=new T.Shape(new T.SplineCurve([...P,P[0]]).getPoints(110)),g=new T.ExtrudeGeometry(shape,{depth:.2,bevelEnabled:true,bevelThickness:.075,bevelSize:.035,bevelOffset:-.02,bevelSegments:6,curveSegments:1});g.translate(0,.02,-.1);g.deleteAttribute('uv');
  const m=new T.MeshLambertMaterial();m.onBeforeCompile=q=>{q.vertexShader='varying vec3 vL;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;');q.fragmentShader='varying vec3 vL;\n'+q.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=vL.xy;vec3 blue=vec3(.030,.235,1.),red=vec3(1.,.065,.035),amber=vec3(.93,.36,.012),green=vec3(.10,.50,.10);
   vec3 k=mix(red,amber,smoothstep(.05,-.14,p.x));k=mix(k,green,smoothstep(-.08,-.24,p.x)*smoothstep(.98,.72,p.y));diffuseColor.rgb=mix(blue,k,smoothstep(.46,.84,p.y+abs(p.x)*.42));`)};
  return{fixed:[mesh(g,m)],arms:[],legs:[],eyes:eyes(.095,.7,.185,.06,.14),float:.2}},
 'Codex'(){const c='#2d313c',t='#59607a';return{fixed:[mesh([...Array(6)].map((_,i)=>put(ball(.25,c,3,{top:t}),Math.cos(i*1.047)*.27,.52+Math.sin(i*1.047)*.22,0)).concat(put(ball(.31,c,3,{top:t}),0,.52,.02)))],arms:[],legs:[-.17,.17].map(x=>{const m=mesh(box(.12,.24,.14,c,{round:.2}));m.position.set(x,.12,0);return m}),
  eyes:[mesh([put(box(.19,.055,.03,'#fff'),-.13,.61,.33,0,1,0,-.7),put(box(.19,.055,.03,'#fff'),-.13,.5,.33,0,1,0,.7),put(box(.19,.055,.03,'#fff'),.13,.45,.33)],PALE,false),mesh([-1,1].map(d=>put(box(.15,.04,.03,'#fff'),d*.12,.53,.33)),PALE,false)]}},
 // Any tool without a character of its own.
 'Other'(){const c='#3f9a93',t='#6cc0b4',part=(w,h,d,x,y,r=.3)=>{const m=mesh(box(w,h,d,c,{round:r,top:t}));m.position.set(x,y,0);return m};return{fixed:[part(.7,.8,.5,0,.6,.45)],arms:[part(.16,.16,.2,-.49,.5),part(.16,.16,.2,.49,.5)],legs:[-.17,.17].map(x=>part(.14,.24,.16,x,.12)),eyes:eyes(.15,.72,.255)}},
 'Pi'(){const c='#8573d6',t='#a99bee',part=(w,h,d,x,y)=>{const m=mesh(box(w,h,d,c,{round:.2,top:t}));m.position.set(x,y,0);return m};return{fixed:[part(.94,.32,.36,0,.76)],arms:[],legs:[part(.18,.66,.26,-.22,.33),part(.18,.66,.26,.22,.33)],eyes:eyes(.17,.77,.185,.06,.13)}}};
function line(size=.36,W=640){const w=words(W,96,'600 66px Fig',(x,t)=>x.fillText(t,W/2,70)),m=new T.Mesh(new T.PlaneGeometry(size*W/96,size),new T.MeshBasicMaterial({map:w.t,transparent:true,depthWrite:false}));m.renderOrder=5;return{m,set:t=>w.set(t)}}

function mascot(tool){
 const k=(KIND[tool]||KIND.Other)(),g=new T.Group,body=new T.Group;body.add(...k.fixed,...k.arms,...k.legs,...k.eyes);g.add(body,contacts([[0,0,.5]]));
 const props={},c={props};const own=(n,...m)=>{const q=new T.Group;q.add(...m);g.add(q);props[n]=q;return q},make={
 screen(){const rows=c.rows=[0,1,2,3].map(i=>{const m=new T.Mesh(new T.BoxGeometry(.44,.04,.01).translate(.22,0,0),new T.MeshBasicMaterial({color:['#7fe0a8','#fff1dc','#fff1dc','#f4bd3c'][i]}));m.position.set(-.24,.66-i*.1,.045);return m});own('screen',mesh([put(box(.66,.52,.07,'#262a33',{round:.12}),0,.52,0),put(cyl(.03,.03,.28,'#262a33'),0,.14,0),put(cyl(.17,.19,.04,'#262a33',20),0,.02,0)]),...rows).position.set(.84,.04,.34);props.screen.rotation.y=-.42;const desk=own('desk',mesh([put(box(.74,.04,.3,'#fff1dc',{round:.2}),0,.27,0),put(box(.5,.03,.17,'#262a33',{round:.2}),0,.3,0),put(cyl(.02,.02,.26,'#262a33',6),-.31,.13,0),put(cyl(.02,.02,.26,'#262a33',6),.31,.13,0)]));desk.position.set(0,0,.5)},
 pencil(){const pencil=mesh([put(cyl(.055,.055,.52,'#f4bd3c',6),0,.42,0),put(cyl(.055,.004,.14,'#f3d9b4',6),0,.09,0),put(cyl(.058,.058,.08,'#ea6350',6),0,.71,0)]);own('pencil',mesh(put(box(.62,.04,.5,'#fffaf0',{round:.1}),0,.03,0)),pencil);c.pencil=pencil;pencil.scale.setScalar(.8);pencil.rotation.x=.25;props.pencil.position.set(0,0,0);props.pencil.children[0].position.set(.12,0,.62);c.ink=[0,1,2].map(i=>{const m=new T.Mesh(new T.BoxGeometry(.44,.012,.03).translate(.22,0,0),new T.MeshBasicMaterial({color:'#3a4a78'}));m.position.set(-.08,.055,.5+i*.12);props.pencil.add(m);return m})},
 book(){const page=mesh(put(box(.34,.012,.44,'#fffaf0'),.17,0,0));page.position.y=.36;own('book',mesh([put(box(.36,.03,.46,'#3f7df0'),-.17,.31,0,0,1,0,-.22),put(box(.36,.03,.46,'#3f7df0'),.17,.31,0,0,1,0,.22),put(box(.32,.03,.42,'#fffaf0'),-.165,.335,0,0,1,0,-.22),put(box(.32,.03,.42,'#fffaf0'),.165,.335,0,0,1,0,.22)]),page).position.set(0,.02,.52);props.book.rotation.x=.55;c.page=page},
 globe(){const globe=mesh(new T.IcosahedronGeometry(.27,3));{const p=globe.geometry.attributes.position,c=new Float32Array(p.count*3),a=new T.Color('#4aa3df'),b=new T.Color('#69c07e');for(let i=0;i<p.count;i+=3){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=Math.sin(x*11+1)*Math.cos(y*9)+Math.sin(z*10)>.45?b:a;for(let v=i;v<i+3;v++)c.set([q.r,q.g,q.b],v*3)}globe.geometry.setAttribute('color',new T.BufferAttribute(c,3));globe.geometry.deleteAttribute('uv');globe.position.y=.42}
 own('globe',globe,mesh(put(cyl(.13,.17,.12,'#262a33',18),0,.06,0))).position.set(.8,0,.3);c.globe=globe;props.globe.position.set(.74,.02,.42)},
 dots(){c.dots=[0,1,2].map(()=>mesh(ball(.075,'#fff6ea',3),solid({emissive:'#fff6ea',emissiveIntensity:.25})));own('dots',...c.dots)},lead(){own('lead',new T.Group)}};
 c.show=n=>{if(n&&!props[n])make[n]();for(const k in props)props[k].visible=k===n||k==='desk'&&n==='screen'};
 c.small=[];c.team=n=>{while(c.small.length<Math.min(6,n)){const q=(KIND[tool]||KIND.Other)(),m=new T.Group;m.add(...q.fixed,...q.arms,...q.legs,q.eyes[0]);m.scale.setScalar(.36);m.load=mesh(put(box(.5,.4,.4,'#f4bd3c',{round:.12,top:'#f9d57e'}),0,1.06,0));m.add(m.load);g.add(m);c.small.push(m)}c.small.forEach((m,i)=>m.visible=i<n)};
 const flag=new T.Group;flag.add(mesh(put(cyl(.02,.024,1.7,'#262a33',8),0,.85,0)),mesh(put(paint(new T.PlaneGeometry(.66,.4,8,1),'#ff4a3a',{jit:0}),.34,1.48,0),solid({emissive:'#f0342c',emissiveIntensity:.45})));flag.position.set(.66,0,.05);flag.visible=false;g.add(flag);
 const z=line(.62,110);z.set('z');z.m.visible=false;g.add(z.m);
 return Object.assign(c,{g,body,k,flag,z,x:0,z0:0,y:0,pop:0,call:0,party:0,ph:Math.random()*9,init:0,h:tool==='Antigravity'?1.4:1.12})}
// ---- acting: each tool has a short scene with a wind-up, an action and a reaction. Values are targets; the body eases towards them.
const seg=(p,a,b)=>smooth((p-a)/(b-a)),dice=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)};
const REST=()=>({y:0,rx:0,ry:0,rz:0,sq:0,ex:0,ey:0,L:[-.49,.5,0],R:[.49,.5,0]});
const ACT={
 screen(c,T,dt,o){const len=5.4,n=Math.floor(T/len),p=T/len%1;o.ry=.3;o.ex=.035;
  if(p<.56){const on=dice(n*9+Math.floor(T*1.6))>.18?1:0,a=Math.sin(T*17)*on;o.L=[-.17,.36+.09*Math.max(0,a),.44];o.R=[.19,.36+.09*Math.max(0,-a),.44];o.rx=.09;o.ey=-.025;o.y=.012*Math.abs(a);o.rz=a*.012}
  else if(p<.65){o.L=[-.2,.36,.4];o.R=[.34,.86,.2];o.rx=-.09;o.sq=-.07;o.rz=.05}
  else if(p<.71){o.L=[-.17,.34,.44];o.R=[.19,.31,.46];o.rx=.17;o.sq=.13}
  else{o.rx=-.1+.2*Math.sin(Math.PI*clamp((p-.88)/.09));o.ry=.42;o.ey=.02;o.ex=.045}
  c.rows.forEach((q,i)=>{const was=.3+.65*dice(n*4+i-4),now=.3+.65*dice(n*4+i);q.scale.x=Math.max(.02,i===3?(p<.68?.08+.85*Math.floor(seg(p,0,.56)*14)/14:.08*(Math.sin(T*9)>0?1:.1)):p<.7?was:now*seg(p,.72+i*.05,.76+i*.05))})},
 pencil(c,T,dt,o){const len=6.4,p=T/len%1,at=[[.02,.25],[.29,.52],[.56,.78]];let x=.22,z=.12,down=0;at.forEach(([a,b],i)=>{const u=clamp((p-a)/(b-a));c.ink[i].scale.x=Math.max(.001,p>.95?1-seg(p,.95,1):u);if(p>=a-.03&&p<b){x=-.2+.44*u;z=-.12+i*.12;down=1}});
  const w=down?Math.sin(T*24)*.018:0,up=down?0:.16;c.pencil.position.set(mix(c.pencil.position.x,.12+x+w,.4),mix(c.pencil.position.y,.05+up,.3),mix(c.pencil.position.z,.62+z,.4));c.pencil.rotation.z=-.38+w*3;const q=c.pencil.position;o.R=[q.x+.16,q.y+.36,q.z-.1];o.L=[-.34,.3,.4];
  if(p<.8){o.rx=.2;o.ry=.12;o.ex=(x-.02)*.16;o.ey=-.045;o.rz=-.03}else{o.rx=-.06;o.rz=p<.92?.1:0;o.ey=-.03;o.sq=p>.92?.06:-.03;o.ry=.1}},
 book(c,T,dt,o){const len=6.2,p=T/len%1,l=Math.min(2,Math.floor(p/.27)),u=p/.27%1;o.L=[-.36,.33,.4];o.R=[.36,.33,.4];o.rx=.1;
  if(p<.81){o.ex=mix(-.045,.045,seg(u,0,.86))*(u>.86?1-2*seg(u,.86,1):1);o.ey=.005-l*.02;o.ry=o.ex*1.6}else{const v=clamp((p-.81)/.15);o.R=[mix(.34,-.3,smooth(v)),.42+.2*Math.sin(Math.PI*v),.52];o.ry=-.14*Math.sin(Math.PI*v);o.rz=.05*Math.sin(Math.PI*v);o.ex=-.03*v}
  c.page.rotation.z=p<.81?.22:.22+(Math.PI-.44)*smooth((p-.81)/.15);c.page.visible=p<.97;c.props.book.position.y=.02+Math.sin(T*1.7)*.008},
 globe(c,T,dt,o){const len=4.8,p=T/len%1;if(p>.15&&p<.2)c.w=11;c.w=(c.w||0)*Math.exp(-dt*1.25);c.globe.rotation.y+=(c.w+.12)*dt;
  if(p<.12){o.R=[.34,.72,-.16];o.ry=-.12;o.sq=-.05;o.ex=.045}else if(p<.24){o.R=[.62,.52,.4];o.ry=.55;o.rz=-.09;o.sq=.05;o.ex=.045}else if(p<.82){o.R=[.46,.46,.12];o.L=[-.36,.42,.24];o.ry=.5;o.rx=.13+Math.sin(T*2)*.02;o.ex=.05;o.ey=-.02}else{o.R=[.5,.5+.07*Math.sin(T*16),.36];o.ry=.45;o.rx=.05;o.ex=.045;o.sq=p>.95?-.05:0}},
 dots(c,T,dt,o){const len=5.6,p=T/len%1,go=p>.8;o.ex=.035*Math.sin(T*.9);o.ey=.045;o.rx=-.09;o.rz=.07*Math.sin(T*1.1);o.L=[-.14,.3,.31];
  c.dots.forEach((q,i)=>{const a=seg(p,.1+i*.17,.17+i*.17);q.scale.setScalar(Math.max(.001,back(a)*(go?1-seg(p,.8,.87):1)));q.position.set(mix((i-1)*.23,0,seg(p,.76,.84))+.04,c.h+(c.k.float?0:.12)+Math.sin(T*2.6-i*.8)*.035,.1)});
  if(p>.76&&p<.82){o.sq=.14;o.ey=0}else if(go&&p<.94){o.y=.24*Math.sin(Math.PI*clamp((p-.82)/.12));o.sq=-.08;o.L=[-.5,.78,.05];o.R=[.5,.78,.05];o.rx=0;o.rz=0;o.ey=.02}},
 lead(c,T,dt,o){const b=T*.9,s=Math.floor(b)%2,u=b%1,k=Math.sin(Math.PI*clamp(u*1.5));o.ry=(s?.32:-.32);o.ex=s?.045:-.045;o.sq=-.05*k;o.rz=(s?-.07:.07)*k;o[s?'R':'L']=[(s?1:-1)*(.5+.1*k),.5+.32*k,.1+.24*k]}};
function perform(c,want,T,dt,o){if(want)ACT[want](c,T,dt,o);const v=c.v??=REST(),k=1-Math.exp(-dt*17);for(const n in o)if(Array.isArray(o[n]))o[n].forEach((x,i)=>v[n][i]=mix(v[n][i],x,k));else v[n]=mix(v[n],o[n],k);
 c.k.eyes.forEach(e=>e.position.set(v.ex,v.ey,0));c.k.arms.forEach((a,i)=>a.position.set(...v[i?'R':'L']));return v}

const PROP={'Running commands':'screen','Editing':'pencil','Reading':'book','Searching the web':'globe','Directing helpers':'lead','Thinking':'dots','Sending a message':'screen'};

export default function stones(){
 const s=new T.Scene,V=(x,y,z)=>new T.Vector3(x,y,z),stoneMat=rockMat(),above=[new T.Plane(new T.Vector3(0,1,0),0)];
 const front=new T.MeshBasicMaterial({clippingPlanes:above,clipShadows:true}),side=new T.MeshBasicMaterial({clippingPlanes:above,clipShadows:true});
 const digit=[0,1,2,3].map(()=>{const m=new T.Mesh(numeral('0'),[front,side]);m.castShadow=true;m.position.z=-2.6;s.add(m);return{m,c:'',to:'',u:1,x:null}});
 // today: three columns raised slab by slab. Full height = the best day of the week.
 const now=[],plan=[[61,{h:5.5,w:.76,n:7,lean:.014,cut:1.15},-.4,-1.75,.3],[77,{h:4.2,w:.58,n:5,lean:-.02,cut:-1.1},.55,-1.65,2.1],[69,{h:2,w:.42,n:3,lean:.04,cut:1},.12,-.95,1.2]];
 plan.forEach(([seed,o,x,z,ry],c)=>rock(seed,o).forEach((g,l)=>{const m=mesh(g,stoneMat);m.position.set(x,0,z);m.rotation.y=ry;s.add(m);now.push({m,x,z,k:(l+1)/o.n+[0,.04,.28][c]*(1-l/o.n),g:0,top:g.userData.top[1],w:o.w})}));now.sort((a,b)=>a.k-b.k);
 // Each project has its own red rock, taller with today's output there, and its agents stand at its foot.
 const FRONT=[.1,4.5],SITES=[[-4.3,.5],[4.4,.6],[2.5,3.0],[-2.0,3.4],[-7.9,-1.4],[7.6,-1.2]],PILE={'~0':[-6.35,2.7],'~1':[6.35,2.7]},CRATE=[['#d9962a','#f4c05c'],['#2f7f7c','#5aaca6']],lead=D=>D.crew.find(a=>a.lead),lands=new Map,crew=new Map,SIZE=.74;
 const land=(key,site)=>{const g=new T.Group,name=line(.3,760),items=[];name.m.rotation.x=-.5;g.add(name.m);g.position.set(site[0],0,site[1]);s.add(g);let m=null;if(key[0]!=='~'){m=mesh(rock(key.length*13+5,{h:1,w:.45,n:2}),stoneMat);m.position.set(-.1,0,-.75);g.add(m)}return{g,m,name,items,site,h:0,grow:0,pop:0,seed:key.length*13+5}};
 const dust=new Dust(60),bits=new Bits(90,['#e0584f','#3f7df0','#f4bd3c','#53b86a','#fff1dc']);s.add(dust.m,bits.m);
 const lampA=new T.PointLight('#ffc08a',0,15,1.2);lampA.position.set(1.2,2.6,3.2);s.add(lampA);
 // dust in the light: it drifts faster the more is running
 const motes=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:'#fff'}),40),MM=new T.Matrix4,mr=rng(12),mp=[...Array(40)].map(()=>[(mr()-.5)*18,.2+mr()*4.4,-3+mr()*11,.5+mr()]);motes.frustumCulled=false;s.add(motes);
 const nightRim=new T.Color('#c9707a'),dayRim=new T.Color('#ffc9ae');let old=0,drift=0,far=1,isWide=true,pile=null,star=null;
 const flap=(f,t)=>{const q=f.children[1].geometry.attributes.position;for(let i=0;i<q.count;i++){const u=q.getX(i);q.setZ(i,Math.sin(t*5.5-u*8)*.1*u)}q.needsUpdate=true};

 // ---- the director. A scene is about one real thing; u runs 0 to 1 through it.
 const wide_=u=>({pos:V(mix(-1.5,1.1,u),mix(4.5,3.9,u),mix(24.8,22.2,smooth(u))),look:V(.05,1.72,-.6),fov:20,at:V(0,1,1.7),range:4.7,power:3.2,wide:true});
 const close=(x,z,u,o={})=>{const q=x<=0?1:-1,d=o.d||6.6;return{pos:V(x-q*mix(1.9,.7,u),mix(.95,1.25,u)*(o.up||1),z+d-u*.5),look:V(x+q*(o.off??.72),o.y??.92,z-.4),fov:20,at:V(x+(o.ax||0),.4,z),range:.75,power:5,side:q>0?'right':'left'}};
 const list=(D,hour)=>{const out=[{k:'wide',s:17}],boss=lead(D),busy=D.crew.filter(a=>a.status==='busy'&&a!==boss).sort((a,b)=>(b.since||0)-(a.since||0)).slice(0,2);if(boss)out.push({k:'agent',id:boss.id,s:11});busy.forEach(a=>out.push({k:'agent',id:a.id,s:11}));
  const e=D.day.find(e=>e.h>hour-.2);if(e)out.push({k:'call',s:9});if(busy.length>1)out.push({k:'wide',s:13});D.piles.forEach((p,i)=>{if(p.items.length)out.push({k:'pile',key:'~'+i,s:9})});return out};
 let play=[],n=-1,start=0,turn=0,held=null;
 const words_=(a,D)=>{const n=a.status!=='busy'&&a.lead&&D.next;return{name:a.name,what:a.status==='busy'?(a.doing||'Working')+' in '+(a.project||a.tool):n?'Next '+n.what+' at '+n.at:'Idle in '+a.project}};
 function scene(c,u,D,hour){
  if(c.k==='agent'||c.k==='wait'||c.k==='done'){const m=crew.get(c.id),a=m&&D.crew.find(a=>a.id===c.id);if(!a)return null;return{star:a.project||a.tool,...close(m.x+.12,m.z0,u,c.k==='wait'?{d:6.2,y:1.02}:{ax:.1,y:.76,d:6.8}),loud:c.k==='wait',...(c.k==='wait'?{name:a.name+' needs you',what:(a.reason||'Waiting for you')+' in '+a.project}:c.k==='done'?{name:a.name+' finished',what:'In '+a.project}:words_(a,D))}}
  if(c.k==='pile'){const l=lands.get(c.key);if(!l)return null;const p=D.piles[+c.key[1]];return{...close(l.site[0],l.site[1],u,{d:7,y:1}),pile:c.key,name:p.items.length+' '+p.label,what:p.items[(turn+Math.floor(u*2.99))%Math.max(1,p.items.length)]||''}}
  if(c.k==='call'){const e=D.day.find(e=>e.h>hour-.2);if(!e)return null;const m=Math.round((e.h-hour)*60),at=e.at;return{pos:V(mix(-1.6,-.5,u),mix(3.7,3.3,u),mix(9.9,9,u)),look:V(.8,1.6,-1.8),fov:29,at:V(.1,2,-1.6),range:1.5,power:4,side:'right',name:e.title,what:m<=0?'Now':m<60?'In '+m+' min, at '+at:'At '+at+', in '+Math.floor(m/60)+'h '+m%60+'m'}}
  return wide_(u)}

 const keys=[[0,'#383560','#bdb8ff',1.7,'#9d98dc','#403c68',1.35,'#fff3e4',1],[5,'#524a78','#d0c0ff',1.7,'#b5addf','#584d78',1.4,'#fff3e4',.9],[6.5,'#f6cfc3','#ffb68c',3.3,'#f3dcec','#cf9698',1.3,'#5a2437',.12],[8.6,'#f1e9da','#ffeccb',3.5,'#f6f8ff','#cfbfac',1.4,'#24272c',0],[12.5,'#efe9dd','#fff6e6',3.5,'#f8faff','#d2c6b6',1.5,'#24272c',0],[15.6,'#f3e3c8','#ffdfae',3.6,'#f7f0ee','#cdb193',1.35,'#24272c',0],[17.4,'#f6c4a2','#ffa866',3.8,'#eccfd6','#c4826c',1.2,'#43202e',.15],[18.5,'#cf8592','#ff8f72',3,'#d3a4c6','#8f5a78',1.2,'#3a1526',.55],[19.6,'#64507f','#c8a8ff',1.8,'#ab94d2','#584672',1.35,'#fff3e4',.88],[21,'#3d3964','#bdb8ff',1.7,'#9f9adc','#443f6c',1.35,'#fff3e4',1],[24,'#383560','#bdb8ff',1.7,'#9d98dc','#403c68',1.35,'#fff3e4',1]];
 return{name:'Stones',scene:s,cam:{fov:20,pos:V(0,4.2,23),look:V(.05,1.72,-.6)},lens:{range:3.6,power:3.2},keys,
  // stage() shows one scene that you name; shot() lets the director choose.
  stage(c,u,D,hour){return this.frame(scene(c,u,D,hour)||wide_(u))},frame(f){isWide=!!f.wide;pile=f.pile||null;star=f.star||null;return f},
  shot(t,D,hour){return this.frame(this.pick(t,D,hour))},
  pick(t,D,hour){
   const w=D.crew.find(a=>a.status==='waiting'),e=D.event&&Date.now()-D.event.at<9000?D.event:null,want=w?'w'+w.id:e?'e'+e.id+e.at:null;
   if(want!==held){held=want;start=t;if(!want)n=play.length} // someone needs you, or just finished: go there at once
   if(want){const f=scene(w?{k:'wait',id:w.id}:{k:'done',id:e.id},w?.5-.5*Math.cos((t-start)*.12):clamp((t-start)/9),D,hour);if(f)return f}
   if(n<0||n>=play.length||t-start>play[n].s){n++;if(n>=play.length||n<=0){play=list(D,hour);n=0;turn+=3}start=t}
   const f=scene(play[n],clamp((t-start)/play[n].s),D,hour);if(!f){start=-99;return wide_(0)}return f},
  update({t,dt,D,night,ink,bg,clock,heat}){const k=1-Math.exp(-dt*3),ready=old;old=1;far=mix(far,isWide?1:0,ready?k:1);
   front.color.copy(ink);side.color.copy(ink).lerp(bg,.42);
   const ch=[clock[0],clock[1],clock[3],clock[4]];digit.forEach((d,i)=>{if(d.to!==ch[i]){d.to=ch[i];if(!d.c){d.c=d.to;d.u=1;d.m.geometry=numeral(d.c)}else d.u=0}if(d.u<1){const a=d.u;d.u=Math.min(1,d.u+dt*.5);if(a<.42&&d.u>=.42){d.c=d.to;d.m.geometry=numeral(d.c)}if(a<.5&&d.u>=.5&&ready)dust.at(d.x+wide(d.c)/2,-2,1,10,.05,1)}d.m.position.y=d.u<.42?-5.2*Math.pow(d.u/.42,2.2):d.u<1?-5.2*(1-back((d.u-.42)/.58)):0});
   const lay=(a,b,cx)=>{const A=wide(digit[a].c),B=wide(digit[b].c),g=.16,L=cx-(A+B+g)/2;digit[a].x=digit[a].x==null?L:mix(digit[a].x,L,k);digit[b].x=digit[b].x==null?L+A+g:mix(digit[b].x,L+A+g,k)};lay(0,1,-3.2);lay(2,3,3.2);digit.forEach(d=>d.m.position.x=d.x);
   let queue=0;const fill=.09+.91*clamp(D.fill);now.forEach(p=>{const on=p.k<=fill+.001;if(on&&p.g<1){if(queue<(ready?1:99)){const was=p.g;p.g=Math.min(1,p.g+(ready?dt*.95:1));if(was<.72&&p.g>=.72&&ready&&far>.6)dust.at(p.x,p.z+.35,p.w,5,p.top-.35,.6)}queue++}else if(!on)p.g=Math.max(0,p.g-dt);p.m.visible=p.g>0;p.m.position.y=p.g<.72?(1-Math.pow(p.g/.72,2))*4.6:0});
   stoneMat.userData.edge.value.copy(dayRim).lerp(nightRim,night);lampA.intensity=mix(0,30,night);
   // who stands where
   const boss=lead(D),urgent=q=>q.who.some(a=>a.status==='waiting')?2:q.who.some(a=>a.status==='busy')?1:0;let home=boss&&(boss.project||boss.tool);const groups=[...new Set(D.crew.map(a=>a.project||a.tool))].map(key=>({key,name:key,who:D.crew.filter(a=>(a.project||a.tool)===key)})).sort((a,b)=>(b.key===home)-(a.key===home)||urgent(b)-urgent(a)||lands.has(b.key)-lands.has(a.key)||b.who.length-a.who.length||(a.key<b.key?-1:1)).slice(0,SITES.length+1);if(!home&&groups.length)home=[...lands].find(([k,l])=>l.site===FRONT&&groups.some(q=>q.key===k))?.[0]||groups[0].key;{const g=boss&&groups[0].who,i=g?g.indexOf(boss):-1;if(i>=0){g.splice(i,1);g.splice(Math.floor(g.length/2),0,boss)}}
   D.piles.forEach((p,i)=>{if(p.items.length)groups.push({key:'~'+i,name:p.items.length+' '+p.label,n:p.items.length,c:CRATE[i]})});
   const seen=new Set;groups.forEach(q=>{seen.add(q.key);let l=lands.get(q.key);if(!l){const taken=[...lands.values()].map(x=>x.site),site=PILE[q.key]||(q.key===home&&!taken.includes(FRONT)?FRONT:null)||SITES.find(p=>!taken.includes(p));if(!site)return;lands.set(q.key,l=land(q.key,site))}const lead_=star&&lands.get(star),here=isWide||pile===q.key||(q.n?0:!lead_||star===q.key||l.site[1]<lead_.site[1]+.8)?1:0;l.here=here;l.pop=ready?mix(l.pop,here,k):here;l.g.visible=l.pop>.02;l.g.scale.setScalar(Math.max(.001,l.pop));
    l.name.set(q.name.length>22?q.name.slice(0,21)+'…':q.name);l.name.m.position.set(0,.14,q.n?1.05:q.who.some(a=>a.status==='busy')?1.85:1.15);l.name.m.material.color.copy(ink);l.name.m.material.opacity=.8*far;l.name.m.visible=far>.02;
    if(q.who){const h=(.9+(l.site[1]>2?.75:2.1)*Math.sqrt(clamp(Math.max(0,...q.who.map(a=>a.work||0))/4e5)));if(Math.abs(h-l.h)>.12){l.sy=(l.sy??1)*(l.h||h*.3)/h;l.h=h;l.m.geometry.dispose();l.m.geometry=join(rock(l.seed,{h,w:.42+.05*h,n:Math.max(2,Math.round(h/.9)),lean:l.site[0]<0?.04:-.04,cut:l.site[0]<0?1:-1}));if(ready&&far>.6)dust.at(l.site[0],l.site[1]-.3,.6,8,.05,.8)}l.sy=ready?mix(l.sy??1,1,k*.7):1;l.m.scale.y=l.sy}
    if(q.n&&l.n!==q.n){l.n=q.n;const N=Math.min(12,q.n),parts=[];for(let i=0;i<N;i++){const base=i<5?i:i<9?i-5:i-9,lv=i<5?0:i<9?1:2,c=[5,4,3][lv];parts.push(put(box(.33,.3,.33,q.c[0],{round:.1,top:q.c[1]}),(base-(c-1)/2)*.29,lv*.222+.11,(lv%2)*.02,((i*37)%10-5)*.03,.74))}if(l.m){l.g.remove(l.m);l.m.geometry.dispose()}l.m=mesh(parts);l.g.add(l.m);if(ready)dust.at(l.site[0],l.site[1]+.2,.7,6,.05,.6)}
    (q.who||[]).forEach((a,i)=>{let c=crew.get(a.id);if(!c){c=mascot(a.tool);crew.set(a.id,c);s.add(c.g)}c.a=a;c.live=D.stamp;c.here=l.here;const m=q.who.length,o=i-(m-1)/2;c.boss=a===boss;c.tx=l.site[0]+o*(home===q.key?1.05:m>4?.76:.86);c.tz=l.site[1]+(home===q.key?(c.boss?.35:-.25):.12*Math.abs(o)+((i*5)%3-1)*.16)})});
   lands.forEach((l,key)=>{if(seen.has(key))return;l.pop=mix(l.pop,0,k);l.g.scale.setScalar(Math.max(.001,l.pop));if(l.pop<.02){s.remove(l.g);lands.delete(key)}});
   crew.forEach((c,id)=>{if(c.live!==D.stamp){c.pop=mix(c.pop,0,k);c.g.scale.setScalar(Math.max(.001,c.pop));if(c.pop<.02){s.remove(c.g);crew.delete(id)}return}
    const a=c.a,b=a.status==='busy',w=a.status==='waiting',age=Date.now()/1000-(a.since||0),nap=!b&&!w&&age>1200,m=c.k,p=a.from!=null?t-a.from:t+c.ph;c.pop=ready?mix(c.pop,c.here,k):c.here;c.g.visible=c.pop>.02;c.party=Math.max(0,c.party-dt);
    const X=c.tx,Zt=c.tz+(b?.75:w?1.7:0);if(!c.init){c.x=X;c.z0=Zt;c.init=1}const dx=X-c.x,dz=Zt-c.z0,off=Math.hypot(dx,dz),v=Math.min(off,dt*1.1);if(off>.004){c.x+=dx/off*v;c.z0+=dz/off*v}const walk=off>.05&&dt<1;
    c.call=mix(c.call,w?1:0,k);const cheer=c.party>0?Math.abs(Math.sin(c.party*5))*.45*Math.min(1,c.party):0,hop=walk?Math.abs(Math.sin(t*9))*.1:w?Math.max(0,Math.sin(t*5))*.13*(Math.sin(t*.9)>0?1:0):0,lift=m.float?m.float*(nap?.15:1)+Math.sin(p*1.5)*.045:0;
    c.g.position.set(c.x,0,c.z0);c.g.scale.setScalar(Math.max(.001,back(c.pop))*SIZE*(c.boss?1.28:1)*(1+c.call*.12));c.g.rotation.y=mix(c.g.rotation.y,walk?Math.atan2(dx,dz)*.7:0,k);const want=b&&!walk?(a.doing in PROP?PROP[a.doing]:'screen'):null;c.show(want);c.team(b?a.helpers||0:0);
    const o=REST();if(w){const h=Math.sin(t*7)*.09;o.L=[-.5,.78+h,.06];o.R=[.5,.78-h,.06];o.rz=Math.sin(t*3.5)*.05}else if(c.party>0){o.L=[-.5,.82,.05];o.R=[.5,.82,.05]}else if(!b&&!nap){o.ry=Math.sin(p*.4)*.35;o.ex=Math.sin(p*.4)*.04}
    const e=perform(c,want,p,dt>1?.1:dt,o),br=nap?Math.sin(p*1.1)*.03:Math.sin(p*2)*.01;c.body.position.y=cheer+hop+lift+e.y;c.body.rotation.set(e.rx,c.party>0?smooth((7-c.party)/1.3)*6.2832:e.ry,e.rz);c.body.scale.set(1+e.sq*.5-br*.5,(nap?.9:1)*(1-e.sq)+br,1+e.sq*.5);
    const blink=nap||(p%4.3)<.13;m.eyes[0].visible=!blink;m.eyes[1].visible=blink;m.legs.forEach((q,i)=>q.rotation.x=walk?Math.sin(t*14+i*2)*.5:0);
    c.small.forEach((q,i)=>{if(!q.visible)return;const n=Math.min(6,a.helpers),u=(t*.17+i/n)%1,h=u*6.283,x=Math.cos(h)*1.12,z=.28+Math.sin(h)*.78;q.position.set(x,Math.abs(Math.sin(t*10+i*1.7))*.07,z);q.rotation.y=Math.atan2(-Math.sin(h)*1.12,Math.cos(h)*.78);q.rotation.z=Math.sin(t*10+i*1.7)*.09;q.load.visible=u<.5});
    c.flag.visible=c.call>.05;c.flag.scale.setScalar(Math.max(.001,back(c.call)));if(c.flag.visible)flap(c.flag,t);
    c.z.m.visible=nap;if(nap){const u=(p*.22)%1;c.z.m.position.set(.42+u*.18,c.h*.86+u*.5,.2);c.z.m.scale.setScalar(.5+u*.5);c.z.m.material.opacity=Math.sin(u*3.14)*.55;c.z.m.material.color.copy(ink)}});
   drift+=dt*(.05+heat*.3);motes.material.color.set(night>.4?'#ffcf86':'#ffffff').multiplyScalar(mix(1.05,1.9,night));mp.forEach(([x,y,z,q],i)=>{const e=(x+drift*q+900)%18-9,v=(.01+.009*q)*(.55+.45*Math.sin(t*q+i*2))*mix(.6,1,night);MM.makeScale(v,v,v).setPosition(e,y+Math.sin(t*.35*q+i)*.3,z);motes.setMatrixAt(i,MM)});motes.instanceMatrix.needsUpdate=true;
   dust.mat.color.copy(bg).multiplyScalar(night>.5?1.25:1.02);dust.step(dt);bits.step(dt)},
  cheer:id=>{const c=crew.get(id);if(c){c.party=7;bits.burst(c.x,1.1,c.z0+.2)}}}}
