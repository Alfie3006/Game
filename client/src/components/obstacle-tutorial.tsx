import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, X, Mountain, Link2, Package, ArrowLeftRight } from "lucide-react";
import { getObstacleDescription, getNewObstacleForLevel, type ObstacleType } from "@/lib/game-logic";

const OBSTACLE_TUTORIAL_KEY = 'obstaclesTutorialSeen';

interface ObstacleTutorialProps {
  level: number;
  onComplete: () => void;
}

const OBSTACLE_ICONS: Record<ObstacleType, React.ReactNode> = {
  rock: (
    <div className="w-16 h-16 rounded-lg bg-stone-600 flex items-center justify-center">
      <Mountain className="w-10 h-10 text-stone-400" />
    </div>
  ),
  ice_layer: (
    <div className="w-16 h-16 rounded-lg bg-cyan-200 border-2 border-cyan-400 flex items-center justify-center relative">
      <div className="w-8 h-8 rounded bg-red-400 opacity-70" />
      <span className="absolute text-cyan-700 font-bold text-lg">2</span>
    </div>
  ),
  chain: (
    <div className="w-16 h-16 rounded-lg bg-fuchsia-200 flex items-center justify-center relative">
      <div className="w-8 h-8 rounded bg-fuchsia-400" />
      <Link2 className="absolute w-8 h-8 text-gray-600" strokeWidth={3} />
    </div>
  ),
  crate: (
    <div className="w-16 h-16 rounded-lg bg-amber-200 border-4 border-amber-700 flex items-center justify-center">
      <Package className="w-8 h-8 text-amber-700" />
    </div>
  ),
  honey: (
    <div className="w-16 h-16 rounded-lg bg-amber-400/40 border-2 border-amber-500 flex items-center justify-center relative">
      <div className="w-8 h-8 rounded bg-orange-400" />
      <div className="absolute bottom-0 left-0 right-0 h-4 bg-amber-500/60 rounded-b-lg" />
    </div>
  ),
  slime: (
    <div className="w-16 h-16 rounded-lg bg-green-300 ring-2 ring-green-600 flex items-center justify-center relative">
      <div className="w-8 h-8 rounded bg-yellow-400" />
      <div className="absolute -top-1 left-0 right-0 h-3 bg-gradient-to-b from-green-600 to-transparent rounded-t-lg" />
    </div>
  ),
  portal: (
    <div className="flex gap-2">
      <div className="w-12 h-12 rounded-lg bg-purple-300 flex items-center justify-center shadow-[0_0_10px_#a855f7]">
        <span className="text-purple-700 font-bold">A</span>
      </div>
      <ArrowLeftRight className="w-6 h-6 text-purple-500 self-center" />
      <div className="w-12 h-12 rounded-lg bg-purple-300 flex items-center justify-center shadow-[0_0_10px_#a855f7]">
        <span className="text-purple-700 font-bold">A</span>
      </div>
    </div>
  ),
  conveyor: (
    <div className="w-16 h-16 rounded-lg bg-blue-200 flex items-center justify-center relative">
      <div className="w-8 h-8 rounded bg-blue-400" />
      <div className="absolute bottom-0 left-0 right-0 h-3 bg-gray-500/50 rounded-b-lg flex items-center justify-center">
        <ArrowRight className="w-4 h-4 text-white" />
      </div>
    </div>
  ),
};

const ADVANCED_INTRO = {
  title: "Welcome to Advanced Levels!",
  content: "You've completed the first 10 levels! From now on, you'll encounter special obstacles that make each level more challenging. Learn to overcome them to become a true Gem Master!",
  icon: (
    <div className="flex gap-2">
      <div className="w-10 h-10 rounded bg-stone-600 flex items-center justify-center">
        <Mountain className="w-6 h-6 text-stone-400" />
      </div>
      <div className="w-10 h-10 rounded bg-cyan-200 border border-cyan-400 flex items-center justify-center">
        <span className="text-cyan-700 text-sm font-bold">2</span>
      </div>
      <div className="w-10 h-10 rounded bg-purple-300 flex items-center justify-center shadow-[0_0_6px_#a855f7]">
        <span className="text-purple-700 text-sm font-bold">P</span>
      </div>
    </div>
  ),
};

function getSeenObstacles(): ObstacleType[] {
  try {
    const seen = localStorage.getItem(OBSTACLE_TUTORIAL_KEY);
    return seen ? JSON.parse(seen) : [];
  } catch {
    return [];
  }
}

function markObstacleSeen(type: ObstacleType) {
  const seen = getSeenObstacles();
  if (!seen.includes(type)) {
    seen.push(type);
    localStorage.setItem(OBSTACLE_TUTORIAL_KEY, JSON.stringify(seen));
  }
}

function hasSeenAdvancedIntro(): boolean {
  try {
    return localStorage.getItem('advancedLevelsTutorialSeen') === 'true';
  } catch {
    return false;
  }
}

function markAdvancedIntroSeen() {
  localStorage.setItem('advancedLevelsTutorialSeen', 'true');
}

export function ObstacleTutorial({ level, onComplete }: ObstacleTutorialProps) {
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  const [obstacleType, setObstacleType] = useState<ObstacleType | null>(null);

  useEffect(() => {
    const newObstacle = getNewObstacleForLevel(level);
    
    // Level 11 - show intro first if not seen
    if (level === 11 && !hasSeenAdvancedIntro()) {
      setShowIntro(true);
      setVisible(true);
    }
    
    // Check if this level introduces a new obstacle
    if (newObstacle) {
      const seenObstacles = getSeenObstacles();
      if (!seenObstacles.includes(newObstacle)) {
        setObstacleType(newObstacle);
        setVisible(true);
      }
    }
  }, [level]);

  const handleNext = () => {
    if (showIntro) {
      markAdvancedIntroSeen();
      setShowIntro(false);
      
      // If there's also an obstacle to show
      if (obstacleType) {
        setStep(0);
      } else {
        handleComplete();
      }
      return;
    }
    
    handleComplete();
  };

  const handleComplete = () => {
    if (obstacleType) {
      markObstacleSeen(obstacleType);
    }
    setVisible(false);
    onComplete();
  };

  const handleSkip = () => {
    if (showIntro) {
      markAdvancedIntroSeen();
    }
    if (obstacleType) {
      markObstacleSeen(obstacleType);
    }
    setVisible(false);
    onComplete();
  };

  if (!visible) return null;

  // Show intro for level 11
  if (showIntro) {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          data-testid="obstacle-tutorial-overlay"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-8 relative"
          >
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4"
              onClick={handleSkip}
              data-testid="button-skip-obstacle-tutorial"
            >
              <X className="w-4 h-4" />
            </Button>

            <div className="flex flex-col items-center text-center">
              <div className="mb-6 p-4 bg-gradient-to-br from-amber-500/20 to-purple-500/20 rounded-full">
                {ADVANCED_INTRO.icon}
              </div>
              
              <h2 className="text-2xl font-display font-bold text-foreground mb-3">
                {ADVANCED_INTRO.title}
              </h2>
              
              <p className="text-muted-foreground mb-8">
                {ADVANCED_INTRO.content}
              </p>

              <Button
                className="w-full"
                onClick={handleNext}
                data-testid="button-continue-tutorial"
              >
                Continue
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  // Show obstacle tutorial
  if (!obstacleType) return null;
  
  const description = getObstacleDescription(obstacleType);
  const icon = OBSTACLE_ICONS[obstacleType];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        data-testid="obstacle-tutorial-overlay"
      >
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-8 relative"
        >
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4"
            onClick={handleSkip}
            data-testid="button-skip-obstacle-tutorial"
          >
            <X className="w-4 h-4" />
          </Button>

          <div className="flex flex-col items-center text-center">
            <div className="mb-4 text-sm font-medium text-muted-foreground bg-muted px-3 py-1 rounded-full">
              Level {level} - New Obstacle
            </div>
            
            <div className="mb-6 p-4 bg-gradient-to-br from-primary/10 to-orange-500/10 rounded-2xl">
              {icon}
            </div>
            
            <h2 className="text-2xl font-display font-bold text-foreground mb-3">
              {description.name}
            </h2>
            
            <p className="text-muted-foreground mb-8">
              {description.description}
            </p>

            <div className="flex gap-3 w-full">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleSkip}
                data-testid="button-skip"
              >
                Skip
              </Button>
              <Button
                className="flex-1"
                onClick={handleNext}
                data-testid="button-got-it"
              >
                Got it!
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export function resetObstacleTutorials() {
  localStorage.removeItem(OBSTACLE_TUTORIAL_KEY);
  localStorage.removeItem('advancedLevelsTutorialSeen');
}
