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
 ${part('let cachedDistricts=null','function stats()')}
 game=newGame();
 return {game,updateStory,updateGoalCard,storyMissions,missionAdvice,medals,resize:n=>{N=n}};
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
assert.equal(g.storyStage,6,'resolve milestones already met in one pass');
const starts=[...e.storyMissions];
for(const m of starts){
 const info=e.missionAdvice(m);
 assert.ok(info.label&&info.hint,'coaching for '+m.title);
}
for(const [kind,count] of Object.entries({school:2,res:5,clinic:1,hospital:1,citypharmacy:1,road:30,busdepot:1,busstop:5,university:1,office:4,flowers:2,barber:1,clothes:1,pizzeria:2,grocery:2,coffee:2})){
 for(let i=0;i<count;i++)place(kind);
}
Object.assign(g,{dealsClosed:8,jobs:1000,tax:1100000,happy:96,pop:3400,reputation:93});
// Empty rows near the existing road are explicitly connected.
for(let x=3;x<=9;x++)g.tiles[12*24+x].type='road';
for(const x of [3,4,6,8])g.tiles[11*24+x]={type:'busstop',level:1,age:0};
g.tiles[13*24+3]={type:'busdepot',level:1,age:0};
const tiles=Array.from({length:32*32},()=>({type:'',level:0,age:0}));for(let y=0;y<24;y++)for(let x=0;x<24;x++)tiles[y*32+x]=g.tiles[y*24+x];g.tiles=tiles;
e.resize(32);update();
assert.equal(g.storyStage,e.storyMissions.length);
assert.equal(g.achievements.length,e.medals.length);
const end=JSON.stringify(g);
update();assert.equal(JSON.stringify(g),end,'end screen remains stable');
console.log('Campaign passed · '+e.storyMissions.length+' missions, '+e.medals.length+' medals');
