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
