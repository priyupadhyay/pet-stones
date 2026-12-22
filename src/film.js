// One working day in under a minute, frame by frame, for tools/film.mjs. Each row is a shot: what the camera shows, how long, and the hour of the day.
import {CAST,EXTRA} from './demo.js';import {clamp,mix,smooth} from './kit.js';
const SHOTS=[
 {k:'wide',s:5.6,h:[8.984,8.985],back:[0,0],desk:[-.8,1],until:.5,name:'My AI agents at work',what:'on an old phone, on my desk'},
 {k:'wide',s:4,h:[8.985,9.015],back:[0,.45],live:true},
 {k:'agent',id:'captain',s:5.4,h:[9.5,9.55],doing:'Running commands',from:.5},
 {k:'agent',id:'web1',s:4.4,h:[10.7,10.75],doing:'Reading',from:2.4},
 {k:'agent',id:'agy',s:5,h:[11.9,11.95],doing:'Thinking',from:.6},
 {k:'agent',id:'web2',s:4.2,h:[13.2,13.25],doing:'Searching the web',from:4.0},
 {k:'pile',key:'~1',s:3.8,h:[14.4,14.45]},
 {k:'agent',id:'captain',s:4.8,h:[15.9,15.95],doing:'Directing helpers',from:0},
 {k:'wait',id:'web3',s:4.6,h:[17.3,17.35]},
 {k:'done',id:'web3',s:3.8,h:[18.1,18.15]},
 {k:'wide',s:4.6,h:[20.6,20.7],back:[.6,.4]},
 {k:'wide',s:5.4,h:[32.985,32.985],blend:4.4,back:[.4,0]},
 {k:'wide',s:3.2,h:[32.985,32.985],back:[0,0],desk:[1,0]}];
let at=0;SHOTS.forEach(q=>{q.at=at;at+=q.s});export const LENGTH=at;
const BUSY={web1:'Editing',web2:'Running commands',codex:'Running commands',agy:'Running commands',captain:'Running commands'};
const pad=n=>String(Math.floor(n)).padStart(2,'0'),clock=h=>{const m=Math.floor((h%24)*60+.01);return pad(m/60)+':'+pad(m%60)};
export function day(t){
 const i=Math.max(0,SHOTS.findLastIndex(q=>q.at<=t)),q=SHOTS[i],age=t-q.at,u=clamp(age/q.s),own=mix(...q.h,u),h=i?mix(SHOTS[i-1].h[1],own,smooth(age/(q.blend||1.9))):own;
 const morning=h>30||h<9.2,part=h>30?0:clamp((h-9)/11),n=Date.now()/1000,asked=q.k==='wait',done=i>SHOTS.findIndex(q=>q.k==='wait');
 const agents=CAST.map((a,j)=>{const star=CAST.find(c=>c.id===q.id),off=star&&star.project===a.project&&star.id!==a.id; // in a close-up the neighbours put their tools down
  let doing=a.id in BUSY&&!off&&!(h>18.6+j*.24)?BUSY[a.id]:null,status=doing?'busy':'idle',from;
  if(a.id==='web3'){status=asked?'waiting':done||morning?'idle':'busy';doing=status==='busy'&&!off?'Editing':null;if(off&&status==='busy')status='idle'}
  const last=SHOTS[i-1];if(last&&last.doing&&last.id===a.id&&q.id!==a.id&&h<18){doing=last.doing;status='busy';from=last.at-last.from} // keeps its tool until it is out of view
  if(q.id===a.id&&q.doing){doing=q.doing;status='busy';from=q.at-q.from}
  return{...a,status,doing,from,reason:'Wants to run a command',helpers:doing==='Directing helpers'?5:0,since:a.id==='inbox'||a.id==='notes'||a.id==='pi'||h>19.5?0:n,work:(2e4+part*4.2e5*[.5,0,0,1,.7,.8,.55,.35,.2][j])}});
 const u2=q.back?mix(...q.back,smooth(u)):u;
 return{i,q,u:u2,desk:q.desk?clamp(mix(...q.desk,u)):null,h:h%24,clock:clock(q.live?h:q.h[0]),hud:clock(h),state:{...EXTRA,late:h>18.6&&h<24,week:mix(.9,.72,part),today:mix(.12,1,part),best:part>=1,next:null,agents}}}
