'use strict';
// Follow in-game mission advice from the original village through the final chapter.
// Production construction, day tick, investor, expansion and award logic. The test
// chooses plots and automatically accepts confirmation prompts, without a renderer.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function section(start,end){
 const from=source.indexOf(start),to=source.indexOf(end,from+start.length);
 assert.ok(from>=0&&to>from,'Missing code section '+start);
 return source.slice(from,to);
}
const code=[
 section('function act(x,y)',"c.addEventListener('contextmenu'"),
 section('const expansionPrices=','let offlineProcessing='),
 section('const chapters=[','function cityPressureStats()'),
 section('let cachedDistricts=null','function stats()'),
 section('const defs=','const businessGroups='),
 section('function rand(x,y)','function isValidGameSave('),
 section('function tile(x,y)','const OFFLINE_DAY_MS='),
 section('function cityPressureStats()', 'function getDistricts()'),
 section('function createCityEvent()', 'function updateCitySystems()'),
 section('function updateCitySystems()', '\n}'),
 '}',
 section('function fmtRub(n)','function renderProposals()'),
 section('function advanceResidentialConstruction()', 'function currentDebt('),
 section('function currentDebt()', 'const effectNames='),
 section('function isMunicipalObject(key)', 'function effectData(key)')
].join('\n');
const ui=new Map();
const adapter={querySelector:()=>null,
 getElementById(id){
  if(!ui.has(id))ui.set(id,{value:1000000,querySelector:()=>({}),style:{},querySelectorAll:()=>[]});
  return ui.get(id);
 }
};
const makeEngine=new Function('document','Math',`
 'use strict';
 let N=24,shiftY=0,TH=40,zoom=1,game,offlineProcessing=false,mode="inspect",telegramLoading=false,moveSource=null,hover=null;
 const noop=()=>{},setTimeout=noop,clearTimeout=noop,confirm=()=>true,selectTool=k=>{mode=k},nameOf=k=>k;
 const pushUndo=noop,refreshPedestrianRoutes=noop,notify=noop,save=noop,updateMapControls=noop;
 const rebuildRoadGraph=noop,renderProposals=noop,updateUndoButton=noop;
 const stats=()=>{updateStory();updateGoalCard()};
 ${code}
 game=newGame();game.taxRates={};game.loans=[];migratePrivateSector();daily(true);
 return {
  defs,game,daily,expandMap,finalizeDeal,connected,resolveCityEvent,
  place(k,x,y){mode=k;act(x,y)},
  get task(){return storyMissions[game.storyStage]},
  businessHealthAt,requestGrant(){document.getElementById('grantRequest').onclick()},get grants(){return grantTerms().remaining},privateBuildAllowed,planRoadToLot,missionPlacementPriority,setGrowthPolicy,
  get total(){return storyMissions.length},
  get advice(){return missionAdvice(storyMissions[game.storyStage])},
  get budget(){return forecast}
 };
`);
for(const initialSeed of [1,3,7,14]){
 let seed=initialSeed;
 // Repeatable generator for investor offers and city events.
 const seededMath=Object.create(Math);
 seededMath.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const e=makeEngine(adapter,seededMath),g=e.game;
 const n=g.mapSize,neighbors=(x,y)=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([u,v])=>u>=0&&v>=0&&u<n&&v<n).map(([u,v])=>g.tiles[v*n+u]);
 // Keep corridors clear for later infrastructure instead of surrounding every
 // segment with buildings. This is a genuine strategy, not an injected map.
 const lane=(x,y)=>[4,10,16,20].includes(x)||[4,8,12,16,20].includes(y);
 const lots=()=>g.tiles.map((t,i)=>({t,i,x:i%n,y:Math.floor(i/n)}));
 function lotFor(k){
  const priority=e.missionPlacementPriority(k),p=priority?.target||priority||{x:12,y:12};
  if(priority?.target){const q=lots().find(t=>t.x===p.x&&t.y===p.y);if(q&&(!q.t.type||q.t.type==='tree')&&!q.t.complexId&&e.connected(q.x,q.y))return q;}
  const same=lots().filter(q=>q.t.type===k);
  // Favor the underserved district; otherwise distribute facilities and
  // houses rather than cramming the entire village around the first end.
  const score=q=> priority?((q.x-p.x)**2+(q.y-p.y)**2)+Number(!!q.t.type)*.2:
   -(same.length?Math.min(...same.map(t=>Math.abs(t.x-q.x)+Math.abs(t.y-q.y))):0)*1.5+Math.abs(q.x-12)*.12+Math.abs(q.y-12)*.12+Number(!!q.t.type)*.2;
  return lots().filter(q=>(!q.t.type||q.t.type==='tree')&&!q.t.complexId&&!lane(q.x,q.y)&&e.connected(q.x,q.y)).sort((a,b)=>score(a)-score(b))[0];
 }
 function buildRoad(){
  const candidates=lots().filter(({t,x,y})=>(!t.type||t.type==='tree')&&!t.landSold&&lane(x,y)&&neighbors(x,y).some(r=>r.type==='road'&&!r.privateComplexRoad));
  candidates.sort((a,b)=>neighbors(b.x,b.y).filter(t=>!t.type).length-neighbors(a.x,a.y).filter(t=>!t.type).length||Number(!!a.t.type)-Number(!!b.t.type)||Math.abs(a.y-12)-Math.abs(b.y-12));
  const q=candidates[0];if(!q||g.money<e.defs.road[1]+(q.t.type==='tree'?25000:0))return false;
  e.place('road',q.x,q.y);return true;
 }
 function placeFirst(k){
  const q=lotFor(k);if(!q)return buildRoad();
  const prior=g.tiles[q.i].type;e.place(k,q.x,q.y);return g.tiles[q.i].type!==prior;
 }
 function takeDeal(){
  for(const p of g.proposals.filter(p=>p.proposalType==='business'&&e.privateBuildAllowed(p.buildType))){
   const q=lotFor(p.buildType);if(!q)continue;
   const before=g.dealsClosed||0;p.selectedSite={x:q.x,y:q.y};e.finalizeDeal(p.id);if((g.dealsClosed||0)>before)return true;
  }
  return false;
 }
 let lastStage=-1,stalled=0;
 for(let i=0;i<1800;i++){
  const a=e.advice,stage=g.storyStage;
  if(stage!==lastStage){lastStage=stage;stalled=0;console.log('Seed',initialSeed,'day',g.day,'stage',stage,e.task?.title,'cash',g.money,'pop',g.pop)}
  else stalled++;
  assert.ok(g.money>=0,'Municipal balance at day '+g.day);
  assert.ok(g.jobs<=g.market.workers,'Employment at day '+g.day);
  if(stage===e.total)break;
  // Answer residents before the deadline, use the free option when reserves are tight.
  if(g.currentCityEvent){const options=g.currentCityEvent.choices,choice=g.money<500000?Math.max(0,options.findIndex(c=>c.money>=0)):0;e.resolveCityEvent(choice);}
  if((stage>=29||g.pop>=900&&g.market.capacity>=1250)&&g.growthPolicy!=='hold')e.setGrowthPolicy(true);
  // Do not ignore a growing city’s actual transport pressure.
  if(g.pop>=180&&g.market.pressure?.congestion>=6&&g.money>1000000&&g.tiles.filter(t=>t.type==='road'&&!t.privateComplexRoad).length<Math.ceil(g.pop/16)&&buildRoad())continue;
  if(a.key==='road'){if(!buildRoad())e.daily();continue}
  if(a.key==='time'){if(g.currentCityEvent)e.resolveCityEvent(0);e.daily();continue}
  if(e.defs[a.key]){if(!placeFirst(a.key)){if(!takeDeal())e.daily()}continue}
  if(a.key==='rebalanceTransit'){if(placeFirst('busdepot'))continue;else if(buildRoad())continue;e.daily();continue}
  if(a.key==='rebalanceShops'){
   const bus=a.key==='rebalanceTransit',p=g.market.servicePriority?.[bus?'transit':'shops'],target=p?.target||p;
   const dest=lotFor(bus?'busstop':'grocery');
   const stores=lots().filter(q=>(bus?q.t.type==='busstop':['grocery','minimarket','supermarket','hypermarket','shop','bakery'].includes(q.t.type))&&!q.t.closed&&!q.t.marketDormant&&!q.t.complexId);
   if(target&&dest&&!dest.t.type&&stores.length&&g.money>=150000){
    const dist=q=>Math.abs(q.x-target.x)+Math.abs(q.y-target.y);
    stores.sort((a,b)=>dist(b)-dist(a));
    const q=stores[0];
    if(dist(q)>dist(dest)+2){e.place('move',q.x,q.y);e.place('move',dest.x,dest.y);continue;}
   }
   const abandoned=lots().find(q=>q.t.marketDormant&&['grocery','minimarket','supermarket','hypermarket','shop','bakery'].includes(q.t.type));
   if(abandoned&&g.money>=80000){e.place('bulldoze',abandoned.x,abandoned.y);continue}
   e.daily();continue;
  }
  if(a.key==='proposals'){if(!takeDeal())e.daily();continue}
  if(a.key==='events'&&g.currentCityEvent){e.resolveCityEvent(0);continue}
  if(a.key==='finance'){
   if(g.money<3000000&&takeDeal())continue;
   if(g.money<1000000&&e.grants>0){e.requestGrant();continue}
   if(e.budget.net<0&&g.market.housingDemand>0&&placeFirst('res'))continue;
   if(e.budget.net<0&&g.market.unemployment>10&&e.privateBuildAllowed('office')&&placeFirst('office'))continue;
   e.daily();continue
  }
  if(a.key==='tax'){if(g.currentCityEvent)e.resolveCityEvent(0);e.daily();continue}
  e.daily();
 }
 if(g.storyStage!==e.total)console.log('FAILED DETAILS',g.day,g.pop,g.happy,g.reputation,g.money,e.advice,JSON.stringify(g.market), JSON.stringify(g.budgetHistory?.map(h=>({quality:h.quality,employment:h.employment,growth:h.growth,net:h.net}))));
 assert.equal(g.storyStage,e.total,'Stalled at '+e.task?.title+' (seed '+initialSeed+')');
 assert.equal(g.mapSize,24,'campaign no longer requires buying land');
 assert.ok(g.pop>=1200&&g.happy>=70&&g.reputation>=70);
 assert.ok(g.dealsClosed>=2);
 console.log('Campaign seed',initialSeed,'day',g.day,'population',g.pop,'happiness',g.happy,'balance',e.budget.net);
}
