import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Play, RotateCcw, Settings, BarChart, Activity, Truck } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/circular-progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export const OptimizationControls = ({
  onOptimize,
  onReset,
  isOptimizing,
  progress = 0,
  optimizationStats = null,
  // New props for controlling visualization features
  showJerkSimulator = false,
  onToggleJerkSimulator,
  showCargoAnimation = false,
  onToggleCargoAnimation
}) => {
  const handleOptimize = () => {
    onOptimize();
  };
  
  return (
    <Card className="rounded-xl border border-border/50 bg-gradient-to-br from-card/80 to-card dark:from-mahindra-darkGray/95 dark:to-mahindra-darkGray shadow-md">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center space-x-2 text-xl font-semibold">
          <Settings className="h-5 w-5 text-primary dark:text-mahindra-red" />
          <span className="dark:text-white">Vizualization Controls</span>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-5">

        {/* Visualization Controls Section */}
        <div className="space-y-4 pt-4 border-t border-border/50 dark:border-mahindra-red/20">
          {/* <div className="flex items-center gap-2 mb-3">
            <Settings className="h-4 w-4 text-primary dark:text-mahindra-red" />
            <span className="text-sm font-medium dark:text-white">Visualization Controls</span>
          </div> */}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Jerk Simulator Toggle */}
            <div className="flex items-center justify-between p-3 bg-muted/30 dark:bg-mahindra-darkGray/40 rounded-lg">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary dark:text-mahindra-red" />
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-sm font-medium dark:text-white cursor-help">Jerk Simulator</span>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      <p className="w-60 text-xs dark:text-white/90">Enable physics simulation to test cargo stability during truck movements and sudden stops.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Button
                size="sm"
                variant={showJerkSimulator ? "default" : "outline"}
                onClick={onToggleJerkSimulator}
                className="flex items-center gap-1 text-xs px-3 py-1"
              >
                {showJerkSimulator ? 'On' : 'Off'}
              </Button>
            </div>

            {/* Cargo Animation Toggle */}
            <div className="flex items-center justify-between p-3 bg-muted/30 dark:bg-mahindra-darkGray/40 rounded-lg">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-primary dark:text-mahindra-red" />
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-sm font-medium dark:text-white cursor-help">Cargo Animation</span>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      <p className="w-60 text-xs dark:text-white/90">Enable animated loading and unloading sequence visualization for cargo boxes.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Button
                size="sm"
                variant={showCargoAnimation ? "default" : "outline"}
                onClick={onToggleCargoAnimation}
                className="flex items-center gap-1 text-xs px-3 py-1"
              >
                {showCargoAnimation ? 'On' : 'Off'}
              </Button>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-4">
          <Button
            onClick={handleOptimize}
            disabled={isOptimizing}
            className="gap-2 shadow-md bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
            size="lg"
          >
            {isOptimizing ? <LoadingSpinner size={18} color="#ffffff" /> : <Play size={18} className="dark:text-white" />}
            {isOptimizing ? 'Optimizing...' : 'Start Optimization'}
          </Button>
          <Button
            variant="outline"
            onClick={onReset}
            disabled={isOptimizing}
            className="gap-2 border-primary/20 text-primary dark:text-mahindra-red hover:bg-primary/10 dark:hover:bg-mahindra-red/10"
          >
            <RotateCcw size={18} className="dark:text-white" />
            Reset
          </Button>
        </div>

        {isOptimizing && (
          <div className="space-y-3 pt-1">
            <div className="flex justify-between text-sm">
              <span className="font-medium text-muted-foreground">Progress</span>
              <span className="font-bold text-primary">{Math.round(progress)}%</span>
            </div>
            <Progress 
              value={progress} 
              className="h-2 bg-muted/50" 
              indicatorClassName="bg-gradient-to-r from-primary/80 to-primary" 
            />
            <div className="flex items-center justify-center gap-2 py-3 bg-primary/5 rounded-md border border-primary/10 animate-pulse">
              <LoadingSpinner size={18} color="#e31837" />
              <span className="text-sm font-medium">Optimizing cargo arrangement...</span>
            </div>
          </div>
        )}

        {optimizationStats && (
          <Card className="bg-muted/20 border-muted rounded-lg p-0 overflow-hidden">
            <CardHeader className="p-3 pb-2 bg-primary/5">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BarChart size={16} className="text-primary" />
                Optimization Progress
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Generation:</span>
                <span className="font-medium">{optimizationStats.generation}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Fitness Score:</span>
                <span className="font-medium">{optimizationStats.fitness.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Volume Utilization:</span>
                <span className="font-medium text-emerald-600">{optimizationStats.volumeUtilization.toFixed(2)}%</span>
              </div>
              
              {optimizationStats.placedBoxes !== undefined && (
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Boxes Placed:</span>
                  <span className="font-medium">{optimizationStats.placedBoxes}/{optimizationStats.totalBoxes}</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
};

export default OptimizationControls;
