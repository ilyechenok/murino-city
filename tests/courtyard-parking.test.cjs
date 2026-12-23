'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const range=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
const make=new Function(`
 let N=24,terrainRevision=0,game={day:1,pop:84,residentialComplexes:[]};
 game.tiles=Array.from({length:N*N},()=>({type:''}));
 const tile=(x,y)=>x>=0&&y>=0&&x<N&&y<N?game.tiles[y*N+x]:null;
 function housingOccupancy(){return new Map([[10*N+9,game.pop]])}
 ${range('const residentialHouseSpots=','// All three paths')}
 ${range('const courtyardParkingCache=','const parkedSpriteCache=')}
 ${range('const courtyardCorners=','function paintLot(')}
 return {game,tile,courtyardParking,courtyardParkingCount,rev:()=>terrainRevision++}
`);
const e=make(),p={id:'old',status:'built',anchor:{x:10,y:10},houseCount:4,cityConnected:true,
 houseCells:[{x:9,y:10}]};
e.game.residentialComplexes=[p];
Object.assign(e.tile(9,10),{type:'res',complexId:'old',level:3});
Object.assign(e.tile(8,11),{type:'road',privateComplexRoad:true,complexId:'old'});
Object.assign(e.tile(12,9),{type:'road'}); // public road also eligible
Object.assign(e.tile(8,12),{type:'tree'}); // older saves without metadata
Object.assign(e.tile(12,8),{type:'tree',complexId:'old'});
const original=e.courtyardParking();
assert.equal(original.length,6);
assert.equal(e.courtyardParkingCount(8,12),3);
assert.equal(e.courtyardParkingCount(12,8),3);
assert.strictEqual(e.courtyardParking(),original,'no recalculation mid-frame');
assert.deepEqual(original.map(c=>[c.x,c.y,c.dir]),[[8.5,12.5,0],[12.5,8.5,0],[8.5,12.22,0],[12.5,8.22,0],[8.5,12.78,0],[12.5,8.78,0]]);
e.game.day++;
assert.deepEqual(e.courtyardParking(),original,'same population preserves cars across days');
e.game.pop=1;
assert.equal(e.courtyardParking().length,1);
e.game.pop=84;
p.status='construction';e.rev();assert.equal(e.courtyardParking().length,0);
p.status='built';p.cityConnected=false;e.rev();assert.equal(e.courtyardParking().length,0);
p.cityConnected=true;delete p.status;e.rev();assert.equal(e.courtyardParking().length,6,'old status-less save with completed housing');
e.tile(8,12).complexId='foreign';e.rev();assert.equal(e.courtyardParking().length,3);
delete e.tile(8,12).complexId;e.tile(8,12).type='office';e.rev();assert.equal(e.courtyardParking().length,3);
e.tile(8,12).type='';e.tile(8,12).landSold=true;e.rev();assert.equal(e.courtyardParking().length,3);
e.tile(12,9).type='';e.rev();assert.equal(e.courtyardParking().length,0);
assert.ok(src.includes('...parkedCarSprite(car)'));
assert.ok(src.includes('sprites.sort((a,b)=>a.depth-b.depth)'));
assert.ok(src.includes('s.parked||u<0'));
const traffic=range('function tickTraffic(','function rebuildWalkGraph(');
assert.ok(!traffic.includes('courtyardParking('));
console.log('Courtyard parking regression passed: 6 spots, stable, old saves, no occupied lot overlap, construction, missing roads, static sprites.');
