import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateScore } from "@/hooks/use-scores";
import { Loader2, Trophy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ScoreDialogProps {
  open: boolean;
  score: number;
  level: number;
  onOpenChange: (open: boolean) => void;
  onRestart: () => void;
}

export function ScoreDialog({ open, score, level, onOpenChange, onRestart }: ScoreDialogProps) {
  const [name, setName] = useState("");
  const createScore = useCreateScore();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      await createScore.mutateAsync({
        playerName: name,
        score,
        level,
      });
      toast({
        title: "Score submitted!",
        description: "Check the leaderboard to see your rank.",
      });
      onOpenChange(false);
      onRestart();
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to submit score. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-white/95 backdrop-blur-xl border-white/20">
        <DialogHeader>
          <div className="mx-auto w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mb-4 ring-4 ring-yellow-50">
            <Trophy className="w-6 h-6 text-yellow-600" />
          </div>
          <DialogTitle className="text-center text-2xl font-display">Game Over!</DialogTitle>
          <DialogDescription className="text-center text-base">
            You reached <span className="font-bold text-primary">Level {level}</span> with a score of <span className="font-bold text-primary">{score.toLocaleString()}</span>!
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Enter your name for the leaderboard
            </label>
            <Input
              id="name"
              placeholder="e.g. GemMaster99"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="font-display text-lg"
              autoFocus
            />
          </div>
          
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => {
                onOpenChange(false);
                onRestart();
              }}
              className="w-full sm:w-auto"
            >
              Skip
            </Button>
            <Button 
              type="submit" 
              disabled={!name || createScore.isPending}
              className="w-full sm:w-auto bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
            >
              {createScore.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Submit Score
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
