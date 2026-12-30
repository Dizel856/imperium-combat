(function(root){'use strict';
const E=typeof module!=='undefined'?require('./engine.js'):root.Combat;
const C={stagger:'Staggered · Пошатывание',hinder:'Hindered · Затруднён',vulnerable:'Vulnerable · Уязвим',prone:'Prone · Сбит с ног',fire:'On Fire · Горит',restrain:'Restrained · Скован',exhaust:'Exhausted · Истощён',dead:'Dead · Мёртв'};
// Working descriptions supplied by the GM, checked against the rulebook mechanics.
const groups=[
[[11,12,13,14,15,16],'Пошатывание','1d3 ран; скорость ×½, без бега и спринта.','+1 рана за Славу.','stagger'],
[[21,22,23],'Ослабление','1d3 ран; Затруднение +1 DN.','+1 рана за Славу.','hinder'],
[[24,25,26],'Уязвимость','1d3 ран; −2 Защиты.','+1 рана за Славу.','vulnerable'],
[[31,32,33],'Смертельное ранение','1 смертельная рана.','+1 смертельная рана за Славу.','mortal'],
[[34,35,36],'Памятная травма','1 смертельная рана; выжившему — памятная травма.','+1 смертельная рана за Славу.','injury'],
[[41,42,43],'Тяжёлое ранение','1d3 смертельных ран.','+1 смертельная рана за Славу.','heavy'],
[[44,45],'Удар по окружающим','1 смертельная рана; находящиеся в ближнем контакте проверяют Ловкость DN 3, при провале падают.','За каждую Славу +1 смертельная рана и выбор: падение цели или +2 шока.','near'],
[[46],'Сокрушительный удар','1d3+1 смертельных ран; цель сбита с ног.','+1 обычная рана за Славу.','crush'],
[[51,52,53],'Шокирующий удар','1d6 шока; пошатывание.','+2 шока за Славу.','shock'],
[[54,55],'Возгорание','1d3+1 обычных ран; цель горит.','+1 рана за Славу.','fire'],
[[56],'Сковывающий удар','1d3+1 обычных ран.','+1 рана за Славу; при любой трате Славы цель скована.','restrain'],
[[61,62,63],'Разрушительное ранение','1d3+3 смертельных ран.','+1 смертельная рана за Славу.','ruin'],
[[64,65],'Детонация','1d6 ран; при наличии взрывчатки/боеприпасов ещё 1d3 смертельных ран.','За каждую Славу: дополнительная цель в 10 м или +1 рана всем целям.','blast'],
[[66],'Потеря конечности','1 смертельная рана; d6 определяет, кто выбирает конечность.','+1 смертельная рана за Славу.','limb']];
const table=Object.fromEntries(groups.flatMap(([keys,title,description,glory,type])=>keys.map(k=>[k,{title,description,glory,type}])));
const d6=(rng=Math.random)=>1+Math.floor(rng()*6),d3=(rng=Math.random)=>Math.ceil(d6(rng)/2);
function status(t,key,level=1,until=null){t.statusMeta??={};const existing=t.conditions.includes(key);const old=t.statusMeta[key];if(!existing)t.conditions.push(key);t.statusMeta[key]={level:existing?(old?.level||1)+level:level,until:existing&&(!old||old.until===null)?null:Math.max(old?.until||0,until||0)||null};}
function removeStatus(t,key){t.conditions=t.conditions.filter(x=>x!==key);if(t.statusMeta)delete t.statusMeta[key];}
function effective(t){const has=k=>t.conditions.includes(k),level=k=>has(k)?t.statusMeta?.[k]?.level||1:0;return {defence:Math.max(1,t.defence-Math.max(level(C.vulnerable),has(C.restrain)?2:0)),dn:level(C.hinder),speed:has(C.restrain)?0:has(C.stagger)?.5:1};}
function plan(s,key,options={},rng=Math.random){const row=table[key],target=s.tokens.find(t=>t.id===options.targetId&&!t.conditions.includes(C.dead));if(!row||!target)throw Error('Укажите живую цель и значение D66');const glory=E.int(options.glory,0,99),effects=[],rolls=[];const entry=id=>({id,normal:0,mortal:0,shock:0,statuses:[],injury:null});const a=entry(target.id);effects.push(a);const roll=(sides)=>{const n=sides===3?d3(rng):d6(rng);rolls.push(`d${sides}=${n}`);return n;};let chooser=null;
if(options.low){a.normal=1;return {key,title:'Крит без пробития',effects,rolls,glory:0,chooser};}
switch(row.type){case 'stagger':case 'hinder':case 'vulnerable':a.normal=roll(3)+glory;a.statuses.push([C[row.type],row.type==='vulnerable'?2:1]);break;
case 'mortal':case 'injury':case 'limb':a.mortal=1+glory;if(row.type==='injury')a.injury='Памятная травма (уточнить у мастера)';if(row.type==='limb'){chooser=roll(6)%2===0?'Игрок':'Мастер';a.injury='Потеря конечности';}break;
case 'heavy':a.mortal=roll(3)+glory;break;
case 'near':{const fall=E.int(options.fallGlory,0,glory);a.mortal=1+glory;a.shock=2*(glory-fall);if(fall)a.statuses.push([C.prone,1]);for(const id of new Set(options.failed||[])){if(id===target.id||!s.tokens.some(t=>t.id===id&&!t.conditions.includes(C.dead)))continue;const b=entry(id);b.statuses.push([C.prone,1]);effects.push(b);}break;}
case 'crush':a.mortal=roll(3)+1;a.normal=glory;a.statuses.push([C.prone,1]);break;
case 'shock':a.shock=roll(6)+2*glory;a.statuses.push([C.stagger,1]);break;
case 'fire':a.normal=roll(3)+1+glory;a.statuses.push([C.fire,1]);break;
case 'restrain':a.normal=roll(3)+1+glory;if(glory)a.statuses.push([C.restrain,1]);break;
case 'ruin':a.mortal=roll(3)+3+glory;break;
case 'blast':{const extra=[...new Set(options.extra||[])].filter(id=>id!==target.id&&s.tokens.some(t=>t.id===id&&!t.conditions.includes(C.dead)));if(extra.length>glory)throw Error('Для дополнительных целей не хватает Славы');for(const id of extra)effects.push(entry(id));for(const b of effects){b.normal=roll(6)+glory-extra.length;if((options.ammo||[]).includes(b.id))b.mortal=roll(3);}break;}}
return {key,title:row.title,effects,rolls,glory,chooser};}
function damage(t,normal,mortal,shock,converted=0){const exhausted=t.conditions.includes(C.exhaust)||t.shock>t.maxShock;const n=exhausted?0:E.int(converted,0,normal);let shockGain=shock+n;let mortalGain=mortal;if(exhausted){mortalGain+=shockGain;shockGain=0;}t.wounds=E.int(t.wounds+normal-n+mortalGain);t.shock=E.int(t.shock+shockGain);if(t.shock>t.maxShock&&!t.conditions.includes(C.exhaust))status(t,C.exhaust);return {wounds:normal-n+mortalGain,shock:shockGain,converted:n};}
function apply(s,p,choices={}){const details=[];for(const a of p.effects){const t=s.tokens.find(t=>t.id===a.id);if(!t||t.conditions.includes(C.dead))throw Error('Цель изменилась. Создайте новый расчёт.');const hit=damage(t,a.normal,a.mortal,a.shock,choices.converted?.[a.id]);for(const [key,level] of a.statuses){if([C.prone,C.fire,C.restrain].includes(key)&&t.conditions.includes(key))continue;const timed=[C.stagger,C.hinder,C.vulnerable].includes(key);status(t,key,level,timed?(t.turns||0)+(s.combat.active===t.id?2:1):null);}if(a.injury){if(p.chooser)t.injuries.push(`${a.injury}: ${String(choices.limb||'не указано').slice(0,80)} (выбор: ${p.chooser})`);else if(choices.survives!==false)t.injuries.push(a.injury);}details.push({id:t.id,name:t.name,...hit,warning:t.wounds>t.maxWounds?'Превышен предел ран — решение мастера':t.shock>t.maxShock?'Истощён':''});}return details;}
const api={C,table,d6,d3,status,removeStatus,effective,plan,damage,apply};if(typeof module!=='undefined')module.exports=api;else root.Critical=api;
})(typeof window!=='undefined'?window:globalThis);
