import { useState, useEffect, useRef, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import { GameBoard, GameBoardHandle } from "@/components/game-board";
import { GameHUD } from "@/components/game-hud";
import { Leaderboard } from "@/components/leaderboard";
import { LevelCompleteDialog } from "@/components/level-complete-dialog";
import { LevelSelector } from "@/components/level-selector";
import { TutorialOverlay } from "@/components/tutorial-overlay";
import { ObstacleTutorial } from "@/components/obstacle-tutorial";
import { AchievementToast } from "@/components/achievement-toast";
import { DailyChallengeButton } from "@/components/daily-challenge-button";
import { LoadingScreen } from "@/components/loading-screen";
import { StartMenu } from "@/components/start-menu";
import { Button } from "@/components/ui/button";
import { RefreshCcw, Grid3X3, Calendar, ArrowLeftRight, ArrowUpDown, Crosshair, Grid2X2, Sparkles, Home } from "lucide-react";
import { useScores } from "@/hooks/use-scores";
import { useSettings } from "@/lib/settings-context";
import { audio } from "@/lib/audio";
import { 
  getLevelTargets, 
  getLevelMoveLimit,
  getCrateRequirement,
  isLevelComplete, 
  calculateStarRating,
  type GemCollection,
  type GemType
} from "@/lib/game-logic";
import { updateStats, getPlayerStats, getLevelHighScore, setLevelHighScore } from "@/lib/player-stats";
import { checkAndUnlockAchievements, Achievement } from "@/lib/achievements";
import { getDailyChallenge, markDailyChallengeCompleted, isDailyChallengeCompleted } from "@/lib/daily-challenge";
import { PowerUpBar } from "@/components/powerup-bar";
import { 
  PowerUpType, 
  PowerUpInventory, 
  getCoins, 
  addCoins, 
  getPowerUpInventory, 
  usePowerUp,
  initializeFirstTimePowerups,
  calculateCoinReward
} from "@/lib/powerups";

export default function GamePage() {
  const { settings } = useSettings();
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [collected, setCollected] = useState<GemCollection>({});
  const [targets, setTargets] = useState<GemCollection>(() => getLevelTargets(1));
  const [movesRemaining, setMovesRemaining] = useState(() => getLevelMoveLimit(1));
  const [movesUsed, setMovesUsed] = useState(0);
  const [moveLimit, setMoveLimit] = useState(() => getLevelMoveLimit(1));
  const [currentCombo, setCurrentCombo] = useState(0);
  const [highestCombo, setHighestCombo] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [showLevelComplete, setShowLevelComplete] = useState(false);
  const [showLevelSelector, setShowLevelSelector] = useState(false);
  const [isDailyChallenge, setIsDailyChallenge] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showObstacleTutorial, setShowObstacleTutorial] = useState(false);
  const [unlockedAchievement, setUnlockedAchievement] = useState<Achievement | null>(null);
  const [maxUnlockedLevel, setMaxUnlockedLevel] = useState(() => {
    const saved = localStorage.getItem('gemMatchMaxLevel');
    return saved ? parseInt(saved, 10) : 1;
  });
  const [gameKey, setGameKey] = useState(0);
  const [stars, setStars] = useState(0);
  const [coins, setCoins] = useState(() => getCoins());
  const [powerUpInventory, setPowerUpInventory] = useState<PowerUpInventory>(() => getPowerUpInventory());
  const [activePowerUp, setActivePowerUp] = useState<PowerUpType | null>(null);
  const [unlimitedMoves, setUnlimitedMoves] = useState(() => localStorage.getItem('adminUnlimitedMoves') === 'true');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLevel, setLoadingLevel] = useState(1);
  const [showStartMenu, setShowStartMenu] = useState(() => {
    return !localStorage.getItem('gemMatchGameStarted');
  });
  const [cratesCollected, setCratesCollected] = useState(0);
  const [cratesRequired, setCratesRequired] = useState(() => getCrateRequirement(1));
  const levelCompleteTriggered = useRef(false);
  const comboTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const gameBoardRef = useRef<GameBoardHandle>(null);
  
  const { data: scores } = useScores();
  const [levelHighScore, setLevelHighScoreState] = useState(() => getLevelHighScore(1));
  
  useEffect(() => {
    initializeFirstTimePowerups();
    setPowerUpInventory(getPowerUpInventory());
  }, []);
  
  useEffect(() => {
    const handleCoinsChanged = () => {
      setCoins(getCoins());
    };
    const handlePowerupsChanged = () => {
      setPowerUpInventory(getPowerUpInventory());
    };
    window.addEventListener('coinsChanged', handleCoinsChanged);
    window.addEventListener('powerupsChanged', handlePowerupsChanged);
    return () => {
      window.removeEventListener('coinsChanged', handleCoinsChanged);
      window.removeEventListener('powerupsChanged', handlePowerupsChanged);
    };
  }, []);
  
  useEffect(() => {
    const handleSetLevel = (e: CustomEvent<number>) => {
      const selectedLevel = e.detail;
      setShowLevelSelector(false);
      setLoadingLevel(selectedLevel);
      setIsLoading(true);
    };
    const handleSkipLevel = () => {
      const completedCollection: GemCollection = {};
      Object.keys(targets).forEach(type => {
        completedCollection[type as GemType] = targets[type as GemType] || 0;
      });
      setCollected(completedCollection);
    };
    // Admin reshuffle is now handled directly by game-board with animation
    const handleReshuffle = () => {
      // Event is passed through to game-board component
    };
    const handleLevelsUnlocked = () => {
      setMaxUnlockedLevel(20);
    };
    
    const handleUnlimitedMovesChanged = () => {
      setUnlimitedMoves(localStorage.getItem('adminUnlimitedMoves') === 'true');
    };
    
    window.addEventListener('adminSetLevel', handleSetLevel as EventListener);
    window.addEventListener('adminSkipLevel', handleSkipLevel);
    window.addEventListener('adminReshuffle', handleReshuffle);
    window.addEventListener('adminLevelsUnlocked', handleLevelsUnlocked);
    window.addEventListener('adminUnlimitedMovesChanged', handleUnlimitedMovesChanged);
    
    return () => {
      window.removeEventListener('adminSetLevel', handleSetLevel as EventListener);
      window.removeEventListener('adminSkipLevel', handleSkipLevel);
      window.removeEventListener('adminReshuffle', handleReshuffle);
      window.removeEventListener('adminLevelsUnlocked', handleLevelsUnlocked);
      window.removeEventListener('adminUnlimitedMovesChanged', handleUnlimitedMovesChanged);
    };
  }, [targets]);

  useEffect(() => {
    localStorage.setItem('gemMatchMaxLevel', maxUnlockedLevel.toString());
  }, [maxUnlockedLevel]);

  useEffect(() => {
    if (isLevelComplete(collected, targets, cratesCollected, cratesRequired) && !levelCompleteTriggered.current && !showLevelComplete) {
      levelCompleteTriggered.current = true;
      
      const calculatedStars = calculateStarRating(movesUsed, moveLimit);
      setStars(calculatedStars);
      
      if (level >= maxUnlockedLevel && !isDailyChallenge) {
        setMaxUnlockedLevel(level + 1);
      }
      
      const totalGems = Object.values(collected).reduce((a, b) => a + (b || 0), 0);
      updateStats({
        levelsCompleted: 1,
        totalGemsCollected: totalGems,
        totalScore: score,
        highestLevel: level,
        highestCombo: highestCombo,
        perfectLevels: calculatedStars === 3 ? 1 : 0,
        dailyChallengesCompleted: isDailyChallenge ? 1 : 0,
      });

      if (isDailyChallenge) {
        markDailyChallengeCompleted();
      }
      
      if (!isDailyChallenge) {
        setLevelHighScore(level, score);
        if (score > levelHighScore) {
          setLevelHighScoreState(score);
        }
      }
      
      // Award coins for completing level (100 coins for daily challenge)
      const coinReward = isDailyChallenge ? 100 : calculateCoinReward(score, highestCombo, true);
      const newCoins = addCoins(coinReward);
      setCoins(newCoins);
      
      const { newlyUnlocked } = checkAndUnlockAchievements();
      if (newlyUnlocked.length > 0) {
        setUnlockedAchievement(newlyUnlocked[0]);
      }
      
      audio.play('levelComplete');
      
      setTimeout(() => {
        setShowLevelComplete(true);
      }, 500);
    }
  }, [collected, targets, cratesCollected, cratesRequired, level, maxUnlockedLevel, showLevelComplete, movesUsed, moveLimit, score, highestCombo, isDailyChallenge]);

  useEffect(() => {
    if (movesRemaining <= 0 && !isLevelComplete(collected, targets, cratesCollected, cratesRequired) && !isGameOver && !unlimitedMoves) {
      setIsGameOver(true);
    }
  }, [movesRemaining, collected, targets, cratesCollected, cratesRequired, isGameOver, unlimitedMoves]);

  const handleScore = (points: number) => {
    setScore(prev => prev + points);
  };

  const handleCollect = (newCollected: GemCollection) => {
    setCollected(prev => {
      const updated = { ...prev };
      for (const [type, count] of Object.entries(newCollected)) {
        updated[type as keyof GemCollection] = (updated[type as keyof GemCollection] || 0) + count;
      }
      return updated;
    });
  };

  const handleMove = () => {
    setMovesRemaining(prev => prev - 1);
    setMovesUsed(prev => prev + 1);
  };

  const handleCombo = useCallback((combo: number) => {
    setCurrentCombo(combo);
    setHighestCombo(prev => Math.max(prev, combo));
    
    if (comboTimeoutRef.current) {
      clearTimeout(comboTimeoutRef.current);
    }
    
    comboTimeoutRef.current = setTimeout(() => {
      setCurrentCombo(0);
    }, 1500);
  }, []);

  const handleShuffle = () => {
    // Could show a toast or visual indicator
  };
  
  const handleSelectPowerUp = (type: PowerUpType) => {
    if (type === 'extra_moves') {
      // Extra moves activates immediately
      if (usePowerUp(type)) {
        setMovesRemaining(prev => prev + 5);
        setPowerUpInventory(getPowerUpInventory());
        audio.play('special');
      }
    } else if (type === 'shuffle') {
      // Shuffle activates immediately
      if (usePowerUp(type)) {
        setPowerUpInventory(getPowerUpInventory());
        gameBoardRef.current?.triggerShuffle();
      }
    } else {
      // Other power-ups need gem selection
      setActivePowerUp(type);
    }
  };
  
  const handlePowerUpTrigger = (row: number, col: number) => {
    if (!activePowerUp) return;
    
    if (usePowerUp(activePowerUp)) {
      setPowerUpInventory(getPowerUpInventory());
      gameBoardRef.current?.triggerPowerUp(activePowerUp, row, col);
      setActivePowerUp(null);
    }
  };
  
  const handleCancelPowerUp = () => {
    setActivePowerUp(null);
  };

  const applyLevelState = useCallback((targetLevel: number, isDaily: boolean = false) => {
    levelCompleteTriggered.current = false;
    setActivePowerUp(null);
    setScore(0);
    setCollected({});
    setHighestCombo(0);
    setCurrentCombo(0);
    setCratesCollected(0);
    
    if (isDaily) {
      const challenge = getDailyChallenge();
      setIsDailyChallenge(true);
      setLevel(challenge.gemTypes);
      setTargets(challenge.targets);
      setMoveLimit(challenge.moveLimit);
      setMovesRemaining(challenge.moveLimit);
      setCratesRequired(0); // Daily challenges don't have crates
    } else {
      setIsDailyChallenge(false);
      setLevel(targetLevel);
      const newMoveLimit = getLevelMoveLimit(targetLevel);
      setTargets(getLevelTargets(targetLevel));
      setMoveLimit(newMoveLimit);
      setMovesRemaining(newMoveLimit);
      setLevelHighScoreState(getLevelHighScore(targetLevel));
      setCratesRequired(getCrateRequirement(targetLevel));
      if (targetLevel >= 11) {
        setShowObstacleTutorial(true);
      }
    }
    
    setMovesUsed(0);
    setIsGameOver(false);
    setShowLevelComplete(false);
    setGameKey(prev => prev + 1);
  }, []);

  const handleLoadingComplete = useCallback(() => {
    setIsLoading(false);
    applyLevelState(loadingLevel, loadingLevel === -1);
  }, [loadingLevel, applyLevelState]);

  const handleNextLevel = () => {
    const nextLevel = level + 1;
    setShowLevelComplete(false);
    setLoadingLevel(nextLevel);
    setIsLoading(true);
  };

  const handleReplayLevel = () => {
    setShowLevelComplete(false);
    setLoadingLevel(isDailyChallenge ? -1 : level);
    setIsLoading(true);
  };

  const handleSelectLevel = (selectedLevel: number) => {
    setShowLevelSelector(false);
    setLoadingLevel(selectedLevel);
    setIsLoading(true);
  };

  const handleStartDailyChallenge = () => {
    if (isDailyChallengeCompleted()) return;
    setLoadingLevel(-1);
    setIsLoading(true);
  };

  const handleRestart = () => {
    setLoadingLevel(isDailyChallenge ? -1 : level);
    setIsLoading(true);
  };

  const handleStartPlay = () => {
    localStorage.setItem('gemMatchGameStarted', 'true');
    setShowStartMenu(false);
    setLoadingLevel(maxUnlockedLevel);
    setIsLoading(true);
  };

  const handleStartLevelSelect = () => {
    localStorage.setItem('gemMatchGameStarted', 'true');
    setShowStartMenu(false);
    setShowLevelSelector(true);
  };

  const handleStartDailyChallengeFromMenu = () => {
    localStorage.setItem('gemMatchGameStarted', 'true');
    setShowStartMenu(false);
    handleStartDailyChallenge();
  };

  const handleOpenSettingsFromMenu = () => {
    localStorage.setItem('gemMatchGameStarted', 'true');
    setShowStartMenu(false);
  };

  if (showStartMenu) {
    return (
      <StartMenu
        onPlay={handleStartPlay}
        onLevelSelect={handleStartLevelSelect}
        onDailyChallenge={handleStartDailyChallengeFromMenu}
        onSettings={handleOpenSettingsFromMenu}
        maxLevel={maxUnlockedLevel}
      />
    );
  }

  if (showLevelSelector) {
    return (
      <LevelSelector
        maxUnlockedLevel={maxUnlockedLevel}
        currentLevel={level}
        onSelectLevel={handleSelectLevel}
        onBack={() => setShowLevelSelector(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100 via-slate-50 to-slate-100 dark:from-slate-900 dark:via-slate-950 dark:to-black text-slate-900 dark:text-slate-100 font-body py-8 px-4 overflow-x-hidden">
      
      <AnimatePresence>
        {isLoading && (
          <LoadingScreen 
            level={loadingLevel === -1 ? level : loadingLevel} 
            onComplete={handleLoadingComplete} 
          />
        )}
      </AnimatePresence>
      
      <TutorialOverlay onComplete={() => setShowTutorial(false)} forceShow={showTutorial} />
      
      {level >= 11 && showObstacleTutorial && (
        <ObstacleTutorial level={level} onComplete={() => setShowObstacleTutorial(false)} />
      )}
      
      <AchievementToast 
        achievement={unlockedAchievement} 
        onDismiss={() => setUnlockedAchievement(null)} 
      />
      
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-8 relative">
          <div className="absolute top-0 right-0 hidden sm:flex gap-2">
            <Button 
              variant="ghost" 
              size="icon" 
              className="rounded-full"
              onClick={() => setShowStartMenu(true)}
              data-testid="button-main-menu"
            >
              <Home className="w-5 h-5 text-muted-foreground" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="rounded-full"
              onClick={() => setShowLevelSelector(true)}
              data-testid="button-level-selector"
            >
              <Grid3X3 className="w-5 h-5 text-muted-foreground" />
            </Button>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-display font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-purple-600 mb-2 animate-float inline-block">
            {isDailyChallenge ? "Daily Challenge" : "Gem Match"}
          </h1>
          <p className="text-muted-foreground font-medium">
            {isDailyChallenge 
              ? "Complete today's challenge for 100 coins!" 
              : "Match gems to collect them • Fill all targets to level up"
            }
          </p>
        </header>

        <div className="grid lg:grid-cols-[1fr_350px] gap-8 items-start">
          
          <div className="flex flex-col items-center">
            <GameHUD 
              score={score} 
              level={level} 
              highScore={Math.max(score, levelHighScore)}
              collected={collected}
              targets={targets}
              movesRemaining={movesRemaining}
              currentCombo={currentCombo}
              unlimitedMoves={unlimitedMoves}
              cratesCollected={cratesCollected}
              cratesRequired={cratesRequired}
            />
            
            <PowerUpBar
              coins={coins}
              inventory={powerUpInventory}
              activePowerUp={activePowerUp}
              onSelectPowerUp={handleSelectPowerUp}
              onCancelPowerUp={handleCancelPowerUp}
              onCoinsChange={() => {
                setCoins(getCoins());
                setPowerUpInventory(getPowerUpInventory());
              }}
              disabled={isGameOver || (movesRemaining <= 0 && !unlimitedMoves) || isLevelComplete(collected, targets, cratesCollected, cratesRequired)}
            />
            
            <div className="relative">
              <GameBoard 
                ref={gameBoardRef}
                key={gameKey}
                onScore={handleScore}
                onCollect={handleCollect}
                onMove={handleMove}
                onCombo={handleCombo}
                onShuffle={handleShuffle}
                onCrateCollected={() => setCratesCollected(prev => prev + 1)}
                isGameOver={isGameOver || (movesRemaining <= 0 && !unlimitedMoves) || isLevelComplete(collected, targets, cratesCollected, cratesRequired)}
                level={level}
                soundEnabled={settings.soundEnabled}
                activePowerUp={activePowerUp}
                onPowerUpTrigger={handlePowerUpTrigger}
              />
            </div>

            <div className="mt-8 flex flex-wrap gap-4 justify-center">
              {!isDailyChallenge && <DailyChallengeButton onStart={handleStartDailyChallenge} />}
              <Button 
                variant="outline"
                onClick={() => setShowLevelSelector(true)}
                className="font-bold border-2 sm:hidden"
                data-testid="button-level-selector-mobile"
              >
                <Grid3X3 className="w-4 h-4 mr-2" /> Levels
              </Button>
              <Button 
                size="lg" 
                onClick={handleRestart}
                className="font-bold bg-primary shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all"
                data-testid="button-restart"
              >
                <RefreshCcw className="w-4 h-4 mr-2" /> Restart
              </Button>
            </div>
          </div>

          <div className="hidden lg:block sticky top-8">
            <Leaderboard />
            
            <div className="mt-6 p-6 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800">
              <h4 className="font-display font-bold text-blue-700 dark:text-blue-300 mb-2">How to Play</h4>
              <ul className="text-sm space-y-2 text-slate-600 dark:text-slate-300 list-disc list-inside">
                <li>Swap adjacent gems to match 3 or more</li>
                <li>Collect required gems to complete the level</li>
                <li>Watch your move count - plan carefully!</li>
                <li>Chain combos for bonus points</li>
                <li>Wait 5 seconds for a hint</li>
              </ul>
            </div>
            
            <div className="mt-4 p-6 bg-purple-50 dark:bg-purple-900/20 rounded-xl border border-purple-100 dark:border-purple-800">
              <h4 className="font-display font-bold text-purple-700 dark:text-purple-300 mb-3">Special Abilities</h4>
              <div className="text-sm space-y-2 text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <div className="bg-cyan-500 rounded-full p-1 shadow-[0_0_8px_#06b6d4]">
                    <ArrowLeftRight className="w-3 h-3 text-white" />
                  </div>
                  <span><strong>Row Clear</strong> - Clears entire row (match 4 horizontal)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="bg-lime-500 rounded-full p-1 shadow-[0_0_8px_#84cc16]">
                    <ArrowUpDown className="w-3 h-3 text-white" />
                  </div>
                  <span><strong>Column Clear</strong> - Clears entire column (match 4 vertical)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="bg-orange-500 rounded-full p-1 shadow-[0_0_8px_#f97316]">
                    <Crosshair className="w-3 h-3 text-white" />
                  </div>
                  <span><strong>Radial Blast</strong> - Clears 3×3 area (match 5+)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="bg-fuchsia-500 rounded-full p-1 shadow-[0_0_8px_#d946ef]">
                    <Grid2X2 className="w-3 h-3 text-white" />
                  </div>
                  <span><strong>Square Burst</strong> - Clears 2×2 + 3 random same-color (match 2×2)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="bg-gradient-to-br from-yellow-400 to-amber-500 rounded-full p-1 shadow-[0_0_8px_#fbbf24]">
                    <Sparkles className="w-3 h-3 text-white" />
                  </div>
                  <span><strong>Color Clear</strong> - Clears all gems of same color (match T/L shape)</span>
                </div>
              </div>
            </div>
            
          </div>
          
          <div className="lg:hidden w-full">
            <Leaderboard />
          </div>

        </div>
      </div>

      <LevelCompleteDialog
        open={showLevelComplete}
        onOpenChange={setShowLevelComplete}
        level={level}
        score={score}
        stars={stars}
        movesUsed={movesUsed}
        moveLimit={moveLimit}
        onNextLevel={handleNextLevel}
        onReplay={handleReplayLevel}
        onLevelSelect={() => {
          setShowLevelComplete(false);
          setShowLevelSelector(true);
        }}
        isDailyChallenge={isDailyChallenge}
      />
    </div>
  );
}
