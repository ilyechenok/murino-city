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
 return {get game(){return game},get lastConfirm(){return lastConfirm},setAccept:v=>accept=v,planRoadToLot,planDealRoad,daily,act:(key,x,y)=>{mode=key;act(x,y)},undoLast,workersAt,finalizeDeal,resize(size){N=size;game.mapSize=size;game.tiles=blank()},resolveCityEvent,migratePrivateSector,cityPressureStats,makePrivateProposal,get budget(){return forecast}};
`);
const city=()=>makeEngine(adapter);
const set=(g,x,y,type,level=1)=>{g.tiles[24*y+x]={type,level,age:0}};
const click=id=>adapter.getElementById(id).onclick();
{
 const e=city(),g=e.game;const oldNet=e.budget.net,oldHappy=g.happy;
 set(g,10,11,'park');e.daily(true);
 assert.equal(e.budget.net,oldNet,'legacy green plot no longer charges upkeep');
 assert.equal(g.happy,oldHappy,'legacy green plot no longer changes happiness');
 const before=g.money;e.act('park',10,13);assert.equal(g.money,before,'removed square cannot be built');assert.equal(g.tiles[13*24+10].type,'');
}

{
 const e=city(),g=e.game;
 const start=JSON.stringify(g);
 e.daily(true);assert.equal(JSON.stringify(g),start,'preview is idempotent');
 console.log('Initial budget and demand',e.budget,g.market);
 set(g,10,11,'park');set(g,8,11,'res');set(g,11,11,'res');set(g,8,13,'bakery');
 e.daily(true);
 for(let i=0;i<15;i++)e.daily();
 console.log('Two homes and bakery',g.pop,g.happy,g.jobs,e.budget.net,g.market);
 assert.ok(g.pop>=50&&g.happy>=75);
 set(g,11,13,'minimarket');set(g,14,11,'grocery');set(g,14,13,'res');e.daily(true);
 for(let i=0;i<15;i++)e.daily();
 console.log('First hundred',g.pop,g.jobs,e.budget.net,g.market);
 assert.ok(g.pop>=100);
 assert.ok(g.jobs<=g.market.workers);
 assert.equal(g.tiles.reduce((n,t,i)=>n+e.workersAt(i%24,Math.floor(i/24)),0),g.jobs);
 const highBefore=g.happy;g.taxRates.res=150;e.daily(true);assert.ok(highBefore>g.happy);
 set(g,0,0,'office');e.daily(true);assert.equal(e.workersAt(0,0),0);
}
{
 const e=city(),g=e.game;
 const cash=g.money;
 click('loanRequest');assert.equal(g.money,cash+1000000);
 assert.equal(e.budget.principal,5556);assert.equal(e.budget.interest,521);
 click('loanRequest');assert.equal(g.loans.length,1);
 e.daily(true);assert.equal(g.loans[0].balance,1000000);
 const projected=e.budget.net;
 e.daily();assert.equal(g.money-cash-1000000,projected);
 const grant=250000+g.pop*5000;
 const before=g.money;
 for(let i=0;i<4;i++)click('grantRequest');
 assert.equal(g.money-before,grant*3);
 for(let i=1;i<180;i++)e.daily();
 assert.equal(g.loans.length,0);assert.equal(g.budgetHistory.length,14);
 click('loanRequest');const money=g.money;click('repayLoan');assert.equal(g.money,money-1000000);
 assert.equal(g.loans.length,0);
}
{
 const e=city(),g=e.game;
 g.tiles.forEach((t,i)=>set(g,i%24,Math.floor(i/24),Math.floor(i/24)%3===0?'road':''));
 let q=0;
 for(const [type,count,level] of [['res',11,3],['grocery',5],['office',5],['post',4],['bakery',6],['pharmacy',5],['clothes',5],['school',1],['university',1],['hospital',1],['clinic',1],['citypharmacy',1],['busstop',5],['busdepot',1],['park',10]]){
   for(let i=0;i<count;i++){while(g.tiles[q].type)q++;set(g,q%24,Math.floor(q/24),type,level);q++}
 }
 g.pop=200;e.daily(true);
 for(let i=0;i<50;i++)e.daily();
 console.log('Large district',g.pop,g.happy,g.jobs,e.budget,g.market);
 assert.ok(g.pop>=1200&&g.happy<80&&e.budget.net>=180000,'money alone does not solve disconnected services');
 assert.ok(g.market.service.health<50&&g.market.service.education<50);
 const a=e.cityPressureStats();
 g.tiles.find(t=>t.type==='busdepot').type='';
 const b=e.cityPressureStats();
 assert.ok(a.congestion<=b.congestion);
}
{
 const e=city(),g=e.game;
 for(let i=0;i<4;i++)e.daily();
 assert.ok(g.currentCityEvent);
 const good=g.currentCityEvent.choices[0];
 const money=g.money,rep=g.reputation;
 e.resolveCityEvent(0);
 e.resolveCityEvent(0);
 assert.equal(g.money,money+good.money);assert.equal(g.reputation,rep+good.rep);
 const happy=g.happy;e.daily(true);assert.equal(g.happy,happy);
 g.proposals=[{id:'legacy',proposalType:'residential',houseCount:4,houseLevels:[3,3,2,2]}];
 e.migratePrivateSector();assert.equal(g.proposals[0].proposalType,'residential');
}

{
 const e=city(),g=e.game;
 const offer=e.makePrivateProposal();
 assert.equal(offer.proposalType,'business');
 offer.selectedSite={x:0,y:0};
 offer.mayorPrice=offer.offer;
 g.proposals=[offer];
 const cash=g.money,rep=g.reputation;
 const quote=e.planDealRoad(offer);assert.ok(quote.cost>0);e.setAccept(false);e.finalizeDeal(offer.id);
 assert.equal(g.money,cash,'declining road leaves money and proposal intact');
 assert.ok(e.lastConfirm.includes(String(quote.cells.length)));e.setAccept(true);
 offer.selectedSite={x:8,y:11};
 e.finalizeDeal(offer.id);
 assert.equal(g.money,cash+offer.offer);
 assert.equal(g.reputation,rep+1);
 assert.equal(g.tiles[11*24+8].type,offer.buildType);
 e.finalizeDeal(offer.id);
 assert.equal(g.money,cash+offer.offer,'a contract pays exactly once');
}
{
 const e=city(),g=e.game;
 const offer={id:'legacy',proposalType:'residential',selectedSite:{x:4,y:4},houseCount:4,houseLevels:[3,3,2,2],offer:5000000,recommended:5200000,maxPrice:6000000,mayorPrice:6000000};
 g.proposals=[offer];e.migratePrivateSector();
 const rep=g.reputation;
 const quote=e.planDealRoad(offer);assert.ok(quote.cost>0);const cashBefore=g.money;e.finalizeDeal(offer.id);
 assert.equal(g.money,cashBefore+offer.mayorPrice-quote.cost);assert.ok(quote.cells.every(q=>g.tiles[q.y*24+q.x].type==='road'));
 assert.equal(g.reputation,rep-1);
 assert.equal(g.residentialComplexes.length,1);
 const project=g.residentialComplexes[0];
 assert.equal(project.buildDays,16);
 assert.equal(g.market.capacity,28);
 for(let i=0;i<16;i++)e.daily();
 assert.equal(project.status,'built');
 assert.equal(g.market.capacity,28,'closed private roads do not supply housing');
 project.roadCells.forEach(({x,y})=>{g.tiles[24*y+x].complexRoadOpen=true});
 e.daily(true);
 assert.equal(g.market.capacity,28+2*135+2*55);
}

{
 const e=city(),g=e.game;set(g,10,7,'');const cash=g.money,tiles=JSON.stringify(g.tiles);
 const quote=e.planRoadToLot(10,7);assert.ok(quote.cost>0&&quote.cells.length>0);
 assert.equal(quote.cost,quote.cells.reduce((n,q)=>n+80000+(g.tiles[q.y*24+q.x].type==='tree'?25000:0),0));
 e.setAccept(false);e.act('res',10,7);assert.equal(g.money,cash);assert.equal(JSON.stringify(g.tiles),tiles);
 e.setAccept(true);e.act('res',10,7);assert.equal(g.money,cash+70000-quote.cost);
 assert.ok(quote.cells.every(q=>g.tiles[q.y*24+q.x].type==='road'));assert.equal(g.tiles[7*24+10].type,'res');
 e.undoLast();assert.equal(e.game.money,cash);assert.equal(JSON.stringify(e.game.tiles),tiles,'building and road share one undo');
}
{
 // The production placement and undo functions, with modal confirmations accepted.
 const e=city(),cash=e.game.money;
 set(e.game,10,11,'');set(e.game,11,11,'');
 e.act('res',10,11);
 assert.equal(e.game.money,cash+70000,'zoning sells land');
 e.act('move',10,11);e.act('move',11,11);
 assert.equal(e.game.money,cash-80000);
 e.act('bulldoze',11,11);
 assert.equal(e.game.money,cash-160000);
 e.undoLast();assert.equal(e.game.tiles[11*24+11].type,'res');
 e.undoLast();assert.equal(e.game.tiles[11*24+10].type,'res');
 e.undoLast();assert.equal(e.game.money,cash);
 e.act('com',10,11);
 click('loanRequest');
 const afterLoan=e.game.money;
 e.undoLast();
 assert.equal(e.game.money,afterLoan,'undo cannot duplicate credit');
 for(let i=0;i<5;i++)e.daily();
 assert.notEqual(e.game.tiles[11*24+10].type,'com','commercial zoning develops');
 e.act('road',0,0);
 e.daily();
 const afterDay=e.game.money;
 e.undoLast();assert.equal(e.game.money,afterDay,'undo stops at day boundary');
}
{
 // Dense 64x64 map, including a projected debt schedule and competition.
 const e=city(),g=e.game;
 e.resize(64);
 const types=['res','res','grocery','park','office','res','clinic','university','ind','busdepot','busstop','supermarket','cinema','bakery','school','park'];
 g.tiles.forEach((t,i)=>{
  t.type=Math.floor(i/64)%3===0?'road':types[i%types.length];
  t.level=t.type==='res'?3:1;
 });
 g.pop=48000;
 e.daily(true);
 const start=performance.now();
 for(let i=0;i<72;i++){
  const projected=g.money+e.budget.net;
  e.daily();
  assert.equal(g.money,projected);
  assert.ok(Number.isInteger(g.pop)&&g.pop>=0);
  assert.ok(g.happy>=10&&g.happy<=98);
  assert.ok(g.jobs<=g.market.workers);
 }
 console.log('72 simulated days on 64x64 map, excluding browser and rendering:',Math.round(performance.now()-start),'ms');
}
console.log('Economy tests passed');
