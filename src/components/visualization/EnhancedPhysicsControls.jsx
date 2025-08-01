import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { 
  Zap, 
  RotateCcw, 
  Play, 
  Pause, 
  AlertTriangle,
  TrendingUp,
  Package,
  Timer,
  Activity,
  Car,
  Truck,
  Navigation,
  Mountain,
  MapPin
} from "lucide-react"

/**
 * Enhanced physics control panel with realistic truck movement patterns
 */
export const EnhancedPhysicsControls = ({
  isPhysicsEnabled,
  onTogglePhysics,
  isSimulating,
  isSettled,
  stabilityMetrics,
  simulationTime,
  currentMovementPattern,
  currentPhase,
  cargoType,
  availablePatterns = [],
  onStartSimulation,
  onStopSimulation,
  onResetSimulation,
  onSimulateTruckMovement,
  onSetCargoType,
  disabled = false,
  showDebugBounds = false,
  onToggleDebugBounds
}) => {
  const [selectedPattern, setSelectedPattern] = useState('GRADUAL_ACCELERATION')
  const [selectedCargoType, setSelectedCargoType] = useState(cargoType || 'standard')

  // Movement pattern configurations with icons and descriptions
  const movementPatterns = [
    { 
      value: 'GRADUAL_ACCELERATION', 
      label: 'Gradual Acceleration', 
      icon: Car,
      color: 'bg-green-500',
      description: 'Smooth startup from traffic light'
    },
    { 
      value: 'HARD_BRAKING', 
      label: 'Hard Braking', 
      icon: AlertTriangle,
      color: 'bg-red-500',
      description: 'Emergency braking scenario'
    },
    { 
      value: 'SHARP_TURN', 
      label: 'Sharp Turn', 
      icon: Navigation,
      color: 'bg-blue-500',
      description: 'Highway exit with lateral forces'
    },
    { 
      value: 'ROUGH_ROAD', 
      label: 'Rough Road', 
      icon: Mountain,
      color: 'bg-orange-500',
      description: 'Construction zone vibrations'
    },
    { 
      value: 'CITY_DRIVING', 
      label: 'City Driving', 
      icon: MapPin,
      color: 'bg-purple-500',
      description: 'Combined realistic scenario'
    }
  ]

  const cargoTypes = [
    { value: 'standard', label: 'Standard', description: 'Regular cargo' }
    // { value: 'fragile', label: 'Fragile', description: 'Delicate items' },
    // { value: 'heavy', label: 'Heavy', description: 'Dense cargo' },
    // { value: 'slippery', label: 'Slippery', description: 'Low friction items' }
  ]

  const handleMovementTest = () => {
    onSimulateTruckMovement(selectedPattern)
  }

  const handleCargoTypeChange = (newType) => {
    setSelectedCargoType(newType)
    onSetCargoType && onSetCargoType(newType)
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
    <div className="bg-background/95 dark:bg-mahindra-darkGray/95 backdrop-blur-sm p-3 rounded-lg border border-border dark:border-mahindra-red/30 shadow-lg max-h-[70vh] overflow-y-auto">
      {/* Compact Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1">
          <Truck className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium dark:text-white">Jerk Simulator</span>
        </div>
        <Button
          size="sm"
          variant={isPhysicsEnabled ? "default" : "outline"}
          onClick={onTogglePhysics}
          disabled={disabled}
          className="flex items-center gap-1 text-xs px-2 py-1"
        >
          <Zap className="h-3 w-3" />
          {isPhysicsEnabled ? 'On' : 'Off'}
        </Button>
      </div>

      {isPhysicsEnabled && (
        <>
          {/* Compact Cargo Type Selection */}
          <div className="mb-2">
            <label className="text-xs font-medium mb-1 block dark:text-white">Cargo</label>
            <div className="grid grid-cols-4 gap-1">
              {cargoTypes.map((type) => (
                <Button
                  key={type.value}
                  size="sm"
                  variant={selectedCargoType === type.value ? "default" : "outline"}
                  onClick={() => handleCargoTypeChange(type.value)}
                  disabled={disabled || isSimulating}
                  className="text-xs px-1 py-1"
                  title={type.description}
                >
                  {type.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Compact Status */}
          <div className="mb-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium dark:text-white">Status</span>
              <div className="flex items-center gap-1">
                {isSimulating && (
                  <Badge variant="outline" className="bg-blue-100 text-blue-800 text-xs px-1">
                    {simulationTime.toFixed(1)}s
                  </Badge>
                )}
                <Badge
                  variant="outline"
                  className={`text-xs px-1 ${
                    isSimulating
                      ? "bg-blue-100 text-blue-800"
                      : isSettled
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {isSimulating ? 'Running' : isSettled ? 'Settled' : 'Ready'}
                </Badge>
              </div>
            </div>

            {/* Compact Pattern Info */}
            {(currentMovementPattern || currentPhase) && (
              <div className="text-xs text-gray-600 dark:text-gray-300">
                {currentMovementPattern && (
                  <span>{currentMovementPattern.replace('_', ' ')}</span>
                )}
                {currentPhase && (
                  <span className="block text-blue-600">{currentPhase.description}</span>
                )}
              </div>
            )}

            {/* Compact Stability Metrics */}
            {stabilityMetrics && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-600 dark:text-gray-300">Stability</span>
                  <span className={`text-xs font-bold ${getStabilityColor(stabilityMetrics.stabilityScore)}`}>
                    {stabilityMetrics.stabilityScore}%
                  </span>
                </div>

                {/* Compact metrics */}
                <div className="grid grid-cols-4 gap-1 text-xs">
                  <div className="text-center">
                    <div className="text-green-600 font-semibold text-xs">{stabilityMetrics.stableBoxes || 0}</div>
                    <div className="text-gray-500 text-xs">Stable</div>
                  </div>
                  <div className="text-center">
                    <div className="text-yellow-600 font-semibold text-xs">{stabilityMetrics.minorMovement || 0}</div>
                    <div className="text-gray-500 text-xs">Minor</div>
                  </div>
                  <div className="text-center">
                    <div className="text-orange-600 font-semibold text-xs">{stabilityMetrics.significantMovement || 0}</div>
                    <div className="text-gray-500 text-xs">Moved</div>
                  </div>
                  <div className="text-center">
                    <div className="text-red-600 font-semibold text-xs">{stabilityMetrics.escapedBoxes || 0}</div>
                    <div className="text-gray-500 text-xs">Escaped</div>
                  </div>
                </div>

                {/* Containment Score */}
                {stabilityMetrics.containmentScore !== undefined && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600 dark:text-gray-300">Containment</span>
                    <span className={`text-xs font-bold ${getStabilityColor(stabilityMetrics.containmentScore)}`}>
                      {stabilityMetrics.containmentScore}%
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Compact Movement Patterns */}
          <div className="mb-2">
            <h4 className="text-xs font-medium mb-1 dark:text-white">Movement Pattern</h4>

            {/* Compact Pattern Selection */}
            <div className="mb-2">
              <div className="grid grid-cols-1 gap-1">
                {movementPatterns.map((pattern) => {
                  const IconComponent = pattern.icon
                  return (
                    <Button
                      key={pattern.value}
                      size="sm"
                      variant={selectedPattern === pattern.value ? "default" : "outline"}
                      onClick={() => setSelectedPattern(pattern.value)}
                      disabled={disabled || isSimulating}
                      className="w-full justify-start text-xs py-1 px-2"
                      title={pattern.description}
                    >
                      <IconComponent className="h-3 w-3 mr-1" />
                      <div className={`w-1.5 h-1.5 rounded-full ${pattern.color} mr-1`} />
                      <span className="truncate">{pattern.label}</span>
                    </Button>
                  )
                })}
              </div>
            </div>

            {/* Compact Test Button */}
            <Button
              onClick={handleMovementTest}
              disabled={disabled || isSimulating}
              className="w-full flex items-center gap-1 text-xs py-1"
              variant="default"
            >
              <Truck className="h-3 w-3" />
              Simulate {selectedPattern.replace('_', ' ').toLowerCase()}
            </Button>
          </div>

          {/* Compact Controls */}
          <div className="flex gap-1 mb-2">
            {isSimulating ? (
              <Button
                size="sm"
                variant="outline"
                onClick={onStopSimulation}
                disabled={disabled}
                className="flex items-center gap-1 text-xs px-2 py-1"
              >
                <Pause className="h-3 w-3" />
                Stop
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={onStartSimulation}
                disabled={disabled}
                className="flex items-center gap-1 text-xs px-2 py-1"
              >
                <Play className="h-3 w-3" />
                Start
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              onClick={onResetSimulation}
              disabled={disabled || isSimulating}
              className="flex items-center gap-1 text-xs px-2 py-1"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </Button>

            {/* Compact Debug Control */}
            {onToggleDebugBounds && (
              <Button
                size="sm"
                variant={showDebugBounds ? "default" : "outline"}
                onClick={onToggleDebugBounds}
                disabled={disabled}
                className="flex items-center gap-1 text-xs px-2 py-1"
              >
                <Activity className="h-3 w-3" />
                Debug
              </Button>
            )}
          </div>
        </>
      )}

      {!isPhysicsEnabled && (
        <div className="text-center py-2 text-gray-500 dark:text-gray-400">
          <Truck className="h-6 w-6 mx-auto mb-1 opacity-50" />
          <p className="text-xs">Enable physics to test cargo behavior</p>
        </div>
      )}
    </div>
  )
}

export default EnhancedPhysicsControls
