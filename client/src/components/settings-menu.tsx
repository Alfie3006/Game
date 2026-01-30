import { useState } from "react";
import { Settings, Volume2, VolumeX, Moon, Sun, Trophy, BarChart3, X, Target, Zap, Gem, Star, Medal, Sparkles, Gamepad2, BarChart, Calendar, Flame, Stars, Lock, LucideIcon, ArrowLeftRight, ArrowUpDown, Crosshair, Grid2X2, HelpCircle, Coins, Plus, Shield, Trash2, RotateCcw, Unlock, Shuffle, FastForward, Infinity } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { resetPlayerStats } from "@/lib/player-stats";
import { resetAchievements } from "@/lib/achievements";
import { addCoins, getCoins, resetPowerups, addPowerUp, PowerUpType, POWERUPS } from "@/lib/powerups";
import { resetDailyChallengeCompleted } from "@/lib/daily-challenge";
import { resetObstacleTutorials } from "@/components/obstacle-tutorial";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/lib/settings-context";
import { getPlayerStats } from "@/lib/player-stats";
import { getUnlockedAchievements, ACHIEVEMENTS } from "@/lib/achievements";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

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

export function SettingsMenu() {
  const { settings, toggleSound, toggleDarkMode } = useSettings();
  const [open, setOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(() => {
    return localStorage.getItem('adminModeUnlocked') === 'true';
  });
  const [unlimitedMoves, setUnlimitedMoves] = useState(() => {
    return localStorage.getItem('adminUnlimitedMoves') === 'true';
  });
  const stats = getPlayerStats();
  const unlockedAchievements = getUnlockedAchievements();
  
  const handleAdminLogin = () => {
    if (adminPassword === 'admin') {
      setIsAdminUnlocked(true);
      localStorage.setItem('adminModeUnlocked', 'true');
      setAdminPassword('');
    }
  };
  
  const handleLeaveAdminMode = () => {
    setIsAdminUnlocked(false);
    localStorage.removeItem('adminModeUnlocked');
  };
  
  const handleResetAllProgress = () => {
    if (confirm('Are you sure you want to reset ALL progress? This cannot be undone!')) {
      resetPlayerStats();
      resetAchievements();
      resetPowerups();
      resetDailyChallengeCompleted();
      resetObstacleTutorials();
      localStorage.removeItem('gemMatchTutorialSeen');
      localStorage.removeItem('gemMatchGameStarted');
      window.location.reload();
    }
  };
  
  const handleResetTutorial = () => {
    localStorage.removeItem('gemMatchTutorialSeen');
    alert('Tutorial reset! It will show on next page load.');
  };
  
  const handleAddCoins = () => {
    addCoins(100);
    window.dispatchEvent(new CustomEvent('coinsChanged'));
    alert(`Added 100 coins! New balance: ${getCoins()}`);
  };
  
  const handleSetLevel = (level: string) => {
    const levelNum = parseInt(level, 10);
    window.dispatchEvent(new CustomEvent('adminSetLevel', { detail: levelNum }));
    setOpen(false);
  };
  
  const handleToggleUnlimitedMoves = (checked: boolean) => {
    setUnlimitedMoves(checked);
    localStorage.setItem('adminUnlimitedMoves', checked.toString());
    window.dispatchEvent(new CustomEvent('adminUnlimitedMovesChanged'));
  };
  
  const handleSkipLevel = () => {
    window.dispatchEvent(new CustomEvent('adminSkipLevel'));
    setOpen(false);
  };
  
  const handleAddPowerUp = (type: PowerUpType) => {
    addPowerUp(type, 1);
    window.dispatchEvent(new CustomEvent('powerupsChanged'));
    alert(`Added 1 ${POWERUPS.find(p => p.id === type)?.name}`);
  };
  
  const handleReshuffle = () => {
    window.dispatchEvent(new CustomEvent('adminReshuffle'));
    setOpen(false);
  };
  
  const handleUnlockAllLevels = () => {
    localStorage.setItem('gemMatchMaxLevel', '20');
    window.dispatchEvent(new CustomEvent('adminLevelsUnlocked'));
    alert('All 20 levels unlocked!');
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon"
          className="fixed top-4 right-4 z-50 rounded-full bg-background/80 backdrop-blur-sm shadow-md h-12 w-12"
          data-testid="button-settings"
        >
          <Settings className="w-7 h-7" />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[340px] sm:w-[400px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Settings & Stats
          </SheetTitle>
        </SheetHeader>

        <Tabs defaultValue="settings" className="mt-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="settings" data-testid="tab-settings">Settings</TabsTrigger>
            <TabsTrigger value="stats" data-testid="tab-stats">Stats</TabsTrigger>
            <TabsTrigger value="achievements" data-testid="tab-achievements">Badges</TabsTrigger>
            <TabsTrigger value="help" data-testid="tab-help">Help</TabsTrigger>
          </TabsList>

          <TabsContent value="settings" className="space-y-6 mt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {settings.soundEnabled ? (
                  <Volume2 className="w-5 h-5 text-primary" />
                ) : (
                  <VolumeX className="w-5 h-5 text-muted-foreground" />
                )}
                <div>
                  <p className="font-medium">Sound Effects</p>
                  <p className="text-sm text-muted-foreground">{settings.soundEnabled ? "Sound on" : "Sound muted"}</p>
                </div>
              </div>
              <Button
                variant={settings.soundEnabled ? "default" : "outline"}
                size="icon"
                onClick={toggleSound}
                data-testid="button-sound-toggle"
              >
                {settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {settings.darkMode ? (
                  <Moon className="w-5 h-5 text-primary" />
                ) : (
                  <Sun className="w-5 h-5 text-amber-500" />
                )}
                <div>
                  <p className="font-medium">Dark Mode</p>
                  <p className="text-sm text-muted-foreground">Switch to dark theme</p>
                </div>
              </div>
              <Switch
                checked={settings.darkMode}
                onCheckedChange={toggleDarkMode}
                data-testid="switch-dark-mode"
              />
            </div>
            
            <div className="border-t pt-4 mt-4">
              <div className="flex items-center gap-3 mb-3">
                <Shield className="w-5 h-5 text-muted-foreground" />
                <p className="font-medium">Admin Panel</p>
              </div>
              {!isAdminUnlocked ? (
                <div className="flex gap-2">
                  <Input
                    type="password"
                    placeholder="Enter admin password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="flex-1"
                    data-testid="input-admin-password"
                  />
                  <Button
                    variant="outline"
                    onClick={handleAdminLogin}
                    data-testid="button-admin-login"
                  >
                    Unlock
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-green-600 dark:text-green-400 font-medium">Admin access granted</p>
                  
                  {/* Level Controls */}
                  <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                    <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5" />
                      Level Controls
                    </p>
                    <Select onValueChange={handleSetLevel}>
                      <SelectTrigger className="w-full" data-testid="select-level">
                        <SelectValue placeholder="Jump to level..." />
                      </SelectTrigger>
                      <SelectContent className="bg-white dark:bg-slate-900 max-h-60">
                        {Array.from({ length: 20 }, (_, i) => (
                          <SelectItem key={i + 1} value={(i + 1).toString()}>
                            Level {i + 1}{i >= 10 ? ' (Obstacles)' : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 text-xs"
                        onClick={handleUnlockAllLevels}
                        data-testid="button-unlock-all"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        Unlock All
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 text-xs"
                        onClick={handleSkipLevel}
                        data-testid="button-skip-level"
                      >
                        <FastForward className="w-3.5 h-3.5" />
                        Skip Level
                      </Button>
                    </div>
                  </div>
                  
                  {/* Gameplay Cheats */}
                  <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                    <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Gamepad2 className="w-3.5 h-3.5" />
                      Gameplay
                    </p>
                    <div className="flex items-center justify-between py-1">
                      <div className="flex items-center gap-2">
                        <Infinity className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">Unlimited Moves</span>
                      </div>
                      <Switch
                        checked={unlimitedMoves}
                        onCheckedChange={handleToggleUnlimitedMoves}
                        data-testid="switch-unlimited-moves"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full gap-1.5 text-xs"
                      onClick={handleReshuffle}
                      data-testid="button-reshuffle"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      Reshuffle Board
                    </Button>
                  </div>
                  
                  {/* Resources */}
                  <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                    <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Coins className="w-3.5 h-3.5" />
                      Resources
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full gap-1.5 text-xs"
                      onClick={handleAddCoins}
                      data-testid="button-add-coins"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add 100 Coins
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                      {POWERUPS.map((powerup) => (
                        <Button
                          key={powerup.id}
                          variant="outline"
                          size="sm"
                          className="gap-1 text-xs"
                          onClick={() => handleAddPowerUp(powerup.id)}
                          data-testid={`button-add-${powerup.id}`}
                        >
                          <Plus className="w-3 h-3" />
                          {powerup.name}
                        </Button>
                      ))}
                    </div>
                  </div>
                  
                  {/* Reset & Data */}
                  <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                    <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset & Data
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full gap-1.5 text-xs"
                      onClick={handleResetTutorial}
                      data-testid="button-reset-tutorial"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      Reset Tutorial
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full gap-1.5 text-xs"
                      onClick={() => {
                        resetObstacleTutorials();
                        alert('Obstacle tutorials reset!');
                      }}
                      data-testid="button-reset-obstacle-tutorials"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      Reset Obstacle Tutorials
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="w-full gap-1.5 text-xs"
                      onClick={handleResetAllProgress}
                      data-testid="button-reset-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Reset All Progress
                    </Button>
                  </div>
                  
                  {/* Leave Admin */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full gap-2 text-muted-foreground"
                    onClick={handleLeaveAdminMode}
                    data-testid="button-leave-admin"
                  >
                    <Lock className="w-4 h-4" />
                    Leave Admin Mode
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="stats" className="mt-6">
            <div className="grid grid-cols-2 gap-4">
              <StatCard label="Levels Completed" value={stats.levelsCompleted} icon={<Trophy className="w-4 h-4" />} />
              <StatCard label="Total Gems" value={stats.totalGemsCollected} />
              <StatCard label="Highest Combo" value={`${stats.highestCombo}x`} />
              <StatCard label="Total Score" value={stats.totalScore.toLocaleString()} />
              <StatCard label="Highest Level" value={stats.highestLevel} />
              <StatCard label="Perfect Levels" value={stats.perfectLevels} />
              <StatCard label="Daily Challenges" value={stats.dailyChallengesCompleted} />
            </div>
          </TabsContent>

          <TabsContent value="achievements" className="mt-6">
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
              {[...ACHIEVEMENTS].sort((a, b) => {
                const aUnlocked = unlockedAchievements.includes(a.id);
                const bUnlocked = unlockedAchievements.includes(b.id);
                if (aUnlocked && !bUnlocked) return -1;
                if (!aUnlocked && bUnlocked) return 1;
                return 0;
              }).map(achievement => {
                const isUnlocked = unlockedAchievements.includes(achievement.id);
                const IconComponent = ICON_MAP[achievement.icon] || Star;
                return (
                  <div 
                    key={achievement.id}
                    className={cn(
                      "p-3 rounded-lg border transition-all",
                      isUnlocked 
                        ? "bg-primary/5 border-primary/20" 
                        : "bg-muted/30 border-transparent opacity-60"
                    )}
                    data-testid={`achievement-${achievement.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center",
                        isUnlocked ? "bg-primary/10" : "bg-muted"
                      )}>
                        {isUnlocked ? (
                          <IconComponent className="w-5 h-5 text-primary" />
                        ) : (
                          <Lock className="w-4 h-4 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <p className={cn("font-medium", isUnlocked && "text-primary")}>{achievement.name}</p>
                        <p className="text-sm text-muted-foreground">{achievement.description}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="help" className="mt-6">
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <HelpCircle className="w-4 h-4" />
                  How to Play
                </h4>
                <ul className="text-sm space-y-1.5 text-muted-foreground list-disc list-inside">
                  <li>Swap adjacent gems to match 3+</li>
                  <li>Collect required gems to complete level</li>
                  <li>Watch your move count!</li>
                  <li>Wait 5 seconds for a hint</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold mb-3">Special Abilities</h4>
                <div className="text-sm space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="bg-cyan-500 rounded-full p-1 shadow-[0_0_8px_#06b6d4]">
                      <ArrowLeftRight className="w-3 h-3 text-white" />
                    </div>
                    <div>
                      <span className="font-medium">Row Clear</span>
                      <span className="text-muted-foreground"> - Match 4 horizontal</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="bg-lime-500 rounded-full p-1 shadow-[0_0_8px_#84cc16]">
                      <ArrowUpDown className="w-3 h-3 text-white" />
                    </div>
                    <div>
                      <span className="font-medium">Column Clear</span>
                      <span className="text-muted-foreground"> - Match 4 vertical</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="bg-orange-500 rounded-full p-1 shadow-[0_0_8px_#f97316]">
                      <Crosshair className="w-3 h-3 text-white" />
                    </div>
                    <div>
                      <span className="font-medium">Radial Blast</span>
                      <span className="text-muted-foreground"> - Match 5+ gems</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="bg-fuchsia-500 rounded-full p-1 shadow-[0_0_8px_#d946ef]">
                      <Grid2X2 className="w-3 h-3 text-white" />
                    </div>
                    <div>
                      <span className="font-medium">Square Burst</span>
                      <span className="text-muted-foreground"> - Match 2×2 square</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="bg-gradient-to-br from-yellow-400 to-amber-500 rounded-full p-1 shadow-[0_0_8px_#fbbf24]">
                      <Sparkles className="w-3 h-3 text-white" />
                    </div>
                    <div>
                      <span className="font-medium">Color Clear</span>
                      <span className="text-muted-foreground"> - Match T or L shape</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Coins className="w-4 h-4" />
                  Power-Ups
                </h4>
                <div className="text-sm space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="bg-cyan-600 rounded-full p-1">
                      <ArrowLeftRight className="w-3 h-3 text-white" />
                    </div>
                    <div>
                      <span className="font-medium">Row Blast</span>
                      <span className="text-muted-foreground"> - Clears entire row (50 coins)</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="bg-lime-600 rounded-full p-1">
                      <ArrowUpDown className="w-3 h-3 text-white" />
                    </div>
                    <div>
                      <span className="font-medium">Column Blast</span>
                      <span className="text-muted-foreground"> - Clears entire column (50 coins)</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="bg-gradient-to-br from-yellow-400 to-amber-500 rounded-full p-1">
                      <Sparkles className="w-3 h-3 text-white" />
                    </div>
                    <div>
                      <span className="font-medium">Color Bomb</span>
                      <span className="text-muted-foreground"> - Clears all gems of one color (100 coins)</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="bg-emerald-600 rounded-full p-1">
                      <Plus className="w-3 h-3 text-white" />
                    </div>
                    <div>
                      <span className="font-medium">Extra Moves</span>
                      <span className="text-muted-foreground"> - Adds 5 moves instantly (30 coins)</span>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  Earn coins by completing levels. Click a power-up, then click a gem to use it.
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string | number; icon?: React.ReactNode }) {
  return (
    <div className="bg-muted/50 rounded-lg p-3 text-center">
      <div className="flex items-center justify-center gap-1 text-muted-foreground text-xs mb-1">
        {icon}
        <span>{label}</span>
      </div>
      <p className="text-xl font-bold text-foreground">{value}</p>
    </div>
  );
}
