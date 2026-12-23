/* Telegram-native per-user save journal. No bot token or server-side auth needed. */
(function(root){
'use strict';
const ROOT='murino_city_v7_manifest',PREFIX='murino_city_v7_',CHUNK=3500,MAX=420;
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16)};
const valid=m=>m&&['a','b'].includes(m.slot)&&Number.isInteger(m.count)&&m.count>0&&m.count<=MAX&&typeof m.rev==='string'&&typeof m.hash==='string';
const key=(slot,i)=>PREFIX+slot+'_'+i;
function parse(s){if(!s)return null;try{const m=JSON.parse(s);return valid(m.current)?m:null}catch{return null}}
function b64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return root.btoa(s)}
async function encode(obj){
 const raw=JSON.stringify(obj);
 if(root.CompressionStream){try{const bytes=await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();const zipped='gz:'+b64(new Uint8Array(bytes));if(zipped.length<raw.length)return zipped}catch{}}
 return 'js:'+raw;
}
async function decode(text){
 if(text.startsWith('js:'))return JSON.parse(text.slice(3));
 if(text.startsWith('gz:')&&root.DecompressionStream){const bytes=Uint8Array.from(root.atob(text.slice(3)),c=>c.charCodeAt(0));const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();return JSON.parse(raw)}
 throw Error('Формат сохранения не поддерживается этим клиентом Telegram');
}
class Store{
 constructor(storage,options={}){this.storage=storage;this.timeout=options.timeout||8000;this.manifest=null;this.loaded=false;this.busy=false}
 call(method,...args){return new Promise((resolve,reject)=>{let timer=setTimeout(()=>reject(Error('Telegram не ответил вовремя')),this.timeout);try{this.storage[method](...args,(err,value)=>{clearTimeout(timer);if(err)reject(Error(String(err)));else resolve(value)})}catch(e){clearTimeout(timer);reject(e)}})}
 async getManifest(){const raw=await this.call('getItem',ROOT);const parsed=parse(raw);if(raw&&!parsed)throw Error('Повреждён индекс облачного сохранения');return parsed}
 async readSlot(slot){
  if(!valid(slot))throw Error('Некорректный индекс сохранения');
  let parts=[];
  for(let i=0;i<slot.count;i+=24){const keys=Array.from({length:Math.min(24,slot.count-i)},(_,k)=>key(slot.slot,i+k));const values=await this.call('getItems',keys);for(const k of keys){if(typeof values?.[k]!=='string'||!values[k])throw Error('Часть сохранения отсутствует');parts.push(values[k])}}
  const payload=parts.join('');if(hash(payload)!==slot.hash)throw Error('Контрольная сумма сохранения не совпала');return decode(payload);
 }
 async load(){
  const m=await this.getManifest();let snapshot=null,recovered=false;
  if(m){try{snapshot=await this.readSlot(m.current)}catch(e){if(!valid(m.previous))throw e;snapshot=await this.readSlot(m.previous);recovered=true}}
  this.manifest=m;this.recoveredSlot=recovered?m.previous:null;this.loaded=true;return {snapshot,revision:m?.current.rev||null,recovered};
 }
 async save(snapshot,force=false){
  if(!this.loaded)throw Error('Сначала необходимо проверить облако');
  if(this.busy)throw Error('Сохранение уже выполняется');
  this.busy=true;
  try{
   const prev=await this.getManifest();if(!force&&(prev?.current.rev||null)!==(this.manifest?.current.rev||null)){const e=Error('Город изменён на другом устройстве. Загрузи свежую копию, чтобы не перезаписать прогресс.');e.code='CONFLICT';throw e}
   const text=await encode(snapshot),count=Math.ceil(text.length/CHUNK);if(count>MAX)throw Error('Город слишком большой для облака Telegram. Экспортируй локальную копию.');
   if(prev?.current.hash===hash(text))return {revision:prev.current.rev,unchanged:true};
   const slot=this.recoveredSlot?prev.current.slot:(prev?.current.slot==='a'?'b':'a'),rev=Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10),current={slot,count,hash:hash(text),rev,savedAt:Date.now()};
   for(let i=0;i<count;i+=4){await Promise.all(Array.from({length:Math.min(4,count-i)},(_,j)=>{const index=i+j;return this.call('setItem',key(slot,index),text.slice(index*CHUNK,(index+1)*CHUNK)).then(ok=>{if(ok!==true)throw Error('Telegram отклонил сохранение')})}))}
   const check=await this.getManifest();if((check?.current.rev||null)!==(prev?.current.rev||null)){const e=Error('Изменения внесены с другого устройства');e.code='CONFLICT';throw e}
   // Verify the inactive slot before publishing; the older active slot is untouched.
   const verified=await this.readSlot(current);if(!verified||typeof verified!=='object')throw Error('Проверка резервной копии не пройдена');
   const next={current,previous:this.recoveredSlot||prev?.current||null};if(await this.call('setItem',ROOT,JSON.stringify(next))!==true)throw Error('Telegram не подтвердил запись индекса');
   const final=await this.getManifest();if(final?.current.rev!==rev)throw Error('Не удалось подтвердить сохранение');
   this.manifest=next;this.recoveredSlot=null;return {revision:rev,unchanged:false};
  }finally{this.busy=false}
 }
}
root.MurinoTelegramStore=Store;
})(typeof window!=='undefined'?window:globalThis);
