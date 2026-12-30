import OBR,{buildImage,buildText} from '@owlbear-rodeo/sdk';
import M from './scene-model.cjs';
import V from './visuals.js';
const E=window.Combat,K=window.Critical;
let running=false,again=false,timer,epoch=0,previousRound=null,modalId=null;
const asset=name=>new URL('assets/'+name+'.png?v=0.5.1',location.href).href;
function schedule(){clearTimeout(timer);timer=setTimeout(sync,100);}
function signature(t,s,item,dpi){return JSON.stringify([4,V.values(t,K),t.conditions,t.statusMeta,s.combat.active===t.id,item?.rotation,item?.scale,dpi]);}
function common(builder,id,key,sig,name,z){
 return builder.name(name).attachedTo(id).disableAttachmentBehavior(['ROTATION','SCALE','VISIBLE','COPY','LOCKED']).disableHit(true).locked(true).layer('ATTACHMENT').zIndex(z).metadata({[M.LABEL]:{token:id,key,signature:sig}});
}
function image(name,w,h,worldWidth,dpi,position,id,key,sig,title,z){
 return common(buildImage({url:asset(name),mime:'image/png',width:w,height:h},{dpi:w*dpi/worldWidth,offset:{x:w/2,y:h/2}}),id,key,sig,title,z).position(position).build();
}
function makeItems(t,s,item,b,dpi){
 const sig=signature(t,s,item,dpi),id=t.id,g=V.geometry(b,dpi),active=s.combat.active===id,items=[];
 items.push(image(active?'stats-active':'stats',500,86,g.width,dpi,{x:g.left+g.width/2,y:g.top+g.height/2},id,'frame',sig,'Imperium — показатели',100));
 let x=0;
 V.values(t,K).forEach((val,i)=>{
   const def=V.stats[i],width=(def.width-45)*g.ratio,font=Math.min(34,Math.max(17,(def.width-48)/(Math.max(2,val.length)*.60)))*g.ratio;
   items.push(common(buildText().plainText(val).textType('PLAIN').fontFamily('Arial').fontSize(font).fontWeight(700).fillColor('#f4f4f5').padding(0).textAlign('CENTER').textAlignVertical('MIDDLE').width(width).height(g.height),id,'stat-'+i,sig,def.title,110).position({x:g.left+(x+42)*g.ratio,y:g.top}).build());
   x+=def.width;
 });
 for(const [i,c] of t.conditions.entries()){
   const info=V.condition(c),p=V.statusPosition(b,dpi,i);
   items.push(image(info.id,96,96,p.size,dpi,{x:p.x,y:p.y},id,'condition-'+i,sig,c+' — '+info.tip,120));
 }
 return items;
}
async function sync(){
 if(running){again=true;return;}running=true;const stamp=epoch;
 try{
  if(!await OBR.scene.isReady())return;
  const [role,items,meta,local,dpi]=await Promise.all([OBR.player.getRole(),OBR.scene.items.getItems(),OBR.scene.getMetadata(),OBR.scene.local.getItems(),OBR.scene.grid.getDpi()]);
  const s=M.readState(E,items,meta),wanted=new Map(s.tokens.filter(t=>role==='GM'&&t.inCombat&&t.showStats).map(t=>[t.id,t]));
  const byId=new Map(items.map(i=>[i.id,i])),groups=new Map(),remove=[],add=[];
  for(const l of local.filter(i=>i.metadata?.[M.LABEL])){const id=l.metadata[M.LABEL].token;if(!groups.has(id))groups.set(id,[]);groups.get(id).push(l);}
  for(const [id,group] of groups){
   const t=wanted.get(id),sig=t&&signature(t,s,byId.get(id),dpi),keys=new Set(group.map(l=>l.metadata[M.LABEL].key));
   if(t&&group.length===6+t.conditions.length&&keys.size===group.length&&group.every(l=>l.metadata[M.LABEL].signature===sig)){wanted.delete(id);continue;}
   remove.push(...group.map(l=>l.id));
  }
  for(const [id,t] of wanted){const b=await OBR.scene.items.getItemBounds([id]);if(!b||!Number.isFinite(b.max?.y))continue;add.push(...makeItems(t,s,byId.get(id),b,dpi));}
  if(stamp!==epoch)return;
  if(remove.length)await OBR.scene.local.deleteItems(remove);
  if(add.length)await OBR.scene.local.addItems(add);
  await OBR.action.setBadgeText(role==='GM'&&s.combat.round?String(s.combat.round):undefined);
 }catch(e){console.error('Imperium Combat overlay',e);}finally{running=false;if(again){again=false;schedule();}}
}
async function announce(event){
 const old=modalId,id=M.SCENE+'/announcement/'+Date.now();modalId=id;
 if(old)await OBR.modal.close(old).catch(()=>{});
 const url=new URL('announcement.html?v=0.5.1',location.href);
 const role=await OBR.player.getRole();
 for(const [k,v] of Object.entries({...event,id,sound:role==='GM'?'0':'1'}))url.searchParams.set(k,v);
 await OBR.modal.open({id,url:url.href,fullScreen:true,hideBackdrop:true,hidePaper:true,disablePointerEvents:true});
 setTimeout(()=>{OBR.modal.close(id).catch(()=>{});if(modalId===id)modalId=null;},6500);
}
function updateRound(meta){const next=Number(meta?.[M.SCENE]?.combat?.round)||0,event=V.transition(previousRound,next);previousRound=next;if(event)announce(event).catch(console.error);}
async function initializeScene(){epoch++;previousRound=null;if(await OBR.scene.isReady()){const value=await OBR.scene.getMetadata();if(previousRound===null)previousRound=Number(value?.[M.SCENE]?.combat?.round)||0;}schedule();}
OBR.onReady(async()=>{
 const preload=new Image();preload.src=asset('imperial-eagle');
 OBR.scene.onReadyChange(()=>initializeScene().catch(console.error));OBR.scene.items.onChange(schedule);OBR.scene.onMetadataChange(meta=>{updateRound(meta);schedule();});OBR.player.onChange(schedule);
 OBR.contextMenu.create({id:M.ITEM+'/enlist',icons:[{icon:new URL('action-skull.svg',location.href).href,label:'Imperium: в сражение',filter:{roles:['GM'],permissions:['UPDATE'],every:[{key:'layer',value:'CHARACTER'},{key:'type',value:'IMAGE'}]}}],async onClick(context){
   if(await OBR.player.getRole()!=='GM'||!await OBR.scene.isReady())return;
   await OBR.scene.items.updateItems(context.items.filter(M.eligible),items=>{for(const i of items){const t=M.readToken(E,i);t.inCombat=true;i.metadata[M.ITEM]=M.itemData(t);}});schedule();
 }});
 await initializeScene();
});
