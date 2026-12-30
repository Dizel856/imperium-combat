const ITEM='com.dizel856.imperium-combat/token';
const SCENE='com.dizel856.imperium-combat/battle';
const LABEL='com.dizel856.imperium-combat/label';
const eligible=i=>i.type==='IMAGE'&&i.layer==='CHARACTER';
const blank=()=>({version:1,tokens:[],combat:{round:0,active:null,done:[],nextSide:'agent'},critical:{},log:[]});
function readToken(E,i){
  const p=i.metadata?.[ITEM];
  const base=E.token(i.name||'Токен','threat',50,45,i.id);
  return E.normalize({...blank(),tokens:[{...base,...(p&&p.version===1?p.data:{}),id:i.id,x:50,y:45}]}).tokens[0];
}
function readState(E,items,meta,selection=[]){
  const raw=meta?.[SCENE], s={...blank(),...(raw?.version===1?raw:{}),tokens:items.filter(i=>eligible(i)&&(i.metadata?.[ITEM]||selection.includes(i.id))).map(i=>readToken(E,i))};
  E.reconcile(s);return s;
}
function itemData(t){const {id,x,y,...data}=t;return {version:1,data};}
function sceneData(s){const {tokens,...data}=s;return {...data,log:data.log.slice(0,40)};}
function delta(before,after){const map=new Map(before.tokens.map(t=>[t.id,JSON.stringify(itemData(t))]));return after.tokens.filter(t=>map.get(t.id)!==JSON.stringify(itemData(t))).map(t=>[t.id,itemData(t)]);}
module.exports={ITEM,SCENE,LABEL,eligible,blank,readToken,readState,itemData,sceneData,delta};
