import { useState } from 'react';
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

  const handleEnterGame = () => {
    setCurrentScreen('mode-selection');
  };

  const handleSelectMode = (mode: GameMode) => {
    setGameMode(mode);
    setCurrentScreen('game-config');
  };

  const handleConfigContinue = (config: GameConfig) => {
    setGameConfig(config);
    setCurrentScreen('player-entry');
  };

  const handlePlayersContinue = (names: string[]) => {
    setPlayerNames(names);
    setCurrentScreen('word-pack');
  };

  const handlePackSelect = async (pack: WordPack) => {
    setLoading(true);

    try {
      const data = pack.id.startsWith('custom-')
        ? await generateCustomWordPack(pack.name)
        : await generateWordFromPack(pack);

      setWordData({
        word: data.word,
        description: data.description,
        hint: data.imposterHint,
      });

      setCurrentScreen('role-assignment');
    } catch (error) {
      console.error('Error generating word:', error);
      window.alert('Failed to generate a word. Please try another pack.');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleAssignmentComplete = (assignedPlayers: Player[]) => {
    setPlayers(assignedPlayers);
    setCurrentScreen('game-timer');
  };

  const handleTimerEnd = () => {
    setCurrentScreen('voting');
  };

  const handleVotingComplete = (votedOutPlayer: Player | null) => {
    if (!votedOutPlayer) {
      setCurrentScreen('game-timer');
      return;
    }

    const updatedPlayers = players.map((player) =>
      player.id === votedOutPlayer.id ? { ...player, isAlive: false } : player,
    );
    setPlayers(updatedPlayers);

    const aliveImposters = updatedPlayers.filter((player) => player.role === 'imposter' && player.isAlive);
    const aliveCrewmates = updatedPlayers.filter((player) => player.role === 'crewmate' && player.isAlive);

    if (aliveImposters.length === 0 || aliveImposters.length >= aliveCrewmates.length) {
      setCurrentScreen('game-over');
      return;
    }

    setCurrentScreen('game-timer');
  };

  const handleEndGame = () => {
    setCurrentScreen('game-over');
  };

  const resetGame = () => {
    setPlayers([]);
    setPlayerNames([]);
    setWordData(null);
    setGameConfig(null);
    setCurrentScreen('mode-selection');
  };

  const aliveImposters = players.filter((player) => player.role === 'imposter' && player.isAlive);
  const aliveCrewmates = players.filter((player) => player.role === 'crewmate' && player.isAlive);
  const finalWinner =
    players.length === 0
      ? 'No result yet'
      : aliveImposters.length === 0
        ? 'Crewmates win'
        : aliveImposters.length >= aliveCrewmates.length
          ? 'Imposters win'
          : 'Game ended early';

  return (
    <>
      {currentScreen === 'landing' ? <LandingPage onEnter={handleEnterGame} /> : null}

      {currentScreen === 'mode-selection' ? <ModeSelection onSelectMode={handleSelectMode} /> : null}

      {currentScreen === 'game-config' && gameMode ? (
        <GameConfigComponent
          onContinue={handleConfigContinue}
          onBack={() => setCurrentScreen('mode-selection')}
        />
      ) : null}

      {currentScreen === 'player-entry' && gameConfig ? (
        <PlayerEntry
          config={gameConfig}
          onContinue={handlePlayersContinue}
          onBack={() => setCurrentScreen('game-config')}
        />
      ) : null}

      {currentScreen === 'word-pack' ? (
        <WordPackSelection
          onSelectPack={handlePackSelect}
          onBack={() => setCurrentScreen('player-entry')}
        />
      ) : null}

      {loading ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4 text-white backdrop-blur-xl">
          <Panel className="w-full max-w-md p-8 text-center">
            <div className="mx-auto mb-6 h-16 w-16 animate-spin rounded-full border-4 border-amber-300 border-t-transparent" />
            <h2 className="font-display text-4xl text-white">Building the secret</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Generating a word and a safer imposter hint for this round.
            </p>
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
          onComplete={handleRoleAssignmentComplete}
        />
      ) : null}

      {currentScreen === 'game-timer' && gameConfig ? (
        <GameTimer
          players={players}
          discussionTime={gameConfig.discussionTime}
          onTimerEnd={handleTimerEnd}
        />
      ) : null}

      {currentScreen === 'voting' ? (
        <VotingPhase
          players={players}
          onVotingComplete={handleVotingComplete}
          onEndGame={handleEndGame}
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
                <p className="mt-4 text-sm leading-6 text-slate-300">{wordData?.description}</p>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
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

              <Button onClick={resetGame} icon="refresh" className="mt-6 w-full py-4 text-base">
                Play again
              </Button>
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
            </Panel>
          </div>
        </Screen>
      ) : null}
    </>
  );
}

export default App;
