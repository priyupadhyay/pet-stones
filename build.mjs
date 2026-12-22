// Puts everything into one file, dist/index.html.
import {build} from 'esbuild';import fs from 'fs';import opentype from 'opentype.js';
const at=f=>new URL(f,import.meta.url),font=(p,f)=>at(`node_modules/${p}/files/${f}`);
// The clock is cut from the outlines of the Anton typeface.
const raw=fs.readFileSync(font('@fontsource/anton','anton-latin-400-normal.woff')),anton=opentype.parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)),DIGITS={};
const box=anton.charToGlyph('0').getPath(0,0,1000).getBoundingBox(),k=4/(box.y2-box.y1),r=v=>Math.round(v*k*1e4)/1e4;
for(const c of '0123456789'){const p=anton.charToGlyph(c).getPath(0,0,1000),b=p.getBoundingBox(),X=v=>r(v-b.x1),Y=v=>r(box.y2-v);DIGITS[c]={w:r(b.x2-b.x1),d:p.commands.filter(q=>q.type!=='Z').map(q=>[q.type,...(q.x1!=null?[X(q.x1),Y(q.y1)]:[]),...(q.x2!=null?[X(q.x2),Y(q.y2)]:[]),X(q.x),Y(q.y)])}}
const js=(await build({define:{DIGITS:JSON.stringify(DIGITS)},entryPoints:[at('src/main.js').pathname],bundle:true,minify:true,format:'iife',target:'chrome110',write:false,legalComments:'inline'})).outputFiles[0].text.replaceAll('</script','<\\/script');
const fig=fs.readFileSync(font('@fontsource-variable/figtree','figtree-latin-wght-normal.woff2')).toString('base64'),css=`@font-face{font-family:Fig;font-weight:300 900;src:url(data:font/woff2;base64,${fig})}\n`+fs.readFileSync(at('src/page.css'),'utf8');
const page=fs.readFileSync(at('src/page.html'),'utf8').replace('/*CSS*/',()=>css).replace('<!--JS-->',()=>`<script>${js}</script>`);
fs.mkdirSync(at('dist'),{recursive:true});fs.writeFileSync(at('dist/index.html'),page);console.log('dist/index.html',Math.round(page.length/1024)+' KB');
