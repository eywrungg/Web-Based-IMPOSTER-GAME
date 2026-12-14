import { useEffect, useState, useCallback, useRef } from 'react';
import LandingPage from './LandingPage';
import ModeSelection from './ModeSelection';
import GameConfigComponent from './GameConfig';
import type { GameConfig } from './GameConfig';
import PlayerEntry from './PlayerEntry';
import WordPackSelection from './WordPackSelection';
import RoleAssignment from './RoleAssignment';
import GameTimer from './GameTimer';
import VotingPhase from './VotingPhase';
import type { Player, WordPack } from './types';
import { generateCustomWordPack, generateWordFromPack } from './geminiService';
import { Icon } from './icons';
import { applyElimination, getWinner, addRoundScore } from './gameRules';
import { Button, IconBadge, Panel, Screen, StatCard } from './ui';

type ScreenName =
  | 'landing'
  | 'mode-selection'
  | 'game-config'
  | 'player-entry'
  | 'word-pack'
  | 'role-assignment'
  | 'game-timer'
  | 'voting'
  | 'game-over';

type GameMode = 'local' | 'online' | 'ai';

function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenName>('landing');
  const [gameMode, setGameMode] = useState<GameMode | null>(null);
  const [gameConfig, setGameConfig] = useState<GameConfig | null>(null);
  const [playerNames, setPlayerNames] = useState<string[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [wordData, setWordData] = useState<{ word: string; description: string; hint: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [generationStage,setGenerationStage]=useState('Finding a familiar word and hint');
  const [generationPercent,setGenerationPercent]=useState<number|undefined>(undefined);
  const generation=useRef<AbortController|null>(null);
  const [lastPack, setLastPack] = useState<WordPack | null>(null);
  const [generationError, setGenerationError] = useState('');
  const [scores,setScores]=useState<Record<string,number>>(()=>Object.create(null));
  const [draftNames,setDraftNames]=useState<string[]>([]);
  const [completedRounds,setCompletedRounds]=useState(0);
  const [isManual,setIsManual]=useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, [currentScreen]);

  const handleEnterGame = () => {
    setCurrentScreen('mode-selection');
  };

  const handleSelectMode = (mode: GameMode) => {
    if(gameMode!==mode)setGameConfig(null);
    setGameMode(mode);
    setCurrentScreen('game-config');
  };

  const handleConfigContinue = (config: GameConfig) => {
    setGameConfig(config);
    setCurrentScreen('player-entry');
  };

  const handlePlayersContinue = (names: string[]) => {
    if(names.length!==playerNames.length || names.some(n=>!playerNames.includes(n))){setScores(Object.create(null));setCompletedRounds(0);}
    setPlayerNames(names);
    setDraftNames(names);
    setCurrentScreen('word-pack');
  };

  const handlePackSelect = async (pack: WordPack) => {
    if (generation.current) return;
    const controller=new AbortController();
    generation.current=controller;
    setGenerationStage(pack.preferLocal?'Preparing on-device AI':'Finding a familiar word and hint');
    setGenerationPercent(undefined);
    setLoading(true);
    setGenerationError('');
    try {
      const data = pack.id.startsWith('custom-')
        ? await generateCustomWordPack(pack.name,{preferLocal:pack.preferLocal,signal:controller.signal,onProgress:(stage,percent)=>{if(!controller.signal.aborted){setGenerationStage(stage);setGenerationPercent(percent);}}})
        : await generateWordFromPack(pack);

      if(controller.signal.aborted)return;
      setLastPack(pack);
      setIsManual(false);
      setWordData({
        word: data.word,
        description: data.description,
        hint: data.imposterHint,
      });

      setCurrentScreen('role-assignment');
    } catch (error) {
      if(controller.signal.aborted)return;
      console.error('Error generating word:', error);
      setGenerationError('Could not find a suitable word right now. Retry your topic or make it more specific.');
    } finally {
      if(generation.current===controller){generation.current=null;setLoading(false);}
    }
  };

  const handleRoleAssignmentComplete = (assignedPlayers: Player[]) => {
    setPlayers(assignedPlayers);
    setCurrentScreen('game-timer');
  };

  const handleTimerEnd = useCallback(() => { setCurrentScreen('voting'); }, []);

  const finishRound = (finalPlayers: Player[]) => {
    const winner=getWinner(finalPlayers);
    setPlayers(finalPlayers);
    if(winner){setScores(old=>addRoundScore(old,finalPlayers,winner));setCompletedRounds(n=>n+1);}
    setCurrentScreen('game-over');
  };

  const handleVotingComplete = (votedOutPlayer: Player | null) => {
    const updated=applyElimination(players,votedOutPlayer);
    if(getWinner(updated)){finishRound(updated);return;}
    setPlayers(updated);
    setCurrentScreen('game-timer');
  };

  const handleEndGame = () => finishRound(players);
  const handleManual = (word: string, hint: string) => {
    setLastPack(null);
    setIsManual(true);
    setWordData({word,hint,description:''});
    setGenerationError('');
    setCurrentScreen('role-assignment');
  };

  const resetGame = () => {
    setPlayers([]);
    setScores(Object.create(null));
    setCompletedRounds(0);
    setIsManual(false);
    setPlayerNames([]);
    setDraftNames([]);
    setWordData(null);
    setGameConfig(null);
    setLastPack(null);
    setGenerationError('');
    setCurrentScreen('landing');
  };

  const winner=getWinner(players);
  const finalWinner=winner==='crewmate'?'Crewmates win':winner==='imposter'?'Imposters win':'Game ended early';

  return (
    <>
      {currentScreen === 'landing' ? <LandingPage onEnter={handleEnterGame} /> : null}

      {currentScreen === 'mode-selection' ? <ModeSelection onSelectMode={handleSelectMode} onBack={()=>setCurrentScreen('landing')} /> : null}

      {currentScreen === 'game-config' && gameMode ? (
        <GameConfigComponent
          initialConfig={gameConfig}
          mode={gameMode}
          onContinue={handleConfigContinue}
          onBack={config=>{setGameConfig(config);setCurrentScreen('mode-selection');}}
        />
      ) : null}

      {currentScreen === 'player-entry' && gameConfig ? (
        <PlayerEntry
          config={gameConfig}
          initialNames={draftNames.length?draftNames:playerNames}
          onContinue={handlePlayersContinue}
          onBack={names=>{setDraftNames(names);setCurrentScreen('game-config');}}
        />
      ) : null}

      {currentScreen === 'word-pack' ? (
        <WordPackSelection
          onSelectPack={handlePackSelect}
          onManual={handleManual}
          requiresHint={gameConfig?.showHint!==false}
          onBack={() => setCurrentScreen('player-entry')}
        />
      ) : null}

      {generationError && !loading ? <div role="alert" className="game-error-toast"><span>{generationError}</span><Button tone="secondary" onClick={()=>setGenerationError('')}>Dismiss</Button></div> : null}

      {loading ? (
        <div role="status" aria-live="polite" className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 px-4 text-white">
          <Panel className="w-full max-w-md p-8 text-center">
            <div className="mx-auto mb-6 h-16 w-16 animate-spin rounded-full border-4 border-amber-300 border-t-transparent" />
            <h2 className="font-display text-4xl text-white">Building the secret</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              {generationStage}
            </p>
            {generationPercent!==undefined&&<div className="mt-4"><progress className="local-ai-progress" max={100} value={generationPercent}/><p className="mt-1 text-sm text-slate-300">{generationPercent}%</p></div>}
            <Button tone="secondary" className="mt-5 w-full" onClick={()=>{generation.current?.abort();generation.current=null;setLoading(false);}}>Cancel</Button>
          </Panel>
        </div>
      ) : null}

      {currentScreen === 'role-assignment' && gameConfig && wordData ? (
        <RoleAssignment
          players={playerNames}
          imposterCount={gameConfig.imposterCount}
          word={wordData.word}
          wordDescription={wordData.description}
          imposterHint={wordData.hint}
          showHint={gameConfig.showHint!==false}
          showDescription={gameConfig.showDescription!==false}
          onExit={()=>{if(window.confirm('End this round and return to categories?')){setWordData(null);setCurrentScreen('word-pack');}}}
          onComplete={handleRoleAssignmentComplete}
        />
      ) : null}

      {currentScreen === 'game-timer' && gameConfig ? (
        <GameTimer
          players={players}
          discussionTime={gameConfig.discussionTime}
          onTimerEnd={handleTimerEnd}
          onExit={()=>{if(window.confirm('End this round?'))handleEndGame();}}
        />
      ) : null}

      {currentScreen === 'voting' ? (
        <VotingPhase
          players={players}
          onVotingComplete={handleVotingComplete}
          onEndGame={target=>finishRound(applyElimination(players,target))}
          onBack={()=>{if(window.confirm('Discard these votes and return to discussion?'))setCurrentScreen('game-timer');}}
        />
      ) : null}

      {currentScreen === 'game-over' ? (
        <Screen width="wide">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <Panel className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Final reveal</div>
                  <h1 className="mt-3 break-words font-display text-5xl leading-none text-white sm:text-7xl">
                    {finalWinner}
                  </h1>
                </div>
                <IconBadge icon={finalWinner.includes('Imposters') ? 'mask' : 'crown'} />
              </div>

              <div className="mt-8 rounded-[28px] border border-amber-200/20 bg-amber-300/[0.08] p-5">
                <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Secret word</div>
                <div className="mt-3 break-words font-display text-4xl leading-tight text-amber-100 sm:text-5xl sm:leading-none">
                  {wordData?.word ?? 'Unknown'}
                </div>
                {wordData?.description&&<p className="mt-4 text-sm leading-6 text-slate-300">{wordData.description}</p>}
                {gameConfig?.showHint!==false&&wordData?.hint&&<p className="mt-2 text-sm text-slate-400">Imposter hint: {wordData.hint}</p>}
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2">
                <StatCard icon="users" label="Players" value={players.length} />
                <StatCard
                  icon="mask"
                  label="Imposters"
                  value={players.filter((player) => player.role === 'imposter').length}
                  accent="text-red-300"
                />
                <StatCard
                  icon="shield"
                  label="Crewmates"
                  value={players.filter((player) => player.role === 'crewmate').length}
                  accent="text-emerald-300"
                />
              </div>

              <div className="mt-6 grid gap-3">
                <Button disabled={loading} onClick={()=>{if(lastPack&&!isManual)void handlePackSelect(lastPack);else setCurrentScreen('word-pack');}}>Play again · same group</Button>
                <Button tone="secondary" onClick={()=>setCurrentScreen('word-pack')}>Change category</Button>
                <Button tone="secondary" onClick={()=>setCurrentScreen('game-config')}>Edit game settings</Button>
                <Button tone="ghost" onClick={resetGame}>Home</Button>
              </div>
            </Panel>

            <Panel className="p-4 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Role board</div>
                  <h2 className="mt-2 font-display text-3xl text-white">Who was who</h2>
                </div>
                <IconBadge icon="layers" />
              </div>

              <div className="grid max-h-[68vh] gap-3 overflow-y-auto pr-1 custom-scrollbar">
                {players.map((player) => (
                  <div
                    key={player.id}
                    className={`flex items-center justify-between gap-4 rounded-2xl border p-4 ${
                      player.role === 'imposter'
                        ? 'border-red-300/25 bg-red-500/[0.09]'
                        : 'border-emerald-300/20 bg-emerald-500/[0.07]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-white">{player.name}</div>
                      <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                        {player.isAlive ? 'Survived' : 'Eliminated'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Icon name={player.role === 'imposter' ? 'mask' : 'shield'} className="h-4 w-4" />
                      {player.role === 'imposter' ? 'Imposter' : 'Crewmate'}
                    </div>
                  </div>
                ))}
              </div>
              <section className="mt-6 border-t border-white/10 pt-5"><h2 className="font-display text-2xl">Session scores</h2><p className="mt-1 text-sm text-slate-400">{completedRounds} completed round{completedRounds===1?'':'s'} · 1 point per player on the winning team.</p><div className="mt-3 grid gap-2">{[...playerNames].sort((a,b)=>(scores[b]??0)-(scores[a]??0)).map(name=><div className="score-row" key={name}><span>{name}</span><strong>{scores[name]??0}</strong></div>)}</div></section>
            </Panel>
          </div>
        </Screen>
      ) : null}
    </>
  );
}

export default App;
