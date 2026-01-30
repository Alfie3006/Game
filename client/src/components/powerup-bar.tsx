import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeftRight, ArrowUpDown, Sparkles, Plus, Coins, ShoppingBag, Shuffle } from "lucide-react";
import { PowerUpType, PowerUpInventory, POWERUPS, buyPowerUp, getCoins, getPowerUpInventory } from "@/lib/powerups";
import { cn } from "@/lib/utils";

interface PowerUpBarProps {
  coins: number;
  inventory: PowerUpInventory;
  activePowerUp: PowerUpType | null;
  onSelectPowerUp: (type: PowerUpType) => void;
  onCancelPowerUp: () => void;
  onCoinsChange?: () => void;
  disabled?: boolean;
}

const ICON_MAP = {
  'arrow-left-right': ArrowLeftRight,
  'arrow-up-down': ArrowUpDown,
  'sparkles': Sparkles,
  'plus': Plus,
  'shuffle': Shuffle,
};

export function PowerUpBar({ 
  coins, 
  inventory, 
  activePowerUp, 
  onSelectPowerUp, 
  onCancelPowerUp,
  onCoinsChange,
  disabled 
}: PowerUpBarProps) {
  const [showShop, setShowShop] = useState(false);
  
  const handleBuy = (type: PowerUpType) => {
    if (buyPowerUp(type)) {
      onCoinsChange?.();
    }
  };
  
  const handleOpenShop = () => {
    setShowShop(true);
  };
  
  return (
    <div className="w-full max-w-md mx-auto mb-4">
      <div className="flex items-center justify-between mb-2 px-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
            <Coins className="w-4 h-4" />
            <span className="font-bold text-sm" data-testid="text-coins">{coins}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleOpenShop}
            className="h-6 px-2 text-xs gap-1"
            data-testid="button-shop"
          >
            <ShoppingBag className="w-3 h-3" />
            Shop
          </Button>
        </div>
        {activePowerUp && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onCancelPowerUp}
            className="text-xs h-6"
            data-testid="button-cancel-powerup"
          >
            Cancel
          </Button>
        )}
      </div>
      
      <Dialog open={showShop} onOpenChange={setShowShop}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              Power-Up Shop
            </DialogTitle>
            <DialogDescription>
              Spend your coins on power-ups
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 mb-4">
            <Coins className="w-4 h-4" />
            <span className="font-bold">{coins} coins</span>
          </div>
          <div className="space-y-3">
            {POWERUPS.map(powerup => {
              const Icon = ICON_MAP[powerup.icon as keyof typeof ICON_MAP];
              const isTextIcon = !Icon;
              const count = inventory[powerup.id];
              const canAfford = coins >= powerup.cost;
              
              return (
                <div key={powerup.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <div className="bg-primary/10 rounded-full p-1.5 w-7 h-7 flex items-center justify-center">
                      {isTextIcon ? (
                        <span className="text-sm font-bold text-primary">{powerup.icon}</span>
                      ) : (
                        <Icon className="w-4 h-4 text-primary" />
                      )}
                    </div>
                    <div>
                      <div className="font-medium text-sm">{powerup.name}</div>
                      <div className="text-xs text-muted-foreground">{powerup.description}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">×{count}</span>
                    <Button
                      size="sm"
                      variant={canAfford ? "default" : "outline"}
                      disabled={!canAfford}
                      onClick={() => handleBuy(powerup.id)}
                      className="h-7 text-xs gap-1"
                      data-testid={`button-buy-${powerup.id}`}
                    >
                      <Coins className="w-3 h-3" />
                      {powerup.cost}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
      
      <div className="flex gap-2 justify-center">
        {POWERUPS.map(powerup => {
          const Icon = ICON_MAP[powerup.icon as keyof typeof ICON_MAP];
          const isTextIcon = !Icon;
          const count = inventory[powerup.id];
          const isActive = activePowerUp === powerup.id;
          const canUse = count > 0 && !disabled;
          
          return (
            <Button
              key={powerup.id}
              variant={isActive ? "default" : "outline"}
              size="sm"
              onClick={() => canUse && onSelectPowerUp(powerup.id)}
              disabled={!canUse}
              className={cn(
                "relative flex flex-col items-center gap-0.5 h-auto py-1.5 px-3 min-w-[60px]",
                isActive && "ring-2 ring-primary ring-offset-2"
              )}
              title={powerup.description}
              data-testid={`button-powerup-${powerup.id}`}
            >
              {isTextIcon ? (
                <span className="text-sm font-bold">{powerup.icon}</span>
              ) : (
                <Icon className="w-4 h-4" />
              )}
              <span className="text-[10px] leading-tight">{powerup.name.split(' ')[0]}</span>
              <span className={cn(
                "absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center",
                count > 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              )}>
                {count}
              </span>
            </Button>
          );
        })}
      </div>
      
      {activePowerUp && (
        <div className="text-center mt-2 text-sm text-primary font-medium animate-pulse">
          {activePowerUp === 'clear_row' && "Tap a gem to clear its row"}
          {activePowerUp === 'clear_column' && "Tap a gem to clear its column"}
          {activePowerUp === 'clear_color' && "Tap a gem to clear all of that color"}
          {activePowerUp === 'extra_moves' && "Adding 5 extra moves..."}
          {activePowerUp === 'shuffle' && "Shuffling the board..."}
        </div>
      )}
    </div>
  );
}
