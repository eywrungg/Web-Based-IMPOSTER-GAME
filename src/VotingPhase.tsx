import { useMemo, useState } from 'react';
import type { Player } from './types';
import { Button, IconBadge, Notice, Panel, ProgressBar, Screen } from './ui';
import { Icon } from './icons';
import { cn } from './utils';

interface VotingPhaseProps {
  players: Player[];
  onVotingComplete: (votedOutPlayer: Player | null) => void;
  onEndGame: () => void;
  onBack: () => void;
}

function countVotes(votes: Record<string, string>) {
  const counts: Record<string, number> = {};
  let skipCount = 0;

  Object.values(votes).forEach((vote) => {
    if (vote === 'skip') {
      skipCount += 1;
      return;
    }

    counts[vote] = (counts[vote] || 0) + 1;
  });

  return { counts, skipCount };
}

function findEliminatedPlayer(players: Player[], votes: Record<string, string>) {
  const { counts, skipCount } = countVotes(votes);
  let leadingPlayerId: string | null = null;
  let leadingVotes = 0;
  let tied = false;

  Object.entries(counts).forEach(([playerId, voteCount]) => {
    if (voteCount > leadingVotes) {
      leadingPlayerId = playerId;
      leadingVotes = voteCount;
      tied = false;
      return;
    }

    if (voteCount === leadingVotes && voteCount > 0) {
      tied = true;
    }
  });

  if (!leadingPlayerId || tied || skipCount >= leadingVotes) {
    return null;
  }

  return players.find((player) => player.id === leadingPlayerId) || null;
}

function VotingPhase({ players, onVotingComplete, onEndGame, onBack }: VotingPhaseProps) {
  const [votes, setVotes] = useState<Record<string, string>>({});
  const [currentVoter, setCurrentVoter] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [ready, setReady] = useState(false);
  const [selectedVote, setSelectedVote] = useState<string | null>(null);

  const alivePlayers = useMemo(() => players.filter((player) => player.isAlive), [players]);
  const currentPlayer = alivePlayers[currentVoter];
  const progress = alivePlayers.length === 0 ? 0 : currentVoter + 1;
  const { counts: voteCounts, skipCount } = countVotes(votes);
  const eliminatedPlayer = findEliminatedPlayer(players, votes);

  const recordVote = (targetPlayerId: string) => {
    if (!currentPlayer) {
      return;
    }

    const nextVotes = { ...votes, [currentPlayer.id]: targetPlayerId };
    setVotes(nextVotes);
    setReady(false);
    setSelectedVote(null);

    if (currentVoter < alivePlayers.length - 1) {
      setCurrentVoter((current) => current + 1);
      return;
    }

    setShowResults(true);
  };

  const handleBack = () => {
    if (currentVoter <= 0) {
      return;
    }

    const previousVoter = alivePlayers[currentVoter - 1];
    const nextVotes = { ...votes };
    delete nextVotes[previousVoter.id];
    setVotes(nextVotes);
    setCurrentVoter((current) => current - 1);
    setReady(false);
    setSelectedVote(null);
  };

  if (!ready && !showResults) {
    return <Screen align="center" width="narrow"><div className="flow-v2">
      <div className="flex items-center justify-between"><Button tone="ghost" onClick={onBack}>Back to discussion</Button>{currentVoter>0&&<Button tone="ghost" onClick={handleBack}>Undo last vote</Button>}</div>
      <ProgressBar label="Secret votes" current={currentVoter} total={alivePlayers.length}/>
      <Panel className="p-8 text-center"><p className="text-slate-400">Pass the phone to</p><h1 className="mt-3 break-words font-display text-5xl text-white">{currentPlayer?.name}</h1><p className="mt-4 text-slate-300">Only this player should see the vote.</p><Button className="mt-6 w-full" onClick={()=>setReady(true)}>I'm ready to vote</Button></Panel>
    </div></Screen>;
  }

  if (showResults) {
    return (
      <Screen width="regular">
        <div className="mx-auto max-w-4xl space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Voting results</div>
              <h1 className="mt-2 break-words font-display text-4xl leading-none text-white sm:text-6xl">
                The room has spoken.
              </h1>
            </div>
            <IconBadge icon="vote" />
          </div>

          <Panel className="p-4 sm:p-6">
            <div className="grid gap-3">
              {alivePlayers.map((player) => {
                const voteCount = voteCounts[player.id] || 0;
                const percentage = alivePlayers.length === 0 ? 0 : (voteCount / alivePlayers.length) * 100;
                const isLeader = eliminatedPlayer?.id === player.id;

                return (
                  <div
                    key={player.id}
                    className={cn(
                      'rounded-2xl border p-4',
                      isLeader ? 'border-red-300/30 bg-red-500/[0.10]' : 'border-white/10 bg-white/[0.04]',
                    )}
                  >
                    <div className="mb-2 flex items-center justify-between gap-4">
                      <span className="font-semibold text-white">{player.name}</span>
                      <span className={cn('font-display text-2xl', voteCount ? 'text-red-200' : 'text-slate-500')}>
                        {voteCount}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-red-400 transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {skipCount > 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <div className="mb-2 flex items-center justify-between gap-4">
                    <span className="font-semibold text-slate-300">Skipped</span>
                    <span className="font-display text-2xl text-slate-400">{skipCount}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-slate-400 transition-all duration-500"
                      style={{ width: `${(skipCount / alivePlayers.length) * 100}%` }}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </Panel>

          <Panel
            tone={eliminatedPlayer ? (eliminatedPlayer.role === 'imposter' ? 'danger' : 'soft') : 'soft'}
            className="p-5 sm:p-6"
          >
            {eliminatedPlayer ? (
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Eliminated</div>
                  <h2 className="mt-2 break-words font-display text-4xl text-white">
                    {eliminatedPlayer.name}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    They were {eliminatedPlayer.role === 'imposter' ? 'an imposter' : 'a crewmate'}.
                  </p>
                </div>
                <IconBadge icon={eliminatedPlayer.role === 'imposter' ? 'mask' : 'shield'} />
              </div>
            ) : (
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-500">No elimination</div>
                  <h2 className="mt-2 font-display text-4xl text-white">The vote did not land.</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-300">It was a tie, a full skip, or no player had a clear lead.</p>
                </div>
                <IconBadge icon="shuffle" />
              </div>
            )}
          </Panel>

          <div className="grid gap-3 sm:grid-cols-2">
            <Button onClick={() => onVotingComplete(eliminatedPlayer)} icon={eliminatedPlayer ? 'check' : 'refresh'} className="py-4">
              {eliminatedPlayer ? 'Apply result' : 'Run another debate'}
            </Button>
            <Button onClick={onEndGame} tone="danger" icon="skull" className="py-4">
              End and reveal all
            </Button>
          </div>
        </div>
      </Screen>
    );
  }

  return (
    <Screen align="center" width="regular">
      <div className="mx-auto max-w-3xl space-y-5">
        {currentVoter > 0 ? (
          <Button onClick={handleBack} tone="secondary" icon="arrow-left" className="px-4 py-2.5">
            Undo last vote
          </Button>
        ) : null}

        <ProgressBar label="Secret votes" current={progress} total={alivePlayers.length} accent="red" />

        <Panel className="overflow-hidden">
          <div className="border-b border-white/10 bg-white/[0.03] p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Current voter</div>
                <h1 className="mt-2 break-words font-display text-4xl leading-none text-white sm:text-6xl">
                  {currentPlayer?.name}
                </h1>
              </div>
              <IconBadge icon="vote" />
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <h2 className="font-display text-3xl text-white">Who is bluffing?</h2>
            <div className="mt-5 grid max-h-[45vh] gap-2 overflow-y-auto pr-1 custom-scrollbar">
              {alivePlayers
                .filter((player) => player.id !== currentPlayer?.id)
                .map((player) => (
                  <button
                    key={player.id}
                    type="button"
                    aria-pressed={selectedVote===player.id}
                    onClick={() => setSelectedVote(player.id)}
                    className={cn("group flex min-h-16 items-center justify-between gap-4 rounded-2xl border p-4 text-left transition",selectedVote===player.id?"border-amber-300 bg-amber-300/10":"border-white/10 bg-white/[0.04]")}
                  >
                    <span className="font-semibold text-white">{player.name}</span>
                    {selectedVote===player.id&&<Icon name="check" className="h-5 w-5 text-amber-300"/>}
                  </button>
                ))}
            </div>

            <Button onClick={() => setSelectedVote('skip')} tone="secondary" className={cn("mt-4 w-full py-4",selectedVote==='skip'?'ring-2 ring-amber-300':'')}>Skip this vote</Button>
            <Button disabled={!selectedVote} onClick={()=>{if(selectedVote)recordVote(selectedVote);}} className="mt-3 w-full py-4">Confirm vote</Button>
          </div>
        </Panel>

        <Notice
          icon="warning"
          title="Private vote"
          body={`Only ${currentPlayer?.name ?? 'the current player'} should touch the screen right now.`}
          tone="warning"
        />
      </div>
    </Screen>
  );
}

export default VotingPhase;
