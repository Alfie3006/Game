import { Gem as GemIcon, Flame, Snowflake, Cherry, Crown, Clover, LucideIcon } from "lucide-react";

export type GemType = 'ruby' | 'flame' | 'ice' | 'cherry' | 'crown' | 'clover';
export type SpecialAbility = 'row' | 'column' | 'radial' | 'color' | 'square';

// Obstacle types for advanced levels
export type ObstacleType = 'rock' | 'ice_layer' | 'chain' | 'crate' | 'honey' | 'slime' | 'portal' | 'conveyor';

export interface Obstacle {
  type: ObstacleType;
  layers?: number; // For ice blocks (1-3 layers)
  portalId?: string; // For linked portals
  direction?: 'left' | 'right'; // For conveyor belts
}

export interface Gem {
  id: string;
  type: GemType;
  row: number;
  col: number;
  isMatched?: boolean;
  special?: SpecialAbility;
  isHinted?: boolean;
  inactive?: boolean;
  obstacle?: Obstacle; // Obstacle on this tile
  isRock?: boolean; // Immovable rock tile
  isCrate?: boolean; // Crate that must drop to bottom
}

export const GEM_TYPES: GemType[] = ['ruby', 'flame', 'ice', 'cherry', 'crown', 'clover'];

export function getGemPoolSize(level: number): number {
  if (level >= 5) return 6;
  if (level >= 3) return 5;
  return 4;
}

export function getActiveGemTypes(level: number): GemType[] {
  const poolSize = getGemPoolSize(level);
  return GEM_TYPES.slice(0, poolSize);
}

export function getRandomGemType(level: number = 1): GemType {
  const poolSize = getGemPoolSize(level);
  return GEM_TYPES[Math.floor(Math.random() * Math.min(poolSize, GEM_TYPES.length))];
}

export type GemCollection = Partial<Record<GemType, number>>;

export function getLevelTargets(level: number): GemCollection {
  const activeTypes = getActiveGemTypes(level);
  const config = getLevelConfig(level);
  const baseTarget = 8 + (level * 4);
  
  // Calculate difficulty multiplier based on shape
  // Shaped levels have fewer active tiles, making gem collection harder
  let difficultyMultiplier = 1.0;
  if (config.shape !== 'square') {
    const mask = generateShapeMask(config.size, config.shape);
    const totalTiles = config.size * config.size;
    const activeTiles = mask.flat().filter(Boolean).length;
    const tileRatio = activeTiles / totalTiles;
    // Reduce targets proportionally to the reduction in playable area
    // Add a small bonus (0.9) to make it slightly easier since shaped boards are inherently harder
    difficultyMultiplier = tileRatio * 0.9;
  }
  
  const adjustedTarget = Math.max(6, Math.round(baseTarget * difficultyMultiplier));
  
  const targets: GemCollection = {};
  activeTypes.forEach(type => {
    targets[type] = adjustedTarget;
  });
  return targets;
}

export function getLevelMoveLimit(level: number): number {
  const baseMoves = 18;
  const levelBonus = Math.floor(level * 1.5);
  return baseMoves + levelBonus;
}

export function isLevelComplete(collected: GemCollection, targets: GemCollection, cratesCollected: number = 0, cratesRequired: number = 0): boolean {
  for (const [type, target] of Object.entries(targets)) {
    if ((collected[type as GemType] || 0) < target) {
      return false;
    }
  }
  // Check crate requirement if any
  if (cratesRequired > 0 && cratesCollected < cratesRequired) {
    return false;
  }
  return true;
}

// Get crate requirement for a level
export function getCrateRequirement(level: number): number {
  const config = getLevelConfig(level);
  return config.cratesRequired || 0;
}

export function calculateStarRating(movesUsed: number, moveLimit: number): number {
  const efficiency = (moveLimit - movesUsed) / moveLimit;
  if (efficiency >= 0.5) return 3;  // Save 50%+ of moves
  if (efficiency >= 0.3) return 2;  // Save 30%+ of moves
  return 1;
}

export const GEM_CONFIG: Record<GemType, { icon: LucideIcon, color: string, bg: string }> = {
  ruby: { icon: GemIcon, color: "text-red-600", bg: "bg-red-100" },
  flame: { icon: Flame, color: "text-orange-500", bg: "bg-orange-100" },
  ice: { icon: Snowflake, color: "text-blue-500", bg: "bg-blue-100" },
  cherry: { icon: Cherry, color: "text-fuchsia-500", bg: "bg-fuchsia-100" },
  crown: { icon: Crown, color: "text-yellow-500", bg: "bg-yellow-100" },
  clover: { icon: Clover, color: "text-green-600", bg: "bg-green-100" },
};

export type BoardShape = 'square' | 'diamond' | 'cross' | 'heart' | 'corners' | 'hourglass';

// Obstacle placement for level configuration
export interface ObstaclePlacement {
  row: number;
  col: number;
  obstacle: Obstacle;
}

export interface PortalPair {
  portal1: { row: number; col: number };
  portal2: { row: number; col: number };
  portalId: string;
}

export interface ConveyorBelt {
  row: number;
  cols: number[]; // Column indices for the conveyor
  direction: 'left' | 'right';
}

export interface LevelConfig {
  size: number;
  shape: BoardShape;
  obstacles?: ObstaclePlacement[];
  portals?: PortalPair[];
  conveyors?: ConveyorBelt[];
  cratesRequired?: number; // Number of crates that must reach the bottom
}

export function getLevelConfig(level: number): LevelConfig {
  const configs: Record<number, LevelConfig> = {
    1: { size: 7, shape: 'square' },
    2: { size: 8, shape: 'square' },
    3: { size: 8, shape: 'square' },
    4: { size: 9, shape: 'square' },
    5: { size: 9, shape: 'diamond' },
    6: { size: 10, shape: 'square' },
    7: { size: 9, shape: 'cross' },
    8: { size: 10, shape: 'hourglass' },
    9: { size: 10, shape: 'heart' },
    10: { size: 10, shape: 'corners' },
    // Level 11: Rocks - immovable tiles
    11: { 
      size: 8, 
      shape: 'square',
      obstacles: [
        { row: 2, col: 2, obstacle: { type: 'rock' } },
        { row: 2, col: 5, obstacle: { type: 'rock' } },
        { row: 5, col: 2, obstacle: { type: 'rock' } },
        { row: 5, col: 5, obstacle: { type: 'rock' } },
      ]
    },
    // Level 12: Ice Blocks - frozen gems
    12: { 
      size: 8, 
      shape: 'square',
      obstacles: [
        { row: 1, col: 3, obstacle: { type: 'ice_layer', layers: 1 } },
        { row: 1, col: 4, obstacle: { type: 'ice_layer', layers: 1 } },
        { row: 3, col: 1, obstacle: { type: 'ice_layer', layers: 2 } },
        { row: 3, col: 6, obstacle: { type: 'ice_layer', layers: 2 } },
        { row: 4, col: 1, obstacle: { type: 'ice_layer', layers: 2 } },
        { row: 4, col: 6, obstacle: { type: 'ice_layer', layers: 2 } },
        { row: 6, col: 3, obstacle: { type: 'ice_layer', layers: 1 } },
        { row: 6, col: 4, obstacle: { type: 'ice_layer', layers: 1 } },
      ]
    },
    // Level 13: Chains - locked gems
    13: { 
      size: 8, 
      shape: 'square',
      obstacles: [
        { row: 2, col: 3, obstacle: { type: 'chain' } },
        { row: 2, col: 4, obstacle: { type: 'chain' } },
        { row: 3, col: 2, obstacle: { type: 'chain' } },
        { row: 3, col: 5, obstacle: { type: 'chain' } },
        { row: 4, col: 2, obstacle: { type: 'chain' } },
        { row: 4, col: 5, obstacle: { type: 'chain' } },
        { row: 5, col: 3, obstacle: { type: 'chain' } },
        { row: 5, col: 4, obstacle: { type: 'chain' } },
      ]
    },
    // Level 14: Crates - must drop to bottom (5 crates, need to collect 4)
    14: { 
      size: 9, 
      shape: 'square',
      cratesRequired: 4,
      obstacles: [
        { row: 1, col: 2, obstacle: { type: 'crate' } },
        { row: 1, col: 4, obstacle: { type: 'crate' } },
        { row: 1, col: 6, obstacle: { type: 'crate' } },
        { row: 2, col: 3, obstacle: { type: 'crate' } },
        { row: 2, col: 5, obstacle: { type: 'crate' } },
      ]
    },
    // Level 15: Honey - sticky tiles
    15: { 
      size: 9, 
      shape: 'square',
      obstacles: [
        { row: 3, col: 3, obstacle: { type: 'honey' } },
        { row: 3, col: 4, obstacle: { type: 'honey' } },
        { row: 3, col: 5, obstacle: { type: 'honey' } },
        { row: 4, col: 3, obstacle: { type: 'honey' } },
        { row: 4, col: 4, obstacle: { type: 'honey' } },
        { row: 4, col: 5, obstacle: { type: 'honey' } },
        { row: 5, col: 3, obstacle: { type: 'honey' } },
        { row: 5, col: 4, obstacle: { type: 'honey' } },
        { row: 5, col: 5, obstacle: { type: 'honey' } },
      ]
    },
    // Level 16: Slime - spreads each turn
    16: { 
      size: 9, 
      shape: 'square',
      obstacles: [
        { row: 4, col: 4, obstacle: { type: 'slime' } },
      ]
    },
    // Level 17: Portals - gems teleport
    17: { 
      size: 9, 
      shape: 'square',
      portals: [
        { portal1: { row: 2, col: 2 }, portal2: { row: 6, col: 6 }, portalId: 'p1' },
        { portal1: { row: 2, col: 6 }, portal2: { row: 6, col: 2 }, portalId: 'p2' },
      ]
    },
    // Level 18: Conveyor Belts - rows shift gems
    18: { 
      size: 9, 
      shape: 'square',
      conveyors: [
        { row: 3, cols: [1, 2, 3, 4, 5, 6, 7], direction: 'right' },
        { row: 5, cols: [1, 2, 3, 4, 5, 6, 7], direction: 'left' },
      ]
    },
    // Level 19: Ice + Rocks combo
    19: { 
      size: 10, 
      shape: 'square',
      obstacles: [
        { row: 2, col: 2, obstacle: { type: 'rock' } },
        { row: 2, col: 7, obstacle: { type: 'rock' } },
        { row: 7, col: 2, obstacle: { type: 'rock' } },
        { row: 7, col: 7, obstacle: { type: 'rock' } },
        { row: 3, col: 4, obstacle: { type: 'ice_layer', layers: 2 } },
        { row: 3, col: 5, obstacle: { type: 'ice_layer', layers: 2 } },
        { row: 4, col: 3, obstacle: { type: 'ice_layer', layers: 3 } },
        { row: 4, col: 6, obstacle: { type: 'ice_layer', layers: 3 } },
        { row: 5, col: 3, obstacle: { type: 'ice_layer', layers: 3 } },
        { row: 5, col: 6, obstacle: { type: 'ice_layer', layers: 3 } },
        { row: 6, col: 4, obstacle: { type: 'ice_layer', layers: 2 } },
        { row: 6, col: 5, obstacle: { type: 'ice_layer', layers: 2 } },
      ]
    },
    // Level 20: Multiple obstacles - final challenge
    20: { 
      size: 10, 
      shape: 'square',
      obstacles: [
        { row: 1, col: 4, obstacle: { type: 'rock' } },
        { row: 1, col: 5, obstacle: { type: 'rock' } },
        { row: 2, col: 2, obstacle: { type: 'chain' } },
        { row: 2, col: 7, obstacle: { type: 'chain' } },
        { row: 3, col: 3, obstacle: { type: 'ice_layer', layers: 2 } },
        { row: 3, col: 6, obstacle: { type: 'ice_layer', layers: 2 } },
        { row: 4, col: 4, obstacle: { type: 'honey' } },
        { row: 4, col: 5, obstacle: { type: 'honey' } },
        { row: 5, col: 4, obstacle: { type: 'honey' } },
        { row: 5, col: 5, obstacle: { type: 'honey' } },
        { row: 6, col: 3, obstacle: { type: 'ice_layer', layers: 2 } },
        { row: 6, col: 6, obstacle: { type: 'ice_layer', layers: 2 } },
        { row: 7, col: 2, obstacle: { type: 'chain' } },
        { row: 7, col: 7, obstacle: { type: 'chain' } },
        { row: 8, col: 4, obstacle: { type: 'rock' } },
        { row: 8, col: 5, obstacle: { type: 'rock' } },
      ],
      portals: [
        { portal1: { row: 0, col: 0 }, portal2: { row: 9, col: 9 }, portalId: 'p1' },
      ],
      conveyors: [
        { row: 4, cols: [0, 1, 2], direction: 'right' },
        { row: 5, cols: [7, 8, 9], direction: 'left' },
      ]
    },
  };
  return configs[level] || { size: 10, shape: 'square' };
}

// Helper function to check if a gem can be moved (not blocked by obstacles)
export function canGemMove(gem: Gem): boolean {
  if (gem.isRock) return false;
  if (gem.isCrate || gem.obstacle?.type === 'crate') return false; // Crates cannot be moved/swapped
  if (gem.obstacle?.type === 'chain') return false;
  if (gem.obstacle?.type === 'ice_layer') return false;
  return true;
}

// Helper function to check if a gem can be matched
export function canGemMatch(gem: Gem): boolean {
  if (gem.isRock) return false;
  if (gem.inactive) return false;
  if (gem.obstacle?.type === 'ice_layer') return false;
  return true;
}

// Helper function to check if a gem is affected by honey (slower movement)
export function isGemInHoney(gem: Gem): boolean {
  return gem.obstacle?.type === 'honey';
}

// Process obstacle effects when a match is made adjacent to them
export function processObstacleHit(gem: Gem): { cleared: boolean; updatedGem: Gem } {
  if (!gem.obstacle) return { cleared: false, updatedGem: gem };
  
  const obstacle = gem.obstacle;
  
  switch (obstacle.type) {
    case 'ice_layer':
      if (obstacle.layers && obstacle.layers > 1) {
        return {
          cleared: false,
          updatedGem: {
            ...gem,
            obstacle: { ...obstacle, layers: obstacle.layers - 1 }
          }
        };
      }
      return { cleared: true, updatedGem: { ...gem, obstacle: undefined } };
    
    case 'chain':
      return { cleared: true, updatedGem: { ...gem, obstacle: undefined } };
    
    case 'honey':
      return { cleared: true, updatedGem: { ...gem, obstacle: undefined } };
    
    case 'slime':
      return { cleared: true, updatedGem: { ...gem, obstacle: undefined } };
    
    default:
      return { cleared: false, updatedGem: gem };
  }
}

// Get all crates that have reached the bottom
export function getCratesAtBottom(board: Gem[][], mask: boolean[][]): { row: number; col: number }[] {
  const result: { row: number; col: number }[] = [];
  const size = board.length;
  
  for (let col = 0; col < size; col++) {
    // Find the bottom-most active row in this column
    let bottomRow = size - 1;
    while (bottomRow >= 0 && !mask[bottomRow][col]) {
      bottomRow--;
    }
    
    if (bottomRow >= 0 && board[bottomRow][col].obstacle?.type === 'crate') {
      result.push({ row: bottomRow, col });
    }
  }
  
  return result;
}

// Spread slime to adjacent tiles
export function spreadSlime(board: Gem[][], mask: boolean[][]): { row: number; col: number }[] {
  const size = board.length;
  const newSlimeTiles: { row: number; col: number }[] = [];
  const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (board[row][col].obstacle?.type === 'slime') {
        // Try to spread to a random adjacent tile
        const validAdjacent: { row: number; col: number }[] = [];
        
        for (const [dr, dc] of directions) {
          const newRow = row + dr;
          const newCol = col + dc;
          
          if (
            newRow >= 0 && newRow < size &&
            newCol >= 0 && newCol < size &&
            mask[newRow][newCol] &&
            !board[newRow][newCol].obstacle &&
            !board[newRow][newCol].isRock
          ) {
            validAdjacent.push({ row: newRow, col: newCol });
          }
        }
        
        if (validAdjacent.length > 0) {
          const target = validAdjacent[Math.floor(Math.random() * validAdjacent.length)];
          if (!newSlimeTiles.some(t => t.row === target.row && t.col === target.col)) {
            newSlimeTiles.push(target);
          }
        }
      }
    }
  }
  
  return newSlimeTiles;
}

// Get portal exit for a given position
export function getPortalExit(
  row: number, 
  col: number, 
  portals: PortalPair[]
): { row: number; col: number } | null {
  for (const portal of portals) {
    if (portal.portal1.row === row && portal.portal1.col === col) {
      return portal.portal2;
    }
    if (portal.portal2.row === row && portal.portal2.col === col) {
      return portal.portal1;
    }
  }
  return null;
}

// Shift gems on conveyor belts
export function processConveyors(
  board: Gem[][], 
  conveyors: ConveyorBelt[]
): Gem[][] {
  const newBoard = board.map(row => [...row]);
  
  for (const conveyor of conveyors) {
    const { row, cols, direction } = conveyor;
    const rowGems = cols.map(col => newBoard[row][col]);
    
    if (direction === 'right') {
      // Shift right: last gem goes to first position
      const lastGem = rowGems[rowGems.length - 1];
      for (let i = rowGems.length - 1; i > 0; i--) {
        const gem = rowGems[i - 1];
        newBoard[row][cols[i]] = { ...gem, col: cols[i] };
      }
      newBoard[row][cols[0]] = { ...lastGem, col: cols[0] };
    } else {
      // Shift left: first gem goes to last position
      const firstGem = rowGems[0];
      for (let i = 0; i < rowGems.length - 1; i++) {
        const gem = rowGems[i + 1];
        newBoard[row][cols[i]] = { ...gem, col: cols[i] };
      }
      newBoard[row][cols[cols.length - 1]] = { ...firstGem, col: cols[cols.length - 1] };
    }
  }
  
  return newBoard;
}

// Get the obstacle description for tutorial
export function getObstacleDescription(type: ObstacleType): { name: string; description: string } {
  const descriptions: Record<ObstacleType, { name: string; description: string }> = {
    rock: {
      name: 'Rocks',
      description: 'Immovable obstacles that block the board. You cannot swap or match gems through rocks.'
    },
    ice_layer: {
      name: 'Ice Blocks',
      description: 'Gems frozen in ice! Match adjacent gems to break the ice. Thicker ice requires multiple matches.'
    },
    chain: {
      name: 'Chains',
      description: 'Locked gems that cannot move. Match them to break the chains and free the gem.'
    },
    crate: {
      name: 'Crates',
      description: 'Wooden crates that must reach the bottom of the board. Make matches below them to drop them down.'
    },
    honey: {
      name: 'Honey',
      description: 'Sticky tiles that slow gem movement. Match the gems in honey to clear the honey away.'
    },
    slime: {
      name: 'Slime',
      description: 'Spreading obstacle! Match gems on slime tiles to clear them, or they will spread each turn.'
    },
    portal: {
      name: 'Portals',
      description: 'Magical portals link two locations. Gems falling through one portal exit from the other!'
    },
    conveyor: {
      name: 'Conveyor Belts',
      description: 'Moving platforms that shift gems in their direction each turn. Plan ahead!'
    }
  };
  return descriptions[type];
}

// Get which new obstacle type is introduced at a given level
export function getNewObstacleForLevel(level: number): ObstacleType | null {
  const obstacleIntroductions: Record<number, ObstacleType> = {
    11: 'rock',
    12: 'ice_layer',
    13: 'chain',
    14: 'crate',
    15: 'honey',
    16: 'slime',
    17: 'portal',
    18: 'conveyor',
  };
  return obstacleIntroductions[level] || null;
}

// Get all obstacle types present in a level
export function getLevelObstacles(level: number): ObstacleType[] {
  const config = getLevelConfig(level);
  const obstacleTypes = new Set<ObstacleType>();
  
  if (config.obstacles) {
    for (const placement of config.obstacles) {
      obstacleTypes.add(placement.obstacle.type);
    }
  }
  
  if (config.portals && config.portals.length > 0) {
    obstacleTypes.add('portal');
  }
  
  if (config.conveyors && config.conveyors.length > 0) {
    obstacleTypes.add('conveyor');
  }
  
  return Array.from(obstacleTypes);
}

export function generateShapeMask(size: number, shape: BoardShape): boolean[][] {
  const mask: boolean[][] = Array.from({ length: size }, () => Array(size).fill(true));
  const center = Math.floor(size / 2);
  
  if (shape === 'square') {
    return mask;
  }
  
  if (shape === 'diamond') {
    // Diamond with single-tile tips that fills the grid
    // For each row, width increases by 2 from the tips toward middle
    const halfSize = Math.floor(size / 2);
    for (let r = 0; r < size; r++) {
      // Distance from nearest edge (0 at top/bottom, increases toward middle)
      const distFromEdge = Math.min(r, size - 1 - r);
      // Width at this row: 1 at tips, increases by 2 each row
      const width = 1 + 2 * distFromEdge;
      // Center the row (for even sizes, shift to align properly)
      const colStart = Math.floor((size - width) / 2);
      const colEnd = colStart + width - 1;
      for (let c = 0; c < size; c++) {
        mask[r][c] = c >= colStart && c <= colEnd;
      }
    }
    return mask;
  }
  
  if (shape === 'cross') {
    // For symmetry: use even arm width for even sizes, odd for odd sizes
    let armWidth = Math.max(3, Math.floor(size / 3));
    if (size % 2 === 0 && armWidth % 2 !== 0) {
      armWidth++; // Make arm width even for even grid sizes
    } else if (size % 2 !== 0 && armWidth % 2 === 0) {
      armWidth++; // Make arm width odd for odd grid sizes
    }
    const armStart = Math.floor((size - armWidth) / 2);
    const armEnd = armStart + armWidth;
    
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inVerticalArm = c >= armStart && c < armEnd;
        const inHorizontalArm = r >= armStart && r < armEnd;
        mask[r][c] = inVerticalArm || inHorizontalArm;
      }
    }
    return mask;
  }
  
  if (shape === 'heart') {
    // Use explicit heart pattern for discrete grids
    const heartPattern10 = [
      [0,0,1,1,0,0,1,1,0,0],
      [0,1,1,1,1,1,1,1,1,0],
      [1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1],
      [0,1,1,1,1,1,1,1,1,0],
      [0,0,1,1,1,1,1,1,0,0],
      [0,0,0,1,1,1,1,0,0,0],
      [0,0,0,0,1,1,0,0,0,0],
      [0,0,0,0,0,0,0,0,0,0],
    ];
    
    const heartPattern9 = [
      [0,1,1,0,0,0,1,1,0],
      [1,1,1,1,0,1,1,1,1],
      [1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1],
      [0,1,1,1,1,1,1,1,0],
      [0,0,1,1,1,1,1,0,0],
      [0,0,0,1,1,1,0,0,0],
      [0,0,0,0,1,0,0,0,0],
      [0,0,0,0,0,0,0,0,0],
    ];
    
    const heartPattern7 = [
      [0,1,1,0,1,1,0],
      [1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1],
      [0,1,1,1,1,1,0],
      [0,0,1,1,1,0,0],
      [0,0,0,1,0,0,0],
      [0,0,0,0,0,0,0],
    ];
    
    let pattern;
    if (size === 10) pattern = heartPattern10;
    else if (size === 9) pattern = heartPattern9;
    else pattern = heartPattern7;
    
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        mask[r][c] = pattern[r]?.[c] === 1;
      }
    }
    return mask;
  }
  
  if (shape === 'corners') {
    const cornerSize = Math.floor(size / 3);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inTopLeft = r < cornerSize && c < cornerSize;
        const inTopRight = r < cornerSize && c >= size - cornerSize;
        const inBottomLeft = r >= size - cornerSize && c < cornerSize;
        const inBottomRight = r >= size - cornerSize && c >= size - cornerSize;
        mask[r][c] = !(inTopLeft || inTopRight || inBottomLeft || inBottomRight);
      }
    }
    return mask;
  }
  
  if (shape === 'hourglass') {
    // Hourglass: wide at top and bottom, narrow in the middle
    // Use explicit widths per row for a 10x10 grid
    const hourglassWidths: Record<number, number[]> = {
      10: [10, 8, 6, 4, 2, 2, 4, 6, 8, 10],
      9: [9, 7, 5, 3, 1, 3, 5, 7, 9],
      8: [8, 6, 4, 2, 2, 4, 6, 8],
      7: [7, 5, 3, 1, 3, 5, 7],
    };
    
    const widths = hourglassWidths[size] || hourglassWidths[10];
    
    for (let r = 0; r < size; r++) {
      const width = widths[r] || 2;
      const colStart = Math.floor((size - width) / 2);
      const colEnd = colStart + width - 1;
      for (let c = 0; c < size; c++) {
        mask[r][c] = c >= colStart && c <= colEnd;
      }
    }
    return mask;
  }
  
  return mask;
}

export function createBoard(size: number = 8, level: number = 1, shapeMask?: boolean[][]): Gem[][] {
  const config = getLevelConfig(level);
  const board: Gem[][] = [];
  
  // Create obstacle lookup map for faster access
  const obstacleMap = new Map<string, Obstacle>();
  if (config.obstacles) {
    config.obstacles.forEach(op => {
      obstacleMap.set(`${op.row}-${op.col}`, op.obstacle);
    });
  }
  
  // Add portals to obstacle map
  if (config.portals) {
    config.portals.forEach(pp => {
      obstacleMap.set(`${pp.portal1.row}-${pp.portal1.col}`, { type: 'portal', portalId: pp.portalId });
      obstacleMap.set(`${pp.portal2.row}-${pp.portal2.col}`, { type: 'portal', portalId: pp.portalId });
    });
  }
  
  // Add conveyor belts to obstacle map
  if (config.conveyors) {
    config.conveyors.forEach(cv => {
      cv.cols.forEach(col => {
        obstacleMap.set(`${cv.row}-${col}`, { type: 'conveyor', direction: cv.direction });
      });
    });
  }
  
  for (let r = 0; r < size; r++) {
    const row: Gem[] = [];
    for (let c = 0; c < size; c++) {
      const isActive = shapeMask ? shapeMask[r][c] : true;
      const obstacle = obstacleMap.get(`${r}-${c}`);
      
      if (!isActive) {
        row.push({
          id: `${r}-${c}-inactive`,
          type: 'ruby',
          row: r,
          col: c,
          inactive: true,
        });
        continue;
      }
      
      // Handle rock obstacles - they don't have a gem type
      if (obstacle?.type === 'rock') {
        row.push({
          id: `${r}-${c}-rock`,
          type: 'ruby', // placeholder type, won't be displayed
          row: r,
          col: c,
          isRock: true,
          obstacle,
        });
        continue;
      }
      
      let type = getRandomGemType(level);
      let attempts = 0;
      const maxAttempts = 50;
      
      while (attempts < maxAttempts && wouldCreateMatchOnBoard(board, row, r, c, type, shapeMask)) {
        type = getRandomGemType(level);
        attempts++;
      }
      
      const gem: Gem = {
        id: `${r}-${c}-${Math.random().toString(36).substr(2, 9)}`,
        type,
        row: r,
        col: c,
      };
      
      // Apply obstacle to gem if present
      if (obstacle) {
        gem.obstacle = obstacle;
        if (obstacle.type === 'crate') {
          gem.isCrate = true;
          // Crates are standalone - they don't have a gem inside
          gem.type = 'ruby'; // Placeholder type, won't be displayed
        }
      }
      
      row.push(gem);
    }
    board.push(row);
  }
  return board;
}

function wouldCreateMatchOnBoard(board: Gem[][], currentRow: Gem[], r: number, c: number, type: GemType, shapeMask?: boolean[][]): boolean {
  const isActive = (row: number, col: number) => !shapeMask || shapeMask[row]?.[col];
  
  // Check horizontal 3-in-a-row
  if (c >= 2 && isActive(r, c-1) && isActive(r, c-2) && 
      currentRow[c - 1]?.type === type && currentRow[c - 2]?.type === type) return true;
  
  // Check vertical 3-in-a-row
  if (r >= 2 && isActive(r-1, c) && isActive(r-2, c) &&
      board[r - 1]?.[c]?.type === type && board[r - 2]?.[c]?.type === type) return true;
  
  // Check 2x2 square (current position is bottom-right)
  if (r >= 1 && c >= 1 && isActive(r, c-1) && isActive(r-1, c) && isActive(r-1, c-1) &&
      currentRow[c - 1]?.type === type && 
      board[r - 1]?.[c]?.type === type && 
      board[r - 1]?.[c - 1]?.type === type) return true;
  
  // Check 2x2 square (current position is bottom-left)
  if (r >= 1 && c < currentRow.length && isActive(r, c+1) && isActive(r-1, c) && isActive(r-1, c+1) &&
      currentRow[c + 1]?.type === type && 
      board[r - 1]?.[c]?.type === type && 
      board[r - 1]?.[c + 1]?.type === type) return true;
  
  return false;
}

interface MatchGroup {
  gems: Gem[];
  type: 'line' | 'square';
  length: number;
}

function findLineMatches(board: Gem[][]): MatchGroup[] {
  const matches: MatchGroup[] = [];
  const size = board.length;

  // Helper to check if gem can be matched
  const canMatch = (gem: Gem) => !gem.inactive && !gem.isRock && gem.obstacle?.type !== 'ice_layer';

  for (let r = 0; r < size; r++) {
    let c = 0;
    while (c < size) {
      const gem = board[r][c];
      if (!canMatch(gem)) {
        c++;
        continue;
      }
      const type = gem.type;
      const lineGems: Gem[] = [gem];
      c++;
      while (c < size && canMatch(board[r][c]) && board[r][c].type === type) {
        lineGems.push(board[r][c]);
        c++;
      }
      if (lineGems.length >= 3) {
        matches.push({ gems: lineGems, type: 'line', length: lineGems.length });
      }
    }
  }

  for (let c = 0; c < size; c++) {
    let r = 0;
    while (r < size) {
      const gem = board[r][c];
      if (!canMatch(gem)) {
        r++;
        continue;
      }
      const type = gem.type;
      const lineGems: Gem[] = [gem];
      r++;
      while (r < size && canMatch(board[r][c]) && board[r][c].type === type) {
        lineGems.push(board[r][c]);
        r++;
      }
      if (lineGems.length >= 3) {
        matches.push({ gems: lineGems, type: 'line', length: lineGems.length });
      }
    }
  }

  return matches;
}

function findSquareMatches(board: Gem[][]): MatchGroup[] {
  const matches: MatchGroup[] = [];
  const size = board.length;

  // Helper to check if gem can be matched
  const canMatch = (gem: Gem) => !gem.inactive && !gem.isRock && gem.obstacle?.type !== 'ice_layer';

  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const g1 = board[r][c];
      const g2 = board[r][c + 1];
      const g3 = board[r + 1][c];
      const g4 = board[r + 1][c + 1];
      // Skip if any gem can't be matched (inactive, rock, or ice)
      if (!canMatch(g1) || !canMatch(g2) || !canMatch(g3) || !canMatch(g4)) continue;
      if (g1.type === g2.type && g1.type === g3.type && g1.type === g4.type) {
        matches.push({ gems: [g1, g2, g3, g4], type: 'square', length: 4 });
      }
    }
  }

  return matches;
}

export function findMatches(board: Gem[][]): Gem[] {
  const lineMatches = findLineMatches(board);
  const squareMatches = findSquareMatches(board);
  
  lineMatches.sort((a, b) => b.length - a.length);
  
  if (lineMatches.length > 0 && lineMatches[0].length >= 4) {
    return lineMatches[0].gems;
  }
  
  if (squareMatches.length > 0) {
    return squareMatches[0].gems;
  }
  
  if (lineMatches.length > 0) {
    return lineMatches[0].gems;
  }
  
  return [];
}

export function checkSwap(board: Gem[][], from: {r: number, c: number}, to: {r: number, c: number}): boolean {
  if (board[from.r][from.c].inactive || board[to.r][to.c].inactive) return false;
  
  // Check if gems can be moved (not blocked by chains/rocks)
  if (!canGemMove(board[from.r][from.c]) || !canGemMove(board[to.r][to.c])) return false;
  
  const tempBoard = board.map(row => row.map(gem => ({ ...gem })));
  
  const temp = tempBoard[from.r][from.c].type;
  tempBoard[from.r][from.c].type = tempBoard[to.r][to.c].type;
  tempBoard[to.r][to.c].type = temp;
  
  const matches = findMatches(tempBoard);
  return matches.length > 0;
}

export interface ValidMove {
  from: { r: number; c: number };
  to: { r: number; c: number };
}

export function findValidMoves(board: Gem[][]): ValidMove[] {
  const validMoves: ValidMove[] = [];
  const size = board.length;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const gem = board[r][c];
      if (gem.inactive || gem.isRock || !canGemMove(gem)) continue;
      
      if (c < size - 1 && !board[r][c + 1].inactive && !board[r][c + 1].isRock && 
          canGemMove(board[r][c + 1]) && checkSwap(board, { r, c }, { r, c: c + 1 })) {
        validMoves.push({ from: { r, c }, to: { r, c: c + 1 } });
      }
      if (r < size - 1 && !board[r + 1][c].inactive && !board[r + 1][c].isRock && 
          canGemMove(board[r + 1][c]) && checkSwap(board, { r, c }, { r: r + 1, c })) {
        validMoves.push({ from: { r, c }, to: { r: r + 1, c } });
      }
    }
  }

  return validMoves;
}

export function hasValidMoves(board: Gem[][]): boolean {
  return findValidMoves(board).length > 0;
}

export function getHintMove(board: Gem[][]): ValidMove | null {
  const moves = findValidMoves(board);
  if (moves.length === 0) return null;
  return moves[Math.floor(Math.random() * moves.length)];
}

export function shuffleBoard(board: Gem[][], level: number): Gem[][] {
  const size = board.length;
  const config = getLevelConfig(level);
  const mask = generateShapeMask(size, config.shape);
  
  // Track fixed positions (inactive, rocks, ice, conveyors - these don't shuffle)
  const fixedPositions: Map<string, Gem> = new Map();
  const allTypes: GemType[] = [];
  
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const gem = board[r][c];
      const key = `${r}-${c}`;
      
      // Fixed positions: inactive, rocks, ice, conveyors
      if (gem.inactive || gem.isRock || 
          gem.obstacle?.type === 'ice_layer' || 
          gem.obstacle?.type === 'conveyor') {
        fixedPositions.set(key, gem);
      } else {
        // Collect types from shuffleable gems
        allTypes.push(gem.type);
      }
    }
  }
  
  // Shuffle the types
  for (let i = allTypes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allTypes[i], allTypes[j]] = [allTypes[j], allTypes[i]];
  }
  
  // Build board placing gems without creating matches
  const newBoard: Gem[][] = [];
  let typeIndex = 0;
  
  for (let r = 0; r < size; r++) {
    const row: Gem[] = [];
    for (let c = 0; c < size; c++) {
      const key = `${r}-${c}`;
      
      // Preserve fixed gems exactly as they are
      if (fixedPositions.has(key)) {
        row.push({ ...fixedPositions.get(key)! });
      } else {
        // Try to place a gem without creating a match
        let placed = false;
        const startIndex = typeIndex;
        
        // Try each remaining type until we find one that doesn't create a match
        for (let attempt = 0; attempt < allTypes.length - startIndex && !placed; attempt++) {
          const tryIndex = startIndex + attempt;
          if (tryIndex >= allTypes.length) break;
          
          const testType = allTypes[tryIndex];
          if (!wouldCreateMatchOnBoard(newBoard, row, r, c, testType, mask)) {
            // Swap the type we're using with the one at typeIndex
            if (tryIndex !== typeIndex) {
              [allTypes[typeIndex], allTypes[tryIndex]] = [allTypes[tryIndex], allTypes[typeIndex]];
            }
            
            // Preserve any obstacle the original gem had (like honey, slime, chain, portal)
            const originalGem = board[r][c];
            row.push({
              id: `${r}-${c}-${Math.random().toString(36).substr(2, 9)}`,
              type: allTypes[typeIndex],
              row: r,
              col: c,
              obstacle: originalGem.obstacle,
            });
            typeIndex++;
            placed = true;
          }
        }
        
        // If we couldn't find a non-matching type, just use what's available
        if (!placed) {
          const originalGem = board[r][c];
          row.push({
            id: `${r}-${c}-${Math.random().toString(36).substr(2, 9)}`,
            type: allTypes[typeIndex++] || getRandomGemType(level),
            row: r,
            col: c,
            obstacle: originalGem.obstacle,
          });
        }
      }
    }
    newBoard.push(row);
  }
  
  // If no valid moves, create a fresh board
  if (!hasValidMoves(newBoard)) {
    return createBoard(size, level, mask);
  }
  
  return newBoard;
}
