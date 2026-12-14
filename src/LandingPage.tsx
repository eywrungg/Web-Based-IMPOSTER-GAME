import { Icon, type IconName } from './icons';
import { Button, Screen } from './ui';

interface LandingPageProps { onEnter: () => void; }

const steps: { icon: IconName; title: string; description: string }[] = [
  { icon: 'lock', title: '01 / Reveal', description: 'The crew gets a word. The imposter gets a hint.' },
  { icon: 'users', title: '02 / Bluff', description: 'Give a clue. Listen closely. Trust no one.' },
  { icon: 'vote', title: '03 / Vote', description: 'Find the fake before they fool everyone.' },
];

function LandingPage({ onEnter }: LandingPageProps) {
  return (
    <Screen align="center" width="wide">
      <main className="case-landing">
        <header className="case-nav">
          <div className="case-brand"><span className="case-logo"><Icon name="mask" className="h-6 w-6" /></span> IMPOSTER</div>
          <div className="case-meta"><i /> Local party game</div>
        </header>
        <section className="case-hero">
          <div className="animate-fadeInUp">
            <div className="case-kicker">Social deduction / 001</div>
            <h1 className="case-title">Trust<span>no one.</span></h1>
            <p className="case-description">Everyone knows the secret word. Except the imposter. Bluff your way through the clues, or expose the fake.</p>
            <div className="case-actions">
              <Button onClick={onEnter} icon="play" iconRight="arrow-right">Start game</Button>
              <small>4–25 players · One phone</small>
            </div>
          </div>
          <div className="case-deck animate-scaleIn" aria-hidden="true">
            <div className="case-file">
              <div className="case-file-top"><span>CASE FILE / 001</span><span className="case-stamp">CLASSIFIED</span></div>
              <div className="case-mystery"><div className="case-ring" /><div className="case-mask"><Icon name="mask" /></div></div>
              <div className="case-redacted" /><div className="case-redacted short" />
              <div className="case-file-bottom"><span><Icon name="lock" className="h-4 w-4" /> Identity concealed</span><strong>???</strong></div>
            </div>
          </div>
        </section>
        <section className="case-steps" aria-label="How to play">
          {steps.map(step => <div key={step.title} className="case-step"><span className="case-step-icon"><Icon name={step.icon} className="h-5 w-5" /></span><div><h2>{step.title}</h2><p>{step.description}</p></div></div>)}
        </section>
        <footer className="case-footer"><span>No accounts needed</span><span>Pass • Play • Repeat</span></footer>
      </main>
    </Screen>
  );
}
export default LandingPage;
