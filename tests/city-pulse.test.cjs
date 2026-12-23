'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../city.css'),'utf8');
function section(a,b){const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return src.slice(i,j)}
const goalFixture=new Function(`const nodes=new Map();const get=k=>{if(!nodes.has(k))nodes.set(k,{hidden:false,style:{},querySelector:k=>get(k)});return nodes.get(k)};const document={getElementById:get};
const game={storyStage:0},storyMissions=[{title:'Одна улица',target:3,metric:'roads'},{title:'Дом',target:2,metric:'homes'}],missionAdvice=()=>({hint:'Выбери участок',label:'Строить'}),missionValue=()=>1,storyNumber=String,missionChapter=()=> 'Глава 1';
${section('function updateGoalCard()',"document.getElementById('goalAction').onclick=runMission")}
return {game,get,updateGoalCard};`);
const g=goalFixture();g.updateGoalCard();assert.equal(g.get('goalCard').hidden,false);assert.equal(g.get('goalTitle').textContent,'Одна улица');
g.game.storyStage=2;g.updateGoalCard();assert.equal(g.get('goalCard').hidden,true,'all missions complete hides only goal HUD');assert.equal(g.get('nav-story').hidden,false,'journal unaffected');
g.game.storyStage=0;g.updateGoalCard();assert.equal(g.get('goalCard').hidden,false,'new game restores HUD');g.game.storyStage=1;g.updateGoalCard();assert.equal(g.get('goalTitle').textContent,'Дом','loaded incomplete campaign restores correct objective');
assert(src.includes('id="storyPanel"')&&src.includes('id="storyMedals"')&&src.includes('id="storyTrail"'),'campaign & achievements remain present');
const make=new Function(`const fmtRub=n=>n+' ₽',amountLabel=n=>(n>0?'+':'')+fmtRub(n),escapeProposalText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
${section('function cityPulseMarkup(','function renderCityPulse(')}
${section('function businessStatusLines(','function inspectLot(')}
return {cityPulseMarkup,businessStatusLines};`);
const {cityPulseMarkup,businessStatusLines}=make();
const pulse=cityPulseMarkup({service:{transport:95,health:0,education:62,shops:40},serviceAdvice:{healthcare:'Нужно открыть больницу в секторе 2',transport:'Работают автобусы',shops:'<unsafe>'},unemployment:20,workers:50,growth:-7,migrationReason:'Высокие налоги',deficit:4500,reserveDays:14,businessAtRisk:2,businessClosed:1,businessOpen:10,pressure:{congestion:5}},{tax:1000,upkeep:5500,money:63000,jobs:40});
for(const v of ['Пульс города','95%','0%','62%','40%','Нужно открыть больницу','Работают автобусы','&lt;unsafe&gt;','Безработица','20%','40 из 50','−7 чел.','Высокие налоги','снизить нагрузку','В зоне риска: 2','Закрыты: 1','Работают: 10','Дефицит 4500 ₽/день','14 дн.','Транспортная нагрузка: 5'])assert(pulse.includes(v),'missing pulse readout '+v);
assert(!pulse.includes('<unsafe>'));
const old=cityPulseMarkup({},{});assert(old.includes('Нет данных')&&!old.includes('undefined')&&!old.includes('NaN'),'old snapshot not fabricated');
const healthy=cityPulseMarkup({service:{transport:100,health:100,education:100,shops:100},unemployment:0,growth:3,reserveDays:null,deficit:0},{tax:10000,upkeep:5000,money:30000});assert(healthy.includes('Профицит +5000 ₽/день'));assert(!healthy.includes('0 дн.'));
const lines=businessStatusLines({status:'risk',profit:-1300,margin:-5,utilization:12,daysLow:4,staff:2}).join(' ');for(const v of ['Риск закрытия','12%','-1300 ₽/день','-5%','убыток','низкая загрузка','4','не доход казны'])assert(lines.includes(v),v);
assert(businessStatusLines({status:'closed'}).join(' ').includes('открыться автоматически'));assert(businessStatusLines({status:'unlinked'}).join(' ').includes('Подведи дорогу'));
assert(src.includes('id="cityPulsePanel"')&&src.includes('renderCityPulse();')&&src.includes('t.closed||t.marketDormant'));
assert(css.includes('grid-template-columns:repeat(2,minmax(0,1fr))')&&css.includes('@media (max-width:350px){.pulseMetrics{grid-template-columns:minmax(0,1fr)}'),'responsive pulse');
console.log('PASS city pulse: authoritative coverage, deficit/reserve, reasons, escaping, old snapshots, business risk, completed HUD hidden/restored, responsive layout');
