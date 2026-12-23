'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const range=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
const make=new Function(`
 let N=24,notices=[],updates=0;
 const game={day:5,pop:20,money:1e6,tax:1000,upkeep:1000,reputation:40,market:{shopNeed:0},tiles:Array.from({length:N*N},()=>({type:''})),residentialComplexes:[]};
 const pressure={congestion:0,pollution:0,busStops:0,transit:0,roads:18};
 const residents=new Map([[25,20]]);game.tiles[25]={type:'res'};
 const cityPressureStats=()=>pressure,housingOccupancy=()=>residents,cityRate=k=>game.taxRates?.[k]||100;
 const connected=(x,y)=>!game.tiles[y*N+x]?.unlinked,amountLabel=String,clampCity=(n,a,b)=>Math.max(a,Math.min(n,b)),notify=s=>notices.push(s),closeUndoWindow=()=>{},daily=()=>updates++;
 ${range('function createCityEvent(){','let cachedDistricts=null')}
 return {game,residents,pressure,createCityEvent,resolveCityEvent,updateCitySystems,notices,get updates(){return updates}}
`);
{
 const e=make();e.game.tiles[26]={type:'grocery'};e.createCityEvent();
 const event=e.game.currentCityEvent;
 assert.equal(event.type,'consultation','quiet village receives relevant engagement, not fake complaint');
 assert.match(event.location,/Сектор 1-1/);
 const money=e.game.money,rep=e.game.reputation;
 e.resolveCityEvent(0);
 assert.equal(e.game.money,money+event.choices[0].money);
 assert.equal(e.game.reputation,rep+event.choices[0].rep);
 assert.equal(e.updates,1);
 e.resolveCityEvent(0);assert.equal(e.updates,1,'no repeat reward');
 assert.equal(e.game.cityEventHistory[0].location,event.location);
 assert.equal(e.game.moodUntil,e.game.day+6);
}
{
 const e=make();e.pressure.pollution=5;e.game.tiles[26]={type:'ind'};
 e.game.money=10000;e.createCityEvent();
 const event=e.game.currentCityEvent;
 assert.equal(event.type,'pollution');
 assert.match(event.description,/Жильё находится рядом/);
 assert.ok(event.choices.every(c=>c.money>=0),'no unaffordable responses');
 e.game.day=event.expiresDay+1;e.updateCitySystems();
 assert.equal(e.game.currentCityEvent,null);assert.equal(e.game.cityEventHistory.at(-1).choice,'Без ответа');
 assert.equal(e.game.reputation,39);
}
{
 const e=make();e.pressure.congestion=10;e.createCityEvent();
 assert.equal(e.game.currentCityEvent.type,'traffic');
 assert.ok(e.game.currentCityEvent.choices.every(c=>c.requires!=='bus'),'no hypothetical bus without active route');
}
{
 const e=make();e.game.pop=500;e.residents.set(25,500);e.game.tiles[26]={type:'clinic'};e.game.tiles[27]={type:'university'};e.createCityEvent();
 assert.equal(e.game.currentCityEvent.type,'health');
 assert.ok(e.game.currentCityEvent.description.includes('доступность медицины'));
}
{
 const e=make();e.game.taxRates={res:150};e.createCityEvent();
 assert.equal(e.game.currentCityEvent.type,'taxes');
 assert.match(e.game.currentCityEvent.description,/150%/);
}
{
 const e=make();e.game.tiles[26]={type:'busstop',unlinked:true};e.createCityEvent();
 assert.equal(e.game.currentCityEvent.type,'transit');
}
{
 const e=make();const old={type:'fair',title:'Старое обращение',choices:[{label:'Ответить',money:0,happy:2,rep:1}],expiresDay:10};e.game.currentCityEvent=old;e.createCityEvent();assert.strictEqual(e.game.currentCityEvent,old,'legacy pending event preserved');e.resolveCityEvent(0);assert.equal(e.game.cityEventHistory[0].type,'fair');
}
console.log('PASS realistic localized city events, shortage/no fake bus, affordability, expiry, no duplicate reward and legacy pending event');

{
 const e=make();e.game.pop=500;e.residents.set(25,500);
 e.game.tiles[26]={type:'hospital'};e.game.tiles[27]={type:'university'};
 e.game.market.service={health:45,education:100,shops:100,transport:100};
 e.game.market.servicePriority={healthcare:{x:16,y:8}};
 e.createCityEvent();assert.equal(e.game.currentCityEvent.type,'health');
 assert.match(e.game.currentCityEvent.location,/Сектор 2-3/);
 assert.match(e.game.currentCityEvent.description,/45%/);
}
