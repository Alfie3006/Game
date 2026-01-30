import React, { useState, useEffect, useCallback, useRef, forwardRef, useImperativeHandle } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { 
  createBoard, 
  findMatches, 
  getRandomGemType, 
  GEM_CONFIG, 
  checkSwap, 
  hasValidMoves,
  getHintMove,
  shuffleBoard,
  getLevelConfig,
  generateShapeMask,
  canGemMove,
  processObstacleHit,
  spreadSlime,
  getCratesAtBottom,
  processConveyors,
  type Gem,
  type GemType,
  type GemCollection,
  type SpecialAbility,
  type ValidMove,
  type Obstacle,
  type ObstacleType
} from "@/lib/game-logic";
import { audio } from "@/lib/audio";
import { useSettings } from "@/lib/settings-context";
import confetti from "canvas-confetti";
import { ArrowLeftRight, ArrowUpDown, Crosshair, Grid2X2, Sparkles, Mountain, Link2, Package, ArrowRight, ArrowLeft } from "lucide-react";
import { PowerUpType } from "@/lib/powerups";

function generateShapeOutlinePath(mask: boolean[][], cellSize: number, gap: number): string {
  if (mask.length === 0) return "";
  
  const size = mask.length;
  const step = cellSize + gap;
  const halfGap = gap / 2;
  const paths: string[] = [];
  
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!mask[r][c]) continue;
      
      const x = c * step;
      const y = r * step;
      
      const hasTop = r > 0 && mask[r - 1][c];
      const hasBottom = r < size - 1 && mask[r + 1][c];
      const hasLeft = c > 0 && mask[r][c - 1];
      const hasRight = c < size - 1 && mask[r][c + 1];
      
      // Check diagonal neighbors for corner extensions
      const hasTopLeft = r > 0 && c > 0 && mask[r - 1][c - 1];
      const hasTopRight = r > 0 && c < size - 1 && mask[r - 1][c + 1];
      const hasBottomLeft = r < size - 1 && c > 0 && mask[r + 1][c - 1];
      const hasBottomRight = r < size - 1 && c < size - 1 && mask[r + 1][c + 1];
      
      // Extend lines to cover gaps for continuous outline
      if (!hasTop) {
        const startX = hasLeft ? x - halfGap : x;
        const endX = hasRight ? x + cellSize + halfGap : x + cellSize;
        paths.push(`M ${startX} ${y} L ${endX} ${y}`);
      }
      if (!hasBottom) {
        const startX = hasLeft ? x - halfGap : x;
        const endX = hasRight ? x + cellSize + halfGap : x + cellSize;
        paths.push(`M ${startX} ${y + cellSize} L ${endX} ${y + cellSize}`);
      }
      if (!hasLeft) {
        const startY = hasTop ? y - halfGap : y;
        const endY = hasBottom ? y + cellSize + halfGap : y + cellSize;
        paths.push(`M ${x} ${startY} L ${x} ${endY}`);
      }
      if (!hasRight) {
        const startY = hasTop ? y - halfGap : y;
        const endY = hasBottom ? y + cellSize + halfGap : y + cellSize;
        paths.push(`M ${x + cellSize} ${startY} L ${x + cellSize} ${endY}`);
      }
    }
  }
  
  return paths.join(" ");
}

interface GameBoardProps {
  onScore: (points: number) => void;
  onCollect: (collected: GemCollection) => void;
  onMove: () => void;
  onCombo: (combo: number) => void;
  onShuffle: () => void;
  onCrateCollected?: () => void;
  isGameOver: boolean;
  level: number;
  soundEnabled: boolean;
  activePowerUp?: PowerUpType | null;
  onPowerUpTrigger?: (row: number, col: number) => void;
}

export interface GameBoardHandle {
  triggerPowerUp: (type: PowerUpType, row: number, col: number) => void;
  triggerShuffle: () => void;
}

function GameBoardInner({ 
  onScore, onCollect, onMove, onCombo, onShuffle, onCrateCollected, isGameOver, level, soundEnabled, activePowerUp, onPowerUpTrigger 
}: GameBoardProps, ref: React.ForwardedRef<GameBoardHandle>) {
  const [boardSize, setBoardSize] = useState(8);
  const [board, setBoard] = useState<Gem[][]>([]);
  const [shapeMask, setShapeMask] = useState<boolean[][]>([]);
  const [selectedGem, setSelectedGem] = useState<{r: number, c: number} | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hintedMove, setHintedMove] = useState<ValidMove | null>(null);
  const [isShuffling, setIsShuffling] = useState(false);
  const hintTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastMoveTimeRef = useRef<number>(Date.now());
  const isGameOverRef = useRef(isGameOver);
  
  useEffect(() => {
    isGameOverRef.current = isGameOver;
  }, [isGameOver]);

  useEffect(() => {
    audio.setEnabled(soundEnabled);
  }, [soundEnabled]);
  
  const executePowerUp = async (type: PowerUpType, row: number, col: number) => {
    if (board.length === 0) return;
    
    setIsProcessing(true);
    audio.play('special');
    
    const currentSize = board.length;
    let gemsToRemove: Gem[] = [];
    
    if (type === 'clear_row') {
      gemsToRemove = board[row].slice();
    } else if (type === 'clear_column') {
      gemsToRemove = board.map(r => r[col]);
    } else if (type === 'clear_color') {
      const targetType = board[row][col].type;
      gemsToRemove = board.flat().filter(g => g.type === targetType);
    }
    
    if (gemsToRemove.length > 0) {
      const points = gemsToRemove.length * 15;
      onScore(points);
      
      const collected: GemCollection = {};
      gemsToRemove.forEach(gem => {
        collected[gem.type] = (collected[gem.type] || 0) + 1;
      });
      onCollect(collected);
      
      await processMatches(board, gemsToRemove);
    }
    
    setIsProcessing(false);
  };
  
  const triggerShuffle = useCallback(async () => {
    if (board.length === 0 || isShuffling) return;
    
    setIsShuffling(true);
    audio.play('shuffle');
    
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const shuffled = shuffleBoard(board, level);
    setBoard(shuffled);
    onShuffle();
    
    await new Promise(resolve => setTimeout(resolve, 400));
    setIsShuffling(false);
  }, [board, level, isShuffling, onShuffle]);
  
  useImperativeHandle(ref, () => ({
    triggerPowerUp: executePowerUp,
    triggerShuffle
  }));

  useEffect(() => {
    const config = getLevelConfig(level);
    const newSize = config.size;
    const mask = generateShapeMask(newSize, config.shape);
    
    setSelectedGem(null);
    setIsProcessing(false);
    setHintedMove(null);
    
    const newBoard = createBoard(newSize, level, mask);
    setBoardSize(newSize);
    setShapeMask(mask);
    setBoard(newBoard);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetHintTimer = useCallback(() => {
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
    }
    setHintedMove(null);
    lastMoveTimeRef.current = Date.now();
    
    hintTimerRef.current = setTimeout(() => {
      if (!isProcessing && !isGameOver && board.length > 0) {
        const hint = getHintMove(board);
        if (hint) {
          setHintedMove(hint);
          audio.play('hint');
        }
      }
    }, 5000);
  }, [board, isProcessing, isGameOver]);

  useEffect(() => {
    resetHintTimer();
    return () => {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    };
  }, [board, isProcessing]);

  // Handle admin reshuffle with animation
  useEffect(() => {
    const handleAdminReshuffle = async () => {
      if (board.length === 0 || isShuffling) return;
      
      // Start shuffle animation
      setIsShuffling(true);
      audio.play('shuffle');
      
      // Wait for animation to play
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Perform the shuffle
      const shuffled = shuffleBoard(board, level);
      setBoard(shuffled);
      onShuffle();
      
      // End shuffle animation after new board appears
      await new Promise(resolve => setTimeout(resolve, 400));
      setIsShuffling(false);
    };
    
    window.addEventListener('adminReshuffle', handleAdminReshuffle);
    return () => {
      window.removeEventListener('adminReshuffle', handleAdminReshuffle);
    };
  }, [board, level, isShuffling, onShuffle]);

  // Check for valid moves only after board is stable (with debounce to prevent glitches during cascades)
  const shuffleCheckTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  useEffect(() => {
    // Clear any pending shuffle check
    if (shuffleCheckTimerRef.current) {
      clearTimeout(shuffleCheckTimerRef.current);
      shuffleCheckTimerRef.current = null;
    }
    
    // Only check when not processing and board is valid
    if (board.length > 0 && !isProcessing && !isGameOver && !isShuffling) {
      // Debounce the check to let cascades fully settle
      shuffleCheckTimerRef.current = setTimeout(async () => {
        if (!hasValidMoves(board)) {
          // Start shuffle animation
          setIsShuffling(true);
          audio.play('shuffle');
          
          // Wait for animation to play
          await new Promise(resolve => setTimeout(resolve, 800));
          
          // Perform the shuffle
          const shuffled = shuffleBoard(board, level);
          setBoard(shuffled);
          onShuffle();
          
          // End shuffle animation after new board appears
          await new Promise(resolve => setTimeout(resolve, 400));
          setIsShuffling(false);
        }
      }, 300);
    }
    
    return () => {
      if (shuffleCheckTimerRef.current) {
        clearTimeout(shuffleCheckTimerRef.current);
      }
    };
  }, [board, isProcessing, isGameOver, isShuffling, level, onShuffle]);

  const [dragStart, setDragStart] = useState<{r: number, c: number, x: number, y: number} | null>(null);

  const handleDragStart = (e: React.MouseEvent | React.TouchEvent, r: number, c: number) => {
    if (isGameOver || isProcessing || !board[r] || !board[r][c] || board[r][c].inactive) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    setDragStart({ r, c, x: clientX, y: clientY });
  };

  const handleDragMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!dragStart || isProcessing) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const dx = clientX - dragStart.x;
    const dy = clientY - dragStart.y;
    const threshold = 30;

    if (Math.abs(dx) > threshold || Math.abs(dy) > threshold) {
      let targetR = dragStart.r;
      let targetC = dragStart.c;

      if (Math.abs(dx) > Math.abs(dy)) {
        targetC += dx > 0 ? 1 : -1;
      } else {
        targetR += dy > 0 ? 1 : -1;
      }

      if (targetR >= 0 && targetR < boardSize && targetC >= 0 && targetC < boardSize) {
        trySwap({ r: dragStart.r, c: dragStart.c }, { r: targetR, c: targetC });
      }
      setDragStart(null);
    }
  };

  const handleDragEnd = () => {
    setDragStart(null);
  };

  const handleGemClick = async (r: number, c: number) => {
    if (isGameOver || isProcessing || !board[r] || !board[r][c] || board[r][c].inactive) return;
    
    if (activePowerUp && onPowerUpTrigger) {
      onPowerUpTrigger(r, c);
      return;
    }
    
    if (selectedGem?.r === r && selectedGem?.c === c) {
      setSelectedGem(null);
      return;
    }

    if (!selectedGem) {
      setSelectedGem({ r, c });
      return;
    }

    const dist = Math.abs(selectedGem.r - r) + Math.abs(selectedGem.c - c);
    if (dist === 1) {
      await trySwap(selectedGem, { r, c });
      setSelectedGem(null);
    } else {
      setSelectedGem({ r, c });
    }
  };

  const trySwap = async (from: {r: number, c: number}, to: {r: number, c: number}) => {
    setIsProcessing(true);
    setHintedMove(null);
    
    const newBoard = [...board.map(row => [...row])];
    const gem1 = newBoard[from.r][from.c];
    const gem2 = newBoard[to.r][to.c];
    
    // Check if gems are blocked by obstacles (chains, rocks)
    if (!canGemMove(gem1) || !canGemMove(gem2)) {
      audio.play('invalid');
      setIsProcessing(false);
      return;
    }
    
    newBoard[from.r][from.c] = { ...gem2, row: from.r, col: from.c };
    newBoard[to.r][to.c] = { ...gem1, row: to.r, col: to.c };
    
    audio.play('swap');
    setBoard(newBoard);
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const findMatchInfo = (board: Gem[][]) => {
      const horizontalMatches: Gem[][] = [];
      const verticalMatches: Gem[][] = [];
      const squareMatches: Gem[][] = [];
      const size = board.length;

      for (let r = 0; r < size; r++) {
        let c = 0;
        while (c < size) {
          if (board[r][c].inactive) {
            c++;
            continue;
          }
          const startC = c;
          const type = board[r][c].type;
          const match: Gem[] = [board[r][c]];
          c++;
          while (c < size && !board[r][c].inactive && board[r][c].type === type) {
            match.push(board[r][c]);
            c++;
          }
          if (match.length >= 3) {
            horizontalMatches.push(match);
          }
        }
      }

      for (let c = 0; c < size; c++) {
        let r = 0;
        while (r < size) {
          if (board[r][c].inactive) {
            r++;
            continue;
          }
          const startR = r;
          const type = board[r][c].type;
          const match: Gem[] = [board[r][c]];
          r++;
          while (r < size && !board[r][c].inactive && board[r][c].type === type) {
            match.push(board[r][c]);
            r++;
          }
          if (match.length >= 3) {
            verticalMatches.push(match);
          }
        }
      }

      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          if (board[r][c].inactive || board[r][c+1].inactive || 
              board[r+1][c].inactive || board[r+1][c+1].inactive) continue;
          const type = board[r][c].type;
          if (board[r][c+1].type === type && 
              board[r+1][c].type === type && 
              board[r+1][c+1].type === type) {
            squareMatches.push([
              board[r][c], board[r][c+1], board[r+1][c], board[r+1][c+1]
            ]);
          }
        }
      }

      return { horizontalMatches, verticalMatches, squareMatches };
    };

    const matchInfo = findMatchInfo(newBoard);
    
    const triggeredHorizontal = matchInfo.horizontalMatches.find(m => m.some(g => (g.row === to.r && g.col === to.c) || (g.row === from.r && g.col === from.c)));
    const triggeredVertical = matchInfo.verticalMatches.find(m => m.some(g => (g.row === to.r && g.col === to.c) || (g.row === from.r && g.col === from.c)));
    const triggeredSquare = matchInfo.squareMatches.find(m => m.some(g => (g.row === to.r && g.col === to.c) || (g.row === from.r && g.col === from.c)));

    // Check if any gem in the match already has a special ability
    const allMatchedGems = [
      ...(triggeredHorizontal || []),
      ...(triggeredVertical || []),
      ...(triggeredSquare || [])
    ];
    const hasExistingSpecial = allMatchedGems.some(g => g.special);
    
    // Determine special type - prioritize larger/more complex matches
    // Don't create new specials if triggering an existing special ability
    let specialType: SpecialAbility | undefined;
    if (!hasExistingSpecial) {
      if ((triggeredHorizontal && triggeredHorizontal.length >= 5) || (triggeredVertical && triggeredVertical.length >= 5)) specialType = 'color';
      else if (triggeredHorizontal && triggeredVertical) specialType = 'radial';
      else if (triggeredHorizontal && triggeredHorizontal.length === 4) specialType = 'row';
      else if (triggeredVertical && triggeredVertical.length === 4) specialType = 'column';
      else if (triggeredSquare) specialType = 'square';
    }

    // For 2x2 matches, only use those 4 gems (don't include overlapping line matches)
    let allMatches: Gem[];
    if (specialType === 'square' && triggeredSquare) {
      allMatches = [...triggeredSquare];
    } else {
      allMatches = [
        ...matchInfo.horizontalMatches.flat(), 
        ...matchInfo.verticalMatches.flat(),
        ...matchInfo.squareMatches.flat()
      ];
    }
    
    // Deduplicate
    const seenIds = new Set<string>();
    allMatches = allMatches.filter(m => {
      if (seenIds.has(m.id)) return false;
      seenIds.add(m.id);
      return true;
    });

    if (allMatches.length > 0) {
      onMove();
      resetHintTimer();

      if (specialType) {
        audio.play('special');
        const gemAtTo = newBoard[to.r][to.c];
        const gemAtFrom = newBoard[from.r][from.c];
        const targetGem = allMatches.find(m => m.id === gemAtTo.id) ? gemAtTo : 
                         allMatches.find(m => m.id === gemAtFrom.id) ? gemAtFrom : null;

        if (targetGem) {
           newBoard[targetGem.row][targetGem.col] = { ...targetGem, special: specialType };
           const filteredMatches = allMatches.filter(m => m.id !== targetGem.id);
           // Pass the special gem's ID so it's protected from triggering this turn
           await processMatches(newBoard, filteredMatches, targetGem.id);
        } else {
           await processMatches(newBoard, allMatches);
        }
      } else {
        await processMatches(newBoard, allMatches);
      }
    } else {
      audio.play('invalid');
      const revertBoard = [...newBoard.map(row => [...row])];
      revertBoard[from.r][from.c] = { ...gem1, row: from.r, col: from.c };
      revertBoard[to.r][to.c] = { ...gem2, row: to.r, col: to.c };
      setBoard(revertBoard);
    }
    
    setIsProcessing(false);
  };

  // Helper to find gems with obstacles adjacent to matched gems
  const findAdjacentObstacles = (board: Gem[][], matchedGems: Gem[]): Set<string> => {
    const adjacentObstacleIds = new Set<string>();
    const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const size = board.length;
    
    matchedGems.forEach(gem => {
      directions.forEach(([dr, dc]) => {
        const nr = gem.row + dr;
        const nc = gem.col + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          const neighbor = board[nr][nc];
          if (neighbor.obstacle && !neighbor.isRock) {
            adjacentObstacleIds.add(neighbor.id);
          }
        }
      });
    });
    
    return adjacentObstacleIds;
  };
  
  // Process obstacles affected by matches
  const processObstacles = (board: Gem[][], matchedGems: Gem[]): Gem[][] => {
    const adjacentObstacleIds = findAdjacentObstacles(board, matchedGems);
    let playedIce = false;
    let playedChain = false;
    let playedSlime = false;
    
    const updatedBoard = board.map(row => row.map(gem => {
      // If this gem has obstacle and is adjacent to matched gems
      if (adjacentObstacleIds.has(gem.id)) {
        const obstacleType = gem.obstacle?.type;
        const result = processObstacleHit(gem);
        // Play audio for obstacle clearing
        if (obstacleType === 'ice_layer' && !playedIce) {
          audio.play('iceBreak');
          playedIce = true;
        } else if (obstacleType === 'chain' && !playedChain) {
          audio.play('chainBreak');
          playedChain = true;
        } else if ((obstacleType === 'slime' || obstacleType === 'honey') && !playedSlime) {
          audio.play('slimeClear');
          playedSlime = true;
        }
        return result.updatedGem;
      }
      // Also clear obstacles on matched gems themselves
      if (matchedGems.find(m => m.id === gem.id) && gem.obstacle) {
        return { ...gem, obstacle: undefined };
      }
      return gem;
    }));
    
    return updatedBoard;
  };

  const processMatches = async (currentBoard: Gem[][], initialMatches: Gem[], protectedGemId?: string) => {
    let activeMatches = initialMatches;
    let tempBoard = currentBoard;
    let loopCount = 0;
    const currentSize = tempBoard.length;
    
    while (activeMatches.length > 0 && loopCount < 10 && !isGameOverRef.current) {
      if (loopCount > 0) {
        onCombo(loopCount + 1);
        audio.play('combo');
      } else {
        audio.play('match');
      }
      
      const specialsToTrigger = activeMatches.filter(m => m.special);
      let expandedMatches = [...activeMatches];
      
      if (specialsToTrigger.length > 0) {
        specialsToTrigger.forEach(specialGem => {
          if (specialGem.special === 'row') {
            for (let c = 0; c < currentSize; c++) {
              if (!tempBoard[specialGem.row][c].isRock) {
                expandedMatches.push(tempBoard[specialGem.row][c]);
              }
            }
          } else if (specialGem.special === 'column') {
            for (let r = 0; r < currentSize; r++) {
              if (!tempBoard[r][specialGem.col].isRock) {
                expandedMatches.push(tempBoard[r][specialGem.col]);
              }
            }
          } else if (specialGem.special === 'radial') {
            for (let r = specialGem.row - 1; r <= specialGem.row + 1; r++) {
              for (let c = specialGem.col - 1; c <= specialGem.col + 1; c++) {
                if (r >= 0 && r < currentSize && c >= 0 && c < currentSize && !tempBoard[r][c].isRock) {
                  expandedMatches.push(tempBoard[r][c]);
                }
              }
            }
          } else if (specialGem.special === 'color') {
            tempBoard.flat().forEach(g => {
              if (g.type === specialGem.type && !g.isRock) expandedMatches.push(g);
            });
          } else if (specialGem.special === 'square') {
            for (let r = specialGem.row; r <= specialGem.row + 1; r++) {
              for (let c = specialGem.col; c <= specialGem.col + 1; c++) {
                if (r < currentSize && c < currentSize && !tempBoard[r][c].isRock) {
                  expandedMatches.push(tempBoard[r][c]);
                }
              }
            }
            const sameTypeGems = tempBoard.flat().filter(g => g.type === specialGem.type && !g.isMatched && !g.isRock);
            for (let i = 0; i < 3 && sameTypeGems.length > 0; i++) {
              const randomIndex = Math.floor(Math.random() * sameTypeGems.length);
              expandedMatches.push(sameTypeGems.splice(randomIndex, 1)[0]);
            }
          }
        });
        const seenIds = new Set();
        expandedMatches = expandedMatches.filter(m => {
          if (seenIds.has(m.id)) return false;
          seenIds.add(m.id);
          return true;
        });
      }
      
      // Filter out rocks from matches
      expandedMatches = expandedMatches.filter(m => !m.isRock);

      const comboMultiplier = loopCount + 1;
      const points = expandedMatches.length * 10 * comboMultiplier;
      onScore(points);
      
      const collected: GemCollection = {};
      expandedMatches.forEach(gem => {
        collected[gem.type] = (collected[gem.type] || 0) + 1;
      });
      onCollect(collected);
      
      // Process obstacles adjacent to matched gems
      tempBoard = processObstacles(tempBoard, expandedMatches);
      
      const boardWithMatches = tempBoard.map(row => row.map(gem => {
        if (expandedMatches.find(m => m.id === gem.id)) {
          return { ...gem, isMatched: true };
        }
        return gem;
      }));
      setBoard(boardWithMatches);
      
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const newBoard = dropGems(tempBoard, expandedMatches);
      setBoard(newBoard);
      tempBoard = newBoard;
      
      await new Promise(resolve => setTimeout(resolve, 300));
      activeMatches = findMatches(tempBoard);
      // Exclude protected gem (newly created special) from cascade matching
      if (protectedGemId) {
        activeMatches = activeMatches.filter(m => m.id !== protectedGemId);
      }
      loopCount++;
    }
  };

  const dropGems = (currentBoard: Gem[][], matches: Gem[]) => {
    const size = currentBoard.length;
    const nextBoard: Gem[][] = Array(size).fill(null).map(() => Array(size).fill(null));
    const matchIds = new Set(matches.map(m => m.id));
    
    for (let c = 0; c < size; c++) {
      const activeRows: number[] = [];
      for (let r = 0; r < size; r++) {
        if (shapeMask.length === 0 || shapeMask[r]?.[c] !== false) {
          activeRows.push(r);
        }
      }
      
      if (activeRows.length === 0) {
        for (let r = 0; r < size; r++) {
          nextBoard[r][c] = { ...currentBoard[r][c] };
        }
        continue;
      }
      
      // Track conveyor positions and their obstacles
      const conveyorPositions = new Map<number, { type: 'conveyor', direction?: 'left' | 'right' }>();
      
      // First, place rocks, ice, and handle conveyor positions (these don't fall)
      for (let r = 0; r < size; r++) {
        const gem = currentBoard[r][c];
        if (gem.inactive) {
          nextBoard[r][c] = { ...gem };
        } else if (gem.isRock) {
          nextBoard[r][c] = { ...gem };
        } else if (gem.obstacle?.type === 'ice_layer') {
          // Ice blocks stay in place and don't fall
          nextBoard[r][c] = { ...gem };
        } else if (gem.obstacle?.type === 'conveyor') {
          // Store conveyor info for this position
          conveyorPositions.set(r, { type: 'conveyor', direction: gem.obstacle.direction });
          // If the gem on the conveyor was NOT matched, keep it in place
          if (!matchIds.has(gem.id)) {
            nextBoard[r][c] = { ...gem };
          }
          // If matched, the position will be filled with a new gem that gets the conveyor obstacle
        }
      }
      
      // Collect non-rock, non-ice, non-conveyor surviving gems
      const survivingGems: Gem[] = [];
      for (let r = 0; r < size; r++) {
        const gem = currentBoard[r][c];
        const isConveyor = gem.obstacle?.type === 'conveyor';
        const isIce = gem.obstacle?.type === 'ice_layer';
        if (!gem.inactive && !gem.isRock && !isIce && !isConveyor && !matchIds.has(gem.id)) {
          survivingGems.push(gem);
        }
      }
      
      // Fill from bottom, skipping rocks, inactive cells, and conveyor positions
      const activeRowsFromBottom = activeRows.slice().reverse();
      let gemIndex = survivingGems.length - 1;
      
      for (const r of activeRowsFromBottom) {
        if (nextBoard[r][c]) continue; // Skip if already filled (rock or inactive)
        
        // Check if this is a conveyor position
        const conveyorInfo = conveyorPositions.get(r);
        
        if (gemIndex >= 0) {
          const newGem = { ...survivingGems[gemIndex], row: r, col: c };
          // Apply conveyor obstacle if this position has one
          if (conveyorInfo) {
            newGem.obstacle = conveyorInfo;
          }
          nextBoard[r][c] = newGem;
          gemIndex--;
        } else {
          let type = getRandomGemType(level);
          let attempts = 0;
          const maxAttempts = 20;
          const allowMatch = Math.random() < 0.1;
          
          if (!allowMatch) {
            while (attempts < maxAttempts && wouldCreateMatch(nextBoard, r, c, type, size)) {
              type = getRandomGemType(level);
              attempts++;
            }
          }
          
          const newGem: Gem = {
            id: `new-${Date.now()}-${r}-${c}-${Math.random()}`,
            type,
            row: r,
            col: c,
          };
          // Apply conveyor obstacle if this position has one
          if (conveyorInfo) {
            newGem.obstacle = conveyorInfo;
          }
          nextBoard[r][c] = newGem;
        }
      }
    }
    
    // Check for crates at the bottom row and collect them
    let cratesCollectedThisDrop = 0;
    const bottomRowIdx = size - 1;
    for (let c = 0; c < size; c++) {
      const gem = nextBoard[bottomRowIdx]?.[c];
      if (gem && gem.isCrate && gem.obstacle?.type === 'crate' && shapeMask[bottomRowIdx]?.[c]) {
        // Crate reached the bottom - collect it!
        cratesCollectedThisDrop++;
        onCrateCollected?.();
        
        // Replace with a new gem
        let type = getRandomGemType(level);
        let attempts = 0;
        while (attempts < 20 && wouldCreateMatch(nextBoard, bottomRowIdx, c, type, size)) {
          type = getRandomGemType(level);
          attempts++;
        }
        nextBoard[bottomRowIdx][c] = {
          id: `crate-collected-${Date.now()}-${c}-${Math.random()}`,
          type,
          row: bottomRowIdx,
          col: c,
        };
      }
    }
    
    return nextBoard;
  };
  
  const wouldCreateMatch = (board: (Gem | null)[][], r: number, c: number, type: GemType, size: number): boolean => {
    if (c >= 2 && board[r][c-1]?.type === type && board[r][c-2]?.type === type) return true;
    if (c >= 1 && c < size - 1 && board[r][c-1]?.type === type && board[r][c+1]?.type === type) return true;
    if (c < size - 2 && board[r][c+1]?.type === type && board[r][c+2]?.type === type) return true;
    if (r >= 2 && board[r-1][c]?.type === type && board[r-2][c]?.type === type) return true;
    if (r >= 1 && r < size - 1 && board[r-1][c]?.type === type && board[r+1]?.[c]?.type === type) return true;
    if (r < size - 2 && board[r+1]?.[c]?.type === type && board[r+2]?.[c]?.type === type) return true;
    if (r < size - 1 && c < size - 1 && board[r][c+1]?.type === type && board[r+1]?.[c]?.type === type && board[r+1]?.[c+1]?.type === type) return true;
    if (r < size - 1 && c >= 1 && board[r][c-1]?.type === type && board[r+1]?.[c]?.type === type && board[r+1]?.[c-1]?.type === type) return true;
    if (r >= 1 && c < size - 1 && board[r][c+1]?.type === type && board[r-1][c]?.type === type && board[r-1][c+1]?.type === type) return true;
    if (r >= 1 && c >= 1 && board[r][c-1]?.type === type && board[r-1][c]?.type === type && board[r-1][c-1]?.type === type) return true;
    return false;
  };

  const isHinted = (r: number, c: number) => {
    if (!hintedMove) return false;
    return (hintedMove.from.r === r && hintedMove.from.c === c) ||
           (hintedMove.to.r === r && hintedMove.to.c === c);
  };

  if (board.length === 0) return null;

  const boardWidth = 400;
  const padding = 8;
  const gap = 4;
  const availableSize = boardWidth - (padding * 2);
  const cellSize = (availableSize - (gap * (boardSize - 1))) / boardSize;
  const outlinePath = generateShapeOutlinePath(shapeMask, cellSize, gap);

  return (
    <div className="relative mx-auto" style={{ width: "min(90vw, 400px)", height: "min(90vw, 400px)" }}>
      {/* Shuffle overlay */}
      <AnimatePresence>
        {isShuffling && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 180 }}
              transition={{ type: "spring", damping: 12, stiffness: 200 }}
              className="bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 text-white font-bold text-3xl md:text-4xl px-8 py-4 rounded-2xl shadow-2xl border-4 border-white/30"
              style={{ textShadow: "2px 2px 4px rgba(0,0,0,0.3)" }}
            >
              <motion.span
                animate={{ 
                  rotate: [0, -5, 5, -5, 5, 0],
                }}
                transition={{ duration: 0.5, repeat: Infinity }}
              >
                SHUFFLE!
              </motion.span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <svg 
        className="absolute inset-0 pointer-events-none z-10"
        style={{ 
          width: "100%", 
          height: "100%",
          padding: `${padding}px`
        }}
        viewBox={`0 0 ${availableSize} ${availableSize}`}
        preserveAspectRatio="xMidYMid meet"
      >
        <path 
          d={outlinePath}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-black dark:text-white"
        />
      </svg>
      <div 
        className={cn(
          "relative touch-none w-full h-full",
          isShuffling && "pointer-events-none"
        )}
        onMouseMove={handleDragMove}
        onMouseUp={handleDragEnd}
        onMouseLeave={handleDragEnd}
        onTouchMove={handleDragMove}
        onTouchEnd={handleDragEnd}
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${board.length > 0 ? board[0].length : 8}, 1fr)`,
          gridTemplateRows: `repeat(${board.length || 8}, 1fr)`,
          gap: "4px",
          padding: "8px"
        }}
      >
      <AnimatePresence initial={false}>
        {board.flat().map((gem) => {
          const r = gem.row;
          const c = gem.col;
          
          if (gem.inactive) {
            return (
              <div
                key={gem.id}
                style={{
                  gridRowStart: r + 1,
                  gridColumnStart: c + 1,
                }}
                className="w-full h-full pointer-events-none"
              />
            );
          }
          
          // Handle rock obstacles - they render differently
          if (gem.isRock) {
            return (
              <motion.div
                key={gem.id}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                style={{
                  gridRowStart: r + 1,
                  gridColumnStart: c + 1,
                }}
                className="relative w-full h-full rounded-lg flex items-center justify-center bg-stone-600 dark:bg-stone-700 gem-shadow"
                data-testid={`rock-${r}-${c}`}
              >
                <Mountain className="w-3/4 h-3/4 text-stone-400" strokeWidth={2.5} />
              </motion.div>
            );
          }
          
          const config = GEM_CONFIG[gem.type];
          const Icon = config.icon;
          const isSelected = selectedGem?.r === r && selectedGem?.c === c;
          const hinted = isHinted(r, c);
          const hasObstacle = gem.obstacle;
          const isChained = gem.obstacle?.type === 'chain';
          const isIced = gem.obstacle?.type === 'ice_layer';
          const isHoney = gem.obstacle?.type === 'honey';
          const isSlime = gem.obstacle?.type === 'slime';
          const isCrate = gem.obstacle?.type === 'crate';
          const isPortal = gem.obstacle?.type === 'portal';
          const isConveyor = gem.obstacle?.type === 'conveyor';
          const iceLayers = gem.obstacle?.layers || 0;
          
          return (
            <motion.div
              key={gem.id}
              layout
              initial={{ scale: 0.8, opacity: 0, y: -50 }}
              animate={{ 
                scale: isShuffling ? [1, 0.5, 0.5, 1] : gem.isMatched ? 0 : 1, 
                opacity: gem.isMatched ? 0 : 1,
                y: 0,
                rotate: isShuffling ? [0, 180, 360] : isSelected ? [0, 10, -10, 0] : 0,
                boxShadow: gem.special === 'row' ? "0 0 25px #06b6d4" : 
                           gem.special === 'column' ? "0 0 25px #84cc16" : 
                           gem.special === 'radial' ? "0 0 25px #f97316" : 
                           gem.special === 'square' ? "0 0 25px #d946ef" : 
                           gem.special === 'color' ? "0 0 30px #fbbf24" : 
                           isPortal ? "0 0 15px #a855f7" :
                           hinted ? "0 0 15px rgba(34,197,94,0.8)" : "none",
                filter: gem.special ? "brightness(1.2)" : "none"
              }}
              transition={{ 
                type: "spring",
                stiffness: 300,
                damping: 25,
                mass: 0.8,
                layout: { type: "spring", stiffness: 400, damping: 30 },
                opacity: { duration: 0.15 },
                scale: isShuffling ? { duration: 0.8, times: [0, 0.4, 0.6, 1] } : { duration: 0.2 },
                rotate: isShuffling ? { duration: 0.8, ease: "easeInOut" } : undefined
              }}
              style={{
                gridRowStart: r + 1,
                gridColumnStart: c + 1,
              }}
              className={cn(
                "relative w-full h-full rounded-lg flex items-center justify-center gem-shadow transition-none cursor-pointer",
                isCrate ? "bg-amber-700" : config.bg,
                isSelected && "ring-4 ring-primary z-10 brightness-110",
                !isSelected && !isChained && !isCrate && "hover:brightness-105",
                gem.special && "animate-pulse",
                hinted && "ring-2 ring-green-400 animate-pulse",
                activePowerUp && !isCrate && "hover:ring-2 hover:ring-yellow-400 hover:shadow-yellow-400/50 cursor-crosshair",
                isChained && "cursor-not-allowed",
                isCrate && "cursor-default",
                isHoney && "brightness-90",
                isSlime && "ring-2 ring-green-600"
              )}
              onMouseDown={(e) => !isCrate && handleDragStart(e, r, c)}
              onTouchStart={(e) => !isCrate && handleDragStart(e, r, c)}
              onClick={() => !isCrate && handleGemClick(r, c)}
              data-testid={`gem-${r}-${c}`}
            >
              {/* For crates, show crate icon instead of gem */}
              {isCrate ? (
                <Package className="w-3/4 h-3/4 text-amber-200" strokeWidth={2.5} />
              ) : (
                <Icon className={cn("w-3/4 h-3/4", config.color, isIced && "opacity-70")} strokeWidth={2.5} />
              )}
              
              {/* Ice layer overlay */}
              {isIced && (
                <div 
                  className={cn(
                    "absolute inset-0 rounded-lg pointer-events-none border-2",
                    iceLayers >= 3 && "bg-cyan-300/60 border-cyan-400",
                    iceLayers === 2 && "bg-cyan-200/50 border-cyan-300",
                    iceLayers === 1 && "bg-cyan-100/40 border-cyan-200"
                  )}
                >
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-lg font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                      {iceLayers}
                    </span>
                  </div>
                </div>
              )}
              
              {/* Chain overlay */}
              {isChained && (
                <div className="absolute inset-0 rounded-lg pointer-events-none flex items-center justify-center">
                  <div className="absolute inset-0 bg-gray-600/30 rounded-lg" />
                  <Link2 className="w-1/2 h-1/2 text-gray-600 dark:text-gray-400 drop-shadow-lg" strokeWidth={3} />
                </div>
              )}
              
              {/* Honey overlay */}
              {isHoney && (
                <div className="absolute inset-0 rounded-lg pointer-events-none bg-amber-400/40 border-2 border-amber-500">
                  <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-amber-500/60 rounded-b-lg" />
                </div>
              )}
              
              {/* Slime overlay */}
              {isSlime && (
                <div className="absolute inset-0 rounded-lg pointer-events-none">
                  <div className="absolute inset-0 bg-green-500/30 rounded-lg animate-pulse" />
                  <div className="absolute -top-1 -left-1 -right-1 h-3 bg-gradient-to-b from-green-600 to-transparent rounded-t-lg" />
                </div>
              )}
              
              {/* Crate border accent */}
              {isCrate && (
                <div className="absolute inset-0 rounded-lg pointer-events-none border-2 border-amber-900/50" />
              )}
              
              {/* Portal indicator */}
              {isPortal && (
                <div className="absolute top-0 left-0 pointer-events-none">
                  <div className="bg-purple-500 rounded-full p-0.5 shadow-[0_0_8px_#a855f7] animate-pulse">
                    <span className="text-[8px] font-bold text-white px-1">{gem.obstacle?.portalId}</span>
                  </div>
                </div>
              )}
              
              {/* Conveyor indicator */}
              {isConveyor && (
                <div className="absolute bottom-0 left-0 right-0 h-2 bg-gray-500/50 rounded-b-lg flex items-center justify-center pointer-events-none">
                  {gem.obstacle?.direction === 'right' ? (
                    <ArrowRight className="w-3 h-3 text-white animate-pulse" strokeWidth={3} />
                  ) : (
                    <ArrowLeft className="w-3 h-3 text-white animate-pulse" strokeWidth={3} />
                  )}
                </div>
              )}
              {gem.special === 'row' && (
                <div className="absolute bottom-0 right-0 pointer-events-none">
                  <div className="bg-cyan-500 rounded-full p-0.5 shadow-[0_0_12px_#06b6d4]">
                    <ArrowLeftRight className="w-3 h-3 text-white" strokeWidth={3} />
                  </div>
                </div>
              )}
              {gem.special === 'column' && (
                <div className="absolute bottom-0 right-0 pointer-events-none">
                  <div className="bg-lime-500 rounded-full p-0.5 shadow-[0_0_12px_#84cc16]">
                    <ArrowUpDown className="w-3 h-3 text-white" strokeWidth={3} />
                  </div>
                </div>
              )}
              {gem.special === 'radial' && (
                <div className="absolute bottom-0 right-0 pointer-events-none">
                  <div className="bg-orange-500 rounded-full p-0.5 shadow-[0_0_12px_#f97316] animate-pulse">
                    <Crosshair className="w-3 h-3 text-white" strokeWidth={3} />
                  </div>
                </div>
              )}
              {gem.special === 'square' && (
                <div className="absolute bottom-0 right-0 pointer-events-none">
                  <div className="bg-fuchsia-500 rounded-full p-0.5 shadow-[0_0_12px_#d946ef]">
                    <Grid2X2 className="w-3 h-3 text-white" strokeWidth={3} />
                  </div>
                </div>
              )}
              {gem.special === 'color' && (
                <div className="absolute bottom-0 right-0 pointer-events-none">
                  <div className="bg-gradient-to-br from-yellow-400 to-amber-500 rounded-full p-0.5 shadow-[0_0_15px_#fbbf24] animate-pulse">
                    <Sparkles className="w-3 h-3 text-white" strokeWidth={3} />
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
      </div>
    </div>
  );
}

export const GameBoard = forwardRef(GameBoardInner);
