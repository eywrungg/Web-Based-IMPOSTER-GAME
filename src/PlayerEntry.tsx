import { useState } from 'react';
import type { GameConfig } from './GameConfig';
import { BackButton, Button, Screen } from './ui';

interface PlayerEntryProps { config: GameConfig; initialNames?: string[]; onContinue: (names:string[])=>void; onBack:(names:string[])=>void; }

export default function PlayerEntry({config,initialNames,onContinue,onBack}:PlayerEntryProps){
  const [names,setNames]=useState(()=>Array.from({length:config.playerCount},(_,i)=>initialNames?.[i]??'Player '+(i+1)));
  const [error,setError]=useState('');
  const update=(i:number,value:string)=>{setNames(n=>n.map((s,j)=>i===j?value:s));setError('');};
  const next=()=>{const clean=names.map(n=>n.trim());if(clean.some(n=>!n)){setError('Enter a name for every player.');return;}if(new Set(clean.map(n=>n.toLowerCase())).size!==clean.length){setError('Each player needs a different name.');return;}onContinue(clean);};
  const shuffle=()=>{setNames(n=>{const a=[...n];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;});setError('');};
  return <Screen width="narrow"><div className="flow-v2">
    <BackButton onClick={()=>onBack(names)}/><header className="flow-heading"><h1>Who's playing?</h1><p>Add your friends' names. You'll pass the phone in this order.</p></header>
    <div className="roster-tools"><span>{names.filter(n=>n.trim()).length} of {config.playerCount} ready</span><button className="text-link" type="button" onClick={shuffle}>Shuffle</button><button className="text-link" type="button" onClick={()=>{setNames(Array.from({length:config.playerCount},(_,i)=>'Player '+(i+1)));setError('');}}>Reset</button></div>
    <div className="roster-v2">{names.map((name,i)=><label className="roster-item" key={i}><span>{i+1}</span><input aria-label={'Player '+(i+1)} maxLength={24} value={name} onFocus={e=>e.target.select()} onChange={e=>update(i,e.target.value)} placeholder={'Player '+(i+1)}/></label>)}</div>
    {error&&<p role="alert" className="form-error">{error}</p>}
    <div className="flow-actions"><p>Names stay on this device.</p><Button onClick={next} iconRight="arrow-right">Choose a category</Button></div>
  </div></Screen>;
}
