const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const src=fs.readFileSync(path.join(root,'index.html'),'utf8');
const old=execFileSync('git',['show','bff11b9:index.html'],{cwd:root,encoding:'utf8'});
const start='function rand(x,y)';
const city=new Function('let N=24;'+old.slice(old.indexOf(start),old.indexOf('function isValidGameSave('))+'return newGame()')();
assert.equal(city.economyVersion,4);
Object.assign(city,{money:12345678,day:19,storyStage:5,paused:true,taxRates:{res:110},loans:[{principal:100000,balance:99000,termDays:180,day:1,rate:19}]});
const read=new Function('localStorage','tgUser',`
 let hadCityAtBoot=false,tgLocalHadSave=false,localSaveWasInvalid=false,N=24;
 const KEY='primary', BACKUP_KEY='backup';
 ${src.slice(src.indexOf(start),src.indexOf('game=graphicsSafePreview?newGame():loadLocalGame();'))}
 return loadLocalGame();
`);
for(const key of ['primary','backup','murino_pixel_v45']){
 const data={primary:'{',[key]:JSON.stringify(city)};
 const loaded=read({getItem:k=>data[k]??null},null);
 for(const k of ['money','day','storyStage','paused','taxRates','loans','tiles'])assert.deepEqual(loaded[k],city[k]);
}
console.log('PASS 7.1.1 local save, backup and legacy key');
