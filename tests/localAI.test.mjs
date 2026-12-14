import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLocalWord,generateLocalWord} from '../src/localAI.ts';
import {generateCustomWordPack} from '../src/geminiService.ts';

test('local model parser handles three-line and JSON outputs',()=>{
 const expected={word:'Telescope',description:'Tool for viewing stars',imposterHint:'Used at night'};
 assert.deepEqual(parseLocalWord('WORD: Telescope\nDESCRIPTION: Tool for viewing stars\nHINT: Used at night'),expected);
 assert.deepEqual(parseLocalWord(JSON.stringify(expected)),expected);
 assert.equal(parseLocalWord('I do not know'),null);
 assert.equal(parseLocalWord('WORD: Telescope\nHINT: Night'),null);
});
test('local model worker contract generates words, reports progress, and aborts safely',async()=>{
 const previous=globalThis.Worker;
 class MockWorker extends EventTarget{
  static instances=[];
  constructor(url){super();assert.equal(url,'/local-ai.worker.js');this.stopped=false;MockWorker.instances.push(this);}
  postMessage(data){
   assert.equal(data.type,'generate');
   if(data.topic==='cancel')return;
   queueMicrotask(()=>{
    this.dispatchEvent(new MessageEvent('message',{data:{id:data.id,type:'progress',file:'model_quantized.onnx',percent:42}}));
    this.dispatchEvent(new MessageEvent('message',{data:{id:data.id,type:'result',text:'WORD: Telescope\nDESCRIPTION: Tool for viewing stars\nHINT: Used at night'}}));
   });
  }
  terminate(){this.stopped=true;}
 }
 globalThis.Worker=MockWorker;
 try{
  const progress=[];
  const data=await generateCustomWordPack('astronomy equipment',{preferLocal:true,onProgress:(stage,percent)=>progress.push([stage,percent])});
  assert.equal(data.word,'Telescope');
  assert.equal(progress[0][1],42);
  const controller=new AbortController();
  const pending=generateLocalWord('cancel',[],{signal:controller.signal});
  controller.abort();
  await assert.rejects(pending,{name:'AbortError'});
  assert.equal(MockWorker.instances[0].stopped,true);
 }finally{if(previous===undefined)delete globalThis.Worker;else globalThis.Worker=previous;}
});
test('unsupported local AI falls back to curated body words without a key',async()=>{
 const original=globalThis.Worker;
 delete globalThis.Worker;
 try{const data=await generateCustomWordPack('body',{preferLocal:true});assert.ok(data.word&&data.imposterHint);}
 finally{if(original!==undefined)globalThis.Worker=original;}
});
