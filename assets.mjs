import {Resvg} from '@resvg/resvg-js';
import {mkdir,writeFile,readFile,copyFile} from 'node:fs/promises';
import V from './visuals.js';
await mkdir('dist/assets',{recursive:true});
const svg=(w,h,inside)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inside}</svg>`;
const glyph=(path,color,x,y,size)=>`<g transform="translate(${x} ${y}) scale(${size/24})"><path d="${path}" stroke="${color}" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"/></g>`;
const png=async(name,w,h,inside)=>writeFile('dist/assets/'+name+'.png',new Resvg(svg(w,h,inside)).render().asPng());
let x=0,icons='';
for(const s of V.stats){icons+=glyph(s.path,s.color,x+10,26,31);if(x)icons+=`<path d="M${x} 16v54" stroke="#34404e" stroke-width="2"/>`;x+=s.width;}
for(const [name,col] of [['stats','#465668'],['stats-active','#e8c77f']])await png(name,500,86,`<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#283342"/><stop offset="1" stop-color="#101720"/></linearGradient></defs><rect x="2" y="2" width="496" height="82" rx="15" fill="url(#bg)" stroke="${col}" stroke-width="4"/><rect x="7" y="7" width="486" height="72" rx="11" fill="none" stroke="#9aa9b922" stroke-width="1.5"/>${icons}`);
for(const c of Object.values(V.conditions))await png(c.id,96,96,`<defs><radialGradient id="bg" cx=".35" cy=".25" r=".9"><stop stop-color="#303b49"/><stop offset="1" stop-color="#131b25"/></radialGradient></defs><circle cx="48" cy="48" r="45" stroke="${c.color}" stroke-width="4.5" fill="url(#bg)"/><circle cx="48" cy="48" r="39" stroke="#a4b6c528" stroke-width="1.5" fill="none"/>${glyph(c.path,c.color,19,19,58)}`);
// Generated original high-detail heraldic artwork, retained as a PNG.
await copyFile('art/imperial-eagle.png','dist/assets/imperial-eagle.png');
// The action icon is an alpha silhouette, never an opaque square.
const toolbar=await readFile('action-skull.svg','utf8');
await writeFile('dist/imperium-skull.png',new Resvg(toolbar,{fitTo:{mode:'width',value:128}}).render().asPng());
await import('./cues.mjs');

