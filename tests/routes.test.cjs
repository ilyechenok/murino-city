'use strict';
// Exercise the production path graph with deterministic junction choices.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function part(a,b){
 const start=src.indexOf(a),end=src.indexOf(b,start+1);
 assert.ok(start>=0&&end>start,a);return src.slice(start,end)
}
let seed=123456;
const seeded=Object.create(Math);
seeded.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const test=new Function('Math','assert',`
let N=24,TW=80,TH=40,game,people=[],trafficCars=[],terrainRevision=0,cachedDistricts=null,roadGraph={},walkGraph={};
${part('function rand(x,y)','function isValidGameSave(')}
${part('function tile(x,y)','function connected(')}
${part('const WALK=', 'function roadSurface(')}
${part('function transportNetwork(', 'function getDistricts()')}
${part('function rebuildRoadGraph()', 'const icons={')}
game=newGame();game.pop=1500;
for(let i=0;i<N*N;i++)game.tiles[i].type=(i%N)%4===0||Math.floor(i/N)%4===0?'road':'res';
rebuildRoadGraph();
const testFlow=()=>{
 let n=0,idle=0,bad=0,stuck=0,moved=0,cars=0;
 for(let j=0;j<3200;j++){
  const prev=trafficCars.map(a=>[a.x,a.y]);
  tickTraffic(100);tickPeople(100);
  for(const a of people){
   if(tile(Math.floor(a.x),Math.floor(a.y))?.type!=='road')throw Error('Person off road');
   const u=a.x%1,v=a.y%1;
   if(Math.min(u,1-u,v,1-v)>WALK+.00001)throw Error('Person on asphalt');
  }
  for(const [i,a] of trafficCars.entries()){
   if(tile(Math.floor(a.x),Math.floor(a.y))?.type!=='road')throw Error('car off road');
   const u=a.x%1,v=a.y%1;
   if(Math.min(u,1-u)<ASPHALT&&Math.min(v,1-v)<ASPHALT)throw Error('car on walk');
   const d=prev[i]?Math.hypot(a.x-prev[i][0],a.y-prev[i][1]):0;
   if(d>.1)throw Error('car jumped');
   const close=trafficCars.some(b=>a!==b&&Math.hypot(a.x-b.x,a.y-b.y)<.2);
   if(close)bad++;
   a.stall=d<.001?(a.stall||0)+1:0;
   if(a.stall>100)stuck++;
   if(j>3100){moved+=d;cars++}
   if(d<.001)idle++;
   n++;
  }
 }
 assert.ok(n>0&&moved>0&&people.length>0);assert.equal(stuck,0);assert.equal(bad,0);console.log(N,"road network · samples",n,"close pairs",bad,"stalled",stuck);
};
testFlow();game=newGame();game.pop=1500;rebuildRoadGraph();testFlow();
// Real public transit: only connected active depots/stops, looping vehicle,
// dwell at both stops, no teleporting off the asphalt.
game=newGame();game.pop=120;
const setBus=(x,y,type)=>{game.tiles[y*N+x]={type,level:1,age:0}};
setBus(3,11,'busdepot');setBus(9,11,'busstop');setBus(18,13,'busstop');
setBus(2,2,'road');setBus(3,2,'road');setBus(2,1,'busstop');
assert.equal(transportNetwork().served,2);assert.equal(transportNetwork().routes.length,1);
rebuildRoadGraph();assert.equal(roadGraph.busPlans.length,1);
const visited=new Set();let old=null,maxStep=0;
for(let f=0;f<2400;f++){
 tickTraffic(100);const bus=trafficCars.find(x=>x.isBus);if(!bus)continue;
 assert.equal(tile(Math.floor(bus.x+1e-8),Math.floor(bus.y+1e-8)).type,'road');
 if(old)maxStep=Math.max(maxStep,Math.hypot(bus.x-old[0],bus.y-old[1]));old=[bus.x,bus.y];
 if(bus.dwell>0)visited.add(bus.cell.x+','+bus.cell.y);
}
assert(visited.has('9,12')&&visited.has('18,12'),'Bus should dwell at both stops');assert(maxStep<.1,'Bus movement continuous');
game.tiles[11*N+3].closed=true;rebuildRoadGraph();tickTraffic(100);assert.equal(transportNetwork().served,0);assert(!trafficCars.some(x=>x.isBus),'Closed depot removes buses');
game.tiles[11*N+3].closed=false;game.tiles[12*N+13].type='';rebuildRoadGraph();assert.equal(transportNetwork().served,1,'Disconnected stop not served');
console.log('PASS active bus route, stopping at two stations, disconnected/closed service, continuous motion');
// A real 5x5 courtyard connected to the public street. Only its own one car
// and at most two residents are allowed inside, even with high population.
game=newGame();game.pop=1500;const project={id:'court-1',status:'built',roadCells:[],houseCells:[]};
for(let y=6;y<=10;y++)for(let x=3;x<=7;x++){
 const edgeHouse=(y===6||y===10)&&(x===4||x===6),corner=(x===3||x===7)&&(y===6||y===10);
 const t=game.tiles[y*N+x];t.type=edgeHouse?'res':corner?'tree':'road';t.level=1;t.complexId=project.id;
 if(edgeHouse)project.houseCells.push({x,y});else if(!corner){t.privateComplexRoad=true;project.roadCells.push({x,y})}
}
game.tiles[11*N+5]={type:'road',level:1};game.residentialComplexes=[project];rebuildRoadGraph();assert(project.cityConnected);assert.equal(roadGraph.courtPlans.length,1);
let courtSteps=0,privatePedSteps=0;const zone=a=>tile(Math.floor(a.x+1e-8),Math.floor(a.y+1e-8))?.privateComplexRoad;
for(let f=0;f<2400;f++){
 tickTraffic(100);tickPeople(100);const courtCars=trafficCars.filter(a=>a.isCourtyard);assert(courtCars.length<=1);
 for(const a of trafficCars){if(zone(a)){assert(a.isCourtyard,'Public cars must not use courtyard shortcuts');courtSteps++}}
 for(const p of people){if(zone(p)){assert(p.courtyardId==='court-1','Public pedestrians must not cross courtyard');privatePedSteps++}}
 assert(people.filter(p=>p.courtyardId==='court-1').length<=2);
}
assert(courtSteps>0&&privatePedSteps>0,'Courtyard should remain visibly alive');console.log('PASS calm courtyard: one local car, two residents, no through traffic');


N=64;game.pop=1500;game.tiles=blank();
for(let i=0;i<64;i++){for(let j=0;j<64;j++){const t=tile(i,j);t.type=i%3===0||j%3===0?'road':'res';t.level=6}}
console.time('rebuild');rebuildRoadGraph();console.timeEnd('rebuild');testFlow();
`);
test(seeded,assert);
