import { useRef, useState } from 'react';
import type { Player } from './types';
import { Button, IconBadge, Notice, Panel, ProgressBar, Screen } from './ui';
import { Icon } from './icons';
import { cn } from './utils';

interface RoleAssignmentProps {
  players: string[];
  imposterCount: number;
  word: string;
  wordDescription: string;
  imposterHint: string;
  onComplete: (assignedPlayers: Player[]) => void;
}

function shuffleIndexes(length: number) {
  const indexes = Array.from({ length }, (_, index) => index);

  for (let index = indexes.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [indexes[index], indexes[swapIndex]] = [indexes[swapIndex], indexes[index]];
  }

  return indexes;
}

function assignRoles(names: string[], imposterCount: number): Player[] {
  const shuffledRoleSlots = shuffleIndexes(names.length);

  return names.map((name, index) => ({
    id: `player-${index}`,
    name,
    role: shuffledRoleSlots[index] < imposterCount ? 'imposter' : 'crewmate',
    isAlive: true,
    hasVoted: false,
    tasksCompleted: 0,
    totalTasks: 5,
  }));
}

function RoleAssignment({
  players,
  imposterCount,
  word,
  wordDescription,
  imposterHint,
  onComplete,
}: RoleAssignmentProps) {
  const [assignedPlayers] = useState<Player[]>(() => assignRoles(players, imposterCount));
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const currentPlayer = assignedPlayers[currentPlayerIndex];
  const isImposter = currentPlayer?.role === 'imposter';
  const progress = currentPlayer ? currentPlayerIndex + 1 : 0;

  const handleNext = () => {
    if (currentPlayerIndex < assignedPlayers.length - 1) {
      setCurrentPlayerIndex((current) => current + 1);
      setIsRevealed(false);
      return;
    }

    onComplete(assignedPlayers);
  };

  if (!currentPlayer) {
    return (
      <Screen align="center" width="narrow">
        <Panel className="p-8 text-center">
          <div className="mx-auto mb-5 h-12 w-12 animate-spin rounded-full border-4 border-amber-300 border-t-transparent" />
          <p className="text-sm text-slate-300">Preparing roles...</p>
        </Panel>
      </Screen>
    );
  }

  return (
    <Screen align="center" width="regular">
      <div className="mx-auto max-w-3xl space-y-5">
        <ProgressBar label="Private reveals" current={progress} total={assignedPlayers.length} />

        <Panel className="overflow-hidden">
          <div className="border-b border-white/10 bg-white/[0.03] p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xs uppercase tracking-[0.24em] text-slate-500">
                  Seat {currentPlayerIndex + 1}
                </div>
                <h1 className="mt-2 break-words font-display text-4xl leading-none text-white sm:text-6xl">
                  {currentPlayer.name}
                </h1>
              </div>
              <IconBadge icon={isRevealed ? (isImposter ? 'mask' : 'shield') : 'eye-off'} />
            </div>
          </div>

          {!isRevealed ? (
            <div className="p-5 sm:p-8">
              <div className="reveal-swipe rounded-[28px] border border-white/10 bg-black/20 p-6 text-center sm:p-10"
                onPointerDown={(event) => {
                  if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
                  swipeStart.current = { x: event.clientX, y: event.clientY };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerUp={(event) => {
                  const start = swipeStart.current;
                  swipeStart.current = null;
                  if (start && start.y - event.clientY >= 45 && Math.abs(event.clientX - start.x) < start.y - event.clientY) {
                    setIsRevealed(true);
                  }
                }}
                onPointerCancel={() => { swipeStart.current = null; }}
              >
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] border border-amber-200/20 bg-amber-300/[0.08] text-amber-200">
                  <Icon name="lock" className="h-9 w-9" />
                </div>
                <h2 className="mt-7 font-display text-4xl text-white">
                  Only this player should look.
                </h2>
                <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate-300">
                  Hand the device to {currentPlayer.name}. Everyone else looks away until the screen is covered again.
                </p>
                <div className="mt-6 flex flex-col items-center gap-2 text-amber-200" aria-hidden="true">
                  <svg className="swipe-arrow h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 12 6-6 6 6M6 19l6-6 6 6" /></svg>
                  <span className="text-xs font-semibold uppercase tracking-widest">Swipe up to reveal</span>
                </div>
                <Button onPointerDown={(event) => event.stopPropagation()} onClick={() => setIsRevealed(true)} icon="eye-off" className="mt-4 w-full py-4 text-base sm:w-auto">
                  Tap to reveal
                </Button>
              </div>
            </div>
          ) : (
            <div
              className={cn(
                'p-5 sm:p-8',
                isImposter ? 'bg-red-950/20' : 'bg-emerald-950/10',
              )}
            >
              <div
                className={cn(
                  'rounded-[28px] border p-6 sm:p-8',
                  isImposter
                    ? 'border-red-300/30 bg-red-500/[0.12]'
                    : 'border-emerald-300/30 bg-emerald-500/[0.10]',
                )}
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div
                      className={cn(
                        'text-xs font-semibold uppercase tracking-[0.24em]',
                        isImposter ? 'text-red-200' : 'text-emerald-200',
                      )}
                    >
                      {isImposter ? 'Imposter brief' : 'Crewmate brief'}
                    </div>
                    <h2 className="mt-3 break-words font-display text-4xl leading-none text-white sm:text-5xl">
                      {isImposter ? 'Blend in.' : 'Protect the word.'}
                    </h2>
                  </div>
                  <IconBadge icon={isImposter ? 'mask' : 'shield'} />
                </div>

                <div className="mt-7 rounded-[24px] border border-white/10 bg-black/25 p-5">
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-400">
                    {isImposter ? 'Your hint' : 'Secret word'}
                  </div>
                  <div className="mt-3 break-words font-display text-3xl leading-tight text-white sm:text-5xl sm:leading-none">
                    {isImposter ? imposterHint : word}
                  </div>
                  {!isImposter ? (
                    <p className="mt-4 text-sm leading-6 text-slate-300">{wordDescription}</p>
                  ) : null}
                </div>

                <Notice
                  icon={isImposter ? 'target' : 'info'}
                  title={isImposter ? 'Your mission' : 'Your clue style'}
                  body={
                    isImposter
                      ? 'Ask confident but broad questions. Do not chase details too early.'
                      : 'Give a clue that proves you know the word without making it too easy.'
                  }
                  tone={isImposter ? 'danger' : 'success'}
                  className="mt-5"
                />
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => setIsRevealed(false)} tone="secondary" icon="lock" className="flex-1">
                  Cover screen
                </Button>
                <Button onClick={handleNext} iconRight="arrow-right" className="flex-1">
                  {currentPlayerIndex < assignedPlayers.length - 1 ? 'Pass to next player' : 'Start discussion'}
                </Button>
              </div>
            </div>
          )}
        </Panel>

        <Notice
          icon="warning"
          title="No table talk yet"
          body="Roles are still being revealed. Save reactions until the discussion timer starts."
          tone="warning"
        />
      </div>
    </Screen>
  );
}

export default RoleAssignment;
