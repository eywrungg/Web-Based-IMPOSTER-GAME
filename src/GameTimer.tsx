import { useEffect, useMemo, useState } from 'react';
import type { Player } from './types';
import { Button, IconBadge, Notice, Panel, Screen, StatCard } from './ui';
import { Icon } from './icons';
import { cn } from './utils';

interface GameTimerProps {
  players: Player[];
  discussionTime: number;
  onTimerEnd: () => void;
}

const discussionPrompts = [
  'Everyone gives one short clue. No follow-up questions yet.',
  'Ask someone to compare the word to a nearby thing.',
  'Make one player explain why their clue was not too obvious.',
  'Let the quietest player ask the next question.',
  'Name the most suspicious answer so far before voting.',
];

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

function GameTimer({ players, discussionTime, onTimerEnd }: GameTimerProps) {
  const [timeLeft, setTimeLeft] = useState(discussionTime);
  const [isRunning, setIsRunning] = useState(true);
  const [promptIndex, setPromptIndex] = useState(0);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const interval = window.setInterval(() => {
      setTimeLeft((current) => {
        if (current <= 1) {
          window.clearInterval(interval);
          onTimerEnd();
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRunning, onTimerEnd]);

  const alivePlayers = players.filter((player) => player.isAlive);
  const aliveImposters = alivePlayers.filter((player) => player.role === 'imposter').length;
  const aliveCrewmates = alivePlayers.filter((player) => player.role === 'crewmate').length;
  const progress = discussionTime === 0 ? 0 : ((discussionTime - timeLeft) / discussionTime) * 100;
  const isUrgent = timeLeft <= 30;
  const isCritical = timeLeft <= 10;

  const heatLabel = useMemo(() => {
    if (isCritical) {
      return 'Final calls';
    }

    if (isUrgent) {
      return 'Pressure rising';
    }

    return isRunning ? 'Open debate' : 'Paused';
  }, [isCritical, isRunning, isUrgent]);

  const rotatePrompt = () => {
    setPromptIndex((current) => (current + 1) % discussionPrompts.length);
  };

  return (
    <Screen width="wide">
      <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
        <Panel className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Discussion phase</div>
              <h1 className="mt-3 font-display text-5xl leading-none text-white sm:text-7xl">
                Find the fake.
              </h1>
            </div>
            <IconBadge icon={isRunning ? 'timer' : 'pause'} />
          </div>

          <div className="mt-8 rounded-[32px] border border-white/10 bg-black/25 p-5 text-center sm:p-8">
            <div className={cn(
              'font-display text-[clamp(5rem,18vw,10rem)] leading-none transition duration-300',
              isCritical ? 'text-red-300' : isUrgent ? 'text-orange-300' : 'text-amber-200',
            )}
            >
              {formatTime(timeLeft)}
            </div>
            <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/10">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-1000',
                  isCritical
                    ? 'bg-linear-to-r from-red-600 to-red-300'
                    : isUrgent
                      ? 'bg-linear-to-r from-orange-500 to-amber-300'
                      : 'bg-linear-to-r from-amber-300 to-orange-400',
                )}
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
              {heatLabel}
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Button onClick={onTimerEnd} tone="danger" icon="vote" className="py-4">
              Vote now
            </Button>
            <Button
              onClick={() => setIsRunning((current) => !current)}
              tone="secondary"
              icon={isRunning ? 'pause' : 'play'}
              className="py-4"
            >
              {isRunning ? 'Pause' : 'Resume'}
            </Button>
          </div>
        </Panel>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard icon="users" label="Alive" value={alivePlayers.length} />
            <StatCard icon="mask" label="Imposters" value={aliveImposters} accent="text-red-300" />
            <StatCard icon="shield" label="Crewmates" value={aliveCrewmates} accent="text-emerald-300" />
          </div>

          <Panel className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Clue director</div>
                <h2 className="mt-2 font-display text-3xl text-white">Keep the round moving</h2>
              </div>
              <Button onClick={rotatePrompt} tone="secondary" icon="refresh" className="px-4 py-2.5">
                New prompt
              </Button>
            </div>

            <div className="mt-5 rounded-[24px] border border-amber-200/20 bg-amber-300/[0.08] p-5">
              <p className="text-lg font-semibold leading-7 text-amber-50">{discussionPrompts[promptIndex]}</p>
            </div>
          </Panel>

          <Panel tone="soft" className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Seats still in play</div>
                <h2 className="mt-2 font-display text-3xl text-white">Watch the room</h2>
              </div>
              <Icon name="eye-off" className="h-5 w-5 text-slate-400" />
            </div>

            <div className="grid max-h-[42vh] gap-2 overflow-y-auto pr-1 custom-scrollbar sm:grid-cols-2">
              {alivePlayers.map((player, index) => (
                <div
                  key={player.id}
                  className="flex min-h-16 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/[0.06] text-sm font-bold text-amber-200">
                    {index + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">{player.name}</div>
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Unrevealed role</div>
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Notice
            icon="lock"
            title="Secret word stays hidden"
            body="Do not show the word during discussion. The final screen handles the reveal."
          />
        </div>
      </div>
    </Screen>
  );
}

export default GameTimer;
