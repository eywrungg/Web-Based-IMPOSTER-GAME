import { useState } from 'react';
import { Icon } from './icons';
import { Button, Panel, Screen } from './ui';

interface LandingPageProps {
  onEnter: () => void;
}

function LandingPage({ onEnter }: LandingPageProps) {
  const [isEntering, setIsEntering] = useState(false);

  const handleEnter = () => {
    setIsEntering(true);
    window.setTimeout(onEnter, 280);
  };

  if (isEntering) {
    return (
      <Screen align="center" width="narrow">
        <Panel className="mx-auto max-w-xl p-8 text-center animate-scaleIn sm:p-10">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-[24px] border border-white/10 bg-white/[0.05] text-amber-200">
            <Icon name="mask" className="h-8 w-8" />
          </div>
          <h1 className="font-display text-4xl text-white">Hide the screen.</h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">The first role reveal is next.</p>
        </Panel>
      </Screen>
    );
  }

  return (
    <Screen align="center" width="wide">
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl flex-col justify-center py-8">
        <div className="max-w-4xl">
          <div className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
            <span className="h-px w-10 bg-amber-300/60" />
            One phone party game
          </div>

          <h1 className="font-display text-[clamp(5.5rem,18vw,13rem)] leading-[0.76] text-white">
            Imposter
          </h1>

          <p className="mt-8 max-w-2xl text-2xl font-semibold leading-9 text-white sm:text-3xl">
            Everyone gets the word.
            <br />
            The imposter gets a hint.
          </p>

          <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
            Pass the phone, drop one careful clue, then vote for the person who sounds like they are guessing.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button onClick={handleEnter} iconRight="arrow-right" className="w-full py-4 text-base sm:w-auto sm:min-w-[12rem]">
              Start
            </Button>
            <div className="text-sm leading-6 text-slate-400">
              4-25 players. No accounts. Same room.
            </div>
          </div>
        </div>

        <div className="mt-12 grid max-w-4xl gap-0 border-y border-white/10 sm:grid-cols-3">
          {[
            ['1', 'Reveal', 'Crew sees the word. Imposter sees only a hint.'],
            ['2', 'Talk', 'Each player gives one clue without saying too much.'],
            ['3', 'Vote', 'Catch the fake or let them blend in.'],
          ].map(([number, title, body]) => (
            <div key={title} className="border-white/10 py-5 sm:border-r sm:px-5 sm:last:border-r-0">
              <div className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-200">{number}</div>
              <div className="mt-3 text-lg font-semibold text-white">{title}</div>
              <p className="mt-2 max-w-xs text-sm leading-6 text-slate-400">{body}</p>
            </div>
          ))}
        </div>
      </main>
    </Screen>
  );
}

export default LandingPage;
