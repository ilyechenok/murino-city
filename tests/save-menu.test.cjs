'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
assert(!src.includes('id="save"'));assert(!src.includes('id="tgSyncNow"'));assert(src.includes("accountBtn.onclick=saveInTelegram"));assert(src.includes("textContent='Сохранить в Telegram'"));
const i=src.indexOf('function saveInTelegram(){'),j=src.indexOf('async function initTelegramAccount()',i);assert(i>=0&&j>i);
const fixture=new Function('ready',`
 let telegramReady=ready,telegramLoading=false,telegramTimer=123;const events=[];
 const closePanel=()=>events.push('close menu'),openAuth=()=>events.push('show cloud status'),authMessage=m=>events.push(m),save=()=>events.push('background local recovery copy'),clearTimeout=()=>events.push('clear timer'),flushTelegramSave=manual=>{events.push('cloud save '+manual);return Promise.resolve()};
 ${src.slice(i,j)}
 return {saveInTelegram,events};
`);
const yes=fixture(true);yes.saveInTelegram();assert(yes.events.includes('cloud save true'));assert(yes.events.includes('background local recovery copy'));
const no=fixture(false);no.saveInTelegram();assert(!no.events.some(e=>e.startsWith('cloud save')));assert(no.events.some(e=>e.includes('Загрузить из облака')));
console.log('PASS single Telegram save button, cloud sync and recovery status without duplicate local button');
