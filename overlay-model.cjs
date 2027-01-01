// Reconcile only objects owned by Imperium; keep native item IDs stable.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const fields=['name','position','rotation','scale','visible','locked','layer','zIndex','disableHit','disableAutoZIndex','attachedTo','disableAttachmentBehavior','text','image','grid','metadata'];
function plan(existing,desired,label){
 const byKey=new Map(),remove=[],add=[],updates=new Map();
 for(const item of existing){const key=item.metadata?.[label]?.key;if(!key||byKey.has(key)){remove.push(item.id);continue;}byKey.set(key,item);}
 for(const next of desired){const key=next.metadata[label].key,old=byKey.get(key);if(!old){add.push(next);continue;}byKey.delete(key);
   if(old.type!==next.type||old.attachedTo!==next.attachedTo){remove.push(old.id);add.push(next);continue;}
   const patch={};for(const field of fields)if(next[field]!==undefined&&!same(old[field],next[field]))patch[field]=next[field];
   if(Object.keys(patch).length)updates.set(old.id,patch);
 }
 for(const old of byKey.values())remove.push(old.id);
 return {remove,add,updates};
}
module.exports={plan};

