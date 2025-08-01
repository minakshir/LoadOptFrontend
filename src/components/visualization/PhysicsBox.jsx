import { useRef, useState, useMemo, useEffect } from "react"
import { useFrame } from "@react-three/fiber"
import { Text, Edges, Html } from "@react-three/drei"
import * as THREE from "three"

// Import existing utilities from BoxVisualization
const getVibrantColor = (originalColor) => {
  const colorStr = originalColor instanceof THREE.Color ? "#" + originalColor.getHexString() : originalColor
  const color = new THREE.Color(colorStr)
  const hsl = {}
  color.getHSL(hsl)
  hsl.s = Math.min(1, hsl.s * 1.6)
  hsl.l = Math.min(0.9, hsl.l * 1.2)
  return new THREE.Color().setHSL(hsl.h, hsl.s, hsl.l)
}

// Reuse texture functions from BoxVisualization
const createCardboardTexture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  
  const baseColor = '#D4B886'
  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * canvas.width
    const y = Math.random() * canvas.height
    const size = Math.random() * 2 + 0.5
    const alpha = Math.random() * 0.1 + 0.05
    
    if (Math.random() > 0.5) {
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`
    } else {
      ctx.fillStyle = `rgba(30, 15, 0, ${alpha * 1.5})`
    }
    ctx.fillRect(x, y, size, size)
  }
  
  for (let i = 0; i < 10; i++) {
    const y = Math.random() * canvas.height
    const height = Math.random() * 4 + 2
    const alpha = Math.random() * 0.1 + 0.05
    
    ctx.fillStyle = `rgba(0, 0, 0, ${alpha * 0.7})`
    ctx.fillRect(0, y, canvas.width, height)
    
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.5})`
    ctx.fillRect(0, y + 1, canvas.width, 1)
  }
  
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2, 2)
  texture.anisotropy = 8
  
  return texture
}

const createCardboardNormalMap = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0)
  gradient.addColorStop(0, 'rgba(128, 128, 255, 1)')
  gradient.addColorStop(0.5, 'rgba(128, 128, 255, 0.9)')
  gradient.addColorStop(1, 'rgba(128, 128, 255, 1)')
  
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  
  for (let i = 0; i < 1000; i++) {
    const x = Math.random() * canvas.width
    const y = Math.random() * canvas.height
    const size = Math.random() * 3 + 1
    const alpha = Math.random() * 0.1
    
    ctx.fillStyle = `rgba(128, 128, 255, ${alpha})`
    ctx.fillRect(x, y, size, size)
  }
  
  const normalMap = new THREE.CanvasTexture(canvas)
  normalMap.wrapS = THREE.RepeatWrapping
  normalMap.wrapT = THREE.RepeatWrapping
  normalMap.repeat.set(2, 2)
  
  return normalMap
}

// Global texture cache
let globalCardboardTexture = null
let globalNormalMap = null

const getCardboardTexture = () => {
  if (!globalCardboardTexture) {
    globalCardboardTexture = createCardboardTexture()
  }
  return globalCardboardTexture
}

const getNormalMap = () => {
  if (!globalNormalMap) {
    globalNormalMap = createCardboardNormalMap()
  }
  return globalNormalMap
}

/**
 * PhysicsBox component that can operate in both static and physics modes
 */
export const PhysicsBox = ({
  box,
  staticPosition,
  physicsBody = null,
  isPhysicsMode = false,
  isSelected = false,
  onClick,
  showDetails = true,
  color,
  isUnstable = false
}) => {
  const meshRef = useRef()
  const [hovered, setHovered] = useState(false)
  
  const { length, width, height } = box
  const halfLength = length / 2
  const halfWidth = width / 2
  const halfHeight = height / 2

  // Get box number for display
  const boxNumber = box.id.replace(/^(box|pallet|planned-pallet|item)-/, "").replace(/_\d+$/, "")

  // Calculate text size based on box dimensions
  const getTextSize = () => {
    const minDimension = Math.min(length, height, width)
    return Math.max(0.08, Math.min(0.15, minDimension * 0.3))
  }

  // Update mesh position based on mode
  useFrame(() => {
    if (!meshRef.current) return

    if (isPhysicsMode && physicsBody) {
      // In physics mode, follow the physics body position
      meshRef.current.position.copy(physicsBody.position)
      meshRef.current.quaternion.copy(physicsBody.quaternion)
    } else if (staticPosition) {
      // In static mode, use the provided static position
      const [x, y, z] = staticPosition
      meshRef.current.position.set(x + halfLength, y + halfHeight, z + halfWidth)
      meshRef.current.quaternion.set(0, 0, 0, 1) // Reset rotation
    }
  })

  // Determine box position for initial render
  const initialPosition = useMemo(() => {
    if (isPhysicsMode && physicsBody) {
      return [physicsBody.position.x, physicsBody.position.y, physicsBody.position.z]
    } else if (staticPosition) {
      const [x, y, z] = staticPosition
      return [x + halfLength, y + halfHeight, z + halfWidth]
    }
    return [0, 0, 0]
  }, [isPhysicsMode, physicsBody, staticPosition, halfLength, halfHeight, halfWidth])

  // Enhanced material with instability indication
  const boxMaterial = useMemo(() => {
    const vibrantColor = getVibrantColor(color)
    const emissiveColor = hovered || isSelected || isUnstable 
      ? vibrantColor.clone().multiplyScalar(isUnstable ? 0.5 : 0.3) 
      : new THREE.Color(0x000000)
    
    return (
      <meshStandardMaterial 
        color={isUnstable ? "#ff6b6b" : vibrantColor}
        emissive={emissiveColor}
        emissiveIntensity={hovered || isSelected ? 0.3 : (isUnstable ? 0.2 : 0)}
        map={getCardboardTexture()}
        normalMap={getNormalMap()}
        normalScale={[0.5, 0.5]}
        roughness={0.8}
        metalness={0.1}
      />
    )
  }, [color, hovered, isSelected, isUnstable])

  return (
    <group>
      <mesh
        ref={meshRef}
        position={initialPosition}
        onClick={(e) => {
          e.stopPropagation()
          onClick && onClick(box.id)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          setHovered(false)
        }}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[length, height, width]} />
        {boxMaterial}

        {/* Selection/hover edges */}
        {(isSelected || hovered) && (
          <Edges scale={1.01} threshold={15} color={isSelected ? "white" : "#333"} />
        )}

        {/* Fragile box golden border */}
        {box.fragility === 'fragile' && (
          <>
            <Edges scale={1.015} threshold={10} color="#FFD700" />
            <Edges scale={1.025} threshold={8} color="#FFA500" />
            <Edges scale={1.008} threshold={12} color="#FFFF99" />
          </>
        )}

        {/* Instability warning border */}
        {isUnstable && (
          <>
            <Edges scale={1.02} threshold={8} color="#ff0000" />
            <Edges scale={1.03} threshold={6} color="#ff4444" />
          </>
        )}

        {/* Box number label */}
        <Text
          position={[0, 0, width / 2 + 0.001]}
          color="black"
          anchorX="center"
          anchorY="middle"
          fontSize={getTextSize()}
          outlineWidth={0.01}
          outlineColor="white"
        >
          {boxNumber}
        </Text>

        {/* Details popup */}
        {showDetails && (isSelected || hovered) && (
          <Html position={[0, height / 2 + 0.2, 0]} center distanceFactor={10}>
            <div className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm p-3 rounded-lg text-sm shadow-lg border border-primary/20 w-max max-w-xs">
              <div className="font-bold text-primary mb-2 flex items-center gap-2">
                {box.type === 'pallet' ? 'Pallet' : 'Box'} #{boxNumber}
                {isUnstable && (
                  <span className="text-red-500 text-xs bg-red-100 px-1 py-0.5 rounded">
                    UNSTABLE
                  </span>
                )}
              </div>
              <div className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 text-xs">
                <div className="text-gray-600 dark:text-gray-300">Size:</div>
                <div>
                  {length.toFixed(1)}×{width.toFixed(1)}×{height.toFixed(1)}m
                </div>
                <div className="text-gray-600 dark:text-gray-300">Weight:</div>
                <div>{box.weight}kg</div>
                {box.type === 'pallet' && box.pallet_type && (
                  <>
                    <div className="text-gray-600 dark:text-gray-300">Pallet Type:</div>
                    <div className="capitalize">{box.pallet_type}</div>
                  </>
                )}
                <div className="text-gray-600 dark:text-gray-300">Fragility:</div>
                <div className="capitalize">{box.fragility}</div>
                {box.quantity && box.quantity > 1 && (
                  <>
                    <div className="text-gray-600 dark:text-gray-300">Quantity:</div>
                    <div>{box.quantity}</div>
                  </>
                )}
                {isPhysicsMode && (
                  <>
                    <div className="text-gray-600 dark:text-gray-300">Mode:</div>
                    <div className="text-blue-600">Physics Active</div>
                  </>
                )}
              </div>
            </div>
          </Html>
        )}
      </mesh>
    </group>
  )
}

export default PhysicsBox
