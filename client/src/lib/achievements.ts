import { getPlayerStats, PlayerStats } from './player-stats';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: (stats: PlayerStats) => boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_match',
    name: 'First Steps',
    description: 'Complete your first level',
    icon: 'target',
    condition: (stats) => stats.levelsCompleted >= 1,
  },
  {
    id: 'combo_master',
    name: 'Combo Master',
    description: 'Achieve a 5x combo',
    icon: 'zap',
    condition: (stats) => stats.highestCombo >= 5,
  },
  {
    id: 'gem_collector',
    name: 'Gem Collector',
    description: 'Collect 500 gems total',
    icon: 'gem',
    condition: (stats) => stats.totalGemsCollected >= 500,
  },
  {
    id: 'gem_hoarder',
    name: 'Gem Hoarder',
    description: 'Collect 2000 gems total',
    icon: 'trophy',
    condition: (stats) => stats.totalGemsCollected >= 2000,
  },
  {
    id: 'level_5',
    name: 'Rising Star',
    description: 'Reach level 5',
    icon: 'star',
    condition: (stats) => stats.highestLevel >= 5,
  },
  {
    id: 'level_10',
    name: 'Expert Player',
    description: 'Reach level 10',
    icon: 'medal',
    condition: (stats) => stats.highestLevel >= 10,
  },
  {
    id: 'perfectionist',
    name: 'Perfectionist',
    description: 'Complete a level with 3 stars',
    icon: 'sparkles',
    condition: (stats) => stats.perfectLevels >= 1,
  },
  {
    id: 'high_scorer',
    name: 'High Scorer',
    description: 'Accumulate 10,000 total score',
    icon: 'bar-chart',
    condition: (stats) => stats.totalScore >= 10000,
  },
  {
    id: 'daily_warrior',
    name: 'Daily Warrior',
    description: 'Complete a daily challenge',
    icon: 'calendar',
    condition: (stats) => stats.dailyChallengesCompleted >= 1,
  },
  {
    id: 'combo_legend',
    name: 'Combo Legend',
    description: 'Achieve a 10x combo',
    icon: 'flame',
    condition: (stats) => stats.highestCombo >= 10,
  },
  {
    id: 'five_perfect',
    name: 'Star Collector',
    description: 'Complete 5 levels with 3 stars',
    icon: 'stars',
    condition: (stats) => stats.perfectLevels >= 5,
  },
];

const UNLOCKED_KEY = 'gemMatchUnlockedAchievements';

export function getUnlockedAchievements(): string[] {
  try {
    const saved = localStorage.getItem(UNLOCKED_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    console.warn('Failed to load achievements');
  }
  return [];
}

export function saveUnlockedAchievements(unlocked: string[]): void {
  try {
    localStorage.setItem(UNLOCKED_KEY, JSON.stringify(unlocked));
  } catch {
    console.warn('Failed to save achievements');
  }
}

export function checkAndUnlockAchievements(): { newlyUnlocked: Achievement[], allUnlocked: string[] } {
  const stats = getPlayerStats();
  const currentUnlocked = getUnlockedAchievements();
  const newlyUnlocked: Achievement[] = [];

  for (const achievement of ACHIEVEMENTS) {
    if (!currentUnlocked.includes(achievement.id) && achievement.condition(stats)) {
      newlyUnlocked.push(achievement);
      currentUnlocked.push(achievement.id);
    }
  }

  if (newlyUnlocked.length > 0) {
    saveUnlockedAchievements(currentUnlocked);
  }

  return { newlyUnlocked, allUnlocked: currentUnlocked };
}

export function resetAchievements(): void {
  try {
    localStorage.removeItem(UNLOCKED_KEY);
  } catch {
    console.warn('Failed to reset achievements');
  }
}
