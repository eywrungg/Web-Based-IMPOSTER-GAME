import type { Player } from './types';

export type Winner = 'crewmate' | 'imposter' | null;

export function assignRoles(names: string[], count: number, random = Math.random): Player[] {
  if (names.length < 4 || count < 1 || count > Math.floor((names.length-1)/2)) throw new Error('Invalid player count');
  const slots = names.map((_,i)=>i);
  for(let i=slots.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]];}
  return names.map((name,i)=>({id:'player-'+i,name,role:slots[i]<count?'imposter':'crewmate',isAlive:true,hasVoted:false,tasksCompleted:0,totalTasks:5}));
}

export function countVotes(votes: Record<string,string>) {
  const counts: Record<string,number> = {};
  let skipCount=0;
  for(const vote of Object.values(votes)){if(vote==='skip')skipCount++;else counts[vote]=(counts[vote]??0)+1;}
  return {counts,skipCount};
}

export function findEliminatedPlayer(players: Player[], votes: Record<string,string>): Player|null {
  const alive=players.filter(p=>p.isAlive);
  const ids=new Set(alive.map(p=>p.id));
  const valid=Object.fromEntries(Object.entries(votes).filter(([voter,target])=>ids.has(voter)&&voter!==target&&(target==='skip'||ids.has(target))));
  const {counts,skipCount}=countVotes(valid);
  const sorted=alive.map(p=>({p,n:counts[p.id]??0})).sort((a,b)=>b.n-a.n);
  const top=sorted[0];
  if(!top||top.n===0||top.n<=skipCount||top.n===(sorted[1]?.n??0))return null;
  return top.p;
}

export function applyElimination(players: Player[], target: Player|null): Player[] {
  return players.map(p=>p.id===target?.id?{...p,isAlive:false}:p);
}

export function getWinner(players: Player[]): Winner {
  if(!players.length)return null;
  const alive=players.filter(p=>p.isAlive);
  const imposters=alive.filter(p=>p.role==='imposter').length;
  if(imposters===0)return 'crewmate';
  return imposters>=alive.length-imposters?'imposter':null;
}

export function remainingSeconds(deadline: number, now=Date.now()) {
  return Math.max(0,Math.ceil((deadline-now)/1000));
}

export function isUpSwipe(dx:number,dy:number) {
  return dy<=-45 && Math.abs(dx)<Math.abs(dy);
}

export function addRoundScore(scores:Record<string,number>,players:Player[],winner:Winner) {
  if(!winner)return scores;
  const next: Record<string,number> = Object.assign(Object.create(null), scores);
  for(const p of players)next[p.name]=(next[p.name]??0)+(p.role===winner?1:0);
  return next;
}

export function validateManualWord(word:string,hint:string,requiresHint:boolean) {
  const w=word.trim(),h=hint.trim();
  if(!w||w.length>40)return 'Enter a secret word of 1–40 characters.';
  if(requiresHint&&!h)return 'Add a hint for the imposter.';
  if(h.length>70)return 'Keep the hint under 70 characters.';
  const normalize=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  if(h&&normalize(w)&&normalize(h).includes(normalize(w)))return 'The hint must not contain the secret word.';
  return '';
}
