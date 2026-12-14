import test from 'node:test';
import assert from 'node:assert/strict';
import handler,{validWord} from '../api/generate-word.js';
test('AI validator rejects direct answer, repeated words, and long hints',()=>{
 const data={word:'Telescope',description:'Tool for viewing distant objects',imposterHint:'Used to look far away'};
 assert.equal(validWord(data,'astronomy equipment'),true);
 assert.equal(validWord({...data,imposterHint:'A telescope'},'astronomy equipment'),false);
 assert.equal(validWord(data,'astronomy equipment',['Telescope']),false);
 assert.equal(validWord({...data,word:'Astronomy Equipment'},'astronomy equipment'),false);
});
test('server rejects missing key and accepts a mocked Groq response without real API calls',async()=>{
 const oldKey=process.env.GROQ_API_KEY;const oldFetch=globalThis.fetch;
 const response=()=>({code:0,body:null,setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;return this;}});
 try{
 delete process.env.GROQ_API_KEY;
 let res=response();await handler({method:'POST',body:{topic:'astronomy'}},res);assert.equal(res.code,503);
 process.env.GROQ_API_KEY='mock-test-key';
 globalThis.fetch=async(url,options)=>{assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');const body=JSON.parse(options.body);assert.equal(body.model,'openai/gpt-oss-20b');assert.equal(body.response_format.json_schema.strict,true);return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({word:'Telescope',description:'Tool for viewing distant objects',imposterHint:'Used to look far away'})}}]}),{status:200});};
 res=response();await handler({method:'POST',body:{topic:'astronomy'}},res);assert.equal(res.code,200);assert.equal(res.body.word,'Telescope');
 }finally{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldKey;}
});
