import { useState } from 'react';
import { Icon } from './icons';
import {
  BackButton,
  Button,
  Notice,
  PageHeader,
  Panel,
  Screen,
  StatCard,
} from './ui';
import { cn } from './utils';

export interface GameConfig {
  playerCount: number;
  imposterCount: number;
  discussionTime: number;
  taskCount: number;
}

interface GameConfigProps {
  onContinue: (config: GameConfig) => void;
  onBack: () => void;
}

const discussionTimeOptions = [
  { value: 60, label: '1 min' },
  { value: 90, label: '90 sec' },
  { value: 120, label: '2 min' },
  { value: 180, label: '3 min' },
  { value: 240, label: '4 min' },
  { value: 300, label: '5 min' },
];

const presets: Array<{ label: string; description: string; config: GameConfig }> = [
  {
    label: 'Quick',
    description: 'Fast setup for a small table.',
    config: { playerCount: 5, imposterCount: 1, discussionTime: 90, taskCount: 5 },
  },
  {
    label: 'Balanced',
    description: 'Best mix of tension and clarity.',
    config: { playerCount: 8, imposterCount: 2, discussionTime: 120, taskCount: 5 },
  },
  {
    label: 'Pressure',
    description: 'Larger room with more suspicion.',
    config: { playerCount: 12, imposterCount: 3, discussionTime: 180, taskCount: 5 },
  },
];

function getMaxImposters(playerCount: number) {
  return Math.min(12, Math.floor((playerCount - 1) / 2));
}

function getDifficulty(config: GameConfig) {
  const ratio = config.imposterCount / config.playerCount;

  if (ratio >= 0.28) {
    return { label: 'High tension', body: 'Misreads are costly and trust breaks fast.' };
  }

  if (ratio >= 0.2) {
    return { label: 'Balanced chaos', body: 'A strong middle ground for most groups.' };
  }

  return { label: 'Readable table', body: 'Good for newer players or cleaner deduction.' };
}

function Stepper({
  label,
  helper,
  value,
  onDecrement,
  onIncrement,
  decrementDisabled,
  incrementDisabled,
  icon,
  accentClass,
}: {
  label: string;
  helper: string;
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  decrementDisabled: boolean;
  incrementDisabled: boolean;
  icon: 'users' | 'mask';
  accentClass: string;
}) {
  return (
    <Panel tone="soft" className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-[20px] border border-white/10 bg-white/[0.05] text-slate-100">
              <Icon name={icon} className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">{label}</div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{helper}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDecrement}
            disabled={decrementDisabled}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white transition hover:border-amber-300/30 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <span className="text-xl">-</span>
          </button>
          <div className={cn('min-w-[4.25rem] rounded-2xl px-4 py-3 text-center font-display text-3xl', accentClass)}>
            {value}
          </div>
          <button
            type="button"
            onClick={onIncrement}
            disabled={incrementDisabled}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white transition hover:border-amber-300/30 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <span className="text-xl">+</span>
          </button>
        </div>
      </div>
    </Panel>
  );
}

function GameConfigComponent({ onContinue, onBack }: GameConfigProps) {
  const [config, setConfig] = useState<GameConfig>({
    playerCount: 6,
    imposterCount: 1,
    discussionTime: 120,
    taskCount: 5,
  });
  const [validationMessage, setValidationMessage] = useState<string | null>(null);

  const maxImposters = getMaxImposters(config.playerCount);
  const difficulty = getDifficulty(config);

  const applyPreset = (nextPreset: GameConfig) => {
    const cappedImposters = Math.min(nextPreset.imposterCount, getMaxImposters(nextPreset.playerCount));
    setConfig({ ...nextPreset, imposterCount: cappedImposters });
    setValidationMessage(null);
  };

  const handleContinue = () => {
    if (config.imposterCount >= config.playerCount) {
      setValidationMessage('Imposters must always be fewer than the total player count.');
      return;
    }

    if (config.imposterCount > maxImposters) {
      setValidationMessage(`This setup supports up to ${maxImposters} imposters.`);
      return;
    }

    setValidationMessage(null);
    onContinue(config);
  };

  return (
    <Screen width="wide">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <BackButton onClick={onBack} />
        </div>

        <PageHeader
          step="Step 2"
          title="Shape the round before the bluffing starts."
          description="The config screen now behaves more like a control deck: preset starts, clear limits, and a live read on how intense the room will feel."
          aside={
            <Panel tone="soft" className="p-5">
              <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Recommended baseline</div>
              <div className="mt-3 text-sm leading-6 text-slate-300">
                Eight players, two imposters, and two minutes creates the cleanest balance for most groups.
              </div>
            </Panel>
          }
        />

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-4">
            <Panel className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Quick presets</div>
                  <h2 className="mt-2 font-display text-3xl text-white">Start from a proven room setup</h2>
                </div>
                <Icon name="layers" className="h-6 w-6 text-amber-200" />
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-3">
                {presets.map((preset) => {
                  const isSelected =
                    config.playerCount === preset.config.playerCount &&
                    config.imposterCount === preset.config.imposterCount &&
                    config.discussionTime === preset.config.discussionTime;

                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyPreset(preset.config)}
                      className={cn(
                        'rounded-[24px] border p-4 text-left transition duration-300 hover:-translate-y-0.5',
                        isSelected
                          ? 'border-amber-200/35 bg-amber-400/[0.10]'
                          : 'border-white/10 bg-white/[0.04] hover:border-amber-300/25 hover:bg-white/[0.06]',
                      )}
                    >
                      <div className="text-sm font-semibold text-white">{preset.label}</div>
                      <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                        {preset.config.playerCount} players · {preset.config.imposterCount} imposters
                      </div>
                      <div className="mt-3 text-sm leading-6 text-slate-400">{preset.description}</div>
                    </button>
                  );
                })}
              </div>
            </Panel>

            <Stepper
              label="Players"
              helper="4 to 25 seats"
              value={config.playerCount}
              onDecrement={() =>
                setConfig((current) => {
                  const playerCount = Math.max(4, current.playerCount - 1);
                  return {
                    ...current,
                    playerCount,
                    imposterCount: Math.min(current.imposterCount, getMaxImposters(playerCount)),
                  };
                })
              }
              onIncrement={() =>
                setConfig((current) => ({ ...current, playerCount: Math.min(25, current.playerCount + 1) }))
              }
              decrementDisabled={config.playerCount <= 4}
              incrementDisabled={config.playerCount >= 25}
              icon="users"
              accentClass="bg-[linear-gradient(135deg,rgba(251,191,36,0.22),rgba(249,115,22,0.18))] text-amber-200"
            />

            <Stepper
              label="Imposters"
              helper={`1 to ${maxImposters} available`}
              value={config.imposterCount}
              onDecrement={() =>
                setConfig((current) => ({ ...current, imposterCount: Math.max(1, current.imposterCount - 1) }))
              }
              onIncrement={() =>
                setConfig((current) => ({
                  ...current,
                  imposterCount: Math.min(getMaxImposters(current.playerCount), current.imposterCount + 1),
                }))
              }
              decrementDisabled={config.imposterCount <= 1}
              incrementDisabled={config.imposterCount >= maxImposters}
              icon="mask"
              accentClass="bg-[linear-gradient(135deg,rgba(239,68,68,0.22),rgba(153,27,27,0.2))] text-red-200"
            />

            <Panel tone="soft" className="p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[20px] border border-white/10 bg-white/[0.05] text-slate-100">
                  <Icon name="timer" className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">Discussion timer</div>
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Choose the room pressure</div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {discussionTimeOptions.map((option) => {
                  const isActive = config.discussionTime === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setConfig((current) => ({ ...current, discussionTime: option.value }))}
                      className={cn(
                        'rounded-2xl border px-4 py-4 text-left transition duration-300 hover:-translate-y-0.5',
                        isActive
                          ? 'border-amber-200/30 bg-[linear-gradient(135deg,rgba(251,191,36,0.18),rgba(249,115,22,0.12))]'
                          : 'border-white/10 bg-white/[0.04] hover:border-amber-300/20 hover:bg-white/[0.06]',
                      )}
                    >
                      <div className={cn('font-display text-2xl', isActive ? 'text-amber-200' : 'text-white')}>
                        {option.label}
                      </div>
                      <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                        {option.value} seconds
                      </div>
                    </button>
                  );
                })}
              </div>
            </Panel>

            {validationMessage ? (
              <Notice
                icon="warning"
                title="Configuration needs a quick fix"
                body={validationMessage}
                tone="warning"
              />
            ) : null}
          </div>

          <div className="space-y-4">
            <Panel className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Live summary</div>
                  <h2 className="mt-2 font-display text-3xl text-white">This room will feel</h2>
                </div>
                <Icon name="chart" className="h-6 w-6 text-amber-200" />
              </div>

              <div className="mt-4 rounded-[24px] border border-white/10 bg-white/[0.04] p-4">
                <div className="text-sm font-semibold text-white">{difficulty.label}</div>
                <div className="mt-2 text-sm leading-6 text-slate-400">{difficulty.body}</div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <StatCard icon="users" label="Players" value={config.playerCount} />
                <StatCard icon="mask" label="Imposters" value={config.imposterCount} accent="text-red-300" />
                <StatCard icon="timer" label="Minutes" value={Math.floor(config.discussionTime / 60)} accent="text-sky-300" />
              </div>
            </Panel>

            <Notice
              icon="target"
              title="Design note"
              body="The best party-game setup is the one players can read instantly. That is why this screen now keeps counts, limits, and tone visible at the same time."
            />

            <Panel tone="soft" className="p-5">
              <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Rule of thumb</div>
              <div className="mt-3 space-y-3 text-sm leading-6 text-slate-300">
                <p>Use fewer imposters when the table is new to the game.</p>
                <p>Use longer timers when you want better deduction and less panic-voting.</p>
              </div>
            </Panel>

            <Button onClick={handleContinue} iconRight="arrow-right" className="w-full py-4 text-base">
              Continue to player entry
            </Button>
          </div>
        </div>
      </div>
    </Screen>
  );
}

export default GameConfigComponent;
