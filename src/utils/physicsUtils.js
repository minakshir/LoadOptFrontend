import * as CANNON from 'cannon-es'

/**
 * Consolidated physics utility functions for realistic cargo stability simulation
 * Combines basic physics with enhanced realistic truck movement patterns
 */

// Enhanced physics world configuration optimized for realistic cargo settling
export const PHYSICS_CONFIG = {
  gravity: [0, -9.82, 0], // Standard gravity
  broadphase: 'SAPBroadphase', // Better collision detection for settling
  solver: {
    iterations: 15,                   // More iterations for better stability
    tolerance: 1e-5                   // Tighter tolerance for precise settling
  },
  defaultContactMaterial: {
    friction: 0.8,                    // Higher friction for realistic cargo behavior
    restitution: 0.05,               // Very low bounce for settling behavior
    contactEquationStiffness: 1e10,  // Very stiff contacts for solid boundaries
    contactEquationRelaxation: 2,    // Reduced relaxation for firmer contacts
    frictionEquationStiffness: 1e9,
    frictionEquationRelaxation: 2
  },
  // Enhanced damping for realistic settling
  linearDamping: 0.4,                 // Higher linear damping for settling
  angularDamping: 0.6,                // Higher angular damping to reduce spinning
  sleepSpeedLimit: 0.05,              // Lower threshold for sleep detection
  sleepTimeLimit: 0.5                 // Faster sleep for performance
}

// Realistic truck movement patterns for comprehensive cargo testing
export const MOVEMENT_PATTERNS = {
  // Basic intensity levels (backward compatibility)
  mild: {
    force: 1.5,
    duration: 2.0,
    description: 'Normal driving - lane change, gentle acceleration'
  },
  moderate: {
    force: 3.0,
    duration: 1.5,
    description: 'City driving - traffic stops, moderate braking'
  },
  severe: {
    force: 5.0,
    duration: 1.0,
    description: 'Highway conditions - merging, firm braking'
  },

  // Advanced realistic movement patterns
  gradualAcceleration: {
    force: 0.8,
    duration: 4.0,
    rampUp: true,
    description: 'Smooth startup from traffic light or highway onramp'
  },
  hardBraking: {
    force: 6.0,
    duration: 0.8,
    rampDown: true,
    description: 'Emergency braking or sudden traffic stop'
  },
  sharpTurn: {
    force: 2.5,
    duration: 1.2,
    lateral: true,
    description: 'Sharp turn or highway exit ramp'
  },
  roughRoad: {
    force: 1.0,
    duration: 3.0,
    vibration: true,
    frequency: 8, // vibrations per second
    description: 'Rough road surface or construction zone'
  },
  cityDriving: {
    force: 2.0,
    duration: 5.0,
    combined: true,
    description: 'Combined city driving scenario with multiple forces'
  }
}

// Backward compatibility
export const JERK_INTENSITIES = MOVEMENT_PATTERNS

/**
 * Create a physics world with optimized settings for cargo simulation
 */
export const createPhysicsWorld = () => {
  try {
    // Create the world first
    const world = new CANNON.World({
      gravity: new CANNON.Vec3(...PHYSICS_CONFIG.gravity),
      solver: new CANNON.GSSolver()
    })

    // Set up broadphase after world is created
    world.broadphase = new CANNON.SAPBroadphase(world)

    world.solver.iterations = PHYSICS_CONFIG.solver.iterations
    world.solver.tolerance = PHYSICS_CONFIG.solver.tolerance

    // Enable collision detection between all bodies
    world.allowSleep = true
    world.defaultContactMaterial.contactEquationStiffness = 1e9
    world.defaultContactMaterial.contactEquationRelaxation = 3

    // Create default contact material with improved properties
    const defaultMaterial = new CANNON.Material('default')
    const defaultContactMaterial = new CANNON.ContactMaterial(
      defaultMaterial,
      defaultMaterial,
      PHYSICS_CONFIG.defaultContactMaterial
    )
    world.addContactMaterial(defaultContactMaterial)
    world.defaultContactMaterial = defaultContactMaterial

    console.log('Physics world created successfully')
    return { world, defaultMaterial }
  } catch (error) {
    console.error('Failed to create physics world:', error)
    throw new Error(`Physics world initialization failed: ${error.message}`)
  }
}

/**
 * Create a static box body for truck floor/walls
 */
export const createStaticBoxBody = (dimensions, position, material) => {
  const { length, width, height } = dimensions
  const shape = new CANNON.Box(new CANNON.Vec3(length / 2, height / 2, width / 2))
  const body = new CANNON.Body({
    mass: 0, // Static body
    shape,
    position: new CANNON.Vec3(...position),
    material
  })
  return body
}

/**
 * Create a dynamic box body for cargo boxes with enhanced settling behavior
 */
export const createDynamicBoxBody = (box, position, material) => {
  const { length, width, height, weight } = box
  const shape = new CANNON.Box(new CANNON.Vec3(length / 2, height / 2, width / 2))

  // Calculate mass based on weight (assuming weight is in kg)
  const mass = weight || 10 // Default 10kg if no weight specified

  const body = new CANNON.Body({
    mass,
    shape,
    position: new CANNON.Vec3(...position),
    material
  })

  // Enhanced damping for realistic settling behavior
  body.linearDamping = PHYSICS_CONFIG.linearDamping   // Use config values
  body.angularDamping = PHYSICS_CONFIG.angularDamping // Use config values

  // Enhanced sleep thresholds for better settling detection
  body.sleepSpeedLimit = PHYSICS_CONFIG.sleepSpeedLimit
  body.sleepTimeLimit = PHYSICS_CONFIG.sleepTimeLimit

  // Allow sleeping for better performance during settling
  body.allowSleep = true

  return body
}

/**
 * Apply realistic truck movement forces based on movement pattern
 */
export const applyMovementPattern = (bodies, pattern = 'moderate', direction = 'forward', timeStep = 0) => {
  const movementConfig = MOVEMENT_PATTERNS[pattern]
  if (!movementConfig) return

  // Handle different movement pattern types
  if (movementConfig.vibration) {
    return applyVibrationForce(bodies, movementConfig, direction, timeStep)
  } else if (movementConfig.combined) {
    return applyCombinedCityDriving(bodies, movementConfig, direction, timeStep)
  } else if (movementConfig.rampUp) {
    return applyGradualAcceleration(bodies, movementConfig, direction, timeStep)
  } else if (movementConfig.rampDown) {
    return applyHardBraking(bodies, movementConfig, direction, timeStep)
  } else if (movementConfig.lateral) {
    return applySharpTurn(bodies, movementConfig, direction, timeStep)
  } else {
    return applyBasicForce(bodies, movementConfig, direction)
  }
}

/**
 * Apply basic force (backward compatibility)
 */
export const applyBasicForce = (bodies, config, direction) => {
  const baseForce = config.force

  bodies.forEach(body => {
    if (body.mass > 0) {
      const scaledForce = baseForce * Math.sqrt(body.mass) * 0.5
      const forceVector = new CANNON.Vec3()

      switch (direction) {
        case 'forward':
          forceVector.set(0, 0, scaledForce)
          break
        case 'backward':
          forceVector.set(0, 0, -scaledForce)
          break
        case 'left':
          forceVector.set(-scaledForce, 0, 0)
          break
        case 'right':
          forceVector.set(scaledForce, 0, 0)
          break
        default:
          forceVector.set(0, 0, scaledForce)
      }

      body.applyForce(forceVector, body.position)
      body.wakeUp()
    }
  })
}

/**
 * Apply gradual acceleration with smooth ramp-up
 */
export const applyGradualAcceleration = (bodies, config, direction, timeStep) => {
  const duration = config.duration * 1000 // Convert to milliseconds
  const progress = Math.min(timeStep / duration, 1.0)

  // Smooth acceleration curve (ease-in)
  const accelerationCurve = progress * progress
  const currentForce = config.force * accelerationCurve

  bodies.forEach(body => {
    if (body.mass > 0) {
      const scaledForce = currentForce * Math.sqrt(body.mass) * 0.3
      const forceVector = new CANNON.Vec3()

      switch (direction) {
        case 'forward':
          forceVector.set(0, 0, scaledForce)
          break
        case 'backward':
          forceVector.set(0, 0, -scaledForce)
          break
        case 'left':
          forceVector.set(-scaledForce, 0, 0)
          break
        case 'right':
          forceVector.set(scaledForce, 0, 0)
          break
      }

      body.applyForce(forceVector, body.position)
      body.wakeUp()
    }
  })
}

/**
 * Apply hard braking with rapid deceleration
 */
export const applyHardBraking = (bodies, config, direction, timeStep) => {
  const duration = config.duration * 1000
  const progress = Math.min(timeStep / duration, 1.0)

  // Sharp braking curve (ease-out)
  const brakingCurve = 1.0 - Math.pow(1.0 - progress, 3)
  const currentForce = config.force * (1.0 - brakingCurve)

  bodies.forEach(body => {
    if (body.mass > 0) {
      const scaledForce = currentForce * Math.sqrt(body.mass) * 0.7
      const forceVector = new CANNON.Vec3()

      // Braking force is opposite to direction
      switch (direction) {
        case 'forward':
          forceVector.set(0, 0, -scaledForce) // Backward force for forward braking
          break
        case 'backward':
          forceVector.set(0, 0, scaledForce)  // Forward force for backward braking
          break
        case 'left':
          forceVector.set(scaledForce, 0, 0)  // Right force for left braking
          break
        case 'right':
          forceVector.set(-scaledForce, 0, 0) // Left force for right braking
          break
      }

      body.applyForce(forceVector, body.position)
      body.wakeUp()
    }
  })
}

/**
 * Apply sharp turn with lateral G-forces
 */
export const applySharpTurn = (bodies, config, direction, timeStep) => {
  const baseForce = config.force

  bodies.forEach(body => {
    if (body.mass > 0) {
      const scaledForce = baseForce * Math.sqrt(body.mass) * 0.6
      const forceVector = new CANNON.Vec3()

      // Sharp turns create lateral forces
      if (direction === 'left') {
        forceVector.set(-scaledForce, 0, 0) // Left turn pushes cargo right
      } else if (direction === 'right') {
        forceVector.set(scaledForce, 0, 0)  // Right turn pushes cargo left
      } else {
        // For forward/backward, create combined lateral and longitudinal forces
        const lateralForce = scaledForce * 0.7
        const longitudinalForce = scaledForce * 0.3

        if (direction === 'forward') {
          forceVector.set(lateralForce, 0, longitudinalForce)
        } else {
          forceVector.set(-lateralForce, 0, -longitudinalForce)
        }
      }

      body.applyForce(forceVector, body.position)
      body.wakeUp()
    }
  })
}

/**
 * Apply vibration forces for rough road simulation
 */
export const applyVibrationForce = (bodies, config, direction, timeStep) => {
  const frequency = config.frequency || 8 // vibrations per second
  const amplitude = config.force * 0.5

  // Create sinusoidal vibration pattern
  const time = timeStep / 1000 // Convert to seconds
  const vibrationPhase = time * frequency * 2 * Math.PI
  const vibrationIntensity = Math.sin(vibrationPhase) * amplitude

  bodies.forEach(body => {
    if (body.mass > 0) {
      const scaledForce = vibrationIntensity * Math.sqrt(body.mass) * 0.3
      const forceVector = new CANNON.Vec3()

      // Apply vibrations in multiple directions for realism
      const verticalForce = scaledForce * 0.8  // Main vertical component
      const horizontalForce = scaledForce * 0.3 // Secondary horizontal component
      const lateralForce = scaledForce * 0.2    // Minor lateral component

      forceVector.set(
        horizontalForce * Math.sin(vibrationPhase * 1.3), // Slightly different frequency
        Math.abs(verticalForce), // Always upward for road bumps
        lateralForce * Math.cos(vibrationPhase * 0.7)     // Different frequency
      )

      body.applyForce(forceVector, body.position)
      body.wakeUp()
    }
  })
}

/**
 * Apply combined city driving scenario with multiple realistic forces
 */
export const applyCombinedCityDriving = (bodies, config, direction, timeStep) => {
  const duration = config.duration * 1000
  const progress = (timeStep % duration) / duration

  // Create a realistic city driving pattern over time
  let currentForce = 0
  let forceDirection = direction

  if (progress < 0.2) {
    // Gradual acceleration from stop
    currentForce = config.force * 0.5 * (progress / 0.2)
  } else if (progress < 0.4) {
    // Steady driving
    currentForce = config.force * 0.3
  } else if (progress < 0.5) {
    // Lane change (lateral force)
    currentForce = config.force * 0.4
    forceDirection = 'left'
  } else if (progress < 0.7) {
    // Continue steady
    currentForce = config.force * 0.3
  } else if (progress < 0.85) {
    // Moderate braking
    currentForce = config.force * 0.6
    forceDirection = direction === 'forward' ? 'backward' : 'forward'
  } else {
    // Final stop
    currentForce = config.force * 0.8 * ((1.0 - progress) / 0.15)
    forceDirection = direction === 'forward' ? 'backward' : 'forward'
  }

  bodies.forEach(body => {
    if (body.mass > 0) {
      const scaledForce = currentForce * Math.sqrt(body.mass) * 0.4
      const forceVector = new CANNON.Vec3()

      switch (forceDirection) {
        case 'forward':
          forceVector.set(0, 0, scaledForce)
          break
        case 'backward':
          forceVector.set(0, 0, -scaledForce)
          break
        case 'left':
          forceVector.set(-scaledForce, 0, 0)
          break
        case 'right':
          forceVector.set(scaledForce, 0, 0)
          break
      }

      body.applyForce(forceVector, body.position)
      body.wakeUp()
    }
  })
}

/**
 * Apply progressive settling force over time for natural cargo movement
 */
export const applySettlingForce = (bodies, intensity = 'moderate', direction = 'forward', timeStep = 0.016) => {
  const jerkConfig = MOVEMENT_PATTERNS[intensity]
  if (!jerkConfig) return

  // Calculate force ramp-up for progressive application
  const baseForce = jerkConfig.force * 0.3 // Even gentler for settling
  const duration = jerkConfig.duration
  const forcePerStep = baseForce / (duration / timeStep)

  bodies.forEach(body => {
    if (body.mass > 0) {
      // Very gentle force for natural settling
      const settlingForce = forcePerStep * Math.log(body.mass + 1) * 0.2
      const forceVector = new CANNON.Vec3()

      switch (direction) {
        case 'forward':
          forceVector.set(0, 0, settlingForce)
          break
        case 'backward':
          forceVector.set(0, 0, -settlingForce)
          break
        case 'left':
          forceVector.set(-settlingForce, 0, 0)
          break
        case 'right':
          forceVector.set(settlingForce, 0, 0)
          break
        default:
          forceVector.set(0, 0, settlingForce)
      }

      // Apply very gentle continuous force
      body.applyForce(forceVector, body.position)
      body.wakeUp()
    }
  })
}

// Backward compatibility
export const applyJerkForce = (bodies, intensity, direction) => {
  return applyBasicForce(bodies, MOVEMENT_PATTERNS[intensity] || MOVEMENT_PATTERNS.moderate, direction)
}

/**
 * Enhanced cargo material system with different properties for different cargo types
 */
export const createCargoMaterial = (cargoType = 'standard') => {
  const materialConfigs = {
    standard: {
      friction: 0.8,
      restitution: 0.05,
      name: 'standard-cargo'
    },
    fragile: {
      friction: 0.9,
      restitution: 0.02,
      name: 'fragile-cargo'
    },
    heavy: {
      friction: 0.95,
      restitution: 0.01,
      name: 'heavy-cargo'
    },
    slippery: {
      friction: 0.3,
      restitution: 0.1,
      name: 'slippery-cargo'
    }
  }

  const config = materialConfigs[cargoType] || materialConfigs.standard
  return new CANNON.Material(config.name, config)
}

/**
 * Enhanced realistic truck movement patterns with detailed phases
 */
export const TruckMovementPatterns = {
  GRADUAL_ACCELERATION: {
    name: 'Gradual Acceleration',
    description: 'Smooth startup from traffic light or highway onramp',
    duration: 4000, // 4 seconds
    phases: [
      { time: 0, force: 0.2, direction: 'forward', description: 'Initial acceleration' },
      { time: 1000, force: 0.8, direction: 'forward', description: 'Building speed' },
      { time: 2500, force: 1.2, direction: 'forward', description: 'Peak acceleration' },
      { time: 3500, force: 0.4, direction: 'forward', description: 'Settling to cruise' },
      { time: 4000, force: 0, direction: 'forward', description: 'Steady cruise' }
    ]
  },

  HARD_BRAKING: {
    name: 'Hard Braking',
    description: 'Emergency braking or sudden traffic stop',
    duration: 2000, // 2 seconds
    phases: [
      { time: 0, force: 2.0, direction: 'backward', description: 'Initial brake application' },
      { time: 500, force: 4.0, direction: 'backward', description: 'Hard braking' },
      { time: 1200, force: 6.0, direction: 'backward', description: 'Maximum braking force' },
      { time: 1800, force: 1.0, direction: 'backward', description: 'Final stop' },
      { time: 2000, force: 0, direction: 'backward', description: 'Complete stop' }
    ]
  },

  SHARP_TURN: {
    name: 'Sharp Turn',
    description: 'Sharp turn or highway exit ramp with lateral G-forces',
    duration: 3000, // 3 seconds
    phases: [
      { time: 0, force: 0.5, direction: 'left', description: 'Turn initiation' },
      { time: 800, force: 2.0, direction: 'left', description: 'Peak lateral force' },
      { time: 1500, force: 2.5, direction: 'left', description: 'Maximum turn force' },
      { time: 2200, force: 1.0, direction: 'left', description: 'Turn completion' },
      { time: 3000, force: 0, direction: 'left', description: 'Straightening out' }
    ]
  },

  ROUGH_ROAD: {
    name: 'Rough Road',
    description: 'Rough road surface or construction zone with vibrations',
    duration: 5000, // 5 seconds
    vibration: true,
    frequency: 8, // 8 vibrations per second
    phases: [
      { time: 0, force: 0.8, direction: 'vertical', description: 'Entering rough section' },
      { time: 1000, force: 1.2, direction: 'vertical', description: 'Moderate roughness' },
      { time: 2500, force: 1.8, direction: 'vertical', description: 'Very rough section' },
      { time: 4000, force: 1.0, direction: 'vertical', description: 'Improving surface' },
      { time: 5000, force: 0, direction: 'vertical', description: 'Smooth road resumed' }
    ]
  },

  CITY_DRIVING: {
    name: 'City Driving',
    description: 'Combined city driving scenario with multiple realistic forces',
    duration: 8000, // 8 seconds
    combined: true,
    phases: [
      { time: 0, force: 0.8, direction: 'forward', description: 'Acceleration from stop' },
      { time: 1500, force: 0.3, direction: 'forward', description: 'Steady city speed' },
      { time: 2500, force: 1.5, direction: 'left', description: 'Lane change' },
      { time: 3500, force: 0.4, direction: 'forward', description: 'Continue straight' },
      { time: 4500, force: 2.0, direction: 'backward', description: 'Traffic light braking' },
      { time: 5500, force: 0, direction: 'forward', description: 'Complete stop' },
      { time: 6000, force: 1.0, direction: 'forward', description: 'Green light acceleration' },
      { time: 7500, force: 0.5, direction: 'forward', description: 'Final approach' },
      { time: 8000, force: 0, direction: 'forward', description: 'Destination reached' }
    ]
  }
}

/**
 * Apply realistic truck movement pattern with phase progression
 */
export const applyTruckMovementPattern = (bodies, pattern, onPhaseChange) => {
  if (!pattern || !bodies.length) return

  let currentPhaseIndex = 0
  let startTime = Date.now()
  let isActive = true

  const applyPhase = () => {
    if (!isActive || currentPhaseIndex >= pattern.phases.length) {
      onPhaseChange && onPhaseChange('complete', null)
      return
    }

    const currentPhase = pattern.phases[currentPhaseIndex]
    const elapsed = Date.now() - startTime

    // Check if we should move to next phase
    if (elapsed >= currentPhase.time && currentPhaseIndex < pattern.phases.length - 1) {
      currentPhaseIndex++
      onPhaseChange && onPhaseChange('phase', pattern.phases[currentPhaseIndex])
    }

    // Apply forces based on pattern type
    if (pattern.vibration) {
      applyVibrationPattern(bodies, currentPhase, elapsed)
    } else if (pattern.combined) {
      applyCombinedPattern(bodies, currentPhase, elapsed)
    } else {
      applyBasicPattern(bodies, currentPhase)
    }

    // Continue if pattern is still active
    if (elapsed < pattern.duration) {
      setTimeout(applyPhase, 16) // ~60fps
    } else {
      onPhaseChange && onPhaseChange('complete', null)
    }
  }

  // Start the pattern
  onPhaseChange && onPhaseChange('phase', pattern.phases[0])
  applyPhase()

  // Return cleanup function
  return () => {
    isActive = false
  }
}

/**
 * Apply basic movement pattern for enhanced truck simulation
 */
const applyBasicPattern = (bodies, phase) => {
  bodies.forEach(body => {
    if (body.mass > 0) {
      const scaledForce = phase.force * Math.sqrt(body.mass) * 0.4
      const forceVector = new CANNON.Vec3()

      switch (phase.direction) {
        case 'forward':
          forceVector.set(0, 0, scaledForce)
          break
        case 'backward':
          forceVector.set(0, 0, -scaledForce)
          break
        case 'left':
          forceVector.set(-scaledForce, 0, 0)
          break
        case 'right':
          forceVector.set(scaledForce, 0, 0)
          break
        case 'vertical':
          forceVector.set(0, Math.abs(scaledForce), 0)
          break
      }

      body.applyForce(forceVector, body.position)
      body.wakeUp()
    }
  })
}

/**
 * Apply vibration pattern for rough road simulation
 */
const applyVibrationPattern = (bodies, phase, elapsed) => {
  const frequency = 8 // vibrations per second
  const time = elapsed / 1000 // Convert to seconds
  const vibrationPhase = time * frequency * 2 * Math.PI
  const vibrationIntensity = Math.sin(vibrationPhase) * phase.force * 0.5

  bodies.forEach(body => {
    if (body.mass > 0) {
      const scaledForce = vibrationIntensity * Math.sqrt(body.mass) * 0.3
      const forceVector = new CANNON.Vec3()

      // Multi-directional vibrations for realism
      const verticalForce = scaledForce * 0.8
      const horizontalForce = scaledForce * 0.3 * Math.sin(vibrationPhase * 1.3)
      const lateralForce = scaledForce * 0.2 * Math.cos(vibrationPhase * 0.7)

      forceVector.set(horizontalForce, Math.abs(verticalForce), lateralForce)
      body.applyForce(forceVector, body.position)
      body.wakeUp()
    }
  })
}

/**
 * Apply combined pattern for complex city driving
 */
const applyCombinedPattern = (bodies, phase, elapsed) => {
  // Add some randomness for realistic city driving
  const randomFactor = 0.8 + Math.random() * 0.4 // 0.8 to 1.2
  const adjustedForce = phase.force * randomFactor

  applyBasicPattern(bodies, { ...phase, force: adjustedForce })
}

/**
 * Calculate enhanced stability metrics with detailed analysis
 */
export const calculateEnhancedStabilityMetrics = (originalPositions, currentPositions, containerBounds, threshold = 0.3) => {
  if (originalPositions.length !== currentPositions.length) {
    return { error: 'Position arrays length mismatch' }
  }

  let stableBoxes = 0
  let minorMovement = 0
  let significantMovement = 0
  let fallenBoxes = 0
  let escapedBoxes = 0

  const movements = []

  for (let i = 0; i < originalPositions.length; i++) {
    const original = originalPositions[i]
    const current = currentPositions[i]

    if (!original || !current) continue

    // Calculate 3D movement
    const distance = Math.sqrt(
      Math.pow(current.x - original.x, 2) +
      Math.pow(current.y - original.y, 2) +
      Math.pow(current.z - original.z, 2)
    )

    const heightDrop = original.y - current.y

    // Check if box escaped container bounds
    const escaped = current.x < 0 || current.x > containerBounds.length ||
                   current.z < 0 || current.z > containerBounds.width ||
                   current.y < -1 // Fell through floor

    movements.push({
      index: i,
      distance,
      heightDrop,
      escaped,
      original,
      current
    })

    if (escaped) {
      escapedBoxes++
    } else if (heightDrop > 1.0) {
      fallenBoxes++
    } else if (distance > threshold * 2) {
      significantMovement++
    } else if (distance > threshold) {
      minorMovement++
    } else {
      stableBoxes++
    }
  }

  const totalBoxes = originalPositions.length
  const stabilityScore = totalBoxes > 0 ? (stableBoxes / totalBoxes) * 100 : 0
  const containmentScore = totalBoxes > 0 ? ((totalBoxes - escapedBoxes) / totalBoxes) * 100 : 0

  return {
    stableBoxes,
    minorMovement,
    significantMovement,
    fallenBoxes,
    escapedBoxes,
    totalBoxes,
    stabilityScore: Math.round(stabilityScore * 100) / 100,
    containmentScore: Math.round(containmentScore * 100) / 100,
    movements,
    averageMovement: movements.reduce((sum, m) => sum + m.distance, 0) / movements.length || 0
  }
}

/**
 * Advanced simulation settling detection with multiple criteria
 */
export const isAdvancedSimulationSettled = (bodies, velocityThreshold = 0.05, angularThreshold = 0.05, timeThreshold = 1000) => {
  const now = Date.now()

  // Check if all bodies are nearly at rest
  const allBodiesSettled = bodies.every(body => {
    if (body.mass === 0) return true // Static bodies are always settled

    const velocity = body.velocity.length()
    const angularVelocity = body.angularVelocity.length()

    return velocity < velocityThreshold && angularVelocity < angularThreshold
  })

  // Additional checks for realistic settling
  const averageVelocity = bodies.reduce((sum, body) => {
    return sum + (body.mass > 0 ? body.velocity.length() : 0)
  }, 0) / bodies.filter(body => body.mass > 0).length || 0

  return {
    settled: allBodiesSettled,
    averageVelocity,
    settledBodies: bodies.filter(body => {
      if (body.mass === 0) return true
      return body.velocity.length() < velocityThreshold && body.angularVelocity.length() < angularThreshold
    }).length,
    totalBodies: bodies.length
  }
}

/**
 * Calculate stability metrics for boxes after simulation
 */
export const calculateStabilityMetrics = (originalPositions, currentPositions, threshold = 0.5) => {
  if (originalPositions.length !== currentPositions.length) {
    console.warn('Position arrays length mismatch')
    return { stableBoxes: 0, movedBoxes: 0, fallenBoxes: 0, stabilityScore: 0 }
  }

  let stableBoxes = 0
  let movedBoxes = 0
  let fallenBoxes = 0

  for (let i = 0; i < originalPositions.length; i++) {
    const original = originalPositions[i]
    const current = currentPositions[i]
    
    if (!original || !current) continue

    // Calculate 3D distance moved
    const distance = Math.sqrt(
      Math.pow(current.x - original.x, 2) +
      Math.pow(current.y - original.y, 2) +
      Math.pow(current.z - original.z, 2)
    )

    // Check if box fell significantly (Y position dropped more than 1 meter)
    const heightDrop = original.y - current.y
    
    if (heightDrop > 1.0) {
      fallenBoxes++
    } else if (distance > threshold) {
      movedBoxes++
    } else {
      stableBoxes++
    }
  }

  const totalBoxes = originalPositions.length
  const stabilityScore = totalBoxes > 0 ? (stableBoxes / totalBoxes) * 100 : 0

  return {
    stableBoxes,
    movedBoxes,
    fallenBoxes,
    totalBoxes,
    stabilityScore: Math.round(stabilityScore * 100) / 100
  }
}

/**
 * Reset physics bodies to their original positions
 */
export const resetBodiesToOriginalPositions = (bodies, originalPositions) => {
  bodies.forEach((body, index) => {
    if (originalPositions[index] && body.mass > 0) {
      const pos = originalPositions[index]
      body.position.set(pos.x, pos.y, pos.z)
      body.velocity.set(0, 0, 0)
      body.angularVelocity.set(0, 0, 0)
      body.quaternion.set(0, 0, 0, 1)
    }
  })
}

/**
 * Check if physics simulation has settled (all bodies are nearly at rest)
 */
export const isSimulationSettled = (bodies, velocityThreshold = 0.1, angularThreshold = 0.1) => {
  return bodies.every(body => {
    if (body.mass === 0) return true // Static bodies are always settled
    
    const velocity = body.velocity.length()
    const angularVelocity = body.angularVelocity.length()
    
    return velocity < velocityThreshold && angularVelocity < angularThreshold
  })
}

/**
 * Get physics body positions for stability analysis
 */
export const getBodyPositions = (bodies) => {
  return bodies.map(body => ({
    x: body.position.x,
    y: body.position.y,
    z: body.position.z
  }))
}
