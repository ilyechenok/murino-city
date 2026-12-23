'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function section(a,b){const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return src.slice(i,j)}
const migrations=[section('const defs=','const businessGroups='),section('function rand(x,y)','game=graphicsSafePreview?newGame():loadLocalGame();'),section('const developerCompanyNames=','function residentialFootprint(')].join('\n');
const createHarness=new Function(`
 let N=24,game,hadCityAtBoot=true,tgLocalHadSave=true,localSaveWasInvalid=false,telegramLastSyncedSnapshot=null;
 let telegramLoading=false,telegramReady=false,telegramSaving=false,telegramTimer=null,telegramRevision='local-rev';
 const messages=[],storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v))},KEY='city';
 const nodes=new Map(),el=k=>{if(!nodes.has(k)){const flags=new Set(['hidden']);nodes.set(k,{hidden:false,classList:{contains:f=>flags.has(f),add:f=>flags.add(f),remove:f=>flags.delete(f),toggle:(f,v)=>v?flags.add(f):flags.delete(f)}})}return nodes.get(k)};
 const document={getElementById:el,documentElement:el('html')};
 const tile=(x,y)=>game.tiles[y*N+x];
 const telegramStore={load:()=>Promise.resolve(result)};
 const setTelegramCloudStatus=msg=>messages.push(msg),authMessage=msg=>messages.push(msg),telegramSavedRevision=()=>storage.get('city_cloud_revision')||null;
 const telegramSyncMark=rev=>{telegramRevision=rev;storage.set('city_cloud_revision',rev)};
 const telegramCitySnapshot=()=>JSON.parse(JSON.stringify(game));
 const dismissIntro=()=>el('intro').classList.add('hidden'),showIntro=()=>el('intro').classList.remove('hidden'),applyOfflineProgress=()=>{},scheduleTelegramSave=()=>{},save=()=>storage.set(KEY,JSON.stringify(game));
 let throwRefresh=false,refreshAttempts=0;
 function refreshAfterCloudLoad(){refreshAttempts++;migratePrivateSector();if(throwRefresh&&refreshAttempts===1)throw Error('migration fixture error')}
 ${migrations}
 ${section('async function loadTelegramCity(', 'async function initTelegramAccount(')}
 game=newGame();game.money=31083810;game.day=15;game.lastActiveAt=100;game.proposals=[];migratePrivateSector();
 storage.set(KEY,JSON.stringify(game));storage.set('city_cloud_revision','local-rev');
 let result={snapshot:JSON.parse(JSON.stringify(game)),revision:'cloud-rev'};
 const local=JSON.parse(JSON.stringify(game));
 return {get game(){return game},local,result,storage,messages,loadTelegramCity,migratePrivateSector,valid:isValidGameSave,get ready(){return telegramReady},get revision(){return telegramRevision},failRefresh(){throwRefresh=true;refreshAttempts=0}};
`);
(async()=>{
 const t=createHarness();const g=t.result.snapshot;g.day=15;g.money=31083810;g.lastActiveAt=200;
 const valid={id:'legacy-valid',proposalType:'business',buildType:'coffee',offer:350000,recommended:400000,maxPrice:600000};
 const malformed={id:'missing-build-type',proposalType:'business',offer:350000};
 const recoverable={id:'owner-type',proposalType:'business',owner:{x:12,y:13,type:'coffee'},offer:350000,recommended:400000,maxPrice:600000};
 g.proposals=[malformed,valid,recoverable];g.privateCompanies.businesses[0].portfolio.push({brand:'Old undefined branch',branches:1});
 const originalTiles=JSON.stringify(g.tiles.map(t=>[t.type,t.level]));
 assert(t.valid(g),'older save must pass schema validation');await t.loadTelegramCity(true);
 assert(t.ready,'missing proposal type must not disable Telegram cloud');assert.equal(t.revision,'cloud-rev');
 assert.equal(t.game.money,31083810);assert.equal(t.game.day,15);assert.equal(JSON.stringify(t.game.tiles.map(t=>[t.type,t.level])),originalTiles);
 assert.deepEqual(t.game.proposals.map(p=>[p.id,p.buildType]),[['legacy-valid','coffee'],['owner-type','coffee']]);
 assert.equal(t.game.legacyOffers[0].id,'missing-build-type');assert.equal(t.game.privateCompanies.businesses[0].legacyPortfolio[0].brand,'Old undefined branch');
 t.migratePrivateSector();assert.equal(t.game.legacyOffers.length,1,'migration must be idempotent');
 assert(t.storage.has('city_before_cloud'),'local recovery snapshot retained');assert(t.valid(t.game));
 const failure=createHarness();failure.result.snapshot.money=999;failure.result.snapshot.day=2;failure.failRefresh();await failure.loadTelegramCity(true);
 assert.equal(failure.ready,false);assert.equal(failure.game.money,failure.local.money);assert.equal(failure.game.day,failure.local.day);assert.equal(failure.revision,'local-rev');assert.equal(JSON.parse(failure.storage.get('city')).money,failure.local.money);
 console.log('PASS legacy cloud offers, inferred business type, preserved city, rollback on migration failure');
})().catch(e=>{console.error(e);process.exit(1)});
