'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function section(a,b){const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return src.slice(i,j)}
const fixture=new Function(`
 let game={proposals:[{id:'one',proposalType:'residential',phase:'location',houseCount:4}]},activeDealId='one',hover=null,mode='inspect',N=24,TW=80,TH=40,pixelRatio=1,zoom=1,shiftX=0,shiftY=0;
 let mousePressed=false,mouseClick=false,drag=false,mouseStartX=0,mouseStartY=0,lastX=0,lastY=0,alleyRotation=0,moveSource=null;
 const handlers={},c={width:400,height:800,dataset:{},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:400,height:800}},addEventListener(k,f){handlers[k]=f}};
 const side={classList:{contains:()=>false}},closePanel=()=>{},pick=(x,y)=>x<0||y<0?null:{x:Math.floor(x/10),y:Math.floor(y/10)},residentialSiteIssue=(x,y)=>x<2||y<2?'bounds':x===8?'occupied':null;
 const choices=[],actions=[];
 const chooseDealSite=(x,y)=>{choices.push({x,y});return true},act=(...a)=>actions.push(a),updateMapControls=()=>{};
 ${section('const touchPointers=new Map();','document.getElementById(\'mapZoomIn\')')}
 return {get hover(){return hover},get shift(){return [shiftX,shiftY]},get zoom(){return zoom},choices,actions,confirmResidentialPreview,disableDeal(){activeDealId=null},dispatch(type,x,y,id=1){handlers[type]({clientX:x,clientY:y,pointerId:id,pointerType:'touch',preventDefault(){}})}};
`);
const q=fixture();
q.dispatch('pointerdown',60,50);assert.deepEqual(q.hover,{x:6,y:5});
q.dispatch('pointermove',80,70);assert.deepEqual(q.hover,{x:8,y:7});assert.deepEqual(q.shift,[0,0]);
q.dispatch('pointerup',80,70);assert.deepEqual(q.hover,{x:8,y:7});assert.equal(q.choices.length,0);assert.equal(q.confirmResidentialPreview(),false,'occupied preview cannot confirm');
q.dispatch('pointerdown',90,70);q.dispatch('pointermove',110,90);q.dispatch('pointerup',110,90);assert.deepEqual(q.hover,{x:11,y:9});assert.equal(q.choices.length,0);assert.equal(q.confirmResidentialPreview(),true);assert.deepEqual(q.choices,[{x:11,y:9}]);
q.dispatch('pointerdown',90,90);q.dispatch('pointerdown',120,90,2);q.dispatch('pointermove',160,120,2);q.dispatch('pointerup',160,120,2);q.dispatch('pointerup',90,90);assert.notEqual(q.zoom,1);assert.equal(q.choices.length,1,'pinch cannot place a complex');
const ordinary=fixture();ordinary.disableDeal();ordinary.dispatch('pointerdown',50,50);ordinary.dispatch('pointermove',90,80);ordinary.dispatch('pointerup',90,80);assert.notDeepEqual(ordinary.shift,[0,0]);assert.equal(ordinary.choices.length,0,'regular drag remains pan');
const click=fixture();click.disableDeal();click.dispatch('pointerdown',50,50);click.dispatch('pointerup',50,50);assert.equal(click.choices.length,1,'regular taps execute selection');
console.log('PASS touch sweep previews 5×5, invalid prevents confirmation, explicit choice, pinch and ordinary pan');
