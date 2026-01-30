import { useScores } from "@/hooks/use-scores";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Medal, User } from "lucide-react";
import { cn } from "@/lib/utils";

export function Leaderboard() {
  const { data: scores, isLoading } = useScores();

  // Sort scores descending
  const sortedScores = scores?.sort((a, b) => b.score - a.score) || [];

  return (
    <div className="w-full max-w-md mx-auto mt-8 bg-white/50 dark:bg-black/30 backdrop-blur-sm rounded-xl border border-white/20 overflow-hidden shadow-lg">
      <div className="p-4 bg-primary/10 border-b border-primary/10 flex items-center justify-between">
        <h3 className="font-display font-bold text-lg text-primary">Leaderboard</h3>
        <Medal className="w-5 h-5 text-primary" />
      </div>

      <ScrollArea className="h-[300px]">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="w-8 h-8 rounded-full" />
                <div className="space-y-1 flex-1">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-12" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : sortedScores.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground text-sm">
            No scores yet. Be the first!
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {sortedScores.map((score, idx) => (
              <div 
                key={score.id} 
                className={cn(
                  "p-3 flex items-center justify-between hover:bg-white/40 dark:hover:bg-black/20 transition-colors",
                  idx < 3 && "bg-gradient-to-r from-yellow-50/50 to-transparent"
                )}
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shadow-sm border border-white/50",
                    idx === 0 ? "bg-yellow-400 text-yellow-900" :
                    idx === 1 ? "bg-slate-300 text-slate-800" :
                    idx === 2 ? "bg-orange-300 text-orange-900" :
                    "bg-slate-100 text-slate-500"
                  )}>
                    {idx + 1}
                  </div>
                  <div>
                    <div className="font-bold text-sm flex items-center gap-1">
                      {score.playerName}
                    </div>
                    <div className="text-xs text-muted-foreground">Level {score.level}</div>
                  </div>
                </div>
                <div className="font-mono font-bold text-primary">
                  {score.score.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
