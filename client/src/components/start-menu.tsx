import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Play, Grid3X3, Calendar, Trophy, Settings, Gem } from "lucide-react";
import { isDailyChallengeCompleted } from "@/lib/daily-challenge";

interface StartMenuProps {
  onPlay: () => void;
  onLevelSelect: () => void;
  onDailyChallenge: () => void;
  onSettings: () => void;
  maxLevel: number;
}

export function StartMenu({ onPlay, onLevelSelect, onDailyChallenge, onSettings, maxLevel }: StartMenuProps) {
  const dailyCompleted = isDailyChallengeCompleted();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100 via-slate-50 to-slate-100 dark:from-slate-900 dark:via-slate-950 dark:to-black text-slate-900 dark:text-slate-100 p-4">
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-8"
      >
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
          className="inline-block mb-4"
        >
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-2xl shadow-indigo-500/30">
            <Gem className="w-14 h-14 text-white" />
          </div>
        </motion.div>
        
        <h1 className="text-5xl md:text-6xl font-display font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-purple-600 mb-3">
          Gem Match
        </h1>
        <p className="text-muted-foreground text-lg">
          Match gems, collect targets, beat all 20 levels!
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className="w-full max-w-sm space-y-3"
      >
        <Button
          size="lg"
          className="w-full h-14 text-lg gap-3 shadow-lg shadow-primary/20"
          onClick={onPlay}
          data-testid="button-start-play"
        >
          <Play className="w-6 h-6" />
          Play Level {maxLevel}
        </Button>

        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            size="lg"
            className="h-12 gap-2"
            onClick={onLevelSelect}
            data-testid="button-start-levels"
          >
            <Grid3X3 className="w-5 h-5" />
            Levels
          </Button>
          
          <Button
            variant="outline"
            size="lg"
            className={`h-12 gap-2 ${dailyCompleted ? 'opacity-60' : ''}`}
            onClick={onDailyChallenge}
            disabled={dailyCompleted}
            data-testid="button-start-daily"
          >
            <Calendar className="w-5 h-5" />
            {dailyCompleted ? 'Done!' : 'Daily'}
          </Button>
        </div>

        <Button
          variant="ghost"
          size="lg"
          className="w-full h-12 gap-2 text-muted-foreground"
          onClick={onSettings}
          data-testid="button-start-settings"
        >
          <Settings className="w-5 h-5" />
          Settings
        </Button>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-12 text-center"
      >
        <Card className="inline-block">
          <CardContent className="p-4 flex items-center gap-3">
            <Trophy className="w-5 h-5 text-yellow-500" />
            <div className="text-left">
              <p className="text-sm font-medium">Progress</p>
              <p className="text-xs text-muted-foreground">
                Level {maxLevel} of 20 unlocked
              </p>
            </div>
            <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-primary to-purple-500 rounded-full"
                style={{ width: `${(maxLevel / 20) * 100}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
