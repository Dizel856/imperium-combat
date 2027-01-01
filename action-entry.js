import OBR from '@owlbear-rodeo/sdk';
import M from './scene-model.cjs';
const E=window.Combat,status=document.getElementById('connection');
const listeners=new Set();let selection=[],role='PLAYER',loaded=false,busy=false,timer=null,last='',epoch=0,ready=false,refreshing=false,queued=false,connecting=false;
function banner(message,blocking=false){if(status.textContent!==message)status.textContent=message;status.classList.toggle('blocking',blocking);document.body.classList.toggle('blocked',blocking);}
async function snapshot(){
 const [items,meta,sel]=await Promise.all([OBR.scene.items.getItems(),OBR.scene.getMetadata(),OBR.player.getSelection()]);
 return {state:M.readState(E,items,meta,sel||[]),selection:sel||[]};
}
function publish(snap,force=false){selection=snap.selection;if(window.ImperiumBridge){window.ImperiumBridge.state=snap.state;window.ImperiumBridge.selection=selection;}const signature=JSON.stringify([snap.state,selection]);if(force||signature!==last){last=signature;for(const fn of listeners)fn(snap.state,selection);}}
function schedule(){if(busy||refreshing||connecting){queued=true;return;}if(timer!==null)return;timer=setTimeout(()=>{timer=null;refresh();},75);}
async function refresh(){
 if(busy||refreshing||connecting){queued=true;return;}
 if(!ready){await connect();return;}
 refreshing=true;const stamp=epoch;
 try{
   const nextRole=await OBR.player.getRole();
   if(stamp!==epoch)return;
   if(nextRole!==role){role=nextRole;ready=false;epoch++;if(role!=='GM'){banner('Управление боем доступно только мастеру.',true);return;}queued=true;return;}
   if(role!=='GM')return;
   const snap=await snapshot();if(stamp!==epoch||busy||!ready){queued=true;return;}
   publish(snap);banner('Сцена подключена · данные сохраняются автоматически');
 }catch(e){if(stamp===epoch)banner('Ошибка чтения сцены: '+e.message,true);}
 finally{refreshing=false;if(queued){queued=false;schedule();}}
}
async function save(before,after){
 if(busy||!ready||role!=='GM')throw Error('Сцена недоступна или запись уже выполняется.');
 busy=true;const stamp=epoch;document.body.classList.add('saving');banner('Сохранение…');
 try{
   const changes=M.delta(before,after),[current,meta,actualRole]=await Promise.all([OBR.scene.items.getItems(),OBR.scene.getMetadata(),OBR.player.getRole()]);
   if(stamp!==epoch||!ready||actualRole!=='GM')throw Error('Сцена или права изменились.');
   const prior=new Map(before.tokens.map(t=>[t.id,t])),next=new Map(after.tokens.map(t=>[t.id,t])),items=new Map(current.map(i=>[i.id,i])),patches=new Map();
   for(const [id] of changes){const item=items.get(id);if(!item||!M.eligible(item)||!prior.has(id))throw Error('Токен удалён или перемещён на другой слой.');patches.set(id,M.mergeToken(E,prior.get(id),next.get(id),item));}
   const oldScene=M.sceneData(before),newScene=M.sceneData(after),sceneChanged=!M.same(oldScene,newScene);
   if(sceneChanged){const currentScene=M.sceneData(M.readState(E,current,meta,selection));if(!M.same(currentScene,oldScene)&&!M.same(currentScene,newScene))throw Error('Сражение изменилось в другой вкладке. Обновите данные и повторите действие.');}
   if(patches.size)await OBR.scene.items.updateItems([...patches.keys()],draft=>{for(const item of draft){const patch=patches.get(item.id);if(patch)item.metadata[M.ITEM]=patch;}});
   if(stamp!==epoch||!ready)throw Error('Сцена сменилась во время записи.');
   if(sceneChanged)await OBR.scene.setMetadata({[M.SCENE]:newScene});
   if(stamp===epoch){last='';banner('Сохранено в сцене');}
 }finally{busy=false;document.body.classList.remove('saving');queued=false;schedule();}
}
async function connect(){
 if(connecting){queued=true;return;}
 connecting=true;const stamp=++epoch;ready=false;
 try{
   const actualRole=await OBR.player.getRole();if(stamp!==epoch)return;role=actualRole;
   if(role!=='GM'){banner('Управление боем доступно только мастеру.',true);return;}
   if(!await OBR.scene.isReady()){banner('Откройте сцену в комнате Owlbear.',true);return;}
   const snap=await snapshot();if(stamp!==epoch)return;ready=true;selection=snap.selection;
   if(!loaded){
     window.ImperiumBridge={state:snap.state,selection,subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},save,async select(ids){await OBR.player.select(ids);}};
     const script=document.createElement('script');script.src='app.js?v=0.7.0';script.onerror=()=>{loaded=false;banner('Не удалось загрузить интерфейс.',true);};document.body.append(script);loaded=true;last=JSON.stringify([snap.state,selection]);
   }else{window.ImperiumBridge.state=snap.state;window.ImperiumBridge.selection=selection;publish(snap,true);}
   banner('Сцена подключена · выделите токены на карте');
 }catch(e){if(stamp===epoch)banner('Ошибка подключения: '+e.message,true);}
 finally{connecting=false;if(queued){queued=false;schedule();}}
}
OBR.onReady(async()=>{
 OBR.scene.onReadyChange(()=>{epoch++;ready=false;last='';schedule();});
 OBR.scene.items.onChange(schedule);OBR.scene.onMetadataChange(schedule);OBR.player.onChange(schedule);
 await connect();
});
setTimeout(()=>{if(!loaded&&!ready&&status.textContent.includes('Подключение'))banner('Откройте расширение внутри комнаты Owlbear Rodeo.',true);},8000);
