// The phone on a desk, for the film and the pictures. Its screen shows the real world, drawn first into a texture.
import {T,clamp,mix,smooth,put,box,cyl,mesh,solid,join} from './kit.js';
export const SCREEN=2.1; // width of the phone's screen for a height of 1
export default function desk(){
 const s=new T.Scene,sun=new T.DirectionalLight('#fff',2),fill=new T.HemisphereLight('#fff','#888',1.5),glow=new T.PointLight('#fff',0,7,1.6),wall=new T.MeshBasicMaterial(),V=(x,y,z)=>new T.Vector3(x,y,z);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:7,bottom:-5,near:1,far:40});sun.shadow.normalBias=.02;sun.shadow.bias=-.0005;sun.shadow.radius=4;s.add(sun,sun.target,fill,glow);
 const add=(m,x=0,y=0,z=0,ry=0)=>{m.position.set(x,y,z);m.rotation.y=ry;s.add(m);return m};
 const back=new T.Mesh(new T.PlaneGeometry(60,30),wall);back.position.set(0,6,-7);s.add(back);
 add(mesh(box(26,.4,11,'#dcb48a',{round:.1,top:'#ecca9f'})),0,-.2,.2);
 // keyboard
 const K=[box(3.5,.13,1.3,'#f6ead6',{round:.3})];for(let r=0;r<4;r++)for(let c=0;c<11;c++){if(r===3&&c>2&&c<8){if(c===3)K.push(put(box(1.46,.1,.24,'#fffaf0',{round:.25}),0,.1,.44));continue}K.push(put(box(.26,.1,.24,r===1&&c===10?'#ea6350':r===0&&c===0?'#f4bd3c':'#fffaf0',{round:.25}),-1.5+c*.3,.1,-.44+r*.293))}
 add(mesh(K),-2.75,.065,2.15,.16);
 // laptop, further back
 const L=new T.Group,lines=[];L.add(mesh([put(box(3.7,.1,2.3,'#4b4f5c',{round:.3}),0,.05,1.1),put(box(3.7,2.4,.09,'#3a3e4a',{round:.3}),0,1.25,-.12,0,1,-.16)]));
 for(let i=0;i<8;i++)lines.push(put(box([1.6,2.2,1.1,2.5,1.9,.8,2.1,1.4][i],.08,.02,['#7fe0a8','#fff1dc','#f4bd3c','#fff1dc','#fff1dc','#ff8a6e','#fff1dc','#7fe0a8'][i]),-1.45+[1.6,2.2,1.1,2.5,1.9,.8,2.1,1.4][i]/2,2.05-i*.23,.06-i*-.037-.12,0,1,-.16));L.add(mesh(lines,new T.MeshBasicMaterial({vertexColors:true}),false));add(L,-3.7,0,-2.2,.3);
 // mug
 const mug=mesh([cyl(.44,.38,.86,'#e0705a',40),put(new T.TorusGeometry(.25,.07,12,28).toNonIndexed(),.5,.02,0)].map((g,i)=>{if(i){g.deleteAttribute('uv');const n=g.attributes.position.count,c=new Float32Array(n*3),k=new T.Color('#e0705a');for(let v=0;v<n;v++)c.set([k.r,k.g,k.b],v*3);g.setAttribute('color',new T.BufferAttribute(c,3))}return g}));add(mug,2.55,.43,-.35,-.5);
 const top=mesh(cyl(.38,.38,.02,'#4a2a22',40));top.position.y=.425;mug.add(top);
 // a notebook and a pencil
 add(mesh([box(1.5,.1,1.9,'#2f7f7c',{round:.2}),put(box(1.42,.08,1.84,'#fffaf0',{round:.1}),.05,-.015,.0)]),3.35,.06,2.1,-.28);const pen=add(mesh([put(cyl(.045,.045,1.2,'#f4bd3c',6),0,0,0,0,1,0,1.571),put(cyl(.045,.004,.14,'#f3d9b4',6),.67,0,0,0,1,0,1.571)]),3.3,.16,2.05,.75);
 // the phone, leaning back in a wooden stand, on its charging cable
 const W=SCREEN+.16,H=1.12,R=.13,o=new T.Shape;o.moveTo(-W/2+R,-H/2);o.lineTo(W/2-R,-H/2);o.quadraticCurveTo(W/2,-H/2,W/2,-H/2+R);o.lineTo(W/2,H/2-R);o.quadraticCurveTo(W/2,H/2,W/2-R,H/2);o.lineTo(-W/2+R,H/2);o.quadraticCurveTo(-W/2,H/2,-W/2,H/2-R);o.lineTo(-W/2,-H/2+R);o.quadraticCurveTo(-W/2,-H/2,-W/2+R,-H/2);
 const phone=new T.Group,body=new T.Mesh(new T.ExtrudeGeometry(o,{depth:.07,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:4,curveSegments:16}),new T.MeshLambertMaterial({color:'#17181d'}));body.position.z=-.095;body.castShadow=true;
 const glass=new T.ShaderMaterial({uniforms:{t:{value:null}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 u;uniform sampler2D t;void main(){vec2 p=abs(u-.5)*vec2(${SCREEN.toFixed(2)},1.)-vec2(${(SCREEN/2-.09).toFixed(3)},.41);if(length(max(p,0.))>.09)discard;vec3 c=texture2D(t,u).rgb;gl_FragColor=vec4(pow(c,vec3(2.2)),1.);}`});
 const face=new T.Mesh(new T.PlaneGeometry(SCREEN,1),glass);face.position.z=.001;phone.add(body,face);phone.position.set(0,.8,0);phone.rotation.x=-.2;s.add(phone);
 add(mesh([put(box(1.5,.2,.95,'#a8653f',{round:.25,top:'#c07a4e'}),0,.1,-.12),put(box(1.5,.16,.12,'#a8653f',{round:.3,top:'#c07a4e'}),0,.26,.24),put(box(.9,.95,.12,'#a8653f',{round:.3,top:'#c07a4e'}),0,.62,-.3,0,1,-.2)]));
 const cable=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(1.13,.8,-.04),V(1.45,.72,-.1),V(1.62,.2,-.4),V(1.75,.05,-1.2),V(3.2,.05,-2.2),V(6,.05,-2.6)]),60,.032,8),new T.MeshLambertMaterial({color:'#fff6ea'}));cable.castShadow=true;s.add(cable);
 const n=V(0,Math.sin(.2),Math.cos(.2)),cam=new T.PerspectiveCamera(20,16/9,.5,60),at=V(0,.8,0),far=V(-2.1,2.75,9.3),lookFar=V(-.1,.72,0),look=new T.Vector3;
 return{scene:s,cam,glass,
  // p: 0 the whole desk, 1 the phone's screen as wide as the picture
  set(p,A,light,t){const e=smooth(p),d=SCREEN/A/2/Math.tan(Math.PI/18);cam.aspect=A;cam.position.copy(at).addScaledVector(n,d);const q=e*e*.35+e*.65;cam.position.lerpVectors(far,cam.position.clone(),q);cam.position.x+=Math.sin(t*.5)*.05*(1-e);look.lerpVectors(lookFar,at,q);cam.lookAt(look);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   const {bg,sc,si,sky,gr,fi,night,az}=light;wall.color.copy(bg).lerp(sky,.12).multiplyScalar(mix(.97,.8,night));s.background=wall.color;sun.color.copy(sc);sun.intensity=si*mix(.86,.5,night);sun.position.set(Math.sin(az)*9,7,6);fill.color.copy(sky);fill.groundColor.copy(gr);fill.intensity=fi*mix(1,.62,night);glow.color.copy(bg).lerp(sc,.4);glow.position.set(0,1,1.4);glow.intensity=night*2.6;
   return{at:cam.position.distanceTo(at),range:.55,power:2.9*(1-smooth(clamp((p-.55)/.4)))}}}}
