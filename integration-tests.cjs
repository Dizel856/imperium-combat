const assert=require('node:assert/strict'),E=require('./engine.js'),M=require('./scene-model.cjs');
const item={id:'real-abc',name:'Cultist',type:'IMAGE',layer:'CHARACTER',metadata:{other:'preserve'}};
const scene=M.readState(E,[item],{},['real-abc']);assert.equal(scene.tokens.length,1);assert.equal(scene.tokens[0].id,item.id);
const after=E.clone(scene);E.patchTokens(after,[item.id],{inCombat:true,wounds:2});assert.equal(M.delta(scene,after).length,1);
item.metadata[M.ITEM]=M.itemData(after.tokens[0]);const restored=M.readState(E,[item],{[M.SCENE]:M.sceneData(after)});assert.equal(restored.tokens[0].wounds,2);assert.equal(restored.tokens[0].inCombat,true);assert.equal(item.metadata.other,'preserve');
assert.equal(M.readState(E,[{...item,layer:'MAP'}],{},[item.id]).tokens.length,0);
assert.equal(M.delta(restored,E.clone(restored)).length,0);console.log('Scene model tests passed');
