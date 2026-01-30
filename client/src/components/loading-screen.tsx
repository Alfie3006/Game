import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Gem } from "lucide-react";

interface LoadingScreenProps {
  level: number;
  onComplete: () => void;
}

export function LoadingScreen({ level, onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const duration = 1200;
    const interval = 20;
    const steps = duration / interval;
    const increment = 100 / steps;
    let currentProgress = 0;

    const timer = setInterval(() => {
      currentProgress += increment;
      if (currentProgress >= 100) {
        setProgress(100);
        clearInterval(timer);
        setTimeout(onComplete, 150);
      } else {
        setProgress(currentProgress);
      }
    }, interval);

    return () => clearInterval(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900"
      data-testid="loading-screen"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col items-center gap-6"
      >
        <div className="relative">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-20 h-20 rounded-full border-4 border-indigo-500/30 border-t-indigo-400"
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <Gem className="w-8 h-8 text-indigo-400" />
          </div>
        </div>

        <div className="text-center">
          <h2 className="text-2xl font-display font-bold text-white mb-1">
            Level {level}
          </h2>
          <p className="text-indigo-300/80 text-sm">
            {level >= 11 ? "Obstacles await..." : "Get ready to match!"}
          </p>
        </div>

        <div className="w-64 space-y-2">
          <div className="h-2 bg-slate-700/50 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.1 }}
            />
          </div>
          <p className="text-center text-xs text-slate-400">
            Loading... {Math.round(progress)}%
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
