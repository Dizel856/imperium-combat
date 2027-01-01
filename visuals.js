(function(root){
const stats=[
 {key:'w',title:'Раны',width:130,color:'#f19192',path:'M12 20S3 14 3 8.5C3 3 9 2 12 7c3-5 9-4 9 1.5C21 14 12 20 12 20Z'},
 {key:'s',title:'Шок',width:130,color:'#f6c35c',path:'M13 2 4 14h7L10 22l10-12h-7Z'},
 {key:'d',title:'Защита',width:80,color:'#9acdf6',path:'M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z M8 11l3 3 5-5'},
 {key:'r',title:'Стойкость',width:80,color:'#b9c6cf',path:'M3 8h18l-4 5h-5v4l5 3H7l5-3v-4H7Z M7 4h10'},
 {key:'det',title:'Решимость',width:80,color:'#cab0ed',path:'M12 2v20 M5 8l7-6 7 6 M4 15l8 7 8-7 M4 3v4 M20 3v4'}
];
const conditions={
 Wounded:{id:'wounded',color:'#e78385',path:'M3 9l6-6 12 12-6 6z M7 7l10 10 M9 5l10 10 M5 9l10 10',tip:'Если есть раны: +1 DN ко всем проверкам.'},
 Exhausted:{id:'exhausted',color:'#ebc063',path:'M3 6h16v12H3z M21 10v4 M6 12h5',tip:'Только ходьба, ползание, базовое боевое действие или отход. Решимость недоступна; полученный шок превращается в смертельные раны.'},
 Dying:{id:'dying',color:'#f69f8b',path:'M4 3h16 M4 21h16 M7 3v4l5 5-5 5v4 M17 3v4l-5 5 5 5v4',tip:'Падает с ног, получает памятную травму; только ползание, отход или базовое боевое действие. Следующие раны могут вызвать тяжёлую травму.'},
 Prone:{id:'prone',color:'#9ec8e8',path:'M2 20h20 M5 14a3 3 0 1 0 6 0 3 3 0 0 0-6 0 M11 17h8l3-4 M15 17l-3-5',tip:'Защита −2 от атак в пределах 5 м; +1 от атак с 6 м и далее. Вставание ограничивает перемещение.'},
 Bleeding:{id:'bleeding',color:'#ff6b76',path:'M12 2C8 8 4 11 4 15a8 8 0 0 0 16 0c0-4-4-7-8-13Z M8 15q0 4 4 4',tip:'1 смертельная рана за уровень в конце своего хода. Остановка: Выносливость DN 4 или Медика.'},
 Hindered:{id:'hindered',color:'#e5b76d',path:'M4 5h16 M4 12h16 M4 19h16 M8 2v6 M15 9v6 M10 16v6',tip:'Повышает DN всех проверок на уровень эффекта; обычно до конца следующего хода.'},
 Vulnerable:{id:'vulnerable',color:'#f2a578',path:'M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z M12 3l-3 7 6 3-3 9',tip:'Снижает Защиту на уровень эффекта (минимум 1); обычно до конца следующего хода.'},
 'On Fire':{id:'fire',color:'#ffa059',path:'M12 2c2 5 8 6 8 13a8 8 0 0 1-16 0c0-4 2-7 4-9l1 6 3-10Z M12 14c-4 5 3 9 4 4',tip:'1d3 смертельных ран в начале хода. Можно упасть и тушить огонь Атлетикой DN 3; иначе Воля DN 3 или Затруднение.'},
 Restrained:{id:'restrained',color:'#b8bada',path:'M9 8l4-4a4 4 0 0 1 6 6l-4 4 M15 16l-4 4a4 4 0 0 1-6-6l4-4 M8 16l8-8',tip:'Нельзя использовать перемещение; Защита −2.'},
 Blinded:{id:'blinded',color:'#c6b6f3',path:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z M3 3l18 18',tip:'+4 DN к проверкам, связанным со зрением, включая боевые. Заменяет меньшие штрафы за зрение.'},
 Staggered:{id:'staggered',color:'#d7b4e7',path:'M3 4l6 4-5 4 8 3-4 6 M15 3l6 4-5 4 5 4',tip:'Скорость ×½, нельзя бежать или спринтовать; обычно до конца следующего хода.'},
 Dead:{id:'dead',color:'#e2e5ea',path:'M5 15V9a7 7 0 0 1 14 0v6l-3 2v4H8v-4z M8 11h2 M14 11h2 M12 15v2 M10 21v-3 M14 21v-3',tip:'Мёртв: не участвует в очереди ходов.'}
};
const condition=c=>conditions[String(c).split(' · ')[0]]||{id:'unknown',color:'#ccc',path:'M12 4v10 M12 19v1',tip:'Эффект уточняет мастер.'};
const values=(t,K,view='full')=>[view==='limited'?t.wounds:t.wounds+'/'+t.maxWounds,view==='limited'?t.shock:t.shock+'/'+t.maxShock,K.effective(t).defence,t.resilience,t.determination].map(String);
const card={width:500,height:86,worldWidth:2.05,topGap:.22};
function geometry(b,dpi){const ratio=dpi*card.worldWidth/card.width;return {ratio,width:card.width*ratio,height:card.height*ratio,left:b.center.x-card.width*ratio/2,top:b.max.y+dpi*card.topGap};}
function statusPosition(b,dpi,index){const size=dpi*.30;return {x:b.max.x-size*.22-Math.floor(index/4)*size,y:b.min.y+size*.35+(index%4)*size*1.04,size};}
function transition(from,to){if(from===null||from===undefined||to===from)return null;if(!from&&to)return {kind:'start',round:to};if(from&&!to)return {kind:'end',round:0};if(to>from)return {kind:'round',round:to};return null;}
const api={stats,conditions,condition,values,card,geometry,statusPosition,transition};
if(typeof module!=='undefined')module.exports=api;else root.ImperiumVisuals=api;
})(typeof window!=='undefined'?window:globalThis);

