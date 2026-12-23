'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const range=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
const make=new Function(`
 let N=24,mode='busstop',telegramLoading=false,game={money:1e9,storyStage:1,tiles:Array.from({length:N*N},()=>({type:''}))};
 let notices=[],undos=0,moveSource=null;
 const defs={busstop:['Остановка',450000],busdepot:['Автопарк',6500000]};
 const tile=(x,y)=>x>=0&&y>=0&&x<N&&y<N?game.tiles[y*N+x]:null;
 const notify=s=>notices.push(s),pushUndo=()=>undos++,fmtRub=String,nameOf=String;
 const privateBuildAllowed=()=>true,privateDemandError=()=>'',updateMapControls=()=>{},connected=()=>true,daily=()=>{},refreshPedestrianRoutes=()=>{},selectTool=k=>mode=k,confirm=()=>true,isPrivateDevelopment=()=>false;
 const capacity=()=>0;
 ${range('function busStopCapacity(){','function getDistricts()')}
 ${range('function developmentCategory(key)','function developPlots()')}
 ${range('function privateLandRevenue(key,t)','function landPrice(key)')}
 ${range('function act(x,y)',"c.addEventListener('contextmenu'")}
 return {game,tile,notices,busStopCapacity,busStopCapacityText,get undos(){return undos},place(k,x,y){mode=k;act(x,y)}}
`);
const e=make();
const initial=e.game.money;
assert.deepEqual(e.busStopCapacity(),{stops:0,depots:0,limit:0,remaining:0,canBuild:false});
e.place('busstop',1,1);
assert.equal(e.game.money,initial);
assert.equal(e.tile(1,1).type,'');
assert.equal(e.undos,0);
assert.match(e.notices.at(-1),/0 \/ 0/);
e.place('busdepot',0,0);
assert.equal(e.busStopCapacity().limit,5);
for(let x=1;x<=5;x++)e.place('busstop',x,1);
assert.equal(e.busStopCapacity().stops,5);
const full=e.game.money;
e.place('busstop',6,1);
assert.equal(e.game.money,full);
assert.equal(e.tile(6,1).type,'');
assert.equal(e.undos,6);
assert.match(e.notices.at(-1),/5 \/ 5/);
e.tile(1,1).closed=true;
assert.equal(e.busStopCapacity().stops,5,'closed stop cannot open an extra slot');
e.place('busdepot',0,1);
assert.equal(e.busStopCapacity().limit,10);
for(let x=6;x<=10;x++)e.place('busstop',x,1);
assert.equal(e.busStopCapacity().stops,10);
e.place('busstop',11,1);
assert.equal(e.tile(11,1).type,'');
e.tile(0,0).closed=true; // legacy over-limit city, retain all existing stops
assert.equal(e.busStopCapacity().limit,5);
assert.equal(e.busStopCapacity().stops,10);
assert.equal(e.busStopCapacity().canBuild,false);
e.place('busstop',11,1);
assert.equal(e.tile(11,1).type,'');
assert.equal(e.busStopCapacity().stops,10);
e.tile(0,0).closed=false;e.tile(0,1).underConstruction=true;
assert.equal(e.busStopCapacity().limit,5);
e.tile(0,1).underConstruction=false;
assert.equal(e.busStopCapacity().limit,10);
e.place('move',2,1);e.place('move',15,1);
assert.equal(e.tile(2,1).type,'');
assert.equal(e.tile(15,1).type,'busstop');
assert.equal(e.busStopCapacity().stops,10);
e.place('bulldoze',3,1);
assert.equal(e.busStopCapacity().remaining,1);
e.place('busstop',11,1);
assert.equal(e.busStopCapacity().stops,10);
assert.equal(e.tile(11,1).type,'busstop');
console.log('PASS bus stop construction quotas through act(): 0/0, 5/5, 10/10, closed and unfinished depot, closed stop, old over-limit save, move and demolition.');
