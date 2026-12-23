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
 const confirm=()=>true,updateMapControls=()=>{},selectTool=k=>{mode=k},refreshAfterCloudLoad=()=>daily(true);
 const refreshPedestrianRoutes=()=>{},notify=()=>{},save=()=>{},stats=()=>{},rebuildRoadGraph=()=>{},renderProposals=()=>{},updateUndoButton=()=>{},nameOf=k=>k;
 ${code}
 game=newGame();game.taxRates={};game.loans=[];migratePrivateSector();daily(true);
 return {developmentLimits,developmentQuota,privateLandRevenue,get game(){return game},daily,act:(key,x,y)=>{mode=key;act(x,y)},undoLast,workersAt,finalizeDeal,resize(size){N=size;game.mapSize=size;game.tiles=blank()},resolveCityEvent,migratePrivateSector,cityPressureStats,makePrivateProposal,get budget(){return forecast}};
`);

const e=makeEngine(adapter);let g=e.game;
const set=(x,y,type,extra={})=>Object.assign(g.tiles[y*24+x],{type,level:1,age:0,...extra});
set(10,11,'');const cash=g.money;
e.act('res',10,11);assert.equal(g.money,cash+70000);
e.undoLast();g=e.game;assert.equal(g.money,cash);
e.act('res',10,11);e.act('bulldoze',10,11);assert.equal(g.money,cash-10000);
e.act('res',10,11);assert.equal(g.money,cash-10000,'sold land produces no additional revenue');
set(11,11,'tree');const before=g.money;
e.act('grocery',11,11);assert.equal(g.money,before+190000,'investor also pays to clear trees');
e.act('bulldoze',11,11);const b=g.money;e.act('grocery',11,11);assert.equal(g.money,b);
set(14,11,'');const base=g.money;e.act('road',14,11);assert.equal(g.money,base-120000);
const first=e.developmentQuota('office');assert.ok(first.remaining>0);
for(let i=0;i<first.remaining;i++)set(i,0,'office',{closed:true});
assert.equal(e.developmentQuota('office').remaining,0);
set(15,11,'');const blockedMoney=g.money;e.act('office',15,11);assert.equal(g.money,blockedMoney);assert.equal(g.tiles[11*24+15].type,'');
const offer=e.makePrivateProposal();
const company=g.privateCompanies.businesses.find(c=>c.portfolio.some(p=>p.type==='office'))||g.privateCompanies.businesses[0];
const pending={id:'quota-test',proposalType:'business',companyId:company.id,buildType:'office',brandName:'Офис',offer:100,recommended:100,maxPrice:200,selectedSite:{x:15,y:11}};
g.proposals.push(pending);e.finalizeDeal(pending.id);
assert.equal(g.money,blockedMoney);assert.ok(g.proposals.includes(pending));
const quotaBefore=e.developmentQuota('office').limit;
g.pop+=130;
assert.ok(e.developmentQuota('office').limit>=quotaBefore+2);
e.finalizeDeal(pending.id);assert.equal(g.money,blockedMoney+100);
e.finalizeDeal(pending.id);assert.equal(g.money,blockedMoney+100,'investor offer pays once');
assert.ok(e.developmentLimits().every(q=>q.remaining>=0));
console.log('PASS private zoning revenue, tree clearance, undo, no repeat income, municipal cost, dynamic quotas, no closed-object loophole and deal quota/one-time payment.');
