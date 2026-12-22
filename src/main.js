// Reads the state, turns it into D (what the world draws), and runs the camera, the light and the text.
import {T,Lens,contactMat,daylight,clamp,mix,smooth} from './kit.js';
import stones from './world.js';import {demo} from './demo.js';import {day,LENGTH} from './film.js';import makeDesk,{SCREEN} from './desk.js';
const Q=new URLSearchParams(location.search),FILM=Q.has('film'),DEMO=location.protocol==='file:'||Q.has('demo'),$=c=>document.querySelector(c),pad=n=>String(n).padStart(2,'0');
if(FILM){let s=7;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const root=$('#stones'),hud=$('#hud'),lens=new Lens($('canvas')),cam=new T.PerspectiveCamera(20,2,1,90),world=stones();

// ---- state in, D out
let D=null,event=null,before={},problem='',quiet=0;const clip=x=>x.length>42?x.slice(0,41).trim()+'…':x,hour=x=>+x.slice(0,2)+x.slice(3,5)/60;
function take(s){
 const crew=(s.agents||[]).map(a=>({...a,id:a.id||a.name+a.project})).sort((a,b)=>a.id<b.id?-1:1);
 crew.forEach(a=>{if(before[a.id]&&before[a.id]!=='idle'&&a.status==='idle'&&(!FILM||a.id==='web3'&&before[a.id]==='waiting'||s.late)){event={id:a.id,at:Date.now()};world.cheer(a.id)}});before=Object.fromEntries(crew.map(a=>[a.id,a.status]));
 D={crew,event:FILM?null:event,stamp:FILM?1:Date.now(),fill:s.today||0,best:!!s.best,week:s.week,next:s.next,piles:(s.piles||[]).slice(0,2).map(p=>({label:p.label,items:p.items.map(clip)})),
  day:(s.calls||[]).map(c=>({h:hour(c.at),at:c.at,title:clip(c.title)})).sort((a,b)=>a.h-b.h)}}
async function poll(){if(DEMO){take(demo());return}
 try{const r=await fetch('api/state'+location.search,{cache:'no-store'});if(!r.ok)throw 0;take(await r.json());problem='';quiet=Date.now()}catch{if(Date.now()-quiet>20000)problem='Computer offline'}}

// ---- text round the edge. It waits for the camera to arrive before it says what you are looking at.
const text=(c,v)=>{const e=$(c);if(e.textContent!==v)e.textContent=v};let shown='',cap=0,wideA=1,age=0;
let bare=0;function board(dt,date,clock,h,f,wait){
 const none=!D.crew.length&&f.wide,name=problem||f.name||(none?'No agents running':''),what=problem?'':f.what||(none?'They appear here when you start one':''),key=name+(f.wide?'w':'');if(key!==shown){cap=Math.max(0,cap-dt*4.5);if(cap===0){shown=key;age=0}}else{age+=dt;if(age>wait)cap=Math.min(1,cap+dt*2.4)}
 if(key===shown){text('.name',name);text('.what',what);$('.focus').classList.toggle('left',f.side==='left');$('.focus').classList.toggle('mid',!!f.wide)}
 $('.focus').style.opacity=smooth(cap);wideA=clamp(wideA+(f.wide?dt*1.4:-dt*3));for(const e of document.querySelectorAll('.wide'))e.style.opacity=smooth(wideA)*(1-bare);$('.close').style.opacity=(1-smooth(wideA))*(1-bare);
 text('.time',clock);const e=D.day.find(e=>e.h>h-.2);document.querySelectorAll('.date').forEach(q=>q.textContent=date);text('.call',e?e.at+'  '+e.title:'');
 $('.week').style.display=D.week==null?'none':'';if(D.week!=null){text('.week b',Math.round(D.week*100)+'%');$('.week i').style.width=D.week*100+'%'}
 text('.today span',D.best?'Best day this week':'Today vs best day');text('.today b',Math.round(D.fill*100)+'%');$('.today i').style.width=D.fill*100+'%'}

// ---- light and floor
const sun=new T.DirectionalLight('#fff',2),fill=new T.HemisphereLight('#fff','#888',1.5),shade=new T.ShadowMaterial({transparent:true,opacity:.4,depthWrite:true}),floor=new T.Mesh(new T.PlaneGeometry(160,160).rotateX(-Math.PI/2),shade);
const S=FILM?2048:1024;sun.castShadow=true;sun.shadow.mapSize.set(S,S);Object.assign(sun.shadow.camera,{left:-12.5,right:12.5,top:10,bottom:-10,near:1,far:60});sun.shadow.normalBias=.035;sun.shadow.bias=-.0006;sun.shadow.radius=3.2;floor.receiveShadow=true;floor.renderOrder=-1;world.scene.add(sun,sun.target,fill,floor);

let W=0,H=0,mist=.12,first=true,heat=.2,fade=0,crane=0,at=22,range=3,power=4;const look=new T.Vector3,pos=new T.Vector3,v=new T.Vector3,go={look:new T.Vector3,pos:new T.Vector3};
// A critically damped spring: the camera eases into a move as well as out of it.
function glide(at,speed,to,w,dt){for(const a of['x','y','z']){const d=at[a]-to[a],e=Math.exp(-w*dt),q=(speed[a]+w*d)*dt;speed[a]=(speed[a]-w*q)*e;at[a]=to[a]+(d+q)*e}}
function fit(){W=innerWidth;H=innerHeight;lens.size(W,H,FILM?devicePixelRatio:+(Q.get('scale')||Math.min(1.75,devicePixelRatio)));hud.style.zoom=clamp(Math.min(H/411,W/640),.7,3)}
// One frame. t: seconds, h: hour of the day, clock: the big numerals.
function frame({t,dt,h,clock,hudClock=clock,date,scene,speed=1.05,draw=true,wait=.9,screen=null}){
 const [bg,sc,si,sky,gr,fi,ink,night]=daylight(world.keys,h,FILM?.34:.01);world.scene.background=bg;sun.color.copy(sc);sun.intensity=si;fill.color.copy(sky);fill.groundColor.copy(gr);fill.intensity=fi;
 const up=h>5.6&&h<19,a=up?clamp((h-5.6)/13.4):((h<12?h+24:h)-19)/10.6,az=mix(-1.15,1.15,a);sun.position.set(Math.sin(az)*18,up?3.8+8.5*Math.sin(Math.PI*a):9,up?7+3*Math.sin(Math.PI*a):5);
 shade.color.copy(bg).multiplyScalar(.22).lerp(gr,.18);shade.opacity=mix(.42,.5,night);contactMat.color.copy(shade.color);contactMat.opacity=mix(.42,.55,night);root.style.color='#'+ink.getHexString();
 heat=mix(heat,clamp(D.crew.filter(a=>a.status==='busy').length/4),1-Math.exp(-dt));world.update({t,dt:first?6:dt,D,night,heat,ink,bg,clock,hour:h});
 const f=scene(),k=first?1:1-Math.exp(-dt*speed),A=screen?SCREEN:W/H,need=f.wide?2.1:1.5,fov=A<need?Math.min(70,Math.atan(Math.tan(f.fov*Math.PI/360)*need/A)*360/Math.PI):f.fov;
 if(first){look.copy(f.look);pos.copy(f.pos)}else{glide(look,go.look,f.look,speed*2.1,dt);glide(pos,go.pos,f.pos,speed*2.1,dt)}cam.fov=mix(first||cam.aspect!==A?fov:cam.fov,fov,k);cam.aspect=A;crane=first?0:mix(crane,clamp((pos.distanceTo(f.pos)-.9)*.24,0,1.9),1-Math.exp(-dt*2.2)); // lift over the others on the way
 cam.position.copy(pos);cam.position.x+=Math.sin(t*.11)*.05;cam.position.y+=crane+Math.sin(t*.083)*.03;cam.lookAt(look);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 at=mix(at,-v.copy(f.at||f.look).applyMatrix4(cam.matrixWorldInverse).z,first?1:1-Math.exp(-dt*speed*1.5));mist=mix(mist,f.wide?.12:1.25,k);range=mix(range,f.range,k);power=mix(power,f.power,k);
 board(dt,date,hudClock,h,f,wait);first=false;if(draw)lens.render(world.scene,cam,{at,range,power,seed:Math.floor(t*8)%7,fade:smooth(fade),lift:mix(.075,.02,night),haze:bg,mist,tint:sky.clone().multiplyScalar(.42).lerp(gr,.3)},screen&&screen.target);
 if(draw&&screen)screen.show({bg,sc,si,sky,gr,fi,night,az,ink},f)}

// ---- live: about 30 frames a second is plenty, and keeps an old phone cool
let was=0,shift=0,drag=null;
function live(ms){requestAnimationFrame(live);if(document.hidden||!D||ms-was<31)return;const dt=Math.min(.1,(ms-was)/1000),d=new Date(),h=((d.getHours()+d.getMinutes()/60+shift)%24+24)%24,t=ms/1000;was=ms;fade=Math.min(1,fade+dt);if(!drag)shift=Math.abs(shift)<.02?0:shift*Math.exp(-dt*1.2);
 frame({t,dt,h,clock:pad(Math.floor(h))+':'+pad(Math.floor(h%1*60+.001)),date:d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}),scene:()=>world.shot(t,D,h)})}
// drag up or down to run the day forwards and back
// a tap, not a drag, goes in and out of full screen
let down=[0,0];root.onclick=async e=>{if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>12||!root.requestFullscreen)return;try{if(document.fullscreenElement)await document.exitFullscreen();else{await root.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('landscape')}}catch{}};
root.onpointerdown=e=>{down=[e.clientX,e.clientY];drag={y:e.clientY,s:shift}};root.onpointermove=e=>{if(drag)shift=clamp(drag.s-(e.clientY-drag.y)/H*24,-12,12)};root.onpointerup=root.onpointercancel=()=>drag=null;

// ---- film: tools/film.mjs asks for one frame at a time. desk: 0 the whole desk, 1 the phone's screen fills the picture
let studio=null,after=9;
function onDesk(p,t){
 if(!studio){const c=document.createElement('canvas');c.width=1680;c.height=800;const text=new T.CanvasTexture(c),target=new T.WebGLRenderTarget(1680,800,{depthBuffer:false}),both=new T.WebGLRenderTarget(1680,800,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:8});
  studio={desk:makeDesk(),c,text,target,both,add:new T.ShaderMaterial({uniforms:{a:{value:target.texture},b:{value:text}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D a,b;void main(){vec4 t=texture2D(b,u);gl_FragColor=vec4(mix(texture2D(a,u).rgb,t.rgb/max(t.a,.001),t.a),1.);}',depthTest:false})}}
 const o=studio;return{target:o.target,show(light,f){
  const x=o.c.getContext('2d'),w=o.c.width,h=o.c.height,k=h/411;x.clearRect(0,0,w,h);x.fillStyle='#'+light.ink.getHexString();const say=(s,size,weight,y,right)=>{x.font=`${weight} ${size*k}px Fig`;x.textAlign=right?'right':'left';x.fillText(s,right?w-30*k:30*k,y*k)};
  if(f.wide)say(document.querySelector('.date').textContent,14,600,34);else{say($('.time').textContent,44,600,56);const r=f.side!=='left';say(f.name,30,600,362,r);say(f.what,16,500,386,r)}o.text.needsUpdate=true;
  lens.pass(o.add,o.both);o.desk.glass.uniforms.t.value=o.both.texture;const q=o.desk.set(p,W/H,light,t);
  lens.render(o.desk.scene,o.desk.cam,{...q,seed:1,fade:1,lift:.02,haze:light.bg,mist:0,tint:light.sky.clone().multiplyScalar(.5).lerp(light.gr,.3)})}}}
const cover=document.createElement('canvas');cover.id='cover';
function film(i,fps,draw,still){const t=i/fps,s=day(t),p=still??s.desk,was=i?day((i-1)/fps).desk!=null:p!=null,next=day((i+1)/fps).desk!=null;fade=1;take(s.state);
 // moving in or out of the phone: hold the last picture on top and let it dissolve
 if(still==null&&was!==(p!=null)){cover.width=lens.r.domElement.width;cover.height=lens.r.domElement.height;cover.getContext('2d').drawImage(lens.r.domElement,0,0);after=0}else after+=1/fps;cover.style.opacity=1-smooth(after/.4);
 bare=clamp(bare+(p!=null?4:-2)/fps);if(i===0)bare=p!=null?1:0;
 frame({t,dt:1/fps,h:s.h,clock:s.clock,hudClock:s.hud,date:'Monday',draw:draw||next!==(p!=null),speed:1.75,wait:.8,screen:p!=null?onDesk(p,t):null,scene:()=>({...world.stage(s.q,s.u,D,s.h),...(s.q.name&&!(t-s.q.at>s.q.s*(s.q.until||1))?{name:s.q.name,what:s.q.what}:{})})});if(still!=null)hud.style.display='none'}

Promise.all(['600 66px Fig','700 40px Fig'].map(f=>document.fonts.load(f,'0123'))).then(async()=>{fit();if(FILM){$('canvas').after(cover);window.film={length:LENGTH,frame:film};return}addEventListener('resize',fit);await poll();setInterval(poll,DEMO?1000:4000);requestAnimationFrame(live)});
