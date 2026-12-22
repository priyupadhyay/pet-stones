// Made-up agents, so the page runs with no setup. This is also the shape that /api/state must return.
const now=()=>Date.now()/1000,DOES=['Running commands','Reading','Editing','Thinking','Searching the web','Directing helpers'];
export const CAST=[
 {id:'captain',name:'captain',tool:'Claude Code',project:'home',lead:true},{id:'inbox',name:'inbox',tool:'Claude Code',project:'home'},{id:'notes',name:'notes',tool:'Claude Code',project:'home'},
 {id:'web1',name:'flaky tests',tool:'Claude Code',project:'webshop'},{id:'web3',name:'login page',tool:'Claude Code',project:'webshop'},{id:'web2',name:'faster search',tool:'Claude Code',project:'webshop'},
 {id:'agy',name:'Antigravity',tool:'Antigravity',project:'mobile-app'},{id:'codex',name:'Codex',tool:'Codex',project:'docs'},{id:'pi',name:'Pi',tool:'Pi',project:'docs'}];
export const EXTRA={calls:[{at:'11:30',title:'Design review'},{at:'16:00',title:'Demo with the team'},{at:'21:30',title:'Weekly planning'}],
 piles:[{label:'on your desk',items:['Pick a name for the new plan','Approve the refund email','Reply to the podcast invite','Choose the launch date','Review the privacy page','Book the offsite','Sign off the new logo','Pick the demo date','Answer the survey']},
  {label:'to review',items:['Retry failed payments once','Cache search results','Dark mode for the settings page','Fix the timezone in invoices','Shorter sign-up form','Update the payment library','Faster image loading','Remove the old search page']}]};
export function demo(){const t=now(),r=Math.floor(t/24),ask=t%96>80;
 return{...EXTRA,week:.72,today:.35+.6*((t/600)%1),best:false,next:{at:'19:00',what:'check-in'},
  agents:CAST.map((a,i)=>{const busy=(r+i)%3===0||a.lead&&r%2===0,doing=DOES[(r+i)%6],wait=ask&&a.id==='web3';return{...a,status:wait?'waiting':busy?'busy':'idle',reason:wait?'Wants to run a command':null,doing:busy?doing:null,helpers:busy&&doing==='Directing helpers'?4:0,since:t-(i%2?4000:60),work:4e4*(i+1)}})}}
