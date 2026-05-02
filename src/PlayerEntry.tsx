import { useState } from 'react';
import type { GameConfig } from './GameConfig';
import {
  BackButton,
  Button,
  Notice,
  PageHeader,
  Panel,
  ProgressBar,
  Screen,
  StatCard,
} from './ui';
import { cn } from './utils';
import { Icon } from './icons';

interface PlayerEntryProps {
  config: GameConfig;
  onContinue: (playerNames: string[]) => void;
  onBack: () => void;
}

const aliasPool = [
  'Shadow',
  'Comet',
  'Ember',
  'Signal',
  'Vesper',
  'North',
  'Orbit',
  'Cipher',
  'Rogue',
  'Echo',
  'Slate',
  'Nova',
  'Raven',
  'Pace',
  'Sable',
  'Atlas',
  'Glint',
  'Onyx',
  'Vector',
  'Drift',
  'Kite',
  'Fable',
  'Striker',
  'Cinder',
  'Monarch',
  'Flint',
  'Harbor',
  'Lynx',
  'Quill',
  'Vale',
];

function shuffleArray(values: string[]) {
  const copy = [...values];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }

  return copy;
}

function getValidationMessage(names: string[]) {
  const trimmedNames = names.map((name) => name.trim());
  const emptyIndex = trimmedNames.findIndex((name) => !name);

  if (emptyIndex !== -1) {
    return `Player ${emptyIndex + 1} still needs a name.`;
  }

  const lowered = trimmedNames.map((name) => name.toLowerCase());
  const duplicateIndex = lowered.findIndex((name, index) => lowered.indexOf(name) !== index);

  if (duplicateIndex !== -1) {
    return `"${trimmedNames[duplicateIndex]}" is duplicated. Every player needs a unique identity.`;
  }

  return null;
}

function PlayerEntry({ config, onContinue, onBack }: PlayerEntryProps) {
  const [playerNames, setPlayerNames] = useState<string[]>(
    Array.from({ length: config.playerCount }, (_, index) => `Player ${index + 1}`),
  );
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);

  const filledCount = playerNames.filter((name) => name.trim()).length;
  const readyCount = new Set(playerNames.map((name) => name.trim().toLowerCase()).filter(Boolean)).size;
  const isReady = filledCount === config.playerCount && readyCount === config.playerCount && !validationMessage;

  const handleNameChange = (index: number, nextName: string) => {
    setPlayerNames((current) => current.map((name, currentIndex) => (currentIndex === index ? nextName : name)));
    setValidationMessage(null);
  };

  const handleDefaultNames = () => {
    setPlayerNames(Array.from({ length: config.playerCount }, (_, index) => `Player ${index + 1}`));
    setValidationMessage(null);
  };

  const handleRandomNames = () => {
    setPlayerNames(shuffleArray(aliasPool).slice(0, config.playerCount));
    setValidationMessage(null);
  };

  const handleShuffleOrder = () => {
    setPlayerNames((current) => shuffleArray(current));
    setValidationMessage(null);
  };

  const handleContinue = () => {
    const message = getValidationMessage(playerNames);

    if (message) {
      setValidationMessage(message);
      return;
    }

    onContinue(playerNames.map((name) => name.trim()));
  };

  return (
    <Screen width="wide">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <BackButton onClick={onBack} />
        </div>

        <PageHeader
          step="Step 3"
          title="Give every seat a name worth accusing."
          description="This screen now helps the table move faster: clearer status, better mobile spacing, and quick tools for naming the room without using modal alerts."
        />

        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <Panel className="p-5 sm:p-6">
              <ProgressBar label="Roster completion" current={filledCount} total={config.playerCount} />

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <Button tone="secondary" icon="bolt" onClick={handleDefaultNames} className="w-full" title="Reset to numbered player names">
                  Default names
                </Button>
                <Button tone="secondary" icon="spark" onClick={handleRandomNames} className="w-full" title="Assign cool alias names from a curated pool">
                  Random aliases
                </Button>
                <Button tone="secondary" icon="shuffle" onClick={handleShuffleOrder} className="w-full" title="Randomize the order of current names">
                  Shuffle order
                </Button>
              </div>
            </Panel>

            <Panel className="p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between px-2">
                <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Player list</div>
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Unique names only
                </div>
              </div>

              <div className="custom-scrollbar max-h-[60vh] space-y-3 overflow-y-auto pr-1">
                {playerNames.map((name, index) => {
                  const isFocused = focusedIndex === index;
                  const hasName = Boolean(name.trim());

                  return (
                    <div
                      key={`${index}-${config.playerCount}`}
                      className={cn(
                        'rounded-[24px] border p-3 transition-all duration-300 sm:p-4 hover:shadow-lg hover:shadow-white/10',
                        isFocused
                          ? 'border-amber-200/30 bg-amber-300/[0.08] scale-105'
                          : 'border-white/10 bg-white/[0.04] hover:border-white/15 hover:bg-white/[0.06]',
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,rgba(251,191,36,0.92),rgba(249,115,22,0.88))] font-display text-lg text-stone-950">
                          {index + 1}
                        </div>

                        <div className="flex-1">
                          <div className="mb-1 text-[0.68rem] uppercase tracking-[0.22em] text-slate-500">
                            Seat {index + 1}
                          </div>
                          <input
                            type="text"
                            value={name}
                            onChange={(event) => handleNameChange(index, event.target.value)}
                            onFocus={() => setFocusedIndex(index)}
                            onBlur={() => setFocusedIndex(null)}
                            placeholder={`Player ${index + 1}`}
                            className="w-full bg-transparent text-base font-semibold text-white placeholder:text-slate-500 sm:text-lg transition-all duration-300 focus:ring-2 focus:ring-amber-400/50 focus:outline-none"
                            maxLength={20}
                          />
                        </div>

                        <div
                          className={cn(
                            'flex h-10 w-10 items-center justify-center rounded-2xl border transition-all duration-500',
                            hasName
                              ? 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-200 scale-110'
                              : 'border-white/10 bg-white/[0.03] text-slate-500 scale-100',
                          )}
                        >
                          <Icon name={hasName ? 'check' : 'info'} className="h-4.5 w-4.5 transition-transform duration-300" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>

            {validationMessage ? (
              <Notice
                icon="warning"
                title="Roster still needs a quick fix"
                body={validationMessage}
                tone="warning"
              />
            ) : null}
          </div>

          <div className="space-y-4">
            <Panel className="p-5 sm:p-6">
              <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Round snapshot</div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
                <StatCard icon="users" label="Seats" value={config.playerCount} />
                <StatCard icon="mask" label="Imposters" value={config.imposterCount} accent="text-red-300" />
                <StatCard icon="check" label="Ready names" value={readyCount} accent="text-emerald-300" />
              </div>
            </Panel>

            <Notice
              icon="info"
              title="Naming tip"
              body="Shorter names read better during pass-and-play and are easier to identify during voting."
            />

            <Panel tone="soft" className="p-5">
              <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Privacy reminder</div>
              <div className="mt-3 space-y-3 text-sm leading-6 text-slate-300">
                <p>Players should remember their seat number for the role reveal phase.</p>
                <p>The next screen is designed for one player at a time, so the device can move around the circle cleanly.</p>
              </div>
            </Panel>

            <Button
              onClick={handleContinue}
              iconRight="arrow-right"
              className={cn(
                "w-full py-4 text-base transition-all duration-500",
                isReady
                  ? "animate-pulse bg-gradient-to-r from-amber-400 to-orange-400 text-black shadow-lg shadow-amber-400/25 hover:shadow-amber-400/40"
                  : "bg-white/10 hover:bg-white/20"
              )}
            >
              Continue to word packs
            </Button>
          </div>
        </div>
      </div>
    </Screen>
  );
}

export default PlayerEntry;
