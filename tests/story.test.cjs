'use strict';
// Exercise the production mission logic. This test substitutes the view, not the city model.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function part(from,to){
 const start=src.indexOf(from),end=src.indexOf(to,start+1);
 assert.ok(start>=0&&end>start,'Missing code boundary '+from);
 return src.slice(start,end);
}
const nodes=new Map();
const view={
 getElementById(id){
  if(!nodes.has(id))nodes.set(id,{style:{},querySelector:()=>({}),querySelectorAll:()=>[]});
  return nodes.get(id)
 }
};
const engine=new Function('document',`
 let N=24,mode='inspect',offlineProcessing=true,telegramLoading=false,game;
 const save=()=>{},notify=()=>{},nameOf=k=>k,fmtRub=n=>String(n);
 ${part('const defs=','const businessGroups=')}
 ${part('function rand(x,y)','function isValidGameSave(')}
 ${part('function tile(x,y)','function housingLevelName(')}
 ${part('const chapters=[','function cityPressureStats()')}
 ${part('function transportNetwork(', 'function getDistricts()')}
 ${part('function developmentCategory(key)','function developPlots()')}
 ${part('function isMunicipalObject(key)','function landPrice(key)')}
 ${part('let cachedDistricts=null','function stats()')}
 game=newGame();
 return {game,updateStory,updateGoalCard,storyMissions,missionAdvice,medals,measureStory,resize:n=>{N=n}};
`);
const e=engine(view),g=e.game;
const update=()=>{e.updateStory();e.updateGoalCard()};
const place=(k,options={})=>Object.assign(g.tiles.find(t=>!t.type),{type:k,level:1,age:0,...options});
update();
assert.equal(g.storyStage,0);
assert.equal(view.getElementById('goalAction').textContent,'Жильё');
place('res');update();
assert.equal(g.storyStage,1);
assert.deepEqual(g.achievements,['street']);
const built=place('res',{underConstruction:true});update();
assert.equal(g.storyStage,1,'an unfinished building must not count');
built.underConstruction=false;
const cash=g.money;
update();
assert.equal(g.storyStage,2,'village businesses are not a free mission');
assert.equal(g.money,cash+e.storyMissions[1].grant);
const after=JSON.stringify(g);
for(let n=0;n<10;n++)update();
assert.equal(JSON.stringify(g),after,'redraw cannot award a second grant');
place('bakery');
g.happy=80;g.pop=50;g.tax=1000;g.upkeep=500;
update();
assert.equal(g.storyStage,5,'single profitable forecast is not completion');
g.budgetHistory=[{net:600},{net:-1},{net:600},{net:600}];update();assert.equal(g.storyStage,5,'loss resets surplus streak');
g.budgetHistory.push({net:600});update();assert.equal(g.storyStage,6,'three actual profitable days');
const starts=[...e.storyMissions];
for(const m of starts){
 const info=e.missionAdvice(m);
 assert.ok(info.label&&info.hint,'coaching for '+m.title);
}
for(const [kind,count] of Object.entries({school:2,res:5,clinic:1,hospital:1,citypharmacy:1,road:0,busdepot:1,busstop:5,university:1,office:4,flowers:2,barber:1,clothes:1,pizzeria:2,grocery:2,coffee:2,bakery:1,ozon:1,wildberries:1,yandexmarket:1,cafe:2,minimarket:2,supermarket:1,hypermarket:1})){
 for(let i=0;i<count;i++)place(kind);
}
Object.assign(g,{dealsClosed:8,jobs:2000,tax:1100000,happy:96,pop:3400,reputation:93,market:{workers:2100,service:{education:95,health:95,shops:95,transport:95}},budgetHistory:Array.from({length:10},()=>({net:100000,quality:90,employment:95,growth:1}))});
// Empty rows near the existing road are explicitly connected.
for(let x=3;x<=9;x++)g.tiles[12*24+x].type='road';
for(const x of [3,4,6,8])g.tiles[11*24+x]={type:'busstop',level:1,age:0};
g.tiles[13*24+3]={type:'busdepot',level:1,age:0};
// Put disconnected and private roads in an isolated corner; they must not inflate the main road metric.
const beforeRoads=e.measureStory().publicRoads;
for(let x=0;x<5;x++)g.tiles[23*24+x]={type:'road',privateComplexRoad:x<4};
assert.equal(e.measureStory().publicRoads,beforeRoads);
assert.equal(e.storyMissions[29].metric,'publicRoads');
assert.ok(e.storyMissions.every(m=>m.metric!=='size'));
for(let y=14;y<=20;y++)for(let x=2;x<=12;x++)g.tiles[y*24+x]={type:'road',level:1,age:0};
g.tiles[13*24+5]={type:'road',level:1};g.budgetHistory[2].net=-1;update();
assert.equal(g.storyStage,e.storyMissions.length-1,'cannot finish with a loss inside ten-day streak');
g.budgetHistory=Array.from({length:10},()=>({net:100000,quality:90,employment:95,growth:1}));update();
assert.equal(g.storyStage,e.storyMissions.length);
assert.equal(g.achievements.length,e.medals.length);
// A city saved on the obsolete map-expansion mission resumes at the same
// index with the new road objective, not a reset or forced expansion.
const migrated=engine(view),old=migrated.game;old.storyStage=29;old.reputation=90;old.happy=90;
migrated.updateStory();assert.equal(old.storyStage,29);
assert.equal(migrated.storyMissions[old.storyStage].tool,'road');
old.storyStage=31;old.achievements=['modern'];
migrated.updateStory();assert.equal(old.storyStage,31,'previously finished cities enter the added content');
const placeOld=(type,opts={})=>Object.assign(old.tiles.find(t=>!t.type),{type,level:1,...opts});
placeOld('wildberries');migrated.updateStory();assert.equal(old.storyStage,31,'WB does not fulfill Ozon mission');
placeOld('ozon',{closed:true});migrated.updateStory();assert.equal(old.storyStage,31,'closed PВЗ does not count');
placeOld('ozon');migrated.updateStory();assert.equal(old.storyStage,33,'specific existing open PВЗs count exactly once');
assert.ok(old.achievements.includes('modern'));
old.storyStage=migrated.storyMissions.length;migrated.updateStory();assert.equal(old.storyStage,migrated.storyMissions.length);
const end=JSON.stringify(g);
update();assert.equal(JSON.stringify(g),end,'end screen remains stable');
console.log('Campaign passed · '+e.storyMissions.length+' missions, '+e.medals.length+' medals');
