import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Trophy, ArrowRight, RotateCcw, Star } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface LevelCompleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  level: number;
  score: number;
  stars: number;
  movesUsed: number;
  moveLimit: number;
  onNextLevel: () => void;
  onReplay: () => void;
  onLevelSelect: () => void;
  isDailyChallenge?: boolean;
}

export function LevelCompleteDialog({ 
  open, 
  onOpenChange, 
  level, 
  score,
  stars,
  movesUsed,
  moveLimit,
  onNextLevel, 
  onReplay,
  onLevelSelect,
  isDailyChallenge = false
}: LevelCompleteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent 
        className="sm:max-w-md text-center [&>button]:hidden" 
        data-testid="dialog-level-complete"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <motion.div 
            className="mx-auto mb-4 w-20 h-20 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-full flex items-center justify-center shadow-lg shadow-amber-500/30"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
          >
            <Trophy className="w-10 h-10 text-white" />
          </motion.div>
          
          <div className="flex justify-center gap-2 mb-2">
            {[1, 2, 3].map((starNum) => (
              <motion.div
                key={starNum}
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ 
                  type: "spring", 
                  stiffness: 200, 
                  damping: 15,
                  delay: starNum * 0.15 
                }}
              >
                <Star 
                  className={cn(
                    "w-10 h-10 transition-all",
                    starNum <= stars 
                      ? "text-yellow-400 fill-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]" 
                      : "text-slate-300 dark:text-slate-600"
                  )} 
                />
              </motion.div>
            ))}
          </div>
          
          <DialogTitle className="text-2xl font-display">
            {isDailyChallenge ? "Daily Challenge Complete!" : `Level ${level} Complete!`}
          </DialogTitle>
          <DialogDescription className="text-lg">
            {stars === 3 ? (
              <span className="text-yellow-500 font-bold">Perfect! </span>
            ) : stars === 2 ? (
              <span className="text-green-500 font-bold">Great job! </span>
            ) : (
              <span className="text-blue-500 font-bold">Nice! </span>
            )}
            You scored <span className="font-bold text-primary">{score.toLocaleString()}</span> points
          </DialogDescription>
          <p className="text-sm text-muted-foreground mt-1">
            Completed in {movesUsed} moves (out of {moveLimit})
          </p>
        </DialogHeader>

        <div className="space-y-3 mt-6">
          <Button 
            className="w-full font-bold text-lg py-6 bg-gradient-to-r from-primary to-purple-600 shadow-lg"
            onClick={onNextLevel}
            data-testid="button-next-level"
          >
            Next Level <ArrowRight className="ml-2 w-5 h-5" />
          </Button>
          
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              className="flex-1 font-medium"
              onClick={onReplay}
              data-testid="button-replay-level"
            >
              <RotateCcw className="mr-2 w-4 h-4" /> Replay
            </Button>
            <Button 
              variant="outline" 
              className="flex-1 font-medium"
              onClick={onLevelSelect}
              data-testid="button-level-select-from-dialog"
            >
              Level Select
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
