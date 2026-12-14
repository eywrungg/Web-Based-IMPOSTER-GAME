import { useEffect, useState, useRef } from 'react';
import type { Player } from './types';
import { Button, Screen } from './ui';
import { remainingSeconds } from './gameRules';

interface GameTimerProps { players:Player[]; discussionTime:number; onTimerEnd:()=>void; onExit:()=>void; }
const prompts=['Give a one-word clue about the secret.','Describe where you might see it.','Say what it reminds you of.','Describe its use without naming it.','Give a clue about its appearance.','Ask a player why they chose their clue.'];
function formatTime(s:number){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
export default function GameTimer({players,discussionTime,onTimerEnd,onExit}:GameTimerProps){
  const [timeLeft,setTimeLeft]=useState(discussionTime);
  const [running,setRunning]=useState(true);
  const deadline=useRef(Date.now()+discussionTime*1000);
  const [prompt,setPrompt]=useState(0);
  const [turn,setTurn]=useState(0);
  const alive=players.filter(p=>p.isAlive);
  const [first]=useState(()=>Math.floor(Math.random()*Math.max(1,alive.length)));
  const speaker=alive[(first+turn)%Math.max(1,alive.length)];
  useEffect(()=>{if(!running||discussionTime===0)return;const tick=()=>setTimeLeft(remainingSeconds(deadline.current));const t=window.setInterval(tick,250);document.addEventListener('visibilitychange',tick);return()=>{window.clearInterval(t);document.removeEventListener('visibilitychange',tick);};},[running,discussionTime]);
  const toggleTimer=()=>{if(running){setTimeLeft(remainingSeconds(deadline.current));setRunning(false);}else{deadline.current=Date.now()+timeLeft*1000;setRunning(true);}};
  useEffect(()=>{if(discussionTime>0&&timeLeft===0)onTimerEnd();},[discussionTime,timeLeft,onTimerEnd]);
  return <Screen width="regular"><div className="flow-v2">
  <div className="flex justify-between items-center"><button className="text-link" type="button" onClick={onExit}>Exit round</button><span className="text-sm text-slate-400">{alive.length} players left</span></div>
  <header className="flow-heading"><h1>Find the imposter</h1><p>Give clues one at a time, then discuss who sounds suspicious.</p></header>
  <div className="discussion-grid-v2">
   <section className="timer-v2"><span>Time remaining</span><strong className={discussionTime>0&&timeLeft<=10?'timer-danger':''}>{discussionTime===0?'No limit':formatTime(timeLeft)}</strong>
    {discussionTime>0&&<><div className="timer-track"><div style={{width:(timeLeft/discussionTime*100)+'%'}}/></div><Button tone="secondary" onClick={toggleTimer}>{running?'Pause timer':'Resume timer'}</Button></>}
   <Button onClick={onTimerEnd}>Start voting</Button></section>
   <section className="setup-panel discussion-side"><div className="setup-block"><h2>Clue turn</h2><p>Clue {turn+1} · {alive.length} players</p><div className="speaker-v2">{speaker?.name??'Player'}</div><Button tone="secondary" onClick={()=>setTurn(t=>t+1)}>Next player</Button></div><div className="setup-block"><h2>Need an idea?</h2><p className="prompt-v2">{prompts[prompt]}</p><button type="button" className="text-link" onClick={()=>setPrompt(n=>(n+1)%prompts.length)}>New clue idea</button></div></section>
  </div>
  <section className="setup-panel"><div className="setup-block"><h2>Players in the round</h2><div className="alive-list">{alive.map(p=><span key={p.id}>{p.name}</span>)}</div></div></section>
  </div></Screen>;
}
