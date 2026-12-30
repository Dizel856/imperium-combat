import OBR from '@owlbear-rodeo/sdk';
import M from './scene-model.cjs';
const E=window.Combat, status=document.getElementById('connection');
let listeners=[],selection=[],role='PLAYER',loaded=false, busy=false, pending=false, timer, last='',epoch=0, ready=false;
function banner(message,blocking=false){status.textContent=message;status.classList.toggle('blocking',blocking);document.body.classList.toggle('blocked',blocking);}
async function snapshot(){
  const [items,meta,sel]=await Promise.all([OBR.scene.items.getItems(),OBR.scene.getMetadata(),OBR.player.getSelection()]);
  selection=sel||[];
  return M.readState(E,items,meta,selection);
}
async function refresh(){
  if(busy){pending=true;return;}
  if(!ready||role!=='GM')return;
  const stamp=epoch;
  try{const s=await snapshot();if(stamp!==epoch||busy||!ready)return;const signature=JSON.stringify([s,selection]);if(signature!==last){last=signature;listeners.forEach(fn=>fn(s,selection));}banner('Сцена подключена · данные сохраняются автоматически');}catch(e){banner('Ошибка чтения сцены: '+e.message,true);}
}
function schedule(){clearTimeout(timer);timer=setTimeout(refresh,100);}
async function connect(){
  epoch++;ready=false;role=await OBR.player.getRole();
  if(role!=='GM'){banner('Управление боем доступно только мастеру.',true);return;}
  if(!(await OBR.scene.isReady())){banner('Откройте сцену в комнате Owlbear.',true);return;}
  ready=true;const s=await snapshot();
  if(!loaded){
    window.ImperiumBridge={state:s,selection,subscribe(fn){listeners.push(fn);},async save(before,after){
      if(busy||!ready||role!=='GM')throw Error('Сцена недоступна или запись уже выполняется.');
      busy=true;const stamp=epoch;document.body.classList.add('saving');banner('Сохранение…');
      try{
        const changes=new Map(M.delta(before,after));const current=await OBR.scene.items.getItems();
        if(stamp!==epoch||!ready)throw Error('Сцена сменилась.');
        for(const id of changes.keys())if(!current.some(i=>i.id===id&&M.eligible(i)))throw Error('Токен удалён или перемещён на другой слой.');
        if(changes.size)await OBR.scene.items.updateItems([...changes.keys()],items=>{for(const i of items)i.metadata[M.ITEM]=changes.get(i.id);});
        if(stamp!==epoch||!ready)throw Error('Сцена сменилась во время записи.');
        if(JSON.stringify(M.sceneData(before))!==JSON.stringify(M.sceneData(after)))await OBR.scene.setMetadata({[M.SCENE]:M.sceneData(after)});
        last='';banner('Сохранено в сцене');
      }finally{busy=false;document.body.classList.remove('saving');pending=false;schedule();}
    },async select(ids){await OBR.player.select(ids);}};
    const script=document.createElement('script');script.src='app.js?v=0.5.0';script.onerror=()=>banner('Не удалось загрузить интерфейс.',true);document.body.append(script);loaded=true;
  }else{last='';listeners.forEach(fn=>fn(s,selection));}
  banner('Сцена подключена · выделите токены на карте');
}
OBR.onReady(async()=>{
  try{await connect();OBR.scene.onReadyChange(()=>connect().catch(e=>banner(e.message,true)));OBR.scene.items.onChange(schedule);OBR.scene.onMetadataChange(schedule);OBR.player.onChange(()=>{if(!ready)connect().catch(e=>banner(e.message,true));else schedule();});}catch(e){banner('Ошибка подключения: '+e.message,true);}
});
setTimeout(()=>{if(!loaded&&!ready&&status.textContent.includes('Подключение'))banner('Откройте расширение внутри комнаты Owlbear Rodeo.',true);},8000);
