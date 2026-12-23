'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../guide.css'),'utf8');
function section(a,b){const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return src.slice(i,j)}
const fixture=new Function('saved','hadSave',`
 let game=saved||{money:20000000,day:1,storyStage:0},N=24,restoring=false,graphicsSafePreview=false,telegramLoading=false,telegramSaving=false,telegramReady=false,localSaveWasInvalid=false,hadCityAtBoot=hadSave;
 let clock=32,hover={x:5,y:5},moveSource={},activeDealId='old',mode='road',shiftX=1,shiftY=1;
 const storage=new Map(),localStorage={setItem:(k,v)=>storage.set(k,v)},KEY='city',messages=[];let starter=0;
 const nodes=new Map(),get=k=>{if(!nodes.has(k)){const flags=new Set();nodes.set(k,{inert:false,hidden:false,style:{},setAttribute(name,value){this[name]=value},getAttribute(name){return this[name]},focus(){this.focused=true},classList:{contains:f=>flags.has(f),add:f=>flags.add(f),remove:f=>flags.delete(f)}})}return nodes.get(k)};
 const document={getElementById:get,querySelector:get}; const confirm=()=>true,normalizeTiles=c=>c,newGame=()=>({money:20000000,day:1,storyStage:0}),telegramCitySnapshot=()=>JSON.parse(JSON.stringify(game)),refreshAfterCloudLoad=()=>{},closePanel=()=>{},updateMapControls=()=>{},notify=m=>messages.push(m),save=()=>{storage.set(KEY,JSON.stringify(game));return true},buildStarterHome=()=>{starter++};
 ${section('function installCity(',"document.getElementById('importFile').onchange")}
 ${section("document.getElementById('reset').onclick=",'function size(){')}
 return {get game(){return game},get introVisible(){return !get('intro').classList.contains('hidden')},get inert(){return get('header').inert&&get('.layout').inert},get step(){return introStep},get starter(){return starter},get,storage,reset:()=>get('reset').onclick(),next:()=>get('introNext').onclick(),back:()=>get('introBack').onclick(),start:()=>get('start').onclick(),skip:()=>get('introSkip').onclick(),showIntro,dismissIntro,setLoading:on=>telegramLoading=on};
`);
const fresh=fixture(undefined,false);
assert(fresh.introVisible&&fresh.inert);assert.equal(fresh.step,0);
assert.equal(fresh.get('introBack').disabled,true);assert.equal(fresh.get('start').hidden,true);
assert.equal(fresh.get('introStepCount').textContent,'Урок 1 из 8');
const assertStep=(f,step)=>{assert.equal(f.step,step);for(let n=0;n<8;n++)assert.equal(f.get('introStep'+n).hidden,n!==step);assert.equal(f.get('introProgress')['aria-valuenow'],String(step+1));assert.equal(f.get('introContent').scrollTop,0)};
for(let n=1;n<8;n++){fresh.next();assertStep(fresh,n)}
assert.equal(fresh.get('introNext').hidden,true);assert.equal(fresh.get('start').hidden,false);
fresh.next();assertStep(fresh,7);fresh.back();assertStep(fresh,6);fresh.next();assertStep(fresh,7);
assert.equal(fresh.starter,0,'reading lessons never begins construction');fresh.start();assert(!fresh.introVisible&&!fresh.inert);assert.equal(fresh.starter,1);assert.equal(fresh.game.introPending,false);
assert.equal(JSON.parse(fresh.storage.get('city')).introPending,false);
const old=fixture({money:31000000,day:19,storyStage:6},true);assert(!old.introVisible&&!old.inert);assert.equal(old.starter,0);old.reset();assert(old.introVisible&&old.inert);assertStep(old,0);old.next();old.next();assertStep(old,2);old.showIntro();assertStep(old,0);old.next();old.skip();assert(!old.introVisible&&!old.inert);assert.equal(old.starter,1);assert.equal(old.game.introPending,false);
const reopened=fixture({money:20000000,day:1,storyStage:0,introPending:true},true);assert(reopened.introVisible&&reopened.inert);assertStep(reopened,0);reopened.setLoading(true);reopened.skip();assert(reopened.introVisible&&reopened.inert);assert.equal(reopened.starter,0);reopened.setLoading(false);reopened.skip();assert(!reopened.introVisible);assert.equal(reopened.starter,1);
assert.equal((src.match(/id="introStep[0-7]"/g)||[]).length,8);
assert(css.includes('max-height:100%;display:flex;flex-direction:column')&&css.includes('overflow:auto;overscroll-behavior:contain')&&css.includes('@media (max-height:520px) and (max-width:520px)'),'responsive scroll containment');
console.log('PASS 8 tutorial lessons: forward/back, progress, skip/start, cloud-loading guard, old/new/reset saves, responsive scroll rules');
