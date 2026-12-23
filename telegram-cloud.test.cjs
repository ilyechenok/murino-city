const assert=require('node:assert/strict');
require('./telegram-cloud.js');
function storage(){
 const data=new Map(),api={data,fail:null,
 getItem(k,cb){queueMicrotask(()=>cb(null,data.get(k)||''))},
 getItems(keys,cb){queueMicrotask(()=>cb(null,Object.fromEntries(keys.map(k=>[k,data.get(k)||'']))))},
 setItem(k,v,cb){queueMicrotask(()=>{if(api.fail?.(k)){cb('simulated outage',false);return}assert(k.length<=128);assert(v.length<=4096);data.set(k,v);cb(null,true)})}};
 return api
}
(async()=>{
 const backend=storage(),another=storage(),a=new MurinoTelegramStore(backend),b=new MurinoTelegramStore(backend),other=new MurinoTelegramStore(another);
 const city={money:15_000_000,pop:420,tiles:Array.from({length:4096},(_,i)=>({type:i%3?'res':'road',level:i%6+1,age:i,brandName:'ЖК № '+i}))};
 assert.equal((await a.load()).snapshot,null);
 const one=await a.save(city);assert(one.revision);
 assert.deepEqual((await b.load()).snapshot,city);
 assert.equal((await other.load()).snapshot,null);
 const updated={...city,money:42};
 await b.save(updated);
 await assert.rejects(a.save({...city,money:12}),e=>e.code==='CONFLICT');
 const c=new MurinoTelegramStore(backend);assert.deepEqual((await c.load()).snapshot,updated);
 backend.fail=k=>k.includes('_a_');await assert.rejects(c.save({...city,money:99}));
 backend.fail=null;const d=new MurinoTelegramStore(backend);assert.deepEqual((await d.load()).snapshot,updated);
 // successful save has a backup slot; corrupt current payload to confirm fallback.
 await d.save({...city,money:101});const meta=JSON.parse(backend.data.get('murino_city_v7_manifest'));backend.data.set('murino_city_v7_'+meta.current.slot+'_0','damaged');
 const e=new MurinoTelegramStore(backend);const restored=await e.load();assert(restored.recovered);assert.deepEqual(restored.snapshot,updated);
 console.log('PASS Telegram CloudStorage: multi-device, isolation, compression/chunks, conflict, failed write, previous-generation recovery');
})().catch(err=>{console.error(err);process.exitCode=1});
