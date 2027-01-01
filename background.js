import OBR,{buildImage,buildText} from '@owlbear-rodeo/sdk';
import M from './scene-model.cjs';
import V from './visuals.js';
import D from './overlay-model.cjs';
const E=window.Combat,K=window.Critical;
let running=false,again=false,timer=null,epoch=0,previousRound=null,modalId=null,badge,lastAnnouncement=0,modalTimer;
const asset=name=>new URL('assets/'+name+'.png?v=0.6.0',location.href).href;
function schedule(){if(running){again=true;return;}if(timer!==null)return;timer=setTimeout(()=>{timer=null;sync();},65);}
function signature(t,s,item,dpi){return JSON.stringify([5,V.values(t,K),t.conditions,t.statusMeta,s.combat.active===t.id,item?.rotation,item?.scale,dpi]);}
function common(builder,id,key,sig,name,z){
 return builder.name(name).attachedTo(id).disableAttachmentBehavior(['ROTATION','SCALE','VISIBLE','COPY','LOCKED']).disableHit(true).disableAutoZIndex(true).locked(true).layer('ATTACHMENT').zIndex(z).metadata({[M.LABEL]:{token:id,key,signature:sig}});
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
   items.push(image(info.id,96,96,p.size,dpi,{x:p.x,y:p.y},id,'condition-'+info.id,sig,c+' — '+info.tip,120));
 }
 return items;
}
async function sync(){
 if(running){again=true;return;}running=true;const stamp=epoch;
 try{
  if(!await OBR.scene.isReady()||stamp!==epoch)return;
  const [role,items,meta,local,dpi]=await Promise.all([OBR.player.getRole(),OBR.scene.items.getItems(),OBR.scene.getMetadata(),OBR.scene.local.getItems(),OBR.scene.grid.getDpi()]);
  if(stamp!==epoch)return;
  const s=M.readState(E,items,meta),wanted=new Map(s.tokens.filter(t=>role==='GM'&&t.inCombat&&t.showStats).map(t=>[t.id,t]));
  const byId=new Map(items.map(i=>[i.id,i])),groups=new Map(),remove=[],add=[],updates=new Map();
  for(const l of local){const id=l.metadata?.[M.LABEL]?.token;if(!id)continue;if(!groups.has(id))groups.set(id,[]);groups.get(id).push(l);}
  for(const [id,group] of groups){
    const t=wanted.get(id),sig=t&&signature(t,s,byId.get(id),dpi),keys=new Set(group.map(l=>l.metadata[M.LABEL].key));
    if(t&&group.length===6+t.conditions.length&&keys.size===group.length&&group.every(l=>l.metadata[M.LABEL].signature===sig)){wanted.delete(id);continue;}
    if(!t)remove.push(...group.map(l=>l.id));
  }
  const tasks=[...wanted];
  // Bound the number of parallel SDK requests even during large combats.
  for(let i=0;i<tasks.length;i+=4){
    const results=await Promise.all(tasks.slice(i,i+4).map(async ([id,t])=>{
      try{const bounds=await OBR.scene.items.getItemBounds([id]);return bounds&&Number.isFinite(bounds.max?.y)?[id,makeItems(t,s,byId.get(id),bounds,dpi)]:null;}catch(e){console.warn('Imperium: bounds',e);return null;}
    }));
    if(stamp!==epoch)return;
    for(const result of results){if(!result)continue;const [id,next]=result,delta=D.plan(groups.get(id)||[],next,M.LABEL);remove.push(...delta.remove);add.push(...delta.add);for(const [key,patch] of delta.updates)updates.set(key,patch);}
  }
  if(stamp!==epoch)return;
  if(updates.size)await OBR.scene.local.updateItems([...updates.keys()],draft=>{for(const item of draft){const patch=updates.get(item.id);if(patch)Object.assign(item,patch);}});
  if(stamp!==epoch)return;
  if(remove.length)await OBR.scene.local.deleteItems(remove);
  if(stamp!==epoch)return;
  if(add.length)await OBR.scene.local.addItems(add);
  const nextBadge=role==='GM'&&s.combat.round?String(s.combat.round):undefined;
  if(stamp===epoch&&nextBadge!==badge){await OBR.action.setBadgeText(nextBadge);badge=nextBadge;}
 }catch(e){console.error('Imperium Combat overlay',e);}finally{running=false;if(again){again=false;schedule();}}
}
async function closeAnnouncement(){clearTimeout(modalTimer);const old=modalId;modalId=null;if(old)await OBR.modal.close(old).catch(()=>{});}
async function announce(event){
 const generation=++lastAnnouncement,stamp=epoch;
 await closeAnnouncement();if(generation!==lastAnnouncement||stamp!==epoch)return;
 const role=await OBR.player.getRole();if(generation!==lastAnnouncement||stamp!==epoch)return;
 const id=M.SCENE+'/announcement/'+Date.now()+'/'+generation,url=new URL('announcement.html?v=0.6.0',location.href);
 for(const [k,v] of Object.entries({...event,id,sound:role==='GM'?'0':'1'}))url.searchParams.set(k,v);
 modalId=id;
 await OBR.modal.open({id,url:url.href,fullScreen:true,hideBackdrop:true,hidePaper:true,disablePointerEvents:true});
 if(generation!==lastAnnouncement||stamp!==epoch){await OBR.modal.close(id).catch(()=>{});return;}
 modalTimer=setTimeout(()=>{if(modalId===id)closeAnnouncement();},6500);
}
function updateRound(meta){const next=Number(meta?.[M.SCENE]?.combat?.round)||0,event=V.transition(previousRound,next);previousRound=next;if(event)announce(event).catch(console.error);}
async function initializeScene(){
 const stamp=++epoch;previousRound=null;badge=null;lastAnnouncement++;await closeAnnouncement();
 if(await OBR.scene.isReady()){const value=await OBR.scene.getMetadata();if(stamp!==epoch)return;if(previousRound===null)previousRound=Number(value?.[M.SCENE]?.combat?.round)||0;}
 if(stamp===epoch)schedule();
}
OBR.onReady(async()=>{
 const preload=new Image();preload.src=asset('imperial-eagle');
 OBR.scene.onReadyChange(()=>initializeScene().catch(console.error));OBR.scene.items.onChange(schedule);OBR.scene.onMetadataChange(meta=>{updateRound(meta);schedule();});OBR.player.onChange(schedule);
 OBR.contextMenu.create({id:M.ITEM+'/enlist',icons:[{icon:new URL('action-skull.svg',location.href).href,label:'Imperium: в сражение',filter:{roles:['GM'],permissions:['UPDATE'],every:[{key:'layer',value:'CHARACTER'},{key:'type',value:'IMAGE'}]}}],async onClick(context){
   if(await OBR.player.getRole()!=='GM'||!await OBR.scene.isReady())return;
   await OBR.scene.items.updateItems(context.items.filter(M.eligible),items=>{for(const i of items){const t=M.readToken(E,i);t.inCombat=true;i.metadata[M.ITEM]=M.itemData(t);}});schedule();
 }});
 await initializeScene();
});

