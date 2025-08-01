/**
 * Tests for physics utility functions
 * Note: These are basic unit tests. Full integration testing requires a browser environment.
 */

import {
  PHYSICS_CONFIG,
  JERK_INTENSITIES,
  calculateStabilityMetrics,
  isSimulationSettled,
  getBodyPositions
} from '../physicsUtils'

describe('Physics Configuration', () => {
  test('should have valid physics config', () => {
    expect(PHYSICS_CONFIG.gravity).toEqual([0, -9.82, 0])
    expect(PHYSICS_CONFIG.broadphase).toBe('NaiveBroadphase')
    expect(PHYSICS_CONFIG.solver.iterations).toBe(10)
    expect(PHYSICS_CONFIG.defaultContactMaterial.friction).toBe(0.4)
  })

  test('should have valid jerk intensities', () => {
    expect(JERK_INTENSITIES.mild.force).toBe(50)
    expect(JERK_INTENSITIES.moderate.force).toBe(150)
    expect(JERK_INTENSITIES.severe.force).toBe(300)
    
    expect(JERK_INTENSITIES.mild.duration).toBe(0.1)
    expect(JERK_INTENSITIES.moderate.duration).toBe(0.15)
    expect(JERK_INTENSITIES.severe.duration).toBe(0.2)
  })
})

describe('Stability Metrics Calculation', () => {
  test('should calculate stability metrics correctly for stable boxes', () => {
    const originalPositions = [
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 1, z: 0 },
      { x: 2, y: 1, z: 0 }
    ]
    
    const currentPositions = [
      { x: 0.1, y: 1.1, z: 0.1 }, // Moved slightly (stable)
      { x: 1.2, y: 1.0, z: 0.1 }, // Moved slightly (stable)
      { x: 2.1, y: 1.2, z: 0.0 }  // Moved slightly (stable)
    ]
    
    const metrics = calculateStabilityMetrics(originalPositions, currentPositions, 0.5)
    
    expect(metrics.stableBoxes).toBe(3)
    expect(metrics.movedBoxes).toBe(0)
    expect(metrics.fallenBoxes).toBe(0)
    expect(metrics.totalBoxes).toBe(3)
    expect(metrics.stabilityScore).toBe(100)
  })

  test('should detect moved boxes correctly', () => {
    const originalPositions = [
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 1, z: 0 },
      { x: 2, y: 1, z: 0 }
    ]
    
    const currentPositions = [
      { x: 0.1, y: 1.1, z: 0.1 }, // Stable
      { x: 2.0, y: 1.0, z: 0.0 }, // Moved significantly
      { x: 2.1, y: 1.2, z: 0.0 }  // Stable
    ]
    
    const metrics = calculateStabilityMetrics(originalPositions, currentPositions, 0.5)
    
    expect(metrics.stableBoxes).toBe(2)
    expect(metrics.movedBoxes).toBe(1)
    expect(metrics.fallenBoxes).toBe(0)
    expect(metrics.stabilityScore).toBe(66.67)
  })

  test('should detect fallen boxes correctly', () => {
    const originalPositions = [
      { x: 0, y: 2, z: 0 },
      { x: 1, y: 2, z: 0 },
      { x: 2, y: 2, z: 0 }
    ]
    
    const currentPositions = [
      { x: 0.1, y: 2.1, z: 0.1 }, // Stable
      { x: 1.2, y: 0.5, z: 0.1 }, // Fallen (dropped 1.5m)
      { x: 2.1, y: 2.2, z: 0.0 }  // Stable
    ]
    
    const metrics = calculateStabilityMetrics(originalPositions, currentPositions, 0.5)
    
    expect(metrics.stableBoxes).toBe(2)
    expect(metrics.movedBoxes).toBe(0)
    expect(metrics.fallenBoxes).toBe(1)
    expect(metrics.stabilityScore).toBe(66.67)
  })

  test('should handle empty arrays gracefully', () => {
    const metrics = calculateStabilityMetrics([], [], 0.5)
    
    expect(metrics.stableBoxes).toBe(0)
    expect(metrics.movedBoxes).toBe(0)
    expect(metrics.fallenBoxes).toBe(0)
    expect(metrics.totalBoxes).toBe(0)
    expect(metrics.stabilityScore).toBe(0)
  })

  test('should handle mismatched array lengths', () => {
    const originalPositions = [{ x: 0, y: 1, z: 0 }]
    const currentPositions = [{ x: 0, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }]
    
    const metrics = calculateStabilityMetrics(originalPositions, currentPositions, 0.5)
    
    expect(metrics.stableBoxes).toBe(0)
    expect(metrics.movedBoxes).toBe(0)
    expect(metrics.fallenBoxes).toBe(0)
    expect(metrics.totalBoxes).toBe(0)
    expect(metrics.stabilityScore).toBe(0)
  })
})

describe('Simulation Settlement Detection', () => {
  test('should detect settled simulation with mock bodies', () => {
    const mockBodies = [
      {
        mass: 0, // Static body
        velocity: { length: () => 0 },
        angularVelocity: { length: () => 0 }
      },
      {
        mass: 10, // Dynamic body at rest
        velocity: { length: () => 0.05 },
        angularVelocity: { length: () => 0.05 }
      },
      {
        mass: 5, // Dynamic body at rest
        velocity: { length: () => 0.08 },
        angularVelocity: { length: () => 0.02 }
      }
    ]
    
    const settled = isSimulationSettled(mockBodies, 0.1, 0.1)
    expect(settled).toBe(true)
  })

  test('should detect unsettled simulation with moving bodies', () => {
    const mockBodies = [
      {
        mass: 0, // Static body
        velocity: { length: () => 0 },
        angularVelocity: { length: () => 0 }
      },
      {
        mass: 10, // Dynamic body moving
        velocity: { length: () => 0.5 },
        angularVelocity: { length: () => 0.05 }
      }
    ]
    
    const settled = isSimulationSettled(mockBodies, 0.1, 0.1)
    expect(settled).toBe(false)
  })
})

describe('Body Position Extraction', () => {
  test('should extract positions from mock bodies', () => {
    const mockBodies = [
      { position: { x: 1, y: 2, z: 3 } },
      { position: { x: 4, y: 5, z: 6 } },
      { position: { x: 7, y: 8, z: 9 } }
    ]
    
    const positions = getBodyPositions(mockBodies)
    
    expect(positions).toEqual([
      { x: 1, y: 2, z: 3 },
      { x: 4, y: 5, z: 6 },
      { x: 7, y: 8, z: 9 }
    ])
  })

  test('should handle empty body array', () => {
    const positions = getBodyPositions([])
    expect(positions).toEqual([])
  })
})

// Mock tests for functions that require CANNON.js environment
describe('Physics World Creation (Mock Tests)', () => {
  test('should have createPhysicsWorld function', () => {
    // This would require CANNON.js to be available in test environment
    // For now, just verify the function exists
    const { createPhysicsWorld } = require('../physicsUtils')
    expect(typeof createPhysicsWorld).toBe('function')
  })

  test('should have body creation functions', () => {
    const { createStaticBoxBody, createDynamicBoxBody } = require('../physicsUtils')
    expect(typeof createStaticBoxBody).toBe('function')
    expect(typeof createDynamicBoxBody).toBe('function')
  })

  test('should have jerk force application function', () => {
    const { applyJerkForce } = require('../physicsUtils')
    expect(typeof applyJerkForce).toBe('function')
  })
})
