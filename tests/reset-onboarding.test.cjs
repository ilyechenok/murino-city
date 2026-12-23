'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function section(a,b){const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return src.slice(i,j)}
const fixture=new Function('saved',`
 let game=saved||{money:31000000,day:19,storyStage:6},N=24,restoring=false,graphicsSafePreview=false,telegramLoading=false,telegramSaving=false,telegramReady=false,localSaveWasInvalid=false,hadCityAtBoot=true;
 let clock=32,hover={x:5,y:5},moveSource={},activeDealId='old',mode='road',shiftX=1,shiftY=1;
 const storage=new Map(),localStorage={setItem:(k,v)=>storage.set(k,v)},KEY='city',messages=[];let starter=0,failSave=false;
 const nodes=new Map(),get=k=>{if(!nodes.has(k)){const flags=new Set();nodes.set(k,{inert:false,classList:{contains:f=>flags.has(f),add:f=>flags.add(f),remove:f=>flags.delete(f)}})}return nodes.get(k)};
 const document={getElementById:get,querySelector:get}; const confirm=()=>true,normalizeTiles=c=>c,newGame=()=>({money:20000000,day:1,storyStage:0}),telegramCitySnapshot=()=>JSON.parse(JSON.stringify(game)),refreshAfterCloudLoad=()=>{},closePanel=()=>{},updateMapControls=()=>{},notify=m=>messages.push(m),save=()=>{if(failSave)return false;storage.set(KEY,JSON.stringify(game));return true},buildStarterHome=()=>{starter++};
 ${section('function installCity(',"document.getElementById('importFile').onchange")}
 ${section("document.getElementById('reset').onclick=",'function size(){')}
 return {get game(){return game},get introVisible(){return !get('intro').classList.contains('hidden')},get inert(){return get('header').inert&&get('.layout').inert},get starter(){return starter},storage,reset:()=>get('reset').onclick(),start:()=>get('start').onclick(),fail(){failSave=true}};
`);
const q=fixture();assert(!q.introVisible);q.reset();assert(q.introVisible&&q.inert);assert.equal(q.game.day,1);assert.equal(q.game.storyStage,0);assert.equal(q.game.introPending,true);assert.equal(JSON.parse(q.storage.get('city_before_replace')).day,19);assert.equal(JSON.parse(q.storage.get('city')).introPending,true);
const reopened=fixture(JSON.parse(q.storage.get('city')));assert(reopened.introVisible&&reopened.inert,'reset tutorial survives reload');reopened.start();assert(!reopened.introVisible&&!reopened.inert);assert.equal(reopened.starter,1);assert.equal(reopened.game.introPending,false);assert.equal(JSON.parse(reopened.storage.get('city')).introPending,false);
const fail=fixture();fail.fail();fail.reset();assert.equal(fail.game.day,19);assert(!fail.introVisible,'failed reset must not show tutorial for old city');
console.log('PASS reset shows first-run onboarding, preserves backup, resumes after reload, existing city retained on failure');
