import { useState } from 'react';
import { BackButton, Button, Screen } from './ui';

export interface GameConfig {
  playerCount: number;
  imposterCount: number;
  discussionTime: number;
  taskCount: number;
  showHint?: boolean;
  showDescription?: boolean;
}

interface GameConfigProps {
  initialConfig?: GameConfig | null;
  mode?: 'local' | 'online' | 'ai';
  onContinue: (config: GameConfig) => void;
  onBack: (config:GameConfig) => void;
}

function maxImposters(n: number) { return Math.min(12, Math.floor((n-1)/2)); }
function Counter({ label, detail, value, min, max, onChange }: {label:string;detail:string;value:number;min:number;max:number;onChange:(n:number)=>void}) {
  return <div className="setup-row"><div><h2>{label}</h2><p>{detail}</p></div><div className="counter-v2"><button type="button" aria-label={'Decrease '+label} disabled={value<=min} onClick={()=>onChange(value-1)}>−</button><output>{value}</output><button type="button" aria-label={'Increase '+label} disabled={value>=max} onClick={()=>onChange(value+1)}>+</button></div></div>;
}

export default function GameConfigComponent({ initialConfig, mode='local', onContinue, onBack }: GameConfigProps) {
  const [config,setConfig] = useState<GameConfig>(()=>initialConfig ?? {playerCount:mode==='online'?5:6,imposterCount:1,discussionTime:mode==='online'?90:120,taskCount:5,showHint:mode!=='ai',showDescription:true});
  const update = (patch:Partial<GameConfig>) => setConfig(c=>({...c,...patch}));
  return (
    <Screen width="narrow">
      <div className="flow-v2">
        <BackButton onClick={()=>onBack(config)} />
        <header className="flow-heading"><h1>Set up your game</h1><p>Choose how many friends are playing and how difficult the round should be.</p></header>
        <div className="setup-panel">
          <Counter label="Players" detail="4–25 people" value={config.playerCount} min={4} max={25} onChange={n=>update({playerCount:n,imposterCount:Math.min(config.imposterCount,maxImposters(n))})}/>
          <Counter label="Imposters" detail={'Recommended: '+Math.max(1,Math.floor(config.playerCount/5))} value={config.imposterCount} min={1} max={maxImposters(config.playerCount)} onChange={n=>update({imposterCount:n})}/>
          <div className="setup-block"><h2>Discussion time</h2><div className="choice-grid">{[60,90,120,180,240,300,0].map(n=><button type="button" key={n} aria-pressed={config.discussionTime===n} className={config.discussionTime===n?'choice-active':''} onClick={()=>update({discussionTime:n})}>{n===0?'No limit':n===90?'90 sec':n/60+' min'}</button>)}</div></div>
          <div className="setup-row"><div><h2>Imposter hint</h2><p>Give the imposter a short, broad clue.</p></div><button type="button" className="switch-v2" role="switch" aria-label="Imposter hint" aria-checked={config.showHint!==false} onClick={()=>update({showHint:config.showHint===false})}><span/></button></div>
          <div className="setup-row"><div><h2>Word explanation</h2><p>Show crewmates a simple meaning.</p></div><button type="button" className="switch-v2" role="switch" aria-label="Word explanation" aria-checked={config.showDescription!==false} onClick={()=>update({showDescription:config.showDescription===false})}><span/></button></div>
        </div>
        <div className="flow-actions"><p>{config.playerCount} players · {config.imposterCount} imposter{config.imposterCount===1?'':'s'}</p><Button onClick={()=>onContinue(config)} iconRight="arrow-right">Add players</Button></div>
      </div>
    </Screen>
  );
}
