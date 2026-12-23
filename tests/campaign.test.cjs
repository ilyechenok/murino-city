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
 let N=24,shiftY=0,TH=40,zoom=1,game,offlineProcessing=false,mode="inspect",telegramLoading=false;
 const noop=()=>{},setTimeout=noop,clearTimeout=noop,confirm=()=>true,selectTool=k=>{mode=k},nameOf=k=>k;
 const pushUndo=noop,refreshPedestrianRoutes=noop,notify=noop,save=noop;
 const rebuildRoadGraph=noop,renderProposals=noop,updateUndoButton=noop;
 const stats=()=>{updateStory();updateGoalCard()};
 ${code}
 game=newGame();game.taxRates={};game.loans=[];migratePrivateSector();daily(true);
 return {
  defs,game,daily,expandMap,finalizeDeal,connected,resolveCityEvent,
  place(k,x,y){mode=k;act(x,y)},
  get task(){return storyMissions[game.storyStage]},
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
 function placeFirst(k){
  const n=g.mapSize;
  const i=g.tiles.findIndex((t,i)=>!t.type&&e.connected(i%n,Math.floor(i/n)));
  assert.ok(i>=0,'Road space');
  e.place(k,i%n,Math.floor(i/n));
 }
 for(let i=0;i<180;i++){
  const a=e.advice,stage=g.storyStage;
  assert.ok(g.money>=0,'Municipal balance at day '+g.day);
  assert.ok(g.jobs<=g.market.workers,'Employment at day '+g.day);
  if(stage===31)break;
  if(a.key==='road')e.place('road',11,12-(g.tiles.filter(t=>t.type==='road').length-17));
  else if(a.key==='time')e.daily();
  else if(e.defs[a.key])placeFirst(a.key);
  else if(a.key==='proposals'){
   const p=g.proposals.find(p=>p.proposalType==='business');
   if(!p){e.daily();continue}
   const n=g.mapSize;
   const idx=g.tiles.findIndex((t,i)=>!t.type&&e.connected(i%n,Math.floor(i/n)));
   assert.ok(idx>=0,'Space for deal');
   p.selectedSite={x:idx%n,y:Math.floor(idx/n)};e.finalizeDeal(p.id)
  }
  else if(a.key==='expansion')e.expandMap();
  else if(a.key==='events'&&g.currentCityEvent)e.resolveCityEvent(0);
  else e.daily();
 }
 assert.equal(g.storyStage,31,'Stalled at '+e.task?.title+' (seed '+initialSeed+')');
 assert.equal(g.mapSize,32);
 assert.ok(g.pop>=1200&&g.happy>=90&&g.reputation>=90);
 assert.ok(g.dealsClosed>=2);
 console.log('Campaign seed',initialSeed,'day',g.day,'population',g.pop,'happiness',g.happy,'balance',e.budget.net);
}
