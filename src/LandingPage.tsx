import { useState } from 'react';
import { Icon } from './icons';
import { Button, Screen } from './ui';

interface LandingPageProps { onEnter: () => void; }

export default function LandingPage({ onEnter }: LandingPageProps) {
  const [showRules, setShowRules] = useState(false);
  return (
    <Screen width="wide">
      <main className="home-v2">
        <header className="home-nav">
          <a href="#home" className="home-brand" aria-label="Imposter home"><Icon name="mask" className="h-7 w-7" /> imposter<span>.</span></a>
          <button type="button" className="text-link" onClick={() => setShowRules(!showRules)} aria-expanded={showRules}>How to play</button>
        </header>
        <section id="home" className="home-hero">
          <div className="home-copy">
            <h1>One of you<br />is <span>lying.</span></h1>
            <p>Everyone knows the secret word. Except the imposter. Can you find the fake before they fool you?</p>
            <div className="home-actions">
              <Button onClick={onEnter} iconRight="arrow-right">Start a game</Button>
              <button type="button" className="text-link" onClick={() => setShowRules(!showRules)} aria-expanded={showRules}>Read the rules</button>
            </div>
            <div className="home-facts"><span>4–25 players</span><span>One phone</span><span>No sign-up</span></div>
          </div>
          <div className="home-art" aria-hidden="true">
            <div className="playing-card playing-card-back"><span>?</span></div>
            <div className="playing-card playing-card-front"><div className="playing-card-corner">I</div><Icon name="mask" className="playing-mask" /><div className="playing-card-title">IMPOSTER</div><div className="playing-card-corner bottom">I</div></div>
            <div className="playing-card playing-card-crew"><span>?</span></div>
          </div>
        </section>
        {showRules && <section className="rules-v2" aria-label="How to play">
          <div className="flex items-center justify-between gap-4"><h2>How to play</h2><button className="text-link" type="button" onClick={() => setShowRules(false)}>Close</button></div>
          <ol><li><strong>Reveal your role.</strong> Pass the phone. Crewmates see the word; imposters may get a hint.</li><li><strong>Give a clue.</strong> Take turns saying one word or short phrase. Don't say the secret word.</li><li><strong>Vote.</strong> Privately choose the most suspicious player. A tie or a leading skip vote means nobody leaves.</li><li><strong>Win.</strong> Crew wins by catching all imposters. Imposters win when they equal or outnumber the crew.</li></ol>
        </section>}
        <section className="home-how" aria-label="Game phases">
          {[['01','Reveal','Only you see your role.'],['02','Bluff','Give a clue. Read the room.'],['03','Vote','Find the imposter.']].map(([n,title,body]) => <div key={n}><span>{n}</span><h2>{title}</h2><p>{body}</p></div>)}
        </section>
      </main>
    </Screen>
  );
}
