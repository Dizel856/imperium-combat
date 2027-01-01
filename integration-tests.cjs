const assert=require('node:assert/strict'),E=require('./engine.js'),M=require('./scene-model.cjs');
const item={id:'real-abc',name:'Cultist',type:'IMAGE',layer:'CHARACTER',metadata:{other:'preserve'}};
const scene=M.readState(E,[item],{},['real-abc']);assert.equal(scene.tokens.length,1);assert.equal(scene.tokens[0].id,item.id);
const after=E.clone(scene);E.patchTokens(after,[item.id],{inCombat:true,wounds:2});assert.equal(M.delta(scene,after).length,1);
item.metadata[M.ITEM]=M.itemData(after.tokens[0]);const restored=M.readState(E,[item],{[M.SCENE]:M.sceneData(after)});assert.equal(restored.tokens[0].wounds,2);assert.equal(restored.tokens[0].inCombat,true);assert.equal(item.metadata.other,'preserve');
assert.equal(M.readState(E,[{...item,layer:'MAP'}],{},[item.id]).tokens.length,0);
assert.equal(M.delta(restored,E.clone(restored)).length,0);console.log('Scene model tests passed');

const manual=E.clone(restored);E.patchTokens(manual,[item.id],{strength:4,weaponSkill:2,toughness:5,determination:6,wounds:1});assert.equal(manual.tokens[0].profile.strength,4);assert.equal(manual.tokens[0].profile.weaponSkill,2);assert.equal(manual.tokens[0].toughness,5);assert.equal(manual.tokens[0].wounds,1);item.metadata[M.ITEM]=M.itemData(manual.tokens[0]);const profileRestore=M.readState(E,[item],{});assert.deepEqual(profileRestore.tokens[0].profile,{strength:4,weaponSkill:2});assert.equal(profileRestore.tokens[0].determination,6);assert.equal(E.ATTRIBUTES.length,7);assert.equal(E.SKILLS.length,18);assert.deepEqual(E.normalize(E.clone(manual)),manual);console.log('Full profile and quick combat edits round-trip passed');

const maxima=E.clone(profileRestore);E.patchTokens(maxima,[item.id],{maxWounds:10,maxShock:7});assert.equal(maxima.tokens[0].maxWounds,10);assert.equal(maxima.tokens[0].maxShock,7);assert.equal(maxima.tokens[0].wounds,1);assert.equal(M.delta(profileRestore,maxima).length,1);console.log('Editable maximums preserve accumulated wounds/shock');


// A remote update to a different field must not be lost, and conflicts are detected.
const beforeMerge=E.clone(profileRestore.tokens[0]),afterMerge=E.clone(beforeMerge);afterMerge.wounds=4;
const concurrent=E.clone(beforeMerge);concurrent.shock=3;item.metadata[M.ITEM]=M.itemData(concurrent);
const merged=M.mergeToken(E,beforeMerge,afterMerge,item);assert.equal(merged.data.wounds,4);assert.equal(merged.data.shock,3);
concurrent.wounds=7;item.metadata[M.ITEM]=M.itemData(concurrent);assert.throws(()=>M.mergeToken(E,beforeMerge,afterMerge,item),/Конфликт/);
const removedProfile=E.clone(beforeMerge);delete removedProfile.profile.strength;item.metadata[M.ITEM]=M.itemData(beforeMerge);assert.equal(M.mergeToken(E,beforeMerge,removedProfile,item).data.profile.strength,undefined);
assert.deepEqual(E.normalizeToken(beforeMerge),beforeMerge);console.log('Concurrent edit guards and token normalization passed');

// Selected but not yet prepared tokens are ephemeral; explicit preparation persists even default stats.
const fresh={id:'reserve-1',name:'Reserve',type:'IMAGE',layer:'CHARACTER',visible:true,metadata:{}};
const staged=M.readState(E,[fresh],{},[fresh.id]);assert.equal(staged.tokens[0].registered,false);assert.equal(M.readState(E,[fresh],{}).tokens.length,0);
const prepared=E.clone(staged);E.patchTokens(prepared,[fresh.id],{registered:true,maxWounds:12,shock:2});assert.equal(M.delta(staged,prepared).length,1);assert.equal(prepared.tokens[0].inCombat,false);
fresh.metadata[M.ITEM]=M.mergeToken(E,staged.tokens[0],prepared.tokens[0],fresh);const reserve=M.readState(E,[fresh],{});assert.equal(reserve.tokens[0].registered,true);assert.equal(reserve.tokens[0].maxWounds,12);assert.equal(reserve.tokens[0].shock,2);assert.equal(E.participants(reserve).length,0);
E.patchTokens(reserve,[fresh.id],{inCombat:true});assert.equal(E.participants(reserve).length,1);E.patchTokens(reserve,[fresh.id],{inCombat:false});assert.equal(reserve.tokens[0].maxWounds,12);assert.equal(reserve.tokens[0].shock,2);
const legacy={...fresh,metadata:{[M.ITEM]:{version:1,data:{side:'agent',inCombat:true,wounds:3,maxWounds:8}}}};const oldAgent=M.readToken(E,legacy);assert.equal(oldAgent.registered,true);assert.equal(oldAgent.playerView,'full');assert.equal(oldAgent.inCombat,true);
const enemy=reserve.tokens[0];assert.equal(enemy.playerView,'limited');assert.equal(M.overlayView(enemy,fresh,'GM'),'full');assert.equal(M.overlayView(enemy,fresh,'PLAYER'),'limited');assert.equal(M.overlayView(oldAgent,fresh,'PLAYER'),'full');assert.equal(M.overlayView(enemy,{...fresh,visible:false},'PLAYER'),null);assert.equal(M.overlayView(enemy,{...fresh,visible:false},'GM'),'full');assert.equal(M.overlayView({...enemy,showStats:false},fresh,'PLAYER'),null);assert.equal(M.overlayView({...enemy,registered:false},fresh,'PLAYER'),null);assert.equal(M.overlayView(enemy,undefined,'PLAYER'),null);
E.patchTokens(reserve,[fresh.id],{playerView:'full'});assert.equal(M.overlayView(enemy,fresh,'PLAYER'),'full');assert.equal(M.overlayView(enemy,fresh,'GM'),'full');
const battle=E.initial();E.patchTokens(battle,['a1','a2','t1'],{inCombat:true});E.start(battle);assert(E.activate(battle,'a1'));E.finish(battle);E.patchTokens(battle,['a1'],{inCombat:false});E.reconcile(battle);E.patchTokens(battle,['a1'],{inCombat:true});E.reconcile(battle);assert(!E.remaining(battle).some(t=>t.id==='a1'));assert(E.activate(battle,'t1'));E.patchTokens(battle,['t1'],{inCombat:false});E.reconcile(battle);assert.equal(battle.combat.active,null);assert(battle.combat.done.includes('t1'));
console.log('Reserve, membership, legacy migration, turn history and role visibility passed');
