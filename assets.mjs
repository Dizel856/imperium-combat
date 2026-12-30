import {Resvg} from '@resvg/resvg-js';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import V from './visuals.js';
await mkdir('dist/assets',{recursive:true});
const svg=(w,h,inside)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inside}</svg>`;
const glyph=(path,color,x,y,size)=>`<g transform="translate(${x} ${y}) scale(${size/24})"><path d="${path}" stroke="${color}" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"/></g>`;
const png=async(name,w,h,inside)=>writeFile('dist/assets/'+name+'.png',new Resvg(svg(w,h,inside)).render().asPng());
let x=0,icons='';
for(const s of V.stats){icons+=glyph(s.path,s.color,x+10,26,31);if(x)icons+=`<path d="M${x} 16v54" stroke="#34404e" stroke-width="2"/>`;x+=s.width;}
for(const [name,col] of [['stats','#465668'],['stats-active','#e8c77f']])await png(name,500,86,`<rect x="2" y="2" width="496" height="82" rx="15" fill="#141b24" stroke="${col}" stroke-width="4"/>${icons}`);
for(const c of Object.values(V.conditions))await png(c.id,96,96,`<circle cx="48" cy="48" r="45" stroke="${c.color}" stroke-width="5" fill="#171c25"/>${glyph(c.path,c.color,19,19,58)}`);
// Original heraldic double-headed eagle, not a copy of a published logo.
await png('imperial-eagle',800,340,`<defs><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fff0ba"/><stop offset=".5" stop-color="#d7ab54"/><stop offset="1" stop-color="#87602b"/></linearGradient></defs><g fill="url(#gold)" stroke="#f1d29a" stroke-width="2" stroke-linejoin="round">
<path d="M400 82 423 118 440 193 421 253 400 282 379 253 360 193 377 118Z"/>
<path d="M390 116 365 58 330 38 296 48 282 69 310 75 324 63 344 78 354 117 314 140 355 171Z M410 116 435 58 470 38 504 48 518 69 490 75 476 63 456 78 446 117 486 140 445 171Z"/>
<path d="M362 149 278 108 26 37 70 99 244 152 49 113 90 166 267 191 77 178 117 219 291 221 119 231 165 263 315 247 184 274 231 297 330 269 370 216Z M438 149 522 108 774 37 730 99 556 152 751 113 710 166 533 191 723 178 683 219 509 221 681 231 635 263 485 247 616 274 569 297 470 269 430 216Z"/>
<path d="M378 252 343 292 372 287 400 327 428 287 457 292 422 252Z"/></g><g fill="#30231a"><circle cx="318" cy="55" r="4"/><circle cx="482" cy="55" r="4"/></g>`);

// Raster action icon for the Owlbear toolbar (SVG can fail in the action slot).
const toolbar=await readFile('icon.svg','utf8');
await writeFile('dist/icon.png',new Resvg(toolbar,{fitTo:{mode:'width',value:128}}).render().asPng());
