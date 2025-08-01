import { useState, useRef, useCallback, useEffect } from 'react'
import {
  createPhysicsWorld,
  createStaticBoxBody,
  createDynamicBoxBody,
  resetBodiesToOriginalPositions,
  getBodyPositions
} from '../utils/physicsUtils'

import {
  TruckMovementPatterns,
  applyTruckMovementPattern,
  createCargoMaterial,
  calculateEnhancedStabilityMetrics,
  isAdvancedSimulationSettled
} from '../utils/physicsUtils'

/**
 * Enhanced physics simulation hook with realistic truck movement patterns
 */
export const useEnhancedPhysicsSimulation = (container, placedBoxes, isPhysicsEnabled = false) => {
  // Physics world and bodies
  const worldRef = useRef(null)
  const materialRef = useRef(null)
  const bodiesRef = useRef([])
  const staticBodiesRef = useRef([])

  // Enhanced simulation state
  const [isSimulating, setIsSimulating] = useState(false)
  const [isSettled, setIsSettled] = useState(false)
  const [stabilityMetrics, setStabilityMetrics] = useState(null)
  const [simulationTime, setSimulationTime] = useState(0)
  const [currentMovementPattern, setCurrentMovementPattern] = useState(null)
  const [currentPhase, setCurrentPhase] = useState(null)
  const [cargoType, setCargoType] = useState('standard')
  const [bodiesReady, setBodiesReady] = useState(false)
  
  // Original positions for reset and comparison
  const originalPositionsRef = useRef([])
  
  // Physics step configuration
  const fixedTimeStep = 1 / 60
  const maxSubSteps = 3

  /**
   * Initialize physics world with enhanced materials
   */
  const initializePhysicsWorld = useCallback(() => {
    if (!container || !isPhysicsEnabled) return

    try {
      const { world } = createPhysicsWorld()
      worldRef.current = world
      
      // Create enhanced cargo material
      materialRef.current = createCargoMaterial(cargoType)

      // Clear existing bodies
      staticBodiesRef.current.forEach(body => world.removeBody(body))
      staticBodiesRef.current = []

      // Create container physics bodies with consistent positioning
      const containerFloorOffset = 0.455  // Same as static rendering
      const physicsWallThickness = 0.2
      const floorThickness = 0.1

      // Create truck floor with enhanced material properties at consistent position
      const floorMaterial = createCargoMaterial('heavy') // High friction floor
      const floorBody = createStaticBoxBody(
        { length: container.length + 0.2, width: container.width + 0.2, height: floorThickness },
        [container.length / 2, containerFloorOffset - floorThickness / 2, container.width / 2],
        floorMaterial
      )
      world.addBody(floorBody)
      staticBodiesRef.current.push(floorBody)

      // Create walls with consistent positioning
      const wallHeight = container.height + 0.5
      const wallMaterial = createCargoMaterial('standard')

      // Create all walls using consistent floor offset
      const walls = [
        // Left wall
        {
          size: { length: container.length + physicsWallThickness, width: physicsWallThickness, height: wallHeight },
          position: [container.length / 2, containerFloorOffset + wallHeight / 2, -physicsWallThickness / 2]
        },
        // Right wall
        {
          size: { length: container.length + physicsWallThickness, width: physicsWallThickness, height: wallHeight },
          position: [container.length / 2, containerFloorOffset + wallHeight / 2, container.width + physicsWallThickness / 2]
        },
        // Front wall
        {
          size: { length: physicsWallThickness, width: container.width + physicsWallThickness, height: wallHeight },
          position: [container.length + physicsWallThickness / 2, containerFloorOffset + wallHeight / 2, container.width / 2]
        },
        // Back wall
        {
          size: { length: physicsWallThickness, width: container.width + physicsWallThickness, height: wallHeight },
          position: [-physicsWallThickness / 2, containerFloorOffset + wallHeight / 2, container.width / 2]
        },
        // Ceiling
        {
          size: { length: container.length + physicsWallThickness, width: container.width + physicsWallThickness, height: physicsWallThickness },
          position: [container.length / 2, containerFloorOffset + container.height + physicsWallThickness / 2, container.width / 2]
        }
      ]

      walls.forEach(wall => {
        const wallBody = createStaticBoxBody(wall.size, wall.position, wallMaterial)
        world.addBody(wallBody)
        staticBodiesRef.current.push(wallBody)
      })

      console.log('Enhanced physics world initialized with', staticBodiesRef.current.length, 'static bodies')
      console.log('Cargo type:', cargoType)
    } catch (error) {
      console.error('Failed to initialize enhanced physics world:', error)
    }
  }, [container, isPhysicsEnabled, cargoType])

  /**
   * Create physics bodies with enhanced materials
   */
  const createBoxBodies = useCallback(() => {
    if (!worldRef.current || !materialRef.current || !placedBoxes || !isPhysicsEnabled) return

    try {
      // Remove existing dynamic bodies
      bodiesRef.current.forEach(body => worldRef.current.removeBody(body))
      bodiesRef.current = []
      originalPositionsRef.current = []
      setBodiesReady(false)

      // Use the same container floor offset as static rendering for consistency
      const containerFloorOffset = 0.455

      // Create a map to store bodies by box ID for proper indexing
      const bodyMap = new Map()

      placedBoxes.forEach((box, index) => {
        if (!box || !box.position || typeof box.position.x !== 'number') return

        // Calculate physics position with proper coordinate system conversion
        // Physics bodies use center-based positioning, so we need to add half dimensions
        // The Y position should be: floor offset + box.position.y (bottom of box) + half height (to center)
        const physicsPosition = [
          box.position.x + box.length / 2,  // X: corner to center
          containerFloorOffset + box.position.y + box.height / 2,  // Y: floor + bottom + half height
          box.position.z + box.width / 2   // Z: corner to center
        ]

        // Debug logging for the first few boxes
        if (index < 3) {
          console.log(`Box ${box.id} physics position:`, {
            original: box.position,
            physics: physicsPosition,
            containerFloorOffset,
            boxHeight: box.height
          })
        }

        originalPositionsRef.current.push({
          x: physicsPosition[0],
          y: physicsPosition[1],
          z: physicsPosition[2]
        })

        // Create body with enhanced material
        const body = createDynamicBoxBody(box, physicsPosition, materialRef.current)

        // Add some damping for more realistic movement
        body.linearDamping = 0.1
        body.angularDamping = 0.1

        // Store box ID in the body for identification
        body.boxId = box.id
        body.originalIndex = index

        worldRef.current.addBody(body)
        bodiesRef.current.push(body)
        bodyMap.set(box.id, body)
      })

      // Store the body map for easy access
      bodiesRef.current.bodyMap = bodyMap

      // Mark bodies as ready
      setBodiesReady(true)

      console.log('Created', bodiesRef.current.length, 'enhanced dynamic box bodies')
      console.log('Using container floor offset:', containerFloorOffset)
    } catch (error) {
      console.error('Failed to create enhanced box bodies:', error)
    }
  }, [placedBoxes, isPhysicsEnabled])

  /**
   * Apply realistic truck movement pattern
   */
  const simulateTruckMovement = useCallback((patternName = 'ACCELERATION') => {
    if (!worldRef.current || bodiesRef.current.length === 0) return

    const pattern = TruckMovementPatterns[patternName]
    if (!pattern) {
      console.error('Unknown movement pattern:', patternName)
      return
    }

    setCurrentMovementPattern(patternName)
    setIsSimulating(true)
    setIsSettled(false)
    setStabilityMetrics(null)
    setSimulationTime(0)

    // Apply the movement pattern with phase tracking
    applyTruckMovementPattern(bodiesRef.current, pattern, (type, phase) => {
      if (type === 'phase') {
        setCurrentPhase(phase)
        console.log(`Phase: ${phase.description}`)
      } else if (type === 'complete') {
        setCurrentPhase(null)
        console.log('Movement pattern completed')
      }
    })

    console.log(`Applied realistic truck movement: ${patternName}`)
  }, [])

  /**
   * Set cargo type and reinitialize materials
   */
  const setCargoTypeAndReinitialize = useCallback((newCargoType) => {
    setCargoType(newCargoType)
    // Will trigger reinitialization through useEffect
  }, [])

  /**
   * Enhanced stability metrics calculation
   */
  const updateEnhancedStabilityMetrics = useCallback(() => {
    if (bodiesRef.current.length === 0 || originalPositionsRef.current.length === 0) return

    const currentPositions = getBodyPositions(bodiesRef.current)
    const containerBounds = {
      length: container.length,
      width: container.width,
      height: container.height
    }
    
    const metrics = calculateEnhancedStabilityMetrics(
      originalPositionsRef.current, 
      currentPositions, 
      containerBounds
    )
    setStabilityMetrics(metrics)
  }, [container])

  /**
   * Enhanced physics step with better settling detection
   */
  const stepPhysics = useCallback((delta) => {
    if (!worldRef.current || !isSimulating || !isPhysicsEnabled) return

    // Step the physics world
    worldRef.current.step(fixedTimeStep, delta, maxSubSteps)

    // Update simulation time
    setSimulationTime(prev => prev + delta)

    // Advanced settling detection
    const settledInfo = isAdvancedSimulationSettled(bodiesRef.current)
    if (settledInfo.settled && !isSettled) {
      setIsSettled(true)
      updateEnhancedStabilityMetrics()
      console.log('Physics simulation settled', settledInfo)
    }

    // Update stability metrics periodically
    if (Math.floor(simulationTime * 4) % 4 === 0) { // Every 0.25 seconds
      updateEnhancedStabilityMetrics()
    }
  }, [isSimulating, isPhysicsEnabled, isSettled, simulationTime, updateEnhancedStabilityMetrics])

  // Rest of your original functions (startSimulation, stopSimulation, resetSimulation)
  const startSimulation = useCallback(() => {
    if (!worldRef.current || bodiesRef.current.length === 0) return
    setIsSimulating(true)
    setIsSettled(false)
    setStabilityMetrics(null)
    setSimulationTime(0)
    console.log('Enhanced physics simulation started')
  }, [])

  const stopSimulation = useCallback(() => {
    setIsSimulating(false)
    setCurrentMovementPattern(null)
    setCurrentPhase(null)
    console.log('Enhanced physics simulation stopped')
  }, [])

  const resetSimulation = useCallback(() => {
    if (!worldRef.current || bodiesRef.current.length === 0) return
    resetBodiesToOriginalPositions(bodiesRef.current, originalPositionsRef.current)
    setIsSimulating(false)
    setIsSettled(false)
    setStabilityMetrics(null)
    setSimulationTime(0)
    setCurrentMovementPattern(null)
    setCurrentPhase(null)
    console.log('Enhanced physics simulation reset')
  }, [])

  // Initialize physics world when dependencies change
  useEffect(() => {
    if (isPhysicsEnabled) {
      initializePhysicsWorld()
    } else {
      setBodiesReady(false)
    }
  }, [initializePhysicsWorld, isPhysicsEnabled])

  // Create box bodies when placed boxes change
  useEffect(() => {
    if (isPhysicsEnabled && worldRef.current) {
      // Small delay to ensure physics world is fully initialized
      const timer = setTimeout(() => {
        createBoxBodies()
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [createBoxBodies, isPhysicsEnabled])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (worldRef.current) {
        [...bodiesRef.current, ...staticBodiesRef.current].forEach(body => {
          worldRef.current.removeBody(body)
        })
      }
    }
  }, [])

  return {
    // Enhanced state
    isSimulating,
    isSettled,
    stabilityMetrics,
    simulationTime,
    currentMovementPattern,
    currentPhase,
    cargoType,
    bodiesReady,

    // Physics bodies
    dynamicBodies: bodiesRef.current,
    originalPositions: originalPositionsRef.current,
    getBodyByBoxId: (boxId) => bodiesRef.current.bodyMap?.get(boxId),

    // Enhanced control functions
    startSimulation,
    stopSimulation,
    resetSimulation,
    simulateTruckMovement,
    setCargoTypeAndReinitialize,

    // Available movement patterns
    availablePatterns: Object.keys(TruckMovementPatterns),

    // Physics stepping
    stepPhysics,

    // Utility functions
    updateStabilityMetrics: updateEnhancedStabilityMetrics
  }
}