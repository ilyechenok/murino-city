'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../city.css'),'utf8');
function section(a,b){const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return src.slice(i,j)}
const fixture=new Function(`const defs={res:['Жильё',350000],road:['Дорога',120000],grocery:['Магазин',400000],school:['Школа',1000000],inspect:['Осмотр',0],alley:['Аллея',500000]},fmtRub=n=>n+' ₽'; const isMunicipalObject=k=>['road','school'].includes(k),isPrivateDevelopment=k=>['res','grocery'].includes(k);
 const privateLandRevenue=(key,t)=>t?.landSold?0:Math.round(defs[key][1]*.2); const escapeProposalText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let limits=[{id:'food',label:'Кафе и рестораны',used:3,limit:4,remaining:1,hint:'Дороги, жильё и жители'},{id:'office',label:'Офисы',used:5,limit:4,remaining:0,hint:'Ещё дороги'},{id:'delivery',label:'ПВЗ',used:0,limit:0,remaining:0,hint:'<unsafe>'}];
 const buttons=[{dataset:{key:'grocery'},querySelector:()=>({})}]; const document={getElementById:()=>({}),querySelectorAll:()=>buttons}; const developmentLimits=()=>limits,developmentQuota=()=>limits[0];
 ${section('function buildingCashChange(','function effectData(')}
 return {buildingCashChange,developmentLimitMarkup,limits};`);
const {buildingCashChange:q,developmentLimitMarkup,limits}=fixture();
assert.equal(q('res').cash,70000);assert.equal(q('res').caption,'+70000 ₽');assert.equal(q('grocery',{type:'tree'}).cash,80000,'private developer pays clearing');assert.equal(q('grocery',{landSold:true}).cash,0);assert.equal(q('grocery',{landSold:true}).caption,'Без выплаты');assert(q('grocery',{landSold:true}).detail.includes('повторной платы'));
assert.equal(q('road').cash,-120000);assert.equal(q('road',{type:'tree'}).cash,-145000);assert.equal(q('school').cash,-1000000);assert.equal(q('inspect').caption,'');assert(q('alley').caption.startsWith('от −'));
const html=developmentLimitMarkup(limits);assert(html.includes('3 / 4')&&html.includes('Свободно: 1')&&html.includes('width:75%'));assert(html.includes('5 / 4')&&html.includes('Лимит превышен')&&html.includes('width:100%'));assert(html.includes('0 / 0')&&html.includes('Лимит исчерпан')&&html.includes('width:0%'));assert(html.includes('&lt;unsafe&gt;')&&!html.includes('<unsafe>'));
assert(src.includes('id="nav-limits"')&&src.includes('id="developmentLimitsPanel"'));assert.equal((src.match(/class="limitsShortcut" data-target="nav-limits"/g)||[]).length,2);
assert(src.includes('Частная стройка = доход в казну')&&src.includes('Муниципальная стройка = расходы'));assert(css.includes('grid-template-columns:minmax(0,1fr)')&&css.includes('@media (max-width:390px){.side .limitsShortcut'));
assert(src.includes('refreshCatalogQuota();')&&src.includes('renderDevelopmentLimits();'),'dynamic updates wired');
console.log('PASS development UI: positive/negative cash, sold plots, tree clearing, capacity graph & over-limit, navigation and responsive layout rules');
