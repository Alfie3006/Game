import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Zap, Move, Sparkles, Infinity, Package } from "lucide-react";
import { GEM_CONFIG, GemType, GemCollection } from "@/lib/game-logic";
import { cn } from "@/lib/utils";

interface GameHUDProps {
  score: number;
  level: number;
  highScore: number;
  collected: GemCollection;
  targets: GemCollection;
  movesRemaining: number;
  currentCombo: number;
  unlimitedMoves?: boolean;
  cratesCollected?: number;
  cratesRequired?: number;
}

export function GameHUD({ score, level, highScore, collected = {}, targets = {}, movesRemaining, currentCombo, unlimitedMoves = false, cratesCollected = 0, cratesRequired = 0 }: GameHUDProps) {
  const safeCollected = collected || {};
  const safeTargets = targets || {};
  
  // Get active types from targets (only show gems with target > 0)
  const activeTypes = (Object.keys(safeTargets) as GemType[]).filter(type => (safeTargets[type] || 0) > 0);
  
  return (
    <div className="w-full max-w-md mx-auto space-y-4 mb-6">
      <div className="flex justify-between items-end px-2">
        <div className="flex flex-col">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Trophy className="w-3 h-3" /> Level Best
          </span>
          <span className="text-xl font-display font-bold text-slate-700 dark:text-slate-200">
            {highScore.toLocaleString()}
          </span>
        </div>
        
        <div className="flex flex-col items-center">
          <span className="text-xs font-bold text-primary uppercase tracking-wider">
            Level {level}
          </span>
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1 mt-1">
            <Move className="w-3 h-3" /> Moves
          </span>
          <motion.span 
            key={unlimitedMoves ? 'unlimited' : movesRemaining}
            initial={{ scale: 1.3 }}
            animate={{ scale: 1 }}
            className={cn(
              "text-2xl font-display font-bold",
              unlimitedMoves ? "text-primary" : movesRemaining <= 5 ? "text-red-500" : movesRemaining <= 10 ? "text-amber-500" : "text-slate-700 dark:text-slate-200"
            )}
          >
            {unlimitedMoves ? <Infinity className="w-7 h-7" /> : movesRemaining}
          </motion.span>
        </div>
        
        <div className="flex flex-col items-end">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Zap className="w-3 h-3 text-yellow-500" /> Score
          </span>
          <motion.span 
            key={score}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            className="text-3xl font-display font-bold text-primary text-shadow"
            data-testid="text-score"
          >
            {score.toLocaleString()}
          </motion.span>
        </div>
      </div>

      <div className="h-8 relative">
        <AnimatePresence>
          {currentCombo > 1 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              className="absolute inset-0 flex justify-center items-center"
            >
              <div className="bg-gradient-to-r from-orange-500 to-rose-500 text-white px-4 py-1 rounded-full font-bold flex items-center gap-2 shadow-lg">
                <Sparkles className="w-4 h-4" />
                {currentCombo}x COMBO!
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="bg-white/60 dark:bg-black/20 backdrop-blur-sm rounded-xl p-3 border border-white/30">
        <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 text-center">
          Collect to Complete Level
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(activeTypes.length + (cratesRequired > 0 ? 1 : 0), 5)}, 1fr)` }}>
          {/* Crate collection display */}
          {cratesRequired > 0 && (
            <div 
              className={cn(
                "flex flex-col items-center p-2 rounded-lg transition-all",
                cratesCollected >= cratesRequired ? "bg-green-100 dark:bg-green-900/30" : "bg-amber-50 dark:bg-amber-900/20"
              )}
              data-testid="collection-crates"
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-1 bg-amber-600">
                <Package className="w-5 h-5 text-white" strokeWidth={2.5} />
              </div>
              <div className="text-xs font-bold">
                <motion.span
                  key={cratesCollected}
                  initial={{ scale: 1.3 }}
                  animate={{ scale: 1 }}
                  className={cn(cratesCollected >= cratesRequired && "text-green-600 dark:text-green-400")}
                >
                  {cratesCollected}
                </motion.span>
                <span className="text-muted-foreground">/{cratesRequired}</span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-1 overflow-hidden">
                <motion.div
                  className={cn(
                    "h-full rounded-full",
                    cratesCollected >= cratesRequired ? "bg-green-500" : "bg-amber-500"
                  )}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (cratesCollected / cratesRequired) * 100)}%` }}
                  transition={{ type: "spring", stiffness: 100 }}
                />
              </div>
            </div>
          )}
          {activeTypes.map(type => {
            const config = GEM_CONFIG[type];
            const Icon = config.icon;
            const current = safeCollected[type] || 0;
            const target = safeTargets[type] || 0;
            const isComplete = current >= target;
            const progress = target > 0 ? Math.min(100, (current / target) * 100) : 0;
            
            return (
              <div 
                key={type}
                className={cn(
                  "flex flex-col items-center p-2 rounded-lg transition-all",
                  isComplete ? "bg-green-100 dark:bg-green-900/30" : "bg-slate-50 dark:bg-slate-800/50"
                )}
                data-testid={`collection-${type}`}
              >
                <div className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center mb-1",
                  config.bg
                )}>
                  <Icon className={cn("w-5 h-5", config.color)} strokeWidth={2.5} />
                </div>
                <div className="text-xs font-bold">
                  <motion.span
                    key={current}
                    initial={{ scale: 1.3 }}
                    animate={{ scale: 1 }}
                    className={cn(isComplete && "text-green-600 dark:text-green-400")}
                  >
                    {current}
                  </motion.span>
                  <span className="text-muted-foreground">/{target}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-1 overflow-hidden">
                  <motion.div
                    className={cn(
                      "h-full rounded-full",
                      isComplete ? "bg-green-500" : "bg-gradient-to-r from-blue-400 to-purple-500"
                    )}
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ type: "spring", stiffness: 100 }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
