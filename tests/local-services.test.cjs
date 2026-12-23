'use strict';
// Exercise the production topology/coverage allocator without DOM/canvas.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const range=(a,b)=>{const u=src.indexOf(a),v=src.indexOf(b,u);assert.ok(u>=0&&v>u);return src.slice(u,v)};
const make=new Function(`
 let N=24,game,homes;
 function reset(n){N=n;game={pop:0,tiles:Array.from({length:N*N},()=>({type:''}))};homes=new Map()}
 reset(N);
 function tile(x,y){return x>=0&&y>=0&&x<N&&y<N?game.tiles[y*N+x]:null}
 function set(x,y,type,extra={}){Object.assign(game.tiles[y*N+x],{type,closed:false,underConstruction:false,...extra})}
 function home(x,y,n){set(x,y,'res');homes.set(y*N+x,n);game.pop=[...homes.values()].reduce((a,b)=>a+b,0)}
 const housingOccupancy=()=>homes,connected=(x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>{const t=tile(x+u,y+v);return t?.type==='road'&&!t.closed&&(!t.privateComplexRoad||t.complexRoadOpen)});
 ${range('function cityPressureStats()','// Construction quota counts')}
 return {get game(){return game},set,home,reset,cityServiceMetrics,cityPressureStats,transportNetwork,serviceRoadTopology}
`);
const e=make();
for(let x=1;x<22;x++){e.set(x,5,'road');e.set(x,17,'road')}
e.home(3,4,300);e.home(3,16,300);
e.set(5,6,'school');e.set(6,6,'clinic');e.set(7,6,'grocery');
let m=e.cityServiceMetrics();
assert.equal(m.education,50,'school in disconnected district cannot serve both');
assert.equal(m.healthcare,50);assert.equal(m.served.shops,200);
assert.match(m.advice.education,/Сектор/);
assert.deepEqual([m.priority.education.x,m.priority.education.y],[3,16]);
assert.ok(m.priority.education.target,'mission guidance chooses a real road-accessible lot');
assert.ok(['','tree'].includes(e.game.tiles[m.priority.education.target.y*24+m.priority.education.target.x].type));
e.set(5,18,'school');e.set(6,18,'clinic');e.set(7,18,'grocery');
m=e.cityServiceMetrics();assert.equal(m.education,100);assert.equal(m.healthcare,100);
assert.equal(m.served.shops,400,'shop capacity shared per facility, not per house');
m=e.cityServiceMetrics({staff:new Map([[6*24+7,2],[18*24+7,2]])});assert.equal(m.served.shops,72,'actual open shops have staffing limits');
e.set(7,6,'grocery',{marketDormant:true});m=e.cityServiceMetrics();assert.equal(m.served.shops,200,'dormant shop not available');
e.home(3,4,550);
m=e.cityServiceMetrics();assert.equal(m.served.education,630,'overloaded school has fixed 330 capacity');
e.set(5,18,'school',{closed:true});assert.equal(e.cityServiceMetrics().served.education,330);
e.reset(24);
for(let x=1;x<=9;x++)e.set(x,5,'road');
e.home(3,4,300);e.home(7,4,300);e.set(1,6,'busdepot');e.set(3,6,'busstop');e.set(7,6,'busstop');
const withBus=e.cityServiceMetrics();assert.equal(withBus.served.transit,320,'two stops with one depot share capacity');
assert.equal(withBus.congestion,e.cityPressureStats().congestion);
e.set(5,5,'',{closed:true});const broken=e.cityServiceMetrics();
assert.equal(broken.served.transit,0,'single unconnected stop does not provide passenger route coverage');
assert.ok(broken.congestion>withBus.congestion,'traffic congestion worsens when route is broken');
e.reset(24);
for(let x=1;x<=16;x++)e.set(x,5,'road');
e.set(1,6,'busdepot');e.set(16,6,'busdepot');
for(const x of [3,5,7,10,14])e.set(x,6,'busstop');
const shared=e.transportNetwork();assert.equal(shared.routes.length,2,'a second depot receives stations rather than first depot monopolizing them');
assert.equal(shared.served,5);assert.ok(shared.routes.every(r=>r.stops.length>=2));
e.reset(24);
for(let x=1;x<=20;x++)e.set(x,5,'road');
e.home(2,4,150);e.home(19,4,150);e.set(3,6,'school');
assert.equal(e.cityServiceMetrics().education,50,'road-linked but too distant house is not counted');
e.set(17,6,'school');assert.equal(e.cityServiceMetrics().education,100);
e.reset(64);
for(let y=1;y<64;y+=4)for(let x=0;x<64;x++)e.set(x,y,'road');
for(let x=2;x<64;x+=8)for(let y=0;y<64;y++)e.set(x,y,'road');
for(let y=2;y<64;y+=4)for(let x=3;x<63;x+=4)e.home(x,y,100);
for(let y=0;y<63;y+=4)for(let x=5;x<62;x+=8)e.set(x,y,(x+y)%3===0?'school':(x+y)%3===1?'grocery':'clinic');
const start=performance.now();m=e.cityServiceMetrics();const elapsed=performance.now()-start;
for(const k of ['education','healthcare','shops','transit'])assert.ok(m[k]>=0&&m[k]<=100);
assert.ok(elapsed<1200,'64×64 service calculation took '+elapsed+'ms');
console.log('PASS local road catchments, distance, fixed capacity, staffed services, bus route capacity/disconnect, congestion, 64×64 in '+elapsed.toFixed(1)+'ms');
