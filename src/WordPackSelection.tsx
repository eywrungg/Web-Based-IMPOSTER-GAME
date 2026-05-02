import { useMemo, useState } from 'react';
import type { WordPack } from './types';
import {
  BackButton,
  Button,
  IconBadge,
  Notice,
  PageHeader,
  Panel,
  Screen,
} from './ui';
import { Icon } from './icons';
import { cn } from './utils';
import { clearRoundHistory, getRoundHistory } from './geminiService';

interface WordPackSelectionProps {
  onSelectPack: (pack: WordPack) => void;
  onBack: () => void;
}

type PackMeta = WordPack & {
  vibe: string;
  difficulty: 'Easy' | 'Medium' | 'Spicy';
  prompt: string;
};

const defaultPacks: PackMeta[] = [
  {
    id: 'animals',
    name: 'Animal Instinct',
    description: 'Creatures, habitats, and behavior clues',
    icon: 'animals',
    vibe: 'Readable',
    difficulty: 'Easy',
    prompt: 'Good for warm-up rounds where everyone can contribute.',
  },
  {
    id: 'food',
    name: 'Table Talk',
    description: 'Food, drinks, cravings, and rituals',
    icon: 'food',
    vibe: 'Chaotic',
    difficulty: 'Easy',
    prompt: 'Great for groups that love overexplaining simple things.',
  },
  {
    id: 'movies',
    name: 'Cinema Mode',
    description: 'Films, genres, scenes, and famous names',
    icon: 'movies',
    vibe: 'Debatable',
    difficulty: 'Medium',
    prompt: 'Perfect when the room has pop-culture range.',
  },
  {
    id: 'sports',
    name: 'Match Point',
    description: 'Sports, tactics, pressure, and equipment',
    icon: 'sports',
    vibe: 'Competitive',
    difficulty: 'Medium',
    prompt: 'Best when people can talk strategy without naming it.',
  },
  {
    id: 'technology',
    name: 'Tech Stack',
    description: 'Devices, apps, tools, and digital life',
    icon: 'technology',
    vibe: 'Modern',
    difficulty: 'Spicy',
    prompt: 'Good for vague hints and suspiciously confident answers.',
  },
  {
    id: 'countries',
    name: 'World Tour',
    description: 'Places, cultures, landmarks, and geography',
    icon: 'countries',
    vibe: 'Wide',
    difficulty: 'Spicy',
    prompt: 'Strong late-night pack when everyone wants bigger guesses.',
  },
];

const customIdeas = ['TikTok trends', 'Campus life', 'K-drama', 'Filipino snacks'];

function WordPackSelection({ onSelectPack, onBack }: WordPackSelectionProps) {
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [customTopic, setCustomTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [history, setHistory] = useState(() => getRoundHistory());

  const selectedMeta = useMemo(
    () => defaultPacks.find((pack) => pack.id === selectedPack),
    [selectedPack],
  );

  const handleSelectPack = (pack: WordPack) => {
    setSelectedPack(pack.id);
    setValidationMessage(null);
    window.setTimeout(() => onSelectPack(pack), 240);
  };

  const handleGenerateCustom = () => {
    const topic = customTopic.trim();

    if (!topic) {
      setValidationMessage('Enter a custom topic before generating a round.');
      return;
    }

    const customPack: WordPack = {
      id: `custom-${Date.now()}`,
      name: topic,
      description: `Custom social topic: ${topic}`,
      icon: 'spark',
    };

    setSelectedPack(customPack.id);
    setIsGenerating(true);
    setValidationMessage(null);
    window.setTimeout(() => onSelectPack(customPack), 240);
  };

  const handleClearMemory = () => {
    clearRoundHistory();
    setHistory([]);
  };

  return (
    <Screen width="wide">
      <div className="space-y-6">
        <BackButton onClick={onBack} />

        <PageHeader
          step="Step 4"
          title="Pick the kind of lie the room has to survive."
          description="Choose a topic lane that gives crewmates enough detail to sound real, while the generator avoids recent JSON history before it locks the final word."
          aside={
            <Panel tone="soft" className="p-5">
              <div className="flex items-center gap-4">
                <IconBadge icon="target" />
                <div>
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Designer rule</div>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    The best words are specific, but the imposter hint should feel like a mood, not an answer.
                  </p>
                </div>
              </div>
            </Panel>
          }
        />

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {defaultPacks.map((pack) => {
              const isSelected = selectedPack === pack.id;

              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => handleSelectPack(pack)}
                  disabled={isGenerating}
                  className={cn(
                    'group min-h-[15rem] rounded-[28px] border p-5 text-left transition duration-300 hover:-translate-y-1',
                    isSelected
                      ? 'border-amber-200/40 bg-amber-300/[0.10] shadow-[0_24px_70px_rgba(245,158,11,0.22)]'
                      : 'border-white/10 bg-white/[0.05] hover:border-amber-300/25 hover:bg-white/[0.07]',
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-[22px] border border-white/10 bg-white/[0.06] text-amber-200 transition group-hover:scale-105">
                      <Icon name={pack.icon} className="h-6 w-6" />
                    </div>
                    <span
                      className={cn(
                        'rounded-full border px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em]',
                        pack.difficulty === 'Spicy'
                          ? 'border-red-300/25 bg-red-400/[0.08] text-red-100'
                          : pack.difficulty === 'Medium'
                            ? 'border-sky-300/25 bg-sky-400/[0.08] text-sky-100'
                            : 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-100',
                      )}
                    >
                      {pack.difficulty}
                    </span>
                  </div>

                  <div className="mt-6">
                    <div className="text-xs uppercase tracking-[0.24em] text-slate-500">{pack.vibe}</div>
                  <h2 className="mt-2 break-words font-display text-3xl leading-none text-white">
                      {pack.name}
                    </h2>
                    <p className="mt-3 text-sm leading-6 text-slate-400">{pack.description}</p>
                    <p className="mt-5 text-sm leading-6 text-slate-300">{pack.prompt}</p>
                  </div>

                  <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-amber-200 opacity-80">
                    {isSelected ? 'Preparing pack' : 'Choose pack'}
                    <Icon name={isSelected ? 'check' : 'arrow-right'} className="h-4 w-4" />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            <Panel className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Custom generator</div>
                  <h2 className="mt-2 font-display text-3xl text-white">Make it personal</h2>
                </div>
                <IconBadge icon="spark" />
              </div>

              <div className="mt-5">
                <input
                  type="text"
                  value={customTopic}
                  onChange={(event) => {
                    setCustomTopic(event.target.value);
                    setValidationMessage(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      handleGenerateCustom();
                    }
                  }}
                  placeholder="Try: campus crushes, OPM, mobile games"
                  maxLength={50}
                  disabled={isGenerating}
                  className="w-full rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-4 text-base font-semibold text-white outline-none transition placeholder:text-slate-500 focus:border-amber-300/40 focus:bg-white/[0.07]"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {customIdeas.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => {
                      setCustomTopic(idea);
                      setValidationMessage(null);
                    }}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-amber-300/25 hover:text-white"
                  >
                    {idea}
                  </button>
                ))}
              </div>

              <Button
                onClick={handleGenerateCustom}
                disabled={isGenerating || !customTopic.trim()}
                icon={isGenerating ? 'timer' : 'bolt'}
                className="mt-5 w-full py-4 text-base"
              >
                {isGenerating ? 'Generating round' : 'Generate custom word'}
              </Button>
            </Panel>

            {validationMessage ? (
              <Notice icon="warning" title="Custom topic needed" body={validationMessage} tone="warning" />
            ) : null}

            <Panel tone="soft" className="p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Round memory JSON</div>
                <button
                  type="button"
                  onClick={handleClearMemory}
                  disabled={history.length === 0}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-slate-300 transition hover:border-red-300/30 hover:text-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Clear
                </button>
              </div>
              <div className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="font-display text-3xl leading-none text-white">{history.length}</div>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  previous word and hint pairs avoided during generation.
                </p>
                {history.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {history.slice(0, 4).map((item) => (
                      <span
                        key={`${item.createdAt}-${item.word}`}
                        className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300"
                      >
                        {item.topic}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </Panel>

            <Panel tone="soft" className="p-5">
              <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Selected lane</div>
              {selectedMeta ? (
                <div className="mt-4 flex items-start gap-4">
                  <IconBadge icon={selectedMeta.icon} />
                  <div>
                    <div className="break-words font-display text-3xl text-white">{selectedMeta.name}</div>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{selectedMeta.prompt}</p>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm leading-6 text-slate-400">
                  Nothing selected yet. Pick a lane when the room is ready to stop being honest.
                </p>
              )}
            </Panel>

            <Notice
              icon="info"
              title="Table pacing"
              body="For the TikTok-style rhythm, each player should give one short clue before open debate starts."
            />
          </div>
        </div>
      </div>
    </Screen>
  );
}

export default WordPackSelection;
