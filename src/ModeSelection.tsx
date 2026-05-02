import { useState } from 'react';
import { Icon, type IconName } from './icons';
import { IconBadge, PageHeader, Panel, Screen } from './ui';
import { cn } from './utils';

interface ModeSelectionProps {
  onSelectMode: (mode: 'local' | 'online' | 'ai') => void;
}

type Mode = {
  id: 'local' | 'online' | 'ai';
  title: string;
  subtitle: string;
  description: string;
  icon: IconName;
  details: string[];
};

const modes: Mode[] = [
  {
    id: 'local',
    title: 'Room Pass',
    subtitle: 'Classic',
    description: 'One device moves around the circle for private reveals and secret voting.',
    icon: 'users',
    details: ['Private role reveals', 'Timed discussion', 'Pass-and-play voting'],
  },
  {
    id: 'online',
    title: 'House Rules',
    subtitle: 'Party mode',
    description: 'Same core game, tuned for louder groups that want more chaos and faster accusations.',
    icon: 'globe',
    details: ['Bigger table energy', 'Sharper vote pressure', 'Great for teams'],
  },
  {
    id: 'ai',
    title: 'Wildcard',
    subtitle: 'Fresh topics',
    description: 'Lean into custom prompts and unpredictable categories when the room wants something weird.',
    icon: 'bot',
    details: ['Custom topic friendly', 'Harder bluff lanes', 'Best for repeat rounds'],
  },
];

function ModeSelection({ onSelectMode }: ModeSelectionProps) {
  const [hoveredMode, setHoveredMode] = useState<string | null>(null);

  return (
    <Screen align="center" width="wide">
      <div className="space-y-8">
        <PageHeader
          step="Step 1"
          title="Choose the table energy."
          description="No dead modes. Pick the tone of the round, then the game moves straight into setup."
          aside={
            <Panel tone="soft" className="p-5">
              <div className="flex items-center gap-4">
                <IconBadge icon="lock" />
                <div>
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Privacy-first flow</div>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    Each step is optimized for one person holding the device at a time.
                  </p>
                </div>
              </div>
            </Panel>
          }
        />

        <div className="grid gap-3 md:grid-cols-3 lg:gap-4">
          {modes.map((mode) => {
            const isHovered = hoveredMode === mode.id;

            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectMode(mode.id)}
                onMouseEnter={() => setHoveredMode(mode.id)}
                onMouseLeave={() => setHoveredMode(null)}
                className={cn(
                  'group min-h-[19rem] rounded-[26px] border border-amber-300/20 bg-white/[0.06] p-5 text-left transition duration-300 hover:-translate-y-1 hover:border-amber-200/40 hover:bg-white/[0.08] hover:shadow-[0_30px_90px_rgba(245,158,11,0.18)] sm:min-h-[21rem] lg:rounded-[32px] lg:p-6',
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div
                    className={cn(
                      'flex h-16 w-16 items-center justify-center rounded-[24px] border border-white/10 bg-white/[0.05] text-amber-200 transition duration-300',
                      isHovered ? 'scale-110 rotate-2' : '',
                    )}
                  >
                    <Icon name={mode.icon} className="h-7 w-7" />
                  </div>

                  <span
                    className={cn(
                      'rounded-full border px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em]',
                      'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-100',
                    )}
                  >
                    {mode.subtitle}
                  </span>
                </div>

                <div className="mt-8">
                  <h2 className="font-display text-4xl leading-none text-white sm:text-5xl">{mode.title}</h2>
                  <p className="mt-4 text-base leading-7 text-slate-300">{mode.description}</p>
                </div>

                <div className="mt-7 space-y-2">
                  {mode.details.map((detail) => (
                    <div key={detail} className="flex items-center gap-3 text-sm text-slate-300">
                      <Icon name="check" className="h-4 w-4 text-amber-200" />
                      {detail}
                    </div>
                  ))}
                </div>

                <div className="mt-8">
                  <div className="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-200/30 bg-[linear-gradient(135deg,#fbbf24,#f97316)] px-5 py-3 text-sm font-semibold text-stone-950 shadow-[0_18px_48px_rgba(249,115,22,0.35)]">
                    Play this style
                    <Icon name="arrow-right" className="h-4 w-4" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <Panel tone="soft" className="p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Recommended</div>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Start with Room Pass, 6 to 10 players, and one clue each before open accusations.
              </p>
            </div>
            <Icon name="target" className="h-6 w-6 text-amber-200" />
          </div>
        </Panel>
      </div>
    </Screen>
  );
}

export default ModeSelection;
