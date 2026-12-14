import test from 'node:test';
import assert from 'node:assert/strict';
import handler,{validWord,lookupWord} from '../api/generate-word.js';
test('AI validator rejects direct answer, repeated words, and long hints',()=>{
 const data={word:'Telescope',description:'Tool for viewing distant objects',imposterHint:'Used to look far away'};
 assert.equal(validWord(data,'astronomy equipment'),true);
 assert.equal(validWord({...data,imposterHint:'A telescope'},'astronomy equipment'),false);
 assert.equal(validWord(data,'astronomy equipment',['Telescope']),false);
 assert.equal(validWord({...data,word:'Astronomy Equipment'},'astronomy equipment'),false);
});
test('server uses public lookup without key and accepts mocked Groq response',async()=>{
 const oldKey=process.env.GROQ_API_KEY;const oldFetch=globalThis.fetch;
 const response=()=>({code:0,body:null,setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;return this;}});
 try{
 delete process.env.GROQ_API_KEY;
 globalThis.fetch=async(url)=>{
 const u=new URL(url);
 return new Response(JSON.stringify(u.hostname==='api.datamuse.com'?[{word:'telescope',tags:['n','f:8']},{word:'planet',tags:['n','f:12']}]:{query:{search:[]}}),{status:200});
 };
 let res=response();await handler({method:'POST',body:{topic:'astronomy'}},res);assert.equal(res.code,200);assert.ok(['Telescope','Planet'].includes(res.body.word));
 process.env.GROQ_API_KEY='mock-test-key';
 globalThis.fetch=async(url,options)=>{assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');const body=JSON.parse(options.body);assert.equal(body.model,'openai/gpt-oss-20b');assert.equal(body.response_format.json_schema.strict,true);return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({word:'Telescope',description:'Tool for viewing distant objects',imposterHint:'Used to look far away'})}}]}),{status:200});};
 res=response();await handler({method:'POST',body:{topic:'astronomy'}},res);assert.equal(res.code,200);assert.equal(res.body.word,'Telescope');
 }finally{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldKey;}
});

test('lookup supports unlisted topics, prefers unused words and skips topic echo',async()=>{
 const original=globalThis.fetch;
 try{
 globalThis.fetch=async(url)=>{
 const u=new URL(url);
 return new Response(JSON.stringify(u.hostname==='api.datamuse.com'?[{word:'woodworking',tags:['n','f:12']},{word:'hammer',tags:['n','f:9']},{word:'chisel',tags:['n','f:6']},{word:'cut',tags:['v','f:99']}]:{query:{search:[]}}),{status:200});
 };
 const first=await lookupWord('woodworking');
 assert.ok(['Hammer','Chisel'].includes(first.word));
 const next=await lookupWord('woodworking',[first.word]);
 assert.notEqual(next.word,first.word);
 }finally{globalThis.fetch=original;}
});
test('Wikipedia lookup works when Datamuse is unavailable',async()=>{
 const original=globalThis.fetch;
 try{
 globalThis.fetch=async(url)=>new URL(url).hostname==='api.datamuse.com'?new Response('{}',{status:503}):new Response(JSON.stringify({query:{search:[{title:'Greek mythology'},{title:'Zeus'},{title:'Athena'},{title:'List of Greek mythological figures'}]}}),{status:200});
 const result=await lookupWord('Greek mythology',['Zeus']);
 assert.equal(result.word,'Athena');
 }finally{globalThis.fetch=original;}
});
test('both public providers failing returns no match rather than an invented word',async()=>{
 const original=globalThis.fetch;
 try{globalThis.fetch=async()=>new Response('{}',{status:503});assert.equal(await lookupWord('not-a-real-category-xzq'),null);}
 finally{globalThis.fetch=original;}
});
