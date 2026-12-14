import { BackButton, Button, Screen } from './ui';

interface ModeSelectionProps {
  onSelectMode: (mode: 'local' | 'online' | 'ai') => void;
  onBack: () => void;
}

const modes = [
  { id: 'local', title: 'Classic', description: 'The original game. A balanced round with an imposter hint.', detail: '6 players · 2 min' },
  { id: 'online', title: 'Quick round', description: 'Shorter discussion and a smaller group. Great for a quick game.', detail: '5 players · 90 sec' },
  { id: 'ai', title: 'No hints', description: 'The imposter has to bluff without any clue. A harder challenge.', detail: '6 players · 2 min' },
] as const;

export default function ModeSelection({ onSelectMode, onBack }: ModeSelectionProps) {
  return (
    <Screen width="regular">
      <div className="flow-v2">
        <BackButton onClick={onBack} label="Home" />
        <header className="flow-heading"><h1>Choose a game</h1><p>All modes use one phone. You can adjust the rules next.</p></header>
        <div className="mode-grid-v2">
          {modes.map((mode, index) => <article key={mode.id} className={'mode-card-v2 '+(index===0?'mode-featured':'')}>
            <div className="mode-number">0{index+1}</div><h2>{mode.title}</h2><p>{mode.description}</p><small>{mode.detail}</small>
            <Button onClick={() => onSelectMode(mode.id)} tone={index===0?'primary':'secondary'} iconRight="arrow-right">Select</Button>
          </article>)}
        </div>
      </div>
    </Screen>
  );
}
