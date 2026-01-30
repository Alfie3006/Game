import { Calendar, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isDailyChallengeCompleted, getDailyChallenge } from "@/lib/daily-challenge";
import { cn } from "@/lib/utils";

interface DailyChallengeButtonProps {
  onStart: () => void;
}

export function DailyChallengeButton({ onStart }: DailyChallengeButtonProps) {
  const completed = isDailyChallengeCompleted();
  const challenge = getDailyChallenge();

  return (
    <Button
      variant={completed ? "outline" : "default"}
      onClick={onStart}
      disabled={completed}
      className={cn(
        "relative overflow-hidden",
        !completed && "bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 border-0"
      )}
      data-testid="button-daily-challenge"
    >
      {completed ? (
        <>
          <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
          Completed Today
        </>
      ) : (
        <>
          <Calendar className="w-4 h-4 mr-2" />
          Daily Challenge
          <span className="ml-2 text-xs opacity-80">100 Coins</span>
        </>
      )}
    </Button>
  );
}
