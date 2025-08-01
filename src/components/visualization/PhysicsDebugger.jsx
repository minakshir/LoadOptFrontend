import { useMemo } from 'react'
import * as THREE from 'three'

/**
 * PhysicsDebugger component to visualize physics boundaries
 * This helps debug collision detection issues by showing invisible physics walls
 */
export const PhysicsDebugger = ({ container, isVisible = false }) => {
  if (!isVisible || !container) return null

  // Calculate the same positions as physics walls
  const wheelRadius = 0.35
  const truckHeight = 0.2
  const groundLevel = -wheelRadius
  const truckElevation = 0.2
  const containerElevation = 0.25
  const floorHeight = 0.01

  const containerWallBaseY = groundLevel + wheelRadius + truckHeight + containerElevation + floorHeight
  const wallHeight = container.height + 0.5  // Match physics walls
  const physicsWallThickness = 0.2  // Match physics walls

  // Create debug materials
  const debugMaterial = useMemo(() => 
    new THREE.MeshBasicMaterial({
      color: '#00ff00',
      transparent: true,
      opacity: 0.3,
      wireframe: true
    }), []
  )

  const floorDebugMaterial = useMemo(() => 
    new THREE.MeshBasicMaterial({
      color: '#0000ff',
      transparent: true,
      opacity: 0.2,
      wireframe: true
    }), []
  )

  return (
    <group>
      {/* Debug Floor */}
      <mesh
        position={[
          container.length / 2,
          groundLevel + wheelRadius + truckHeight + containerElevation + floorHeight / 2,
          container.width / 2
        ]}
        material={floorDebugMaterial}
      >
        <boxGeometry args={[container.length + 0.2, floorHeight * 2, container.width + 0.2]} />
      </mesh>

      {/* Debug Left Wall */}
      <mesh
        position={[
          container.length / 2,
          containerWallBaseY + wallHeight / 2,
          -physicsWallThickness / 2
        ]}
        material={debugMaterial}
      >
        <boxGeometry args={[container.length + physicsWallThickness, wallHeight, physicsWallThickness]} />
      </mesh>

      {/* Debug Right Wall */}
      <mesh
        position={[
          container.length / 2,
          containerWallBaseY + wallHeight / 2,
          container.width + physicsWallThickness / 2
        ]}
        material={debugMaterial}
      >
        <boxGeometry args={[container.length + physicsWallThickness, wallHeight, physicsWallThickness]} />
      </mesh>

      {/* Debug Front Wall */}
      <mesh
        position={[
          container.length + physicsWallThickness / 2,
          containerWallBaseY + wallHeight / 2,
          container.width / 2
        ]}
        material={debugMaterial}
      >
        <boxGeometry args={[physicsWallThickness, wallHeight, container.width + physicsWallThickness]} />
      </mesh>

      {/* Debug Back Wall */}
      <mesh
        position={[
          -physicsWallThickness / 2,
          containerWallBaseY + wallHeight / 2,
          container.width / 2
        ]}
        material={debugMaterial}
      >
        <boxGeometry args={[physicsWallThickness, wallHeight, container.width + physicsWallThickness]} />
      </mesh>

      {/* Debug Ceiling */}
      <mesh
        position={[
          container.length / 2,
          containerWallBaseY + container.height + physicsWallThickness / 2,
          container.width / 2
        ]}
        material={debugMaterial}
      >
        <boxGeometry args={[container.length + physicsWallThickness, physicsWallThickness, container.width + physicsWallThickness]} />
      </mesh>

      {/* Debug Info Text */}
      <group position={[container.length / 2, container.height + 1, container.width / 2]}>
        <mesh>
          <planeGeometry args={[2, 0.5]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
        </mesh>
        {/* You could add text here showing debug info */}
      </group>
    </group>
  )
}

export default PhysicsDebugger
