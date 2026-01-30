export type PowerUpType = 'clear_row' | 'clear_column' | 'clear_color' | 'extra_moves' | 'shuffle';

export interface PowerUp {
  id: PowerUpType;
  name: string;
  description: string;
  cost: number;
  icon: string;
}

export const POWERUPS: PowerUp[] = [
  {
    id: 'clear_row',
    name: 'Row Blast',
    cost: 50,
    description: 'Clear an entire row of your choice',
    icon: 'arrow-left-right',
  },
  {
    id: 'clear_column',
    name: 'Column Blast',
    cost: 50,
    description: 'Clear an entire column of your choice',
    icon: 'arrow-up-down',
  },
  {
    id: 'clear_color',
    name: 'Color Bomb',
    cost: 100,
    description: 'Clear all gems of one color',
    icon: 'sparkles',
  },
  {
    id: 'extra_moves',
    name: 'Moves',
    cost: 30,
    description: 'Add 5 extra moves',
    icon: '+5',
  },
  {
    id: 'shuffle',
    name: 'Shuffle',
    cost: 40,
    description: 'Shuffle the board for new possibilities',
    icon: 'shuffle',
  },
];

const COINS_KEY = 'gemMatchCoins';
const POWERUPS_KEY = 'gemMatchPowerups';
const FIRST_TIME_KEY = 'gemMatchFirstTimePowerups';

export interface PowerUpInventory {
  clear_row: number;
  clear_column: number;
  clear_color: number;
  extra_moves: number;
  shuffle: number;
}

export function getCoins(): number {
  try {
    const saved = localStorage.getItem(COINS_KEY);
    if (saved) {
      return parseInt(saved, 10) || 0;
    }
  } catch {
    console.warn('Failed to load coins');
  }
  return 0;
}

export function setCoins(coins: number): void {
  try {
    localStorage.setItem(COINS_KEY, coins.toString());
  } catch {
    console.warn('Failed to save coins');
  }
}

export function addCoins(amount: number): number {
  const current = getCoins();
  const newTotal = current + amount;
  setCoins(newTotal);
  return newTotal;
}

export function getPowerUpInventory(): PowerUpInventory {
  try {
    const saved = localStorage.getItem(POWERUPS_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    console.warn('Failed to load power-ups');
  }
  return { clear_row: 0, clear_column: 0, clear_color: 0, extra_moves: 0, shuffle: 0 };
}

export function savePowerUpInventory(inventory: PowerUpInventory): void {
  try {
    localStorage.setItem(POWERUPS_KEY, JSON.stringify(inventory));
  } catch {
    console.warn('Failed to save power-ups');
  }
}

export function usePowerUp(type: PowerUpType): boolean {
  const inventory = getPowerUpInventory();
  if (inventory[type] > 0) {
    inventory[type]--;
    savePowerUpInventory(inventory);
    return true;
  }
  return false;
}

export function buyPowerUp(type: PowerUpType): boolean {
  const powerup = POWERUPS.find(p => p.id === type);
  if (!powerup) return false;
  
  const coins = getCoins();
  if (coins >= powerup.cost) {
    setCoins(coins - powerup.cost);
    const inventory = getPowerUpInventory();
    inventory[type]++;
    savePowerUpInventory(inventory);
    return true;
  }
  return false;
}

export function addPowerUp(type: PowerUpType, count: number = 1): void {
  const inventory = getPowerUpInventory();
  inventory[type] += count;
  savePowerUpInventory(inventory);
}

export function initializeFirstTimePowerups(): boolean {
  try {
    const hasInitialized = localStorage.getItem(FIRST_TIME_KEY);
    if (!hasInitialized) {
      const starterInventory: PowerUpInventory = {
        clear_row: 1,
        clear_column: 1,
        clear_color: 1,
        extra_moves: 1,
        shuffle: 1,
      };
      savePowerUpInventory(starterInventory);
      localStorage.setItem(FIRST_TIME_KEY, 'true');
      return true;
    }
  } catch {
    console.warn('Failed to initialize first-time power-ups');
  }
  return false;
}

export function calculateCoinReward(score: number, combo: number, levelCompleted: boolean): number {
  let coins = 0;
  coins += Math.floor(score / 100);
  if (combo >= 3) coins += combo;
  if (levelCompleted) coins += 10;
  return coins;
}

export function resetPowerups(): void {
  try {
    localStorage.removeItem(COINS_KEY);
    localStorage.removeItem(POWERUPS_KEY);
    localStorage.removeItem(FIRST_TIME_KEY);
  } catch {
    console.warn('Failed to reset powerups');
  }
}
