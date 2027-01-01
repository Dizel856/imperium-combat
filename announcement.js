import OBR from '@owlbear-rodeo/sdk';
const q=new URLSearchParams(location.search),kind=['start','round','end'].includes(q.get('kind'))?q.get('kind'):'round',round=Math.max(1,Number(q.get('round'))||1);
const format=n=>n===1?'ПЕРВЫЙ РАУНД':n===2?'ВТОРОЙ РАУНД':n===3?'ТРЕТИЙ РАУНД':'РАУНД '+n;
const main=document.getElementById('announcement'),img=main.querySelector('img');
main.dataset.kind=kind;
document.getElementById('title').textContent=kind==='start'?'БОЙ НАЧАЛСЯ':kind==='end'?'БОЙ ЗАВЕРШЁН':format(round);
document.getElementById('subtitle').textContent=kind==='start'?'РАУНД I':kind==='round'?'БОЙ ПРОДОЛЖАЕТСЯ':'';
let started=false,ready=false,finished=false;
function close(){finished=true;if(ready)OBR.modal.close(q.get('id')).catch(console.warn);}
function start(){if(started)return;started=true;main.classList.add('playing');if(q.get('sound')==='1'){let enabled=true;try{enabled=localStorage.getItem('imperium-combat-sound-v1')!=='off';}catch{}if(enabled){const cue=new Audio('assets/cue-'+kind+'.wav?v=0.7.0');cue.volume=.45;cue.play().catch(()=>{});}}setTimeout(close,3650);}
if(typeof img.decode==='function')img.decode().then(start,start);else if(img.complete)start();else{img.addEventListener('load',start,{once:true});img.addEventListener('error',start,{once:true});}setTimeout(start,1800);
OBR.onReady(()=>{ready=true;if(finished)close();});

