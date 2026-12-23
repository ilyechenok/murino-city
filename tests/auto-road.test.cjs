'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const range=(a,b)=>{const u=src.indexOf(a),v=src.indexOf(b,u+1);assert(u>=0&&v>u);return src.slice(u,v)};
const make=new Function(`
let N=9,game={tiles:Array.from({length:N*N},()=>({type:''}))},defs={road:['road',120000]};
const tile=(x,y)=>x>=0&&y>=0&&x<N&&y<N?game.tiles[y*N+x]:null,connected=(x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>tile(x+u,y+v)?.type==='road'&&!tile(x+u,y+v).privateComplexRoad);
${range('function planRoadConnection(','function getDistricts()')}
return {game,tile,planRoadToLot,planRoadConnection,applyRoadConnection};`);
const e=make();e.tile(1,4).type='road';
let q=e.planRoadToLot(5,4);assert.equal(q.cost,360000);assert.equal(q.cells.length,3);
e.tile(3,4).type='tree';q=e.planRoadToLot(5,4);assert.equal(q.cost,385000,'tree clearing included');
e.tile(3,4).type='school';q=e.planRoadToLot(5,4);assert.equal(q.cells.length,5,'routes around buildings');
assert.ok(q.cells.every(c=>e.tile(c.x,c.y).type!=='school'));
e.tile(4,4).landSold=true;q=e.planRoadToLot(5,4);assert.ok(q.cells.every(c=>!e.tile(c.x,c.y).landSold));
const old=e.tile(1,4);old.privateComplexRoad=true;assert.equal(e.planRoadToLot(5,4),null,'no link to private or nonexistent public network');
old.privateComplexRoad=false;q=e.planRoadToLot(5,4);e.applyRoadConnection(q);assert.ok(q.cells.every(c=>e.tile(c.x,c.y).type==='road'));
assert.equal(e.planRoadToLot(5,4).cost,0,'no duplicate payable road');
assert.equal(e.planRoadToLot(-1,4),null,'bounds');
const f=make();f.tile(1,3).type='road';const excluded=[{x:5,y:3},{x:5,y:4},{x:4,y:3}];q=f.planRoadConnection([{x:5,y:3}],excluded);assert.ok(q.cost>0);assert.ok(q.cells.every(c=>!excluded.some(d=>c.x===d.x&&c.y===d.y)),'avoid future residential footprint');
console.log('PASS automatic road cost, least-cost detour, protected land, no private access, complex footprint, no repeat road charge');
