import { GemType, GEM_TYPES, GemCollection } from './game-logic';

function seededRandom(seed: number): () => number {
  return function() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
}

function getDailySeed(): number {
  const today = new Date();
  const dateString = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  let hash = 0;
  for (let i = 0; i < dateString.length; i++) {
    const char = dateString.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

export interface DailyChallenge {
  seed: number;
  date: string;
  boardSize: number;
  gemTypes: number;
  moveLimit: number;
  targets: GemCollection;
  bonusMultiplier: number;
}

export function getTodayDateString(): string {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

export function getDailyChallenge(): DailyChallenge {
  const seed = getDailySeed();
  const random = seededRandom(seed);
  
  const boardSize = 7 + Math.floor(random() * 3);
  const gemTypes = 4 + Math.floor(random() * 3);
  const moveLimit = 20 + Math.floor(random() * 15);
  const baseTarget = 15 + Math.floor(random() * 10);
  
  const activeTypes = GEM_TYPES.slice(0, gemTypes);
  const targets: GemCollection = {};
  activeTypes.forEach(type => {
    targets[type] = baseTarget + Math.floor(random() * 5);
  });

  return {
    seed,
    date: getTodayDateString(),
    boardSize,
    gemTypes,
    moveLimit,
    targets,
    bonusMultiplier: 1,
  };
}

export function createSeededBoard(seed: number, size: number, gemTypes: number): GemType[][] {
  const random = seededRandom(seed);
  const availableTypes = GEM_TYPES.slice(0, gemTypes);
  const board: GemType[][] = [];

  for (let r = 0; r < size; r++) {
    const row: GemType[] = [];
    for (let c = 0; c < size; c++) {
      let type = availableTypes[Math.floor(random() * availableTypes.length)];
      
      let attempts = 0;
      while (
        attempts < 10 &&
        ((c >= 2 && row[c - 1] === type && row[c - 2] === type) ||
         (r >= 2 && board[r - 1][c] === type && board[r - 2][c] === type))
      ) {
        type = availableTypes[Math.floor(random() * availableTypes.length)];
        attempts++;
      }
      row.push(type);
    }
    board.push(row);
  }

  return board;
}

const DAILY_COMPLETED_KEY = 'gemMatchDailyCompleted';

export function isDailyChallengeCompleted(): boolean {
  try {
    const saved = localStorage.getItem(DAILY_COMPLETED_KEY);
    if (saved) {
      return saved === getTodayDateString();
    }
  } catch {
    console.warn('Failed to check daily challenge status');
  }
  return false;
}

export function markDailyChallengeCompleted(): void {
  try {
    localStorage.setItem(DAILY_COMPLETED_KEY, getTodayDateString());
  } catch {
    console.warn('Failed to mark daily challenge as completed');
  }
}

export function resetDailyChallengeCompleted(): void {
  try {
    localStorage.removeItem(DAILY_COMPLETED_KEY);
  } catch {
    console.warn('Failed to reset daily challenge status');
  }
}
