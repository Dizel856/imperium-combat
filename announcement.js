import OBR from '@owlbear-rodeo/sdk';
const q=new URLSearchParams(location.search),kind=q.get('kind'),round=Math.max(1,Number(q.get('round'))||1);
const format=n=>n===1?'ПЕРВЫЙ РАУНД':n===2?'ВТОРОЙ РАУНД':n===3?'ТРЕТИЙ РАУНД':'РАУНД '+n;
document.getElementById('title').textContent=kind==='start'?'БОЙ НАЧАЛСЯ':kind==='end'?'БОЙ ЗАВЕРШЁН':format(round);
document.getElementById('subtitle').textContent=kind==='start'?'РАУНД I':kind==='round'?'БОЙ ПРОДОЛЖАЕТСЯ':'';
OBR.onReady(()=>setTimeout(()=>OBR.modal.close(q.get('id')).catch(console.warn),2800));
