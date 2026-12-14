export type LocalWord = {word:string;description:string;imposterHint:string};
export type LocalProgress = (message:string,percent?:number)=>void;
export type LocalOptions = {preferLocal?:boolean;signal?:AbortSignal;onProgress?:LocalProgress};

export function parseLocalWord(text:string): LocalWord|null {
  // Some small models return JSON despite the line-oriented prompt.
  const json=text.match(/\{[\s\S]*?\}/);
  if(json){try{
    const value=JSON.parse(json[0]);
    if(['word','description','imposterHint'].every(k=>typeof value[k]==='string'&&value[k].trim()))return {word:value.word.trim(),description:value.description.trim(),imposterHint:value.imposterHint.trim()};
  }catch{/* Try the line format. */}}
  const get=(name:string)=>text.match(new RegExp('^\\s*(?:[-*]\\s*)?'+name+'\\s*:\\s*([^\\r\\n]+)','im'))?.[1].trim().replace(/^["*]+|["*]+$/g,'').trim();
  const word=get('WORD'),description=get('DESCRIPTION'),imposterHint=get('(?:IMPOSTER\\s+)?HINT');
  return word&&description&&imposterHint?{word,description,imposterHint}:null;
}
let worker:Worker|undefined;
let sequence=0;
export async function generateLocalWord(topic:string,recent:string[],options:LocalOptions={}):Promise<LocalWord>{
  if(typeof Worker==='undefined')throw new Error('LOCAL_AI_UNSUPPORTED');
  options.signal?.throwIfAborted();
  if(!worker)worker=new Worker('/local-ai.worker.js',{type:'module'});
  const instance=worker;
  const id=++sequence;
  return new Promise((resolve,reject)=>{
    const stop=(error:unknown)=>{
      cleanup();
      instance.terminate();
      if(worker===instance)worker=undefined;
      reject(error);
    };
    const abort=()=>stop(new DOMException('Generation canceled','AbortError'));
    const timer=setTimeout(()=>stop(new Error('LOCAL_AI_TIMEOUT')),180000);
    const cleanup=()=>{
      clearTimeout(timer);
      options.signal?.removeEventListener('abort',abort);
      instance.removeEventListener('message',receive);
      instance.removeEventListener('error',failed);
    };
    const failed=()=>stop(new Error('LOCAL_AI_UNAVAILABLE'));
    const receive=(event:MessageEvent)=>{
      const data=event.data;
      if(data?.id!==id)return;
      if(data.type==='stage')options.onProgress?.(String(data.stage));
      if(data.type==='progress'&&String(data.file).includes('.onnx'))options.onProgress?.('Downloading the local AI model',Number(data.percent));
      if(data.type==='failure'){stop(new Error('LOCAL_AI_UNAVAILABLE'));return;}
      if(data.type==='result'){
        const parsed=typeof data.text==='string'?parseLocalWord(data.text):null;
        cleanup();
        if(parsed)resolve(parsed);else reject(new Error('LOCAL_AI_INVALID_OUTPUT'));
      }
    };
    instance.addEventListener('message',receive);
    instance.addEventListener('error',failed);
    options.signal?.addEventListener('abort',abort,{once:true});
    if(options.signal?.aborted){abort();return;}
    try{instance.postMessage({type:'generate',id,topic,recent:recent.slice(0,8)});}catch(error){stop(error);}
  });
}
