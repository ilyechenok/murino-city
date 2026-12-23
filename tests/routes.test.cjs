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
N=64;game.tiles=blank();
for(let i=0;i<64;i++){for(let j=0;j<64;j++){const t=tile(i,j);t.type=i%3===0||j%3===0?'road':'res';t.level=6}}
console.time('rebuild');rebuildRoadGraph();console.timeEnd('rebuild');testFlow();
`);
test(seeded,assert);
