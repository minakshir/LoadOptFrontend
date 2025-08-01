import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Zap, 
  RotateCcw, 
  Play, 
  Pause, 
  AlertTriangle,
  TrendingUp,
  Package,
  Timer,
  Activity
} from "lucide-react"

/**
 * Physics control panel for cargo stability testing
 */
export const PhysicsControls = ({
  isPhysicsEnabled,
  onTogglePhysics,
  isSimulating,
  isSettled,
  stabilityMetrics,
  simulationTime,
  onStartSimulation,
  onStopSimulation,
  onResetSimulation,
  onApplyJerk,
  disabled = false,
  showDebugBounds = false,
  onToggleDebugBounds
}) => {
  const [selectedIntensity, setSelectedIntensity] = useState('moderate')
  const [selectedDirection, setSelectedDirection] = useState('forward')

  const intensityOptions = [
    { value: 'mild', label: 'Mild', color: 'bg-green-500' },
    { value: 'moderate', label: 'Moderate', color: 'bg-yellow-500' },
    { value: 'severe', label: 'Severe', color: 'bg-red-500' }
  ]

  const directionOptions = [
    { value: 'forward', label: 'Forward', icon: '↑' },
    { value: 'backward', label: 'Backward', icon: '↓' },
    { value: 'left', label: 'Left', icon: '←' },
    { value: 'right', label: 'Right', icon: '→' }
  ]

  const handleJerkTest = () => {
    onApplyJerk(selectedIntensity, selectedDirection)
  }

  const getStabilityColor = (score) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getStabilityBadgeColor = (score) => {
    if (score >= 80) return 'bg-green-100 text-green-800'
    if (score >= 60) return 'bg-yellow-100 text-yellow-800'
    return 'bg-red-100 text-red-800'
  }

  return (
    <div className="bg-background/95 dark:bg-mahindra-darkGray/95 backdrop-blur-sm p-4 rounded-lg border border-border dark:border-mahindra-red/30 shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          <span className="font-semibold dark:text-white">Jerk Simulator</span>
        </div>
        <Button
          size="sm"
          variant={isPhysicsEnabled ? "default" : "outline"}
          onClick={onTogglePhysics}
          disabled={disabled}
          className="flex items-center gap-1.5"
        >
          <Zap className="h-4 w-4" />
          {isPhysicsEnabled ? 'Enabled' : 'Disabled'}
        </Button>
      </div>

      {isPhysicsEnabled && (
        <>
          {/* Simulation Status */}
          <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium dark:text-white">Status</span>
              <div className="flex items-center gap-2">
                {isSimulating && (
                  <Badge variant="outline" className="bg-blue-100 text-blue-800">
                    <Timer className="h-3 w-3 mr-1" />
                    {simulationTime.toFixed(1)}s
                  </Badge>
                )}
                <Badge 
                  variant="outline" 
                  className={
                    isSimulating 
                      ? "bg-blue-100 text-blue-800" 
                      : isSettled 
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-800"
                  }
                >
                  {isSimulating ? 'Running' : isSettled ? 'Settled' : 'Ready'}
                </Badge>
              </div>
            </div>

            {/* Stability Metrics */}
            {stabilityMetrics && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Stability Score</span>
                  <span className={`text-sm font-bold ${getStabilityColor(stabilityMetrics.stabilityScore)}`}>
                    {stabilityMetrics.stabilityScore}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="text-center">
                    <div className="text-green-600 font-semibold">{stabilityMetrics.stableBoxes}</div>
                    <div className="text-gray-500">Stable</div>
                  </div>
                  <div className="text-center">
                    <div className="text-yellow-600 font-semibold">{stabilityMetrics.movedBoxes}</div>
                    <div className="text-gray-500">Moved</div>
                  </div>
                  <div className="text-center">
                    <div className="text-red-600 font-semibold">{stabilityMetrics.fallenBoxes}</div>
                    <div className="text-gray-500">Fallen</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Jerk Test Controls */}
          <div className="mb-4">
            <h4 className="text-sm font-medium mb-3 dark:text-white">Stability Test</h4>
            
            {/* Intensity Selection */}
            <div className="mb-3">
              <label className="text-xs text-gray-600 dark:text-gray-300 mb-1 block">
                Jerk Intensity
              </label>
              <div className="flex gap-1">
                {intensityOptions.map((option) => (
                  <Button
                    key={option.value}
                    size="sm"
                    variant={selectedIntensity === option.value ? "default" : "outline"}
                    onClick={() => setSelectedIntensity(option.value)}
                    disabled={disabled || isSimulating}
                    className="flex-1 text-xs"
                  >
                    <div className={`w-2 h-2 rounded-full ${option.color} mr-1`} />
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Direction Selection */}
            <div className="mb-3">
              <label className="text-xs text-gray-600 dark:text-gray-300 mb-1 block">
                Direction
              </label>
              <div className="grid grid-cols-2 gap-1">
                {directionOptions.map((option) => (
                  <Button
                    key={option.value}
                    size="sm"
                    variant={selectedDirection === option.value ? "default" : "outline"}
                    onClick={() => setSelectedDirection(option.value)}
                    disabled={disabled || isSimulating}
                    className="text-xs"
                  >
                    <span className="mr-1">{option.icon}</span>
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Test Button */}
            <Button
              onClick={handleJerkTest}
              disabled={disabled || isSimulating}
              className="w-full flex items-center gap-2"
              variant="destructive"
            >
              <AlertTriangle className="h-4 w-4" />
              Apply {selectedIntensity} {selectedDirection} jerk
            </Button>
          </div>

          {/* Simulation Controls */}
          <div className="flex gap-2 mb-2">
            {isSimulating ? (
              <Button
                size="sm"
                variant="outline"
                onClick={onStopSimulation}
                disabled={disabled}
                className="flex items-center gap-1.5"
              >
                <Pause className="h-4 w-4" />
                Stop
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={onStartSimulation}
                disabled={disabled}
                className="flex items-center gap-1.5"
              >
                <Play className="h-4 w-4" />
                Start
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              onClick={onResetSimulation}
              disabled={disabled || isSimulating}
              className="flex items-center gap-1.5"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          </div>

          {/* Debug Controls */}
          {onToggleDebugBounds && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={showDebugBounds ? "default" : "outline"}
                onClick={onToggleDebugBounds}
                disabled={disabled}
                className="flex items-center gap-1.5 text-xs"
              >
                <Activity className="h-3 w-3" />
                Debug Bounds
              </Button>
            </div>
          )}

          {/* Stability Report */}
          {stabilityMetrics && isSettled && (
            <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium dark:text-white">Stability Report</span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-300">Total Boxes:</span>
                  <span className="dark:text-white">{stabilityMetrics.totalBoxes}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-300">Overall Score:</span>
                  <Badge className={getStabilityBadgeColor(stabilityMetrics.stabilityScore)}>
                    {stabilityMetrics.stabilityScore}%
                  </Badge>
                </div>
                {stabilityMetrics.fallenBoxes > 0 && (
                  <div className="text-red-600 text-xs mt-2 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    {stabilityMetrics.fallenBoxes} box{stabilityMetrics.fallenBoxes > 1 ? 'es' : ''} fell during simulation
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {!isPhysicsEnabled && (
        <div className="text-center py-4 text-gray-500 dark:text-gray-400">
          <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Enable physics to test cargo stability</p>
        </div>
      )}
    </div>
  )
}

export default PhysicsControls
