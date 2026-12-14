import test from 'node:test';
import assert from 'node:assert/strict';
import { assignRoles, countVotes, findEliminatedPlayer, applyElimination, getWinner, remainingSeconds, isUpSwipe, addRoundScore, validateManualWord } from '../src/gameRules.ts';
import { generateWordFromPack, generateCustomWordPack, getRoundHistory, clearRoundHistory } from '../src/geminiService.ts';

const names=n=>Array.from({length:n},(_,i)=>'Player '+(i+1));
const group=()=>assignRoles(names(6),2,()=>0.5);
test('every supported setup has exactly the chosen number of roles',()=>{
 for(let n=4;n<=25;n++)for(let k=1;k<=Math.floor((n-1)/2);k++){
  const players=assignRoles(names(n),k);
  assert.equal(players.length,n);
  assert.equal(players.filter(p=>p.role==='imposter').length,k);
  assert.equal(new Set(players.map(p=>p.id)).size,n);
  assert.ok(players.every(p=>p.isAlive));
  assert.equal(getWinner(players),null);
 }
});
test('invalid role counts are rejected',()=>{
 assert.throws(()=>assignRoles(names(3),1));
 assert.throws(()=>assignRoles(names(6),0));
 assert.throws(()=>assignRoles(names(6),3));
});
test('majority vote eliminates the selected player without mutation',()=>{
 const p=group();const target=p[0];const votes=Object.fromEntries(p.slice(1).map(v=>[v.id,target.id]));
 assert.equal(findEliminatedPlayer(p,votes)?.id,target.id);
 const updated=applyElimination(p,target);
 assert.equal(updated[0].isAlive,false);assert.equal(p[0].isAlive,true);
});
test('ties, skip majority, all skips and empty votes do not eliminate',()=>{
 const p=group(),id=p.map(v=>v.id);
 assert.equal(findEliminatedPlayer(p,{[id[0]]:id[2],[id[1]]:id[3]}),null);
 assert.equal(findEliminatedPlayer(p,{[id[0]]:id[2],[id[1]]:'skip'}),null);
 assert.equal(findEliminatedPlayer(p,Object.fromEntries(id.map(v=>[v,'skip']))),null);
 assert.equal(findEliminatedPlayer(p,{}),null);
 assert.equal(countVotes({a:'skip',b:'skip',c:'player-1'}).skipCount,2);
});
test('self votes, eliminated voters, invalid targets are ignored',()=>{
 let p=group();p=applyElimination(p,p[5]);const id=p.map(v=>v.id);
 assert.equal(findEliminatedPlayer(p,{[id[0]]:id[0],[id[5]]:id[1],[id[2]]:id[5],unknown:id[3],[id[3]]:'unknown'}),null);
});
test('crew wins only when all imposters are out',()=>{
 const p=group();let updated=p;
 for(const target of p.filter(p=>p.role==='imposter'))updated=applyElimination(updated,target);
 assert.equal(getWinner(updated),'crewmate');
});
test('imposters win at parity, including multiple imposters',()=>{
 const p=group();let updated=p;
 for(const target of p.filter(p=>p.role==='crewmate').slice(0,2))updated=applyElimination(updated,target);
 assert.equal(getWinner(updated),'imposter');assert.equal(getWinner([]),null);
});
test('score awards one point to the winning team and skips unfinished games',()=>{
 const p=group(),s=addRoundScore({},p,'crewmate');
 assert.equal(Object.values(s).reduce((a,b)=>a+b,0),4);
 const s2=addRoundScore(s,p,'imposter');
 assert.ok(p.every(v=>s2[v.name]===1));
 assert.equal(addRoundScore(s2,p,null),s2);
 const unusual=assignRoles(['__proto__','constructor','A','B'],1,()=>0.5);
 const u=addRoundScore({},unusual,'crewmate');
 assert.equal(typeof u.__proto__,'number');assert.equal(typeof u.constructor,'number');
});
test('timer calculates real elapsed seconds and cannot go negative',()=>{
 assert.equal(remainingSeconds(120000,0),120);
 assert.equal(remainingSeconds(120000,119001),1);
 assert.equal(remainingSeconds(120000,130000),0);
});
test('up swipe accepts vertical motion but rejects tap, sideways and downward motion',()=>{
 assert.equal(isUpSwipe(4,-60),true);
 assert.equal(isUpSwipe(0,-44),false);
 assert.equal(isUpSwipe(90,-60),false);
 assert.equal(isUpSwipe(0,60),false);
});
test('manual word validates length, missing hints and answer leakage',()=>{
 assert.ok(validateManualWord('','hint',true));
 assert.ok(validateManualWord('Pizza','',true));
 assert.ok(validateManualWord('Ice Cream','I like ice-cream',true));
 assert.equal(validateManualWord('Pizza','Often shared',true),'');
 assert.equal(validateManualWord('Pizza','',false),'');
});
test('every built-in category returns a playable word without an API key',async()=>{
 for(const id of ['animals','food','movies','sports','technology','countries','everyday','filipino']){
  const data=await generateWordFromPack({id,name:id,description:id,icon:'spark'});
  assert.ok(data.word.trim());assert.ok(data.imposterHint.trim());assert.ok(data.description.trim());
 }
});
test('known custom categories work offline; unknown topics fail honestly',async()=>{
 const data=await generateCustomWordPack('OPM');
 assert.ok(['Eraserheads','Kathang Isip','Harana','Buwan'].includes(data.word));
 await assert.rejects(()=>generateCustomWordPack('unrecognized-fictional-topic'));
});
test('word history avoids early repeats and tolerates unavailable storage',async()=>{
 const memory=new Map();
 globalThis.window={localStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}};
 try {
  const pack={id:'everyday',name:'Everyday things',description:'Objects',icon:'layers'};
  const results=[];
  for(let i=0;i<8;i++)results.push((await generateWordFromPack(pack)).word);
  assert.equal(new Set(results).size,8);assert.equal(getRoundHistory().length,8);
  clearRoundHistory();assert.equal(getRoundHistory().length,0);
  globalThis.window={get localStorage(){throw new Error('denied')}};
  assert.ok((await generateWordFromPack(pack)).word);assert.deepEqual(getRoundHistory(),[]);
 } finally { delete globalThis.window; }
});
