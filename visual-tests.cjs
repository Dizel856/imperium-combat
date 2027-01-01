const assert=require('node:assert/strict'),V=require('./visuals.js'),E=require('./engine.js'),K=require('./critical.js');
assert.equal(V.stats.reduce((a,s)=>a+s.width,0),V.card.width);
for(const key of E.CONDITIONS){const c=V.condition(key);assert.notEqual(c.id,'unknown');assert.ok(c.tip.length>10);assert.ok(c.path);}
const b={center:{x:400,y:400},min:{x:350,y:350},max:{x:450,y:450}},a=V.geometry(b,100),c=V.geometry(b,200);assert.ok(Math.abs(a.width-205)<1e-8);assert.ok(Math.abs(c.width-410)<1e-8);assert.equal(a.top,472);
assert.equal(V.statusPosition(b,100,0).size,30);assert.notEqual(V.statusPosition(b,100,0).y,V.statusPosition(b,100,1).y);
assert.equal(V.transition(null,3),null);assert.equal(V.transition(0,1).kind,'start');assert.equal(V.transition(1,2).kind,'round');assert.equal(V.transition(2,0).kind,'end');assert.equal(V.transition(2,2),null);
assert.equal(V.values(E.token('demo','threat',0,0),K).length,5);
console.log('Visual geometry, status descriptions and announcement transitions passed');

const fs=require('node:fs'),manifest=JSON.parse(fs.readFileSync('manifest.json','utf8')),toolbar=fs.readFileSync('action-skull.svg','utf8');assert.ok(manifest.action.icon.endsWith('/action-skull.svg'));assert.ok(toolbar.includes('fill-rule="evenodd"'));assert.ok(!toolbar.includes('<rect'));assert.ok(manifest.permissions.some(p=>p.name==='autoplay'));assert.ok(fs.readFileSync('announcement.html','utf8').includes('assets/imperial-eagle.png'));assert.ok(fs.readFileSync('app.js','utf8').includes('key===k||max===k'));console.log('Toolbar silhouette, announcements and inline maxima verified');


const D=require('./overlay-model.cjs'),L='label',mk=(id,key,text)=>({id,type:'TEXT',attachedTo:'t',text:{plainText:text},position:{x:1,y:2},metadata:{[L]:{key}}});
const old=[mk('a','stat-1','1'),mk('b','stat-2','2')],next=[mk('new-a','stat-1','3'),mk('new-b','stat-2','2')],plan=D.plan(old,next,L);assert.equal(plan.remove.length,0);assert.equal(plan.add.length,0);assert.equal(plan.updates.size,1);assert.equal(plan.updates.get('a').text.plainText,'3');
const switched=D.plan([...old,mk('duplicate','stat-1','1')],[next[0],mk('c','stat-3','4')],L);assert.deepEqual(switched.remove.sort(),['b','duplicate']);assert.equal(switched.add[0].id,'c');
console.log('Stable overlay IDs, minimal updates and duplicate cleanup passed');
const target=E.token('test','threat',0,0);target.wounds=7;target.maxWounds=24;target.shock=2;target.maxShock=15;assert.deepEqual(V.values(target,K,'full').slice(0,2),['7/24','2/15']);assert.deepEqual(V.values(target,K,'limited').slice(0,2),['7','2']);assert.deepEqual(V.values(target,K,'limited').slice(2),V.values(target,K,'full').slice(2));console.log('Player overlay redacts only maximums');
