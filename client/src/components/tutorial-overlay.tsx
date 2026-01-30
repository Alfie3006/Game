import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeftRight, Target, Star, X, Settings, ShoppingBag, Coins, Sparkles, Calendar, RefreshCcw, Grid3X3 } from "lucide-react";
import { GEM_CONFIG } from "@/lib/game-logic";

const TUTORIAL_KEY = 'gemMatchTutorialSeen';

const TUTORIAL_STEPS = [
  {
    title: "Welcome to Gem Match!",
    content: "Learn how to play this fun puzzle game in just a few steps.",
    icon: <Star className="w-12 h-12 text-yellow-400" />,
  },
  {
    title: "Swap Adjacent Gems",
    content: "Tap a gem, then tap an adjacent gem to swap them. The swap only works if it creates a match!",
    icon: <ArrowLeftRight className="w-12 h-12 text-blue-400" />,
  },
  {
    title: "Match 3 or More",
    content: "Line up 3 or more gems of the same type in a row, column, or 2x2 square to clear them and earn points.",
    icon: (
      <div className="flex gap-1">
        {Object.values(GEM_CONFIG).slice(0, 3).map((config, i) => {
          const Icon = config.icon;
          return <Icon key={i} className={`w-8 h-8 ${config.color}`} />;
        })}
      </div>
    ),
  },
  {
    title: "Collect Gems",
    content: "Each level has collection targets. Collect the required number of each gem type to complete the level!",
    icon: <Target className="w-12 h-12 text-green-400" />,
  },
  {
    title: "Watch Your Moves",
    content: "You have a limited number of moves per level. Plan carefully to complete your collection before running out!",
    icon: <span className="text-4xl font-bold text-primary">25</span>,
  },
  {
    title: "Coins & Power-Ups",
    content: "Earn coins by completing levels. Use the Shop button to buy power-ups like Row Blast, Column Blast, and more!",
    icon: (
      <div className="flex items-center gap-2">
        <Coins className="w-8 h-8 text-amber-500" />
        <ShoppingBag className="w-8 h-8 text-primary" />
      </div>
    ),
  },
  {
    title: "Using Power-Ups",
    content: "Tap a power-up button, then tap a gem to activate it. Power-ups can clear rows, columns, or all gems of one color!",
    icon: <Sparkles className="w-12 h-12 text-yellow-400" />,
  },
  {
    title: "Settings & More",
    content: "Tap the gear icon to access settings, view your stats, achievements, and a help guide for special abilities.",
    icon: <Settings className="w-12 h-12 text-muted-foreground" />,
  },
  {
    title: "Other Buttons",
    content: "Use Restart to try again, Levels to replay completed levels, and complete the Daily Challenge for 100 coins!",
    icon: (
      <div className="flex items-center gap-2">
        <RefreshCcw className="w-7 h-7 text-primary" />
        <Grid3X3 className="w-7 h-7 text-blue-400" />
        <Calendar className="w-7 h-7 text-orange-400" />
      </div>
    ),
  },
];

interface TutorialOverlayProps {
  onComplete: () => void;
  forceShow?: boolean;
}

export function TutorialOverlay({ onComplete, forceShow = false }: TutorialOverlayProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (forceShow) {
      setVisible(true);
      return;
    }
    
    const seen = localStorage.getItem(TUTORIAL_KEY);
    if (!seen) {
      setVisible(true);
    }
  }, [forceShow]);

  const handleNext = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleComplete();
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = () => {
    localStorage.setItem(TUTORIAL_KEY, 'true');
    setVisible(false);
    onComplete();
  };

  if (!visible) return null;

  const step = TUTORIAL_STEPS[currentStep];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        data-testid="tutorial-overlay"
      >
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-8 relative"
        >
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4"
            onClick={handleSkip}
            data-testid="button-skip-tutorial"
          >
            <X className="w-4 h-4" />
          </Button>

          <div className="flex flex-col items-center text-center">
            <div className="mb-6 p-4 bg-gradient-to-br from-primary/10 to-purple-500/10 rounded-full">
              {step.icon}
            </div>
            
            <h2 className="text-2xl font-display font-bold text-foreground mb-3">
              {step.title}
            </h2>
            
            <p className="text-muted-foreground mb-8">
              {step.content}
            </p>

            <div className="flex items-center gap-2 mb-6">
              {TUTORIAL_STEPS.map((_, i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full transition-all ${
                    i === currentStep 
                      ? 'w-6 bg-primary' 
                      : i < currentStep 
                        ? 'bg-primary/50' 
                        : 'bg-muted'
                  }`}
                />
              ))}
            </div>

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
                data-testid="button-next"
              >
                {currentStep === TUTORIAL_STEPS.length - 1 ? "Let's Play!" : "Next"}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
