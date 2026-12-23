'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const a=src.indexOf('const courtyardCorners='),b=src.indexOf('function paintLot(',a);assert.ok(a>=0&&b>a);
const make=new Function(`const N=24,game={residentialComplexes:[],tiles:Array.from({length:N*N},()=>({type:''}))};function tile(x,y){return x>=0&&y>=0&&x<N&&y<N?game.tiles[y*N+x]:null}
${src.slice(a,b)}
return {game,tile,courtyardAmenityAt,courtyardDecorations}`);
const e=make(),p={id:'old',status:'built',anchor:{x:10,y:10}},q={id:'future',status:'construction',anchor:{x:18,y:18}}; e.game.residentialComplexes.push(p,q);
e.tile(8,8).type='tree';e.tile(8,8).complexId=p.id;
const initial=JSON.stringify(e.game);
assert.equal(e.courtyardAmenityAt(8,8).kind,'playground');assert.equal(e.courtyardAmenityAt(8,12).kind,'parking');assert.equal(e.courtyardAmenityAt(12,8,p).kind,'parking');assert.equal(e.courtyardAmenityAt(12,12,p).kind,'garden');
assert.equal(e.courtyardAmenityAt(10,10),null);assert.equal(e.courtyardAmenityAt(16,16),null,'construction stays construction');
let map=e.courtyardDecorations();assert.equal(map.size,4);assert.equal(map.get(8*24+12).type,'courtyard-parking');assert.equal(map.get(12*24+12).type,'courtyard-garden');assert.equal(map.get(8*24+8).type,'courtyard-play');
assert.equal(JSON.stringify(e.game),initial,'derivation never changes saved city');
e.tile(8,8).type='road';e.tile(8,12).complexId='foreign';e.tile(12,8).landSold=true;e.tile(12,12).type='school';assert.equal(e.courtyardDecorations().size,0,'roads, other complexes, sold land and facilities never covered');
delete e.tile(8,12).complexId;e.tile(8,12).type='tree';assert.equal(e.courtyardDecorations().size,1,'legacy unidentified trees are supported');
assert.ok(src.includes('objectSprite(decoration||t,x,y)'),'amenities use the sorted cached sprites');
assert.ok(src.includes('if(kind===\'courtyard-parking\')')&&src.includes('if(kind===\'courtyard-play\')')&&src.includes('if(kind===\'courtyard-garden\')'));
console.log('Courtyard visual logic passed · 2 parking corners, playground, garden, safe legacy rendering, immutable save');
