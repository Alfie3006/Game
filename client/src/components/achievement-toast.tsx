import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Award, Target, Zap, Gem, Trophy, Star, Medal, Sparkles, Gamepad2, BarChart, Calendar, Flame, Stars, LucideIcon } from "lucide-react";
import { Achievement } from "@/lib/achievements";

const ICON_MAP: Record<string, LucideIcon> = {
  target: Target,
  zap: Zap,
  gem: Gem,
  trophy: Trophy,
  star: Star,
  medal: Medal,
  sparkles: Sparkles,
  gamepad2: Gamepad2,
  'bar-chart': BarChart,
  calendar: Calendar,
  flame: Flame,
  stars: Stars,
};

interface AchievementToastProps {
  achievement: Achievement | null;
  onDismiss: () => void;
}

export function AchievementToast({ achievement, onDismiss }: AchievementToastProps) {
  useEffect(() => {
    if (achievement) {
      const timer = setTimeout(onDismiss, 4000);
      return () => clearTimeout(timer);
    }
  }, [achievement, onDismiss]);

  const IconComponent = achievement ? (ICON_MAP[achievement.icon] || Star) : Star;

  return (
    <AnimatePresence>
      {achievement && (
        <motion.div
          initial={{ opacity: 0, y: -50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.9 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50"
          onClick={onDismiss}
          data-testid="achievement-toast"
        >
          <div className="bg-gradient-to-r from-yellow-500 to-amber-500 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-4 cursor-pointer">
            <div className="bg-white/20 p-2 rounded-full">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium opacity-90">Achievement Unlocked!</p>
              <div className="flex items-center gap-2">
                <IconComponent className="w-5 h-5" />
                <span className="font-bold">{achievement.name}</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
