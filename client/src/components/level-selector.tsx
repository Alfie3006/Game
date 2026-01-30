import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Lock, Star, Play, Mountain, Snowflake, Link2, Package, Droplet, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { getLevelConfig, getGemPoolSize, generateShapeMask, getNewObstacleForLevel, getLevelObstacles, type BoardShape, type ObstacleType } from "@/lib/game-logic";

interface LevelSelectorProps {
  maxUnlockedLevel: number;
  currentLevel: number;
  onSelectLevel: (level: number) => void;
  onBack: () => void;
}

const TOTAL_LEVELS = 20;

const SHAPE_LABELS: Record<BoardShape, string> = {
  square: "Square",
  diamond: "Diamond",
  cross: "Cross",
  heart: "Heart",
  corners: "Cross",
  hourglass: "Hourglass",
};

export function LevelSelector({ maxUnlockedLevel, currentLevel, onSelectLevel, onBack }: LevelSelectorProps) {
  const levels = Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1);
  
  const getBoardInfo = (level: number) => {
    const config = getLevelConfig(level);
    const newObstacle = getNewObstacleForLevel(level);
    return {
      size: config.size,
      shape: config.shape,
      shapeLabel: SHAPE_LABELS[config.shape],
      gems: getGemPoolSize(level),
      hasObstacles: level >= 11,
      newObstacle,
    };
  };
  
  const getObstacleIcon = (type: ObstacleType | null) => {
    if (!type) return null;
    switch (type) {
      case 'rock': return <Mountain className="w-3 h-3" />;
      case 'ice_layer': return <Snowflake className="w-3 h-3" />;
      case 'chain': return <Link2 className="w-3 h-3" />;
      case 'crate': return <Package className="w-3 h-3" />;
      case 'honey': return <Droplet className="w-3 h-3 text-amber-500" />;
      case 'slime': return <Droplet className="w-3 h-3 text-green-500" />;
      case 'portal': return <span className="text-[10px] font-bold">P</span>;
      case 'conveyor': return <ArrowLeft className="w-3 h-3" />;
      default: return <AlertTriangle className="w-3 h-3" />;
    }
  };
  
  const getObstacleName = (type: ObstacleType): string => {
    const names: Record<ObstacleType, string> = {
      'rock': 'Rocks',
      'ice_layer': 'Ice',
      'chain': 'Chains',
      'crate': 'Crates',
      'honey': 'Honey',
      'slime': 'Slime',
      'portal': 'Portals',
      'conveyor': 'Conveyors',
    };
    return names[type];
  };

  const ShapePreview = ({ level }: { level: number }) => {
    const config = getLevelConfig(level);
    const actualSize = config.size;
    const mask = generateShapeMask(actualSize, config.shape);
    
    return (
      <div 
        className="mx-auto my-2 grid gap-px"
        style={{ 
          gridTemplateColumns: `repeat(${actualSize}, 1fr)`,
          width: '56px',
          height: '56px'
        }}
      >
        {mask.map((row, r) =>
          row.map((active, c) => (
            <div
              key={`${r}-${c}`}
              className={cn(
                "rounded-sm",
                active ? "bg-primary/60" : "bg-transparent"
              )}
            />
          ))
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100 via-slate-50 to-slate-100 dark:from-slate-900 dark:via-slate-950 dark:to-black text-slate-900 dark:text-slate-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <Button 
            variant="ghost" 
            onClick={onBack}
            className="mb-4"
            data-testid="button-back-from-levels"
          >
            <ArrowLeft className="mr-2 w-4 h-4" /> Back to Game
          </Button>
          
          <h1 className="text-4xl md:text-5xl font-display font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-purple-600 mb-2 text-center">
            Select Level
          </h1>
          <p className="text-muted-foreground font-medium text-center">
            Choose a level to play • Complete levels to unlock more
          </p>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {levels.map((level, index) => {
            const isUnlocked = level <= maxUnlockedLevel;
            const isCurrent = level === currentLevel;
            
            return (
              <motion.div
                key={level}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card 
                  className={cn(
                    "relative transition-all duration-200 overflow-visible",
                    isUnlocked && "hover-elevate",
                    !isUnlocked && "opacity-60",
                    isCurrent && "ring-2 ring-primary shadow-lg shadow-primary/20"
                  )}
                  data-testid={`card-level-${level}`}
                >
                  <CardHeader className="p-3 pb-1">
                    <CardTitle className="text-center flex items-center justify-center gap-2">
                      {isUnlocked ? (
                        <>
                          <span className="text-2xl font-display">{level}</span>
                          {level < maxUnlockedLevel && (
                            <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                          )}
                        </>
                      ) : (
                        <Lock className="w-5 h-5 text-muted-foreground" />
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 pt-1 text-center">
                    {isUnlocked ? (
                      <>
                        <ShapePreview level={level} />
                        <div className="text-xs text-muted-foreground space-y-1">
                          <div>
                            {getBoardInfo(level).shape === 'square' 
                              ? `${getBoardInfo(level).size}×${getBoardInfo(level).size} ${getBoardInfo(level).shapeLabel}`
                              : getBoardInfo(level).shapeLabel
                            }
                          </div>
                          <div>{getBoardInfo(level).gems} Gems</div>
                          {getBoardInfo(level).hasObstacles && (
                            <div className="flex flex-wrap items-center justify-center gap-1 text-orange-600 dark:text-orange-400">
                              {getLevelObstacles(level).map((obstacleType, idx) => (
                                <span key={obstacleType} className="flex items-center gap-0.5">
                                  {getObstacleIcon(obstacleType)}
                                  <span className="text-[10px]">{getObstacleName(obstacleType)}</span>
                                  {idx < getLevelObstacles(level).length - 1 && <span className="text-muted-foreground mx-0.5">·</span>}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <Button 
                          size="sm" 
                          className="w-full mt-2"
                          variant={isCurrent ? "default" : "outline"}
                          onClick={() => onSelectLevel(level)}
                          data-testid={`button-play-level-${level}`}
                        >
                          <Play className="w-3 h-3 mr-1" /> Play
                        </Button>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-4">
                        <Lock className="w-10 h-10 text-muted-foreground/50" />
                        <p className="text-xs text-muted-foreground mt-2">Locked</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-8 p-6 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800 max-w-md mx-auto">
          <h4 className="font-display font-bold text-blue-700 dark:text-blue-300 mb-2 text-center">Level Progression</h4>
          <ul className="text-sm space-y-2 text-slate-600 dark:text-slate-300 list-disc list-inside">
            <li>Higher levels have larger boards</li>
            <li>More gem types appear as you progress</li>
            <li>Complete a level to unlock the next one</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
