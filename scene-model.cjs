const ITEM='com.dizel856.imperium-combat/token';
const SCENE='com.dizel856.imperium-combat/battle';
const LABEL='com.dizel856.imperium-combat/label';
const eligible=i=>i.type==='IMAGE'&&i.layer==='CHARACTER';
const blank=()=>({version:1,tokens:[],combat:{round:0,active:null,done:[],nextSide:'agent'},critical:{},log:[]});
function readToken(E,i){
  const p=i.metadata?.[ITEM];
  const base=E.token(i.name||'Токен','threat',50,45,i.id);
  const data=p?.version===1?p.data||{}:{};
  return E.normalizeToken({...base,...data,playerView:data.playerView??(data.side==='agent'?'full':'limited'),registered:!!(p?.version===1&&p.data?.registered!==false),id:i.id,x:50,y:45});
}
function readState(E,items,meta,selection=[]){
  const selected=new Set(selection);const raw=meta?.[SCENE], s={...blank(),...(raw?.version===1?raw:{}),tokens:items.filter(i=>eligible(i)&&((i.metadata?.[ITEM]?.version===1&&i.metadata[ITEM].data?.registered!==false)||selected.has(i.id))).map(i=>readToken(E,i))};
  E.reconcile(s);return s;
}
function itemData(t){const {id,x,y,...data}=t;return {version:1,data};}
function sceneData(s){const {tokens,...data}=s;return {...data,log:data.log.slice(0,40)};}
function delta(before,after){const map=new Map(before.tokens.map(t=>[t.id,JSON.stringify(itemData(t))]));return after.tokens.filter(t=>map.get(t.id)!==JSON.stringify(itemData(t))).map(t=>[t.id,itemData(t)]);}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Merge only fields explicitly changed by this operation; never overwrite unrelated remote edits.
function mergeToken(E,before,after,currentItem){
 const old=itemData(before).data,next=itemData(after).data,current=itemData(readToken(E,currentItem)).data;
 for(const key of Object.keys(next)){
   if(same(old[key],next[key]))continue;
   if(key==='profile'){
     current.profile={...current.profile};
     for(const k of new Set([...Object.keys(old.profile||{}),...Object.keys(next.profile||{})])){
       if(same(old.profile?.[k],next.profile[k]))continue;
       if(!same(current.profile[k],old.profile?.[k])&&!same(current.profile[k],next.profile[k]))throw Error('Конфликт изменений: '+after.name);
       if(next.profile[k]===undefined)delete current.profile[k];else current.profile[k]=next.profile[k];
     }
   }else{
     if(!same(current[key],old[key])&&!same(current[key],next[key]))throw Error('Конфликт изменений: '+after.name);
     current[key]=next[key];
   }
 }
 return {version:1,data:current};
}
function overlayView(token,item,role){if(!token?.registered||!token.showStats||!item)return null;if(role==='GM')return 'full';if(role!=='PLAYER'||item.visible===false)return null;return token.playerView==='full'?'full':'limited';}
module.exports={overlayView,ITEM,SCENE,LABEL,eligible,blank,readToken,readState,itemData,sceneData,delta,mergeToken,same};

