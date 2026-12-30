import OBR,{buildLabel} from '@owlbear-rodeo/sdk';
import M from './scene-model.cjs';
const E=window.Combat,K=window.Critical;
let running=false,again=false,timer,epoch=0;
function schedule(){clearTimeout(timer);timer=setTimeout(sync,120);}
function signature(t,s,item){return JSON.stringify([t.wounds,t.maxWounds,t.shock,t.maxShock,K.effective(t).defence,t.resilience,t.determination,t.conditions,s.combat.active===t.id,s.combat.round&&!s.combat.active&&E.remaining(s).some(x=>x.id===t.id)&&E.preferred(s)===t.side,item?.rotation,item?.scale]);}
function caption(t,s){const active=s.combat.active===t.id,choose=s.combat.round&&!s.combat.active&&E.remaining(s).some(x=>x.id===t.id)&&E.preferred(s)===t.side;const line='♥ '+t.wounds+'/'+t.maxWounds+'   ◆ '+t.shock+'/'+t.maxShock+'   ⛨ '+K.effective(t).defence+'   ▰ '+t.resilience+'   ↑ '+t.determination;return (active?'ХОДИТ  ·  ':choose?'ВЫБЕРИТЕ  ·  ':'')+line+(t.conditions.length?'\n'+t.conditions.map(c=>c.split(' · ')[1]||c).join(' · '):'');}
async function sync(){
  if(running){again=true;return;}running=true;const stamp=epoch;
  try{
    if(!await OBR.scene.isReady())return;
    const [role,items,meta,local]=await Promise.all([OBR.player.getRole(),OBR.scene.items.getItems(),OBR.scene.getMetadata(),OBR.scene.local.getItems()]);
    const s=M.readState(E,items,meta),wanted=new Map(s.tokens.filter(t=>role==='GM'&&t.inCombat&&t.showStats).map(t=>[t.id,t]));
    const previous=local.filter(i=>i.metadata?.[M.LABEL]);const seen=new Set(),remove=[],add=[];
    const byId=new Map(items.map(i=>[i.id,i]));
    for(const l of previous){const id=l.metadata[M.LABEL].token;const t=wanted.get(id);if(!t||seen.has(id)||l.metadata[M.LABEL].signature!==signature(t,s,byId.get(id)))remove.push(l.id);else seen.add(id);}
    for(const [id,t] of wanted){if(seen.has(id))continue;const b=await OBR.scene.items.getItemBounds([id]);if(!b||!Number.isFinite(b.max?.y))continue;
      const active=s.combat.active===id;
      add.push(buildLabel().plainText(caption(t,s)).fontSize(14).backgroundColor(active?'#365747':'#171c23').backgroundOpacity(0.96).pointerDirection('UP').position({x:b.center.x,y:b.max.y+4}).attachedTo(id).disableAttachmentBehavior(['ROTATION','SCALE','VISIBLE','COPY','LOCKED']).disableHit(true).locked(true).layer('ATTACHMENT').metadata({[M.LABEL]:{token:id,signature:signature(t,s,byId.get(id))}}).build());
    }
    if(stamp!==epoch)return;
    if(remove.length)await OBR.scene.local.deleteItems(remove);
    if(add.length)await OBR.scene.local.addItems(add);
    await OBR.action.setBadgeText(role==='GM'&&s.combat.round?String(s.combat.round):undefined);
  }catch(e){console.error('Imperium Combat overlay',e);}finally{running=false;if(again){again=false;schedule();}}
}
OBR.onReady(async()=>{
  OBR.scene.onReadyChange(()=>{epoch++;schedule();});OBR.scene.items.onChange(schedule);OBR.scene.onMetadataChange(schedule);OBR.player.onChange(schedule);
  OBR.contextMenu.create({id:M.ITEM+'/enlist',icons:[{icon:new URL('icon.svg',location.href).href,label:'Imperium: в сражение',filter:{roles:['GM'],permissions:['UPDATE'],every:[{key:'layer',value:'CHARACTER'},{key:'type',value:'IMAGE'}]}}],async onClick(context){
    if(await OBR.player.getRole()!=='GM'||!await OBR.scene.isReady())return;
    await OBR.scene.items.updateItems(context.items.filter(M.eligible),items=>{for(const i of items){const t=M.readToken(E,i);t.inCombat=true;i.metadata[M.ITEM]=M.itemData(t);}});schedule();
  }});
  schedule();
});
