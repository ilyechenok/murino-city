// Generate a local-only browser fixture. Never publish the instrumented build.
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),dir=process.argv[2];
if(!dir)throw Error('Provide a scratch output directory outside the repository');
fs.mkdirSync(dir,{recursive:true});
const src=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const f of ['city.css','guide.css','telegram-cloud.js'])fs.copyFileSync(path.join(root,f),path.join(dir,f));
function before(){
 window.qaStore=new Map();
 window.Telegram={WebApp:{
  initData:'fixture',initDataUnsafe:{user:{id:12345,first_name:'QA'}},
  ready(){},expand(){},onEvent(){},isVersionAtLeast(){return true},
  safeAreaInset:{top:16,bottom:15},contentSafeAreaInset:{top:20,bottom:0},
  CloudStorage:{
   getItem(k,cb){queueMicrotask(()=>cb(null,qaStore.get(k)||''))},
   getItems(keys,cb){queueMicrotask(()=>cb(null,Object.fromEntries(keys.map(k=>[k,qaStore.get(k)]))))},
   setItem(k,v,cb){qaStore.set(k,v);queueMicrotask(()=>cb(null,true))}
  }
 }};
}
async function run(){
 const result=document.createElement('pre');result.style='position:fixed;z-index:500;left:8px;top:80px;background:white;padding:8px;max-width:95vw;white-space:pre-wrap';document.body.append(result);
 const check=(v,s)=>{if(!v)throw Error(s);result.textContent+='✓ '+s+'\n'};
 const click=id=>el(id).click();
 const paint=()=>new Promise(r=>requestAnimationFrame(r));
 try{
  while(telegramLoading)await paint();
  check(telegramReady&&!hadCityAtBoot&&!el('intro').classList.contains('hidden'),'First launch');
  click('start');
  const start=game.money;
  check(mode==='res','Housing selected');
  act(10,11);check(game.storyStage===1&&game.money===start-350000,'First home and reward');
  click('undo');check(game.storyStage===0&&game.money===start,'Undo');
  selectTool('res');act(10,11);
  selectTool('res');act(11,11);act(14,11);click('nextDay');
  check(!game.undoStack.length&&game.day===2,'Close day');
  const before=game.money;
  el('loanAmount').value=100000;click('loanRequest');check(game.money===before+100000,'Loan');
  click('repayLoan');check(game.money===before&&!game.loans.length,'Repayment');
  save();await flushTelegramSave();
  const raw=await new MurinoTelegramStore(tgApp.CloudStorage).load();
  check(raw.snapshot.money===game.money&&!raw.snapshot.undoStack,'Telegram round trip');
  const saved=JSON.parse(localStorage.getItem(KEY));
  check(saved.money===game.money&&saved.day===2,'Browser save');
  const create=URL.createObjectURL,link=HTMLAnchorElement.prototype.click;let blob;
  URL.createObjectURL=b=>{blob=b;return create(b)};
  HTMLAnchorElement.prototype.click=()=>{};
  click('exportSave');URL.createObjectURL=create;HTMLAnchorElement.prototype.click=link;
  const parsed=JSON.parse(await blob.text());
  check(parsed.game.money===game.money,'Export JSON blob');
  window.confirm=()=>true;
  selectTool('bulldoze');act(10,11);check(!tile(10,11).type,'Demolition');
  const transfer=new DataTransfer();transfer.items.add(new File([blob],'city.json'));
  const input=el('importFile');input.files=transfer.files;await input.onchange({target:input});
  check(tile(10,11).type==='res'&&game.money===before,'Import via File');
  const bad=new DataTransfer();bad.items.add(new File(['{"game":{"tiles":[]}}'],'bad.json'));input.files=bad.files;await input.onchange({target:input});
  check(game.money===before&&tile(10,11).type==='res','Reject broken import');
  click('pause');const oldDay=game.day;game.lastActiveAt=Date.now()-3*OFFLINE_DAY_MS;applyOfflineProgress();check(game.day===oldDay,'Pause stops offline days');click('pause');
  game.lastActiveAt=Date.now()-3*OFFLINE_DAY_MS;applyOfflineProgress();check(game.day===oldDay+3,'Offline time');
  await paint();
  const box=id=>el(id).getBoundingClientRect();
  check(box('goalCard').top>=document.querySelector('header').getBoundingClientRect().bottom,'Goal below header');
  const money=game.money,z=zoom;
  const pointer=(type,pointerId,clientX,clientY)=>c.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId,clientX,clientY,bubbles:true}));
  // Synthetic contacts do not have a native capture target.
  c.setPointerCapture=()=>{};selectTool('road');
  pointer('pointerdown',1,110,220);pointer('pointerdown',2,170,220);
  pointer('pointermove',2,205,220);pointer('pointerup',1,110,220);pointer('pointerup',2,205,220);
  delete c.setPointerCapture;
  check(zoom>z&&game.money===money,'Pinch without building');
  selectTool('inspect');
  for(const [w,h] of [[320,568],[375,667],[390,844],[412,915],[768,1024],[844,390],[1280,800]]){
   if(!frameElement)break;
   frameElement.width=w;frameElement.height=h;await paint();await paint();
   const dock=document.querySelector('nav').getBoundingClientRect(),header=document.querySelector('header');
   const ok=box('goalCard').top>=header.getBoundingClientRect().bottom&&box('goalCard').bottom<dock.top&&dock.bottom<=h&&box('menu').right<=w&&header.scrollWidth<=w+1;
   openPanel('nav-build');const placed=side.getBoundingClientRect().bottom<=dock.top+1&&side.scrollWidth<=side.clientWidth+1;
   closePanel();check(ok&&placed,'Layout '+w+'×'+h);
  }
  N=64;game.mapSize=N;game.tiles=blank();
  for(let i=0;i<N*N;i++){
   const x=i%N,y=Math.floor(i/N);
   Object.assign(game.tiles[i],{type:x%4===0||y%4===0?'road':i%9?'res':'office',level:1+i%6});
  }
  game.pop=20000;zoom=.85;shiftX=shiftY=0;rebuildRoadGraph();daily(true);render();
  // The production animation loop already renders once per frame.
  for(const moving of ['still','pan','long']){
   const times=[];
   for(let i=0;i<36;i++){
    if(moving!=='still')shiftX+=moving==='pan'?3:18;
    times.push(await paint());
   }
   result.textContent+='64×64 '+moving+' · '+(35000/(times.at(-1)-times[0])).toFixed(1)+' fps\n';
  }
  // Compare a diagonal scroll against a cold repaint at the same camera position.
  shiftX-=340;shiftY+=275;render();
  const pixels=()=>ctx.getImageData(0,0,c.width,c.height).data;
  const cached=pixels();sceneCache.key=null;render();
  const cold=pixels();let mismatch=0;
  for(let i=0;i<cold.length;i++)if(Math.abs(cold[i]-cached[i])>12)mismatch++;
  check(mismatch<cold.length*.001,'Scroll pixel difference '+(100*mismatch/cold.length).toFixed(4)+'%');
  result.textContent+='PASS';
 }catch(e){result.textContent+='FAIL '+e.stack}
}
const test=src.replace('<head>','<head><script>('+before+')()</script>').replaceAll('murino_pixel_v','qa_v').replace("LEGACY_KEY='qa_v46'","LEGACY_KEY='qa_v46_'+crypto.randomUUID()")
 .replace('requestAnimationFrame(frame)})();','requestAnimationFrame(frame);('+run+')()})();');
fs.writeFileSync(path.join(dir,'check.html'),test);
fs.writeFileSync(path.join(dir,'qa.html'),'<iframe width="390" height="844" style="border:0" src="check.html"></iframe>');

