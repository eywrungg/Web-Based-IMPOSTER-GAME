import { useState } from 'react';
import type { WordPack } from './types';
import { BackButton, Button, Screen } from './ui';
import { Icon } from './icons';
import { validateManualWord } from './gameRules';

interface WordPackSelectionProps { onSelectPack:(pack:WordPack)=>void; onBack:()=>void; onManual:(word:string,hint:string)=>void; requiresHint:boolean; }
const packs: WordPack[] = [
{id:'animals',name:'Animals',description:'Pets, wild animals and sea life',icon:'animals'},
{id:'food',name:'Food & drinks',description:'Everyday meals and snacks',icon:'food'},
{id:'movies',name:'Movies & TV',description:'Popular films and characters',icon:'movies'},
{id:'sports',name:'Sports',description:'Games, equipment and activities',icon:'sports'},
{id:'technology',name:'Technology',description:'Apps and everyday gadgets',icon:'technology'},
{id:'countries',name:'Countries',description:'Familiar countries around the world',icon:'countries'},
{id:'everyday',name:'Everyday things',description:'Common things around the house',icon:'layers'},
{id:'filipino',name:'Pinoy favorites',description:'Familiar Filipino food and culture',icon:'spark'},
];
export default function WordPackSelection({onSelectPack,onBack,onManual,requiresHint}:WordPackSelectionProps){
 const [selected,setSelected]=useState<WordPack|null>(null);
 const [custom,setCustom]=useState('');
 const [preferLocal,setPreferLocal]=useState(()=>{try{return localStorage.getItem('imposter-local-ai')==='yes';}catch{return false;}});
 const [error,setError]=useState('');
 const [manual,setManual]=useState(false);
 const [word,setWord]=useState('');
 const [hint,setHint]=useState('');
 const [manualError,setManualError]=useState('');
 const chooseCustom=()=>{const topic=custom.trim();if(!topic){setError('Enter a topic first.');return;}onSelectPack({id:'custom-'+Date.now(),name:topic,description:topic,icon:'spark',preferLocal});};
 return <Screen width="regular"><div className="flow-v2">
 <BackButton onClick={onBack}/><header className="flow-heading"><h1>Pick a category</h1><p>Choose familiar words that everyone can talk about.</p></header>
 <div className="pack-grid-v2">{packs.map(pack=><button type="button" key={pack.id} className={'pack-v2 '+(selected?.id===pack.id?'pack-selected':'')} aria-pressed={selected?.id===pack.id} onClick={()=>{setSelected(pack);setError('');}}><Icon name={pack.icon} className="h-5 w-5"/><span><strong>{pack.name}</strong><small>{pack.description}</small></span></button>)}</div>
 <button className="random-pack" type="button" onClick={()=>{setSelected(packs[Math.floor(Math.random()*packs.length)]);setError('');}}>Surprise me <Icon name="shuffle" className="h-4 w-4"/></button>
 <section className="setup-panel custom-v2"><h2>Make your own topic</h2><p>Enter any topic, not just the built-in categories.</p><div><input value={custom} maxLength={80} onChange={e=>{setCustom(e.target.value);setError('');}} aria-label="Custom topic" placeholder="Enter a topic"/><Button tone="secondary" onClick={chooseCustom}>Generate</Button></div><label className="local-ai-option"><input type="checkbox" checked={preferLocal} onChange={e=>{setPreferLocal(e.target.checked);try{localStorage.setItem('imposter-local-ai',e.target.checked?'yes':'no');}catch{/* optional preference */}}}/><span><strong>On-device AI</strong><small>Free local model, no account or API key. First use downloads about 136 MB plus runtime files; Wi-Fi recommended. Works best on newer devices. If it cannot generate, the game tries its free word sources.</small></span></label></section>
 <section className="setup-panel custom-v2"><div className="manual-heading"><h2>Use your own word</h2><button type="button" className="text-link" aria-expanded={manual} onClick={()=>setManual(v=>!v)}>{manual?'Close':'Open'}</button></div><p>Works without AI. Ask a non-player to enter the secret.</p>{manual&&<form className="manual-form" onSubmit={e=>{e.preventDefault();const problem=validateManualWord(word,hint,requiresHint);setManualError(problem);if(!problem)onManual(word.trim(),hint.trim());}}><label>Secret word<input type="password" autoComplete="off" value={word} maxLength={40} onChange={e=>setWord(e.target.value)} placeholder="Enter secret word"/></label>{requiresHint&&<label>Imposter hint<input type="password" autoComplete="off" value={hint} maxLength={70} onChange={e=>setHint(e.target.value)} placeholder="A short, broad clue"/></label>}{manualError&&<p role="alert" className="form-error">{manualError}</p>}<Button type="submit">Deal custom roles</Button></form>}</section>
 {error&&<p className="form-error" role="alert">{error}</p>}
 <div className="flow-actions"><p>{selected?selected.name+' selected':'Select a category'}</p><Button disabled={!selected} onClick={()=>{if(selected)onSelectPack(selected);}} iconRight="arrow-right">Deal roles</Button></div>
 </div></Screen>;
}
