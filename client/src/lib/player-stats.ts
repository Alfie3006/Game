export interface PlayerStats {
  totalGemsCollected: number;
  gamesPlayed: number;
  levelsCompleted: number;
  highestCombo: number;
  highestLevel: number;
  totalScore: number;
  totalMoves: number;
  perfectLevels: number;
  dailyChallengesCompleted: number;
}

const DEFAULT_STATS: PlayerStats = {
  totalGemsCollected: 0,
  gamesPlayed: 0,
  levelsCompleted: 0,
  highestCombo: 0,
  highestLevel: 0,
  totalScore: 0,
  totalMoves: 0,
  perfectLevels: 0,
  dailyChallengesCompleted: 0,
};

const STATS_KEY = 'gemMatchPlayerStats';

export function getPlayerStats(): PlayerStats {
  try {
    const saved = localStorage.getItem(STATS_KEY);
    if (saved) {
      return { ...DEFAULT_STATS, ...JSON.parse(saved) };
    }
  } catch {
    console.warn('Failed to load player stats');
  }
  return { ...DEFAULT_STATS };
}

export function savePlayerStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    console.warn('Failed to save player stats');
  }
}

const LEVEL_SCORES_KEY = 'gemMatchLevelHighScores';

export function getLevelHighScore(level: number): number {
  try {
    const saved = localStorage.getItem(LEVEL_SCORES_KEY);
    if (saved) {
      const scores = JSON.parse(saved) as Record<string, number>;
      return scores[level.toString()] || 0;
    }
  } catch {
    console.warn('Failed to load level high scores');
  }
  return 0;
}

export function setLevelHighScore(level: number, score: number): void {
  try {
    const saved = localStorage.getItem(LEVEL_SCORES_KEY);
    const scores: Record<string, number> = saved ? JSON.parse(saved) : {};
    if (score > (scores[level.toString()] || 0)) {
      scores[level.toString()] = score;
      localStorage.setItem(LEVEL_SCORES_KEY, JSON.stringify(scores));
    }
  } catch {
    console.warn('Failed to save level high score');
  }
}

export function updateStats(updates: Partial<PlayerStats>): PlayerStats {
  const current = getPlayerStats();
  const updated = { ...current };

  if (updates.totalGemsCollected !== undefined) {
    updated.totalGemsCollected += updates.totalGemsCollected;
  }
  if (updates.gamesPlayed !== undefined) {
    updated.gamesPlayed += updates.gamesPlayed;
  }
  if (updates.levelsCompleted !== undefined) {
    updated.levelsCompleted += updates.levelsCompleted;
  }
  if (updates.highestCombo !== undefined) {
    updated.highestCombo = Math.max(updated.highestCombo, updates.highestCombo);
  }
  if (updates.highestLevel !== undefined) {
    updated.highestLevel = Math.max(updated.highestLevel, updates.highestLevel);
  }
  if (updates.totalScore !== undefined) {
    updated.totalScore += updates.totalScore;
  }
  if (updates.totalMoves !== undefined) {
    updated.totalMoves += updates.totalMoves;
  }
  if (updates.perfectLevels !== undefined) {
    updated.perfectLevels += updates.perfectLevels;
  }
  if (updates.dailyChallengesCompleted !== undefined) {
    updated.dailyChallengesCompleted += updates.dailyChallengesCompleted;
  }

  savePlayerStats(updated);
  return updated;
}

export function resetPlayerStats(): void {
  try {
    localStorage.removeItem(STATS_KEY);
    localStorage.removeItem(LEVEL_SCORES_KEY);
    localStorage.removeItem('gemMatchMaxLevel');
  } catch {
    console.warn('Failed to reset player stats');
  }
}
