'use strict';
// Run production functions with a small UI adapter. This does not exercise browser layout.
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
 section('const defs=','const businessGroups='),
 section('function rand(x,y)','function isValidGameSave('),
 section('function tile(x,y)','const OFFLINE_DAY_MS='),
 section('function act(x,y)',"c.addEventListener('contextmenu'"),
 section('function pushUndo(label)', 'function updateUndoButton()'),
 section('function undoLast()', "document.getElementById('undo').onclick"),
 section('function isMunicipalObject(', 'function landPrice('),
 section('function cityPressureStats()', 'function getDistricts()'),
 section('function createCityEvent()', 'function updateCitySystems()'),
 section('function updateCitySystems()', '\n}'),
 '}',
 section('function fmtRub(n)','function renderProposals()'),
 section('function advanceResidentialConstruction()', 'function currentDebt('),
 section('function dealReputation(', 'function renderProposals('),
 section('function currentDebt()', 'const effectNames='),
 section('function landPrice(key)', 'function effectData(key)')
].join('\n');
const ui=new Map();
const adapter={
 querySelector(){return null},
 getElementById(id){
  if(!ui.has(id))ui.set(id,{value:1000000,querySelector:()=>null});
  return ui.get(id);
 }
};
const makeEngine=new Function('document',`
 'use strict';
 let N=24,game,offlineProcessing=false,terrainRevision=0,cachedDistricts=null;
 let mode='inspect',moveSource=null,alleyRotation=0,telegramLoading=false;
 let accept=true,lastConfirm='';const confirm=m=>{lastConfirm=m;return accept},updateMapControls=()=>{},selectTool=k=>{mode=k},refreshAfterCloudLoad=()=>daily(true);
 const refreshPedestrianRoutes=()=>{},notify=()=>{},save=()=>{},stats=()=>{},rebuildRoadGraph=()=>{},renderProposals=()=>{},updateUndoButton=()=>{},nameOf=k=>k;
 ${code}
 game=newGame();game.taxRates={};game.loans=[];migratePrivateSector();daily(true);
 return {businessHealthAt,privateDemandAt,privateBuildAllowed,privateMarketCycle,setGrowthPolicy,developPlots,get game(){return game},get lastConfirm(){return lastConfirm},setAccept:v=>accept=v,planRoadToLot,planDealRoad,daily,act:(key,x,y)=>{mode=key;act(x,y)},undoLast,workersAt,finalizeDeal,resize(size){N=size;game.mapSize=size;game.tiles=blank()},resolveCityEvent,migratePrivateSector,cityPressureStats,makePrivateProposal,get budget(){return forecast}};
`);

const set=(g,x,y,type,level=1)=>{g.tiles[24*y+x]={type,level,age:0}};
{
 const e=makeEngine(adapter),g=e.game;assert.equal(g.money,2000000);
 const start=g.money;
 for(let n=0;n<40;n++)e.daily();
 assert.ok(g.money>=start-200000,'starting village survives inaction');assert.ok(g.pop>=12);
 console.log('Idle 40 days:',g.money,g.pop,g.jobs,g.happy);
 const before=g.money;set(g,10,11,'');e.act('res',10,11);assert.equal(g.money,before+70000);
}
{
 const e=makeEngine(adapter),g=e.game;
 // Legacy city may already have excess outlets. Demand prevents a new one
 // and closes existing loss-makers after a warning, not instantly.
 for(let x=3;x<20;x++)set(g,x,11,'office');
 e.daily(true);assert.equal(e.privateBuildAllowed('office'),false);
 const target=3+11*24;assert.ok(e.businessHealthAt(3,11).profit<0);
 for(let n=0;n<5;n++)e.daily(true);
 assert.ok(!g.tiles[target].marketLowDays,'forecast never advances business lifecycle');
 for(let n=0;n<3;n++)e.daily();
 assert.ok(g.market.businessAtRisk>0);
 assert.ok(!g.tiles[target].marketDormant);
 for(let n=0;n<3;n++)e.daily();
 assert.ok(g.market.businessClosed>0);
 assert.ok(g.tiles[target].marketDormant);
 assert.equal(e.workersAt(3,11),0);
 // Supply a resident base and road capacity; only as many firms reopen
 // as prospective demand supports, without another land-sale payment.
 for(let x=3;x<20;x++)set(g,x,13,'res',6);
 g.pop=3000;e.daily(true);const count=g.market.businessClosed,money=g.money;
 for(let n=0;n<3;n++)e.daily();
 assert.ok(g.market.businessClosed<count);
 assert.ok(g.money-money<20000000,'no repeated investor payout on reopening');
 console.log('Businesses at peak closure/reopening:',count,g.market.businessClosed);
}
{
 const e=makeEngine(adapter),g=e.game;
 set(g,8,11,'res',3);set(g,9,11,'res',3);set(g,10,11,'res',3);set(g,11,11,'office');set(g,14,11,'office');
 set(g,8,13,'grocery');set(g,9,13,'clinic');set(g,10,13,'school');g.pop=140;
 e.daily(true);const normal=g.market.growth;
 for(const t of g.tiles)if(t.type)g.taxRates[t.type]=150;
 e.daily(true);assert.ok(g.market.growth<0&&g.market.growth<normal,'punitive taxes repel residents even with jobs');
 const pop=g.pop;e.daily();assert.ok(g.pop<pop);
 // Over-investment in municipal infrastructure has visible negative balance.
 for(let x=3;x<20;x++)set(g,x,11,'hospital');
 e.daily(true);assert.ok(g.market.deficit>0);assert.ok(Number.isInteger(g.market.reserveDays));
 console.log('Punitive taxes / fiscal stress:',g.market.growth,g.market.deficit,g.market.reserveDays);
}
{
 const e=makeEngine(adapter),g=e.game;g.seed=0;g.day=45;e.daily(true);assert.equal(e.privateMarketCycle().factor,.82);
 g.marketSupportUntil=50;assert.equal(e.privateMarketCycle().factor,.94);
 g.day=51;assert.equal(e.privateMarketCycle().factor,1);
 set(g,10,11,'res',1);g.tiles[11*24+10].age=3;g.pop=40;g.market={housingDemand:100,capacity:45};
 e.setGrowthPolicy(true);e.developPlots();assert.equal(g.tiles[11*24+10].level,1,'hold zoning stops automatic densification');
 e.setGrowthPolicy(false);e.developPlots();assert.equal(g.tiles[11*24+10].level,2,'relaxing policy resumes development');
}
{
 const e=makeEngine(adapter),g=e.game;g.money=0;for(let x=3;x<20;x++)set(g,x,11,'hospital');
 e.daily(true);const trust=g.reputation;for(let i=0;i<4;i++)e.daily();
 assert.ok(g.deficitDays>=3);assert.ok(g.reputation<trust,'unpaid deficits have consequences');
 g.money=5000000;e.daily();assert.equal(g.deficitDays,0,'cash recovery ends emergency');
}
console.log('PASS v9 fiscal pressure, idle survival, demand gate, warning, closure, recovery, migration and initial private revenue.');
