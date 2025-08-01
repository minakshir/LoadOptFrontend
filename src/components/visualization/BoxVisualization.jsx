import { useRef, useState, useEffect, useMemo } from "react"
import { Canvas, useThree, useFrame } from "@react-three/fiber"
import { OrbitControls, Text, Edges, Html, Environment } from "@react-three/drei"
import { Button } from "@/components/ui/button"
import {
  Grid3X3Icon,
  Maximize2,
  Minimize2,
  AlertCircle,
  Pause,
  SkipBack,
  Truck,
  Package,
  RefreshCw,
  RotateCw,
  ViewIcon,
  Activity,
} from "lucide-react"
import * as THREE from "three"

// Import physics components
import { useEnhancedPhysicsSimulation } from "@/hooks/usePhysicsSimulation"
import PhysicsBox from "./PhysicsBox"

import EnhancedPhysicsControls from "./EnhancedPhysicsControls"
import PhysicsStepper from "./PhysicsStepper"
import PhysicsDebugger from "./PhysicsDebugger"

// Enhanced color function with better performance
const getVibrantColor = (originalColor) => {
  const colorStr = originalColor instanceof THREE.Color ? "#" + originalColor.getHexString() : originalColor

  const color = new THREE.Color(colorStr)
  const hsl = {}
  color.getHSL(hsl)

  hsl.s = Math.min(1, hsl.s * 1.6)
  hsl.l = Math.min(0.9, hsl.l * 1.2)

  return new THREE.Color().setHSL(hsl.h, hsl.s, hsl.l)
}

// Create an efficient cardboard texture with more contrast
const createCardboardTexture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  
  // Base cardboard color with more contrast
  const baseColor = '#D4B886'
  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  
  // Add cardboard grain texture with more contrast
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * canvas.width
    const y = Math.random() * canvas.height
    const size = Math.random() * 2 + 0.5
    const alpha = Math.random() * 0.1 + 0.05
    
    // Alternate between light and dark grains
    if (Math.random() > 0.5) {
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`
    } else {
      ctx.fillStyle = `rgba(30, 15, 0, ${alpha * 1.5})`
    }
    ctx.fillRect(x, y, size, size)
  }
  
  // Add corrugation lines
  for (let i = 0; i < 10; i++) {
    const y = Math.random() * canvas.height
    const height = Math.random() * 4 + 2
    const alpha = Math.random() * 0.1 + 0.05
    
    // Shadow
    ctx.fillStyle = `rgba(0, 0, 0, ${alpha * 0.7})`
    ctx.fillRect(0, y, canvas.width, height)
    
    // Highlight
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.5})`
    ctx.fillRect(0, y + 1, canvas.width, 1)
  }
  
  // Convert canvas to texture
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2, 2) // Smaller pattern for better tiling
  texture.anisotropy = 8 // Better texture quality
  
  return texture
}

// Create a simple normal map for the cardboard
const createCardboardNormalMap = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  
  // Create a subtle normal map
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0)
  gradient.addColorStop(0, 'rgba(128, 128, 255, 1)')
  gradient.addColorStop(0.5, 'rgba(128, 128, 255, 0.9)')
  gradient.addColorStop(1, 'rgba(128, 128, 255, 1)')
  
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  
  // Add some noise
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

// Store textures globally so they're only created once
let globalCardboardTexture = null
let globalNormalMap = null

// Function to get or create cardboard texture
const getCardboardTexture = () => {
  if (!globalCardboardTexture) {
    globalCardboardTexture = createCardboardTexture()
  }
  return globalCardboardTexture
}

// Function to get or create normal map
const getNormalMap = () => {
  if (!globalNormalMap) {
    globalNormalMap = createCardboardNormalMap()
  }
  return globalNormalMap
}

// Optimized shared materials - created once and reused
const createSharedMaterials = () => {
  const truckBodyMaterial = new THREE.MeshPhongMaterial({
    color: "#dc2626",
    shininess: 30,
  })

  const truckMetalMaterial = new THREE.MeshPhongMaterial({
    color: "#374151",
    shininess: 60,
  })

  const glassMaterial = new THREE.MeshPhongMaterial({
    color: "#87CEEB",
    transparent: true,
    opacity: 0.7,
    shininess: 100,
  })

  const wheelMaterial = new THREE.MeshLambertMaterial({
    color: "#1a1a1a",
  })

  const rimMaterial = new THREE.MeshPhongMaterial({
    color: "#e2e8f0",
    shininess: 80,
  })

  return {
    truckBodyMaterial,
    truckMetalMaterial,
    glassMaterial,
    wheelMaterial,
    rimMaterial,
  }
}

// Global shared materials
let sharedMaterials = null
const getSharedMaterials = () => {
  if (!sharedMaterials) {
    sharedMaterials = createSharedMaterials()
  }
  return sharedMaterials
}

const AnimatedBox = ({
  position,
  targetPosition,
  dimensions,
  color,
  box,
  isSelected,
  onClick,
  showDetails,
  animationType,
  animationProgress,
  isVisible,
}) => {
  const meshRef = useRef()
  const [hovered, setHovered] = useState(false)
  const { length, width, height } = dimensions

  const [x, y, z] = position
  const [targetX, targetY, targetZ] = targetPosition
  const halfLength = length / 2
  const halfWidth = width / 2
  const halfHeight = height / 2

  // Memoize material to avoid recreation
  const boxMaterial = useMemo(() => {
    const vibrantColor = getVibrantColor(color)
    return new THREE.MeshLambertMaterial({
      color: vibrantColor,
      emissive: hovered || isSelected ? vibrantColor.clone().multiplyScalar(0.3) : new THREE.Color(0x000000),
    })
  }, [color, hovered, isSelected])

  const getAnimatedPosition = () => {
    if (animationType === "load") {
      const startY = targetY + 3
      const currentX = x + (targetX - x) * animationProgress
      const currentY = startY + (targetY - startY) * animationProgress
      const currentZ = z + (targetZ - z) * animationProgress
      return [currentX + halfLength, currentY + halfHeight, currentZ + halfWidth]
    } else if (animationType === "unload") {
      const endY = targetY + 3
      const currentX = targetX + (x - targetX) * animationProgress
      const currentY = targetY + (endY - targetY) * animationProgress
      const currentZ = targetZ + (z - targetZ) * animationProgress
      return [currentX + halfLength, currentY + halfHeight, currentZ + halfWidth]
    } else {
      return [targetX + halfLength, targetY + halfHeight, targetZ + halfWidth]
    }
  }

  const boxPosition = getAnimatedPosition()

  const getTextSize = () => {
    const minDimension = Math.min(length, height, width)
    return Math.max(0.08, Math.min(0.15, minDimension * 0.3))
  }

  const boxNumber = box.id.replace(/^(box|pallet|planned-pallet|item)-/, "").replace(/_\d+$/, "")

  useFrame(() => {
    if (meshRef.current && isVisible) {
      const [newX, newY, newZ] = getAnimatedPosition()
      meshRef.current.position.set(newX, newY, newZ)
    }
  })

  if (!isVisible) {
    return null
  }

  return (
    <group>
      <mesh
        ref={meshRef}
        position={boxPosition}
        onClick={(e) => {
          e.stopPropagation()
          onClick(box.id)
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
        <meshStandardMaterial 
          color={getVibrantColor(color)}
          emissive={hovered || isSelected ? getVibrantColor(color).multiplyScalar(0.5) : undefined}
          emissiveIntensity={hovered || isSelected ? 0.3 : 0}
          map={getCardboardTexture()}
          normalMap={getNormalMap()}
          normalScale={[0.5, 0.5]}
          roughness={0.8}
          metalness={0.1}
        />

        {(isSelected || hovered) && <Edges scale={1.01} threshold={15} color={isSelected ? "white" : "#333"} />}
        {box.fragility === 'fragile' && (
          <>
            {/* Main golden border */}
            <Edges scale={1.015} threshold={10} color="#FFD700" />
            {/* Outer glow effect */}
            <Edges scale={1.025} threshold={8} color="#FFA500" />
            {/* Inner highlight */}
            <Edges scale={1.008} threshold={12} color="#FFFF99" />
          </>
        )}

        {/* Simplified text labels - only front face */}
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

        {showDetails && (isSelected || hovered) && (
          <Html position={[0, height / 2 + 0.2, 0]} center distanceFactor={10}>
            <div className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm p-3 rounded-lg text-sm shadow-lg border border-primary/20 w-max max-w-xs">
              <div className="font-bold text-primary mb-2">
                {box.type === 'pallet' ? 'Pallet' : 'Box'} #{boxNumber}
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
              </div>
            </div>
          </Html>
        )}
      </mesh>
    </group>
  )
}

// Simplified and optimized truck container
const TruckContainer = ({ dimensions, wireframe = false }) => {
  const { length, width, height } = dimensions
  const materials = getSharedMaterials()

  const truckHeight = 0.2
  const wheelRadius = 0.35
  const wheelWidth = 0.25
  const cabWidth = width * 0.85
  const wallThickness = 0.02
  const floorHeight = 0.01
  const groundLevel = -wheelRadius
  const truckElevation = 0.2
  const containerElevation = 0.25

  // Memoize geometries for better performance
  const geometries = useMemo(
    () => ({
      floor: new THREE.BoxGeometry(length, floorHeight, width),
      wall: new THREE.BoxGeometry(length, height, wallThickness),
      sideWall: new THREE.BoxGeometry(wallThickness, height, width),
      roof: new THREE.BoxGeometry(length, wallThickness, width),
      chassis: new THREE.BoxGeometry(length + 0.6, truckHeight, width + 0.3),
      cabin: new THREE.BoxGeometry(2, 2, cabWidth),
      window: new THREE.BoxGeometry(1.8, 1.2, cabWidth * 0.9),
      windshield: new THREE.BoxGeometry(0.3, 1.4, cabWidth * 0.95),
      grille: new THREE.BoxGeometry(0.1, 1.2, cabWidth * 0.85),
      bumper: new THREE.BoxGeometry(0.5, 0.4, cabWidth + 0.5),
      wheel: new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 16),
      rim: new THREE.CylinderGeometry(wheelRadius * 0.6, wheelRadius * 0.6, wheelWidth + 0.02, 12),
      headlight: new THREE.CylinderGeometry(0.15, 0.15, 0.1, 8),
      ground: new THREE.PlaneGeometry(100, 100),
      groundMaterial: new THREE.MeshStandardMaterial({ 
        color: '#F9F7F2',
        metalness: 0.1,
        roughness: 0.8
      }),
    }),
    [length, width, height, cabWidth, wheelRadius, wheelWidth, truckHeight],
  )

  return (
    <group>
      {/* Ground Plane */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[length / 2, groundLevel, width / 2]}
        receiveShadow
        geometry={geometries.ground}
        material={new THREE.MeshStandardMaterial({ 
          color: "#F9F7F2",
          metalness: 0.1,
          roughness: 0.8 
        })}
      />

      {/* Container Floor */}
      <mesh
        position={[
          length / 2,
          groundLevel + wheelRadius + truckHeight + containerElevation + floorHeight / 2,
          width / 2,
        ]}
        castShadow
        receiveShadow
        geometry={geometries.floor}
        material={materials.truckMetalMaterial}
      />

      {/* Container Walls */}
      <group position={[0, groundLevel + wheelRadius + truckHeight + containerElevation + floorHeight, 0]}>
        {/* Left Wall */}
        <mesh
          position={[length / 2, height / 2, -wallThickness / 2]}
          castShadow
          geometry={geometries.wall}
          material={
            new THREE.MeshPhongMaterial({
              color: "#dc2626",
              transparent: true,
              opacity: 0.3,
              wireframe: wireframe,
            })
          }
        />

        {/* Right Wall */}
        <mesh
          position={[length / 2, height / 2, width + wallThickness / 2]}
          castShadow
          geometry={geometries.wall}
          material={
            new THREE.MeshPhongMaterial({
              color: "#dc2626",
              transparent: true,
              opacity: 0.3,
              wireframe: wireframe,
            })
          }
        />

        {/* Front Wall */}
        <mesh
          position={[length + wallThickness / 2, height / 2, width / 2]}
          castShadow
          geometry={geometries.sideWall}
          material={
            new THREE.MeshPhongMaterial({
              color: "#dc2626",
              transparent: true,
              opacity: 0.3,
              wireframe: wireframe,
            })
          }
        />

        {/* Back Wall */}
        <mesh
          position={[-wallThickness / 2, height / 2, width / 2]}
          castShadow
          geometry={geometries.sideWall}
          material={
            new THREE.MeshPhongMaterial({
              color: "#dc2626",
              transparent: true,
              opacity: 0.3,
              wireframe: wireframe,
            })
          }
        />

        {/* Roof */}
        <mesh
          position={[length / 2, height + wallThickness / 2, width / 2]}
          castShadow
          geometry={geometries.roof}
          material={
            new THREE.MeshPhongMaterial({
              color: "#dc2626",
              transparent: true,
              opacity: 0.3,
              wireframe: wireframe,
            })
          }
        />
      </group>

      {/* Simplified Truck Chassis */}
      <mesh
        position={[length / 2, groundLevel + wheelRadius + truckHeight / 2 + truckElevation, width / 2]}
        castShadow
        geometry={geometries.chassis}
        material={materials.truckMetalMaterial}
      />

      {/* Simplified Truck Cabin */}
      <group position={[-1.5, groundLevel + wheelRadius + truckHeight + truckElevation, width / 2]}>
        {/* Main cabin */}
        <mesh position={[0, 1, 0]} castShadow geometry={geometries.cabin} material={materials.truckBodyMaterial} />

        {/* Windows */}
        <mesh position={[0, 1.2, 0]} geometry={geometries.window} material={materials.glassMaterial} />

        {/* Windshield */}
        <mesh
          position={[-0.95, 1.2, 0]}
          rotation={[0, 0, -Math.PI * 0.08]}
          geometry={geometries.windshield}
          material={materials.glassMaterial}
        />

        {/* Simplified Grille */}
        <mesh position={[-1.05, 0.6, 0]} geometry={geometries.grille} material={materials.truckMetalMaterial} />

        {/* Bumper */}
        <mesh position={[-1.15, 0, 0]} castShadow geometry={geometries.bumper} material={materials.truckBodyMaterial} />

        {/* Headlights */}
        <mesh
          position={[-1.08, 0.8, width * 0.15]}
          geometry={geometries.headlight}
          material={
            new THREE.MeshPhongMaterial({
              color: "#ffffff",
              emissive: "#ffffff",
              emissiveIntensity: 0.5,
            })
          }
        />
        <mesh
          position={[-1.08, 0.8, -width * 0.15]}
          geometry={geometries.headlight}
          material={
            new THREE.MeshPhongMaterial({
              color: "#ffffff",
              emissive: "#ffffff",
              emissiveIntensity: 0.5,
            })
          }
        />
      </group>

      {/* Simplified Wheels */}
      {[
        { pos: [-0.5, groundLevel + truckElevation, width * 0.2] },
        { pos: [-0.5, groundLevel + truckElevation, width * 0.8] },
        { pos: [length - 1.0, groundLevel + truckElevation, width * 0.2] },
        { pos: [length - 1.0, groundLevel + truckElevation, width * 0.8] },
      ].map((wheel, i) => (
        <group key={i} position={wheel.pos}>
          {/* Tire */}
          <mesh
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            geometry={geometries.wheel}
            material={materials.wheelMaterial}
          />
          {/* Rim */}
          <mesh 
            rotation={[Math.PI / 2, 0, 0]} 
            geometry={geometries.rim} 
            material={materials.rimMaterial} 
          />
        </group>
      ))}
    </group>
  )
}

const getBoxColor = (box) => {
  // Special coloring for planned pallets (distinct from regular pallets)
  if (box.type === 'planned-pallet') {
    // Use purple/violet shades for planned pallets to distinguish them
    switch (box.palletType || box.pallet_type) {
      case 'euro': return "#8b5cf6"; // Purple for Euro planned pallets
      case 'iso': return "#a855f7"; // Violet for ISO planned pallets
      case 'gma': return "#9333ea"; // Purple for GMA planned pallets
      case 'half': return "#c084fc"; // Light purple for half planned pallets
      case 'quarter': return "#ddd6fe"; // Very light purple for quarter planned pallets
      case 'industrial': return "#7c3aed"; // Dark purple for industrial planned pallets
      default: return "#8b5cf6"; // Default to purple
    }
  }

  // Special coloring for regular pallets
  if (box.type === 'pallet' || box.isPallet) {
    // Use brown shades for regular pallets
    switch (box.pallet_type) {
      case 'euro': return "#8B4513"; // Saddle brown for Euro pallets
      case 'iso': return "#A0522D"; // Sienna for ISO pallets
      case 'gma': return "#CD853F"; // Peru for GMA pallets
      case 'half': return "#DEB887"; // Burlywood for half pallets
      case 'quarter': return "#F4A460"; // Sandy brown for quarter pallets
      case 'industrial': return "#D2691E"; // Chocolate for industrial pallets
      default: return "#8B4513"; // Default brown for unknown pallet types
    }
  }

  // First check for priority-based coloring (if priority is available)
  if (box.priority !== undefined) {
    switch (box.priority) {
      case 1: return "#10b981"; // Emerald (near door) - Priority 1
      case 2: return "#3b82f6"; // Blue - Priority 2
      case 3: return "#8b5cf6"; // Purple - Priority 3
      case 4: return "#f97316"; // Orange - Priority 4
      case 5: return "#ef4444"; // Red (back of container) - Priority 5
      default: return "#ef4444"; // Red for any higher priority
    }
  }

  // Fallback to original color scheme based on fragility/weight
  if (box.fragility === "fragile") return "#d69e2e" // Amber
  if (box.weight > 50) return "#e53e3e" // Red
  if (box.weight > 20) return "#38a169" // Green
  return "#3182ce" // Blue
}

const isBoxFitInContainer = (box, container) => {
  return box.length <= container.length && box.width <= container.width && box.height <= container.height
}

// Optimized lighting setup
const OptimizedLighting = () => (
  <>
    <ambientLight intensity={0.6} />
    <directionalLight
      position={[10, 15, 10]}
      intensity={1}
      castShadow
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
      shadow-camera-far={50}
      shadow-camera-left={-20}
      shadow-camera-right={20}
      shadow-camera-top={20}
      shadow-camera-bottom={-20}
    />
    <directionalLight position={[-10, 10, -10]} intensity={0.4} />
  </>
)

const SceneExposer = ({ onSceneReady }) => {
  const { scene } = useThree()

  useEffect(() => {
    if (scene && onSceneReady) {
      onSceneReady(scene)
    }
  }, [scene, onSceneReady])

  return null
}

export const BoxVisualization = ({
  boxes,
  container,
  placedBoxes,
  onSceneReady,
  visualizationError = null,
  // New props for controlling visualization features
  showJerkSimulator = false,
  showCargoAnimation = false
}) => {
  const controlsRef = useRef()
  const containerRef = useRef(null)
  const animationRef = useRef(null)

  const [selectedBoxId, setSelectedBoxId] = useState(null)
  const [showOriginalPositions, setShowOriginalPositions] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const [showDetails, setShowDetails] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [filteredBoxes, setFilteredBoxes] = useState([])
  const [oversizedBoxes, setOversizedBoxes] = useState([])

  // Physics simulation state
  const [isPhysicsMode, setIsPhysicsMode] = useState(false)
  const [unstableBoxIds, setUnstableBoxIds] = useState(new Set())
  const [showDebugBounds, setShowDebugBounds] = useState(false)

  // Enhanced physics simulation hook
  const physicsSimulation = useEnhancedPhysicsSimulation(container, placedBoxes, isPhysicsMode)

  // Check if we have prioritized boxes
  const hasPrioritizedBoxes = useMemo(() => {
    return boxes && Array.isArray(boxes) ? boxes.some(box => box.priority !== undefined && box.priority > 1) : false;
  }, [boxes]);

  const [animationMode, setAnimationMode] = useState("static")
  const [isAnimating, setIsAnimating] = useState(false)
  const [animationProgress, setAnimationProgress] = useState(0)
  const [currentBoxIndex, setCurrentBoxIndex] = useState(0)
  const [animationSpeed, setAnimationSpeed] = useState(1)
  const [loadedBoxes, setLoadedBoxes] = useState(new Set())

  // Update refs when state changes
  useEffect(() => {
    currentBoxIndexRef.current = currentBoxIndex
  }, [currentBoxIndex])

  useEffect(() => {
    animationModeRef.current = animationMode
  }, [animationMode])

  useEffect(() => {
    if (boxes && container) {
      const fitting = boxes.filter((box) => isBoxFitInContainer(box, container))
      const oversized = boxes.filter((box) => !isBoxFitInContainer(box, container))

      setFilteredBoxes(fitting)
      setOversizedBoxes(oversized)

      if (oversized.length > 0) {
        console.warn(`Filtered out ${oversized.length} boxes that are larger than the container`)
      }
    }
  }, [boxes, container])

  // Store placedBoxes length in a ref to avoid dependency issues
  const placedBoxesLengthRef = useRef(0)
  // Store current animation state in refs to avoid stale closures
  const currentBoxIndexRef = useRef(0)
  const animationModeRef = useRef("static")

  useEffect(() => {
    if (placedBoxes && placedBoxes.length > 0) {
      const newLength = placedBoxes.length
      const oldLength = placedBoxesLengthRef.current

      placedBoxesLengthRef.current = newLength

      // Reset animation if the number of boxes changed significantly
      if (oldLength > 0 && newLength !== oldLength && isAnimating) {
        setIsAnimating(false)
        setAnimationMode("static")
        setAnimationProgress(0)
        setCurrentBoxIndex(0)
        setLoadedBoxes(new Set())
        if (animationRef.current) {
          clearInterval(animationRef.current)
        }
      }
    }
  }, [placedBoxes, isAnimating])

  useEffect(() => {
    // Clear any existing interval first
    if (animationRef.current) {
      clearInterval(animationRef.current)
      animationRef.current = null
    }

    if (isAnimating && placedBoxesLengthRef.current > 0) {
      const duration = 1000 / animationSpeed
      let lastTime = Date.now()

      const animate = () => {
        const currentTime = Date.now()
        const deltaTime = currentTime - lastTime
        lastTime = currentTime

        setAnimationProgress((prev) => {
          const newProgress = prev + deltaTime / duration

          if (newProgress >= 1) {
            // Animation for this box is complete
            const currentMode = animationModeRef.current
            const currentIndex = currentBoxIndexRef.current

            if (currentMode === "loading") {
              setLoadedBoxes((prevLoaded) => {
                const newSet = new Set(prevLoaded)
                newSet.add(currentIndex)
                return newSet
              })

              if (currentIndex < placedBoxesLengthRef.current - 1) {
                console.log("Loading box", currentIndex + 1, "of", placedBoxesLengthRef.current)
                setCurrentBoxIndex(currentIndex + 1)
                return 0 // Reset progress for next box
              } else {
                // All boxes loaded
                console.log("All boxes loaded!")
                setIsAnimating(false)
                setAnimationMode("static")
                return 1
              }
            } else if (currentMode === "unloading") {
              setLoadedBoxes((prevLoaded) => {
                const newSet = new Set(prevLoaded)
                newSet.delete(placedBoxesLengthRef.current - 1 - currentIndex)
                return newSet
              })

              if (currentIndex < placedBoxesLengthRef.current - 1) {
                console.log("Unloading box", currentIndex + 1, "of", placedBoxesLengthRef.current)
                setCurrentBoxIndex(currentIndex + 1)
                return 0 // Reset progress for next box
              } else {
                // All boxes unloaded
                console.log("All boxes unloaded!")
                setIsAnimating(false)
                setAnimationMode("static")
                setLoadedBoxes(new Set())
                return 1
              }
            }
          }

          return Math.min(newProgress, 1) // Clamp to 1
        })
      }

      // Use requestAnimationFrame for smoother animation
      const intervalId = setInterval(animate, 16) // ~60fps
      animationRef.current = intervalId

      return () => {
        if (intervalId) {
          clearInterval(intervalId)
        }
      }
    }
  }, [isAnimating, animationMode, animationSpeed]) // Removed currentBoxIndex from dependencies

  // Cleanup effect to ensure animation is stopped on unmount
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        clearInterval(animationRef.current)
        animationRef.current = null
      }
    }
  }, [])

  const startLoadAnimation = () => {
    if (!placedBoxes || placedBoxes.length === 0 || placedBoxesLengthRef.current === 0) return

    console.log("Starting load animation with", placedBoxesLengthRef.current, "boxes")
    setAnimationMode("loading")
    setIsAnimating(true)
    setAnimationProgress(0)
    setCurrentBoxIndex(0)
    setLoadedBoxes(new Set())
  }

  const startUnloadAnimation = () => {
    if (!placedBoxes || placedBoxes.length === 0 || placedBoxesLengthRef.current === 0) return

    console.log("Starting unload animation with", placedBoxesLengthRef.current, "boxes")
    setAnimationMode("unloading")
    setIsAnimating(true)
    setAnimationProgress(0)
    setCurrentBoxIndex(0)
    setLoadedBoxes(new Set(Array.from({ length: placedBoxesLengthRef.current }, (_, i) => i)))
  }

  const stopAnimation = () => {
    setIsAnimating(false)
    setAnimationMode("static")
    if (animationRef.current) {
      clearInterval(animationRef.current)
      animationRef.current = null
    }
  }

  const resetAnimation = () => {
    if (animationRef.current) {
      clearInterval(animationRef.current)
      animationRef.current = null
    }
    setIsAnimating(false)
    setAnimationMode("static")
    setAnimationProgress(0)
    setCurrentBoxIndex(0)
    setLoadedBoxes(new Set())
  }

  const resetCamera = () => {
    controlsRef.current?.reset()
  }

  const togglePositions = () => {
    setShowOriginalPositions(!showOriginalPositions)
    resetAnimation()
  }

  const toggleGrid = () => {
    setShowGrid(!showGrid)
  }

  const zoomToFit = () => {
    if (!controlsRef.current) return

    const padding = 1.2
    const distance = Math.max(container.length * padding, container.height * padding, container.width * padding)

    controlsRef.current.object.position.set(container.length * 0.8, container.height * 1.2, container.width * 1.2)

    controlsRef.current.target.set(container.length / 2, container.height / 2, container.width / 2)

    controlsRef.current.update()
  }

  const handleBoxClick = (id) => {
    setSelectedBoxId(id === selectedBoxId ? null : id)
  }

  // Physics control handlers
  const handleTogglePhysics = () => {
    setIsPhysicsMode(!isPhysicsMode)
    if (isPhysicsMode) {
      // Reset animation when disabling physics
      resetAnimation()
    }
  }



  const handleToggleDebugBounds = () => {
    setShowDebugBounds(!showDebugBounds)
  }

  // Update unstable boxes based on stability metrics
  useEffect(() => {
    if (physicsSimulation.stabilityMetrics && physicsSimulation.isSettled) {
      const newUnstableIds = new Set()

      // Mark boxes that moved significantly or fell as unstable
      if (placedBoxes && physicsSimulation.dynamicBodies.length > 0) {
        placedBoxes.forEach((box, index) => {
          if (index < physicsSimulation.dynamicBodies.length) {
            const body = physicsSimulation.dynamicBodies[index]
            const originalPos = physicsSimulation.originalPositions?.[index]

            if (originalPos && body) {
              const distance = Math.sqrt(
                Math.pow(body.position.x - originalPos.x, 2) +
                Math.pow(body.position.y - originalPos.y, 2) +
                Math.pow(body.position.z - originalPos.z, 2)
              )

              const heightDrop = originalPos.y - body.position.y

              if (distance > 0.5 || heightDrop > 1.0) {
                newUnstableIds.add(box.id)
              }
            }
          }
        })
      }

      setUnstableBoxIds(newUnstableIds)
    }
  }, [physicsSimulation.stabilityMetrics, physicsSimulation.isSettled, placedBoxes, physicsSimulation.dynamicBodies])

  const renderOriginalBoxes = () => {
    return filteredBoxes.map((box, index) => (
      <AnimatedBox
        key={`original-${box.id}`}
        position={[(index % 3) * (box.length + 0.1), 0, Math.floor(index / 3) * (box.width + 0.1)]}
        targetPosition={[(index % 3) * (box.length + 0.1), 0, Math.floor(index / 3) * (box.width + 0.1)]}
        dimensions={{
          length: box.length,
          width: box.width,
          height: box.height,
        }}
        color={getBoxColor(box)}
        box={box}
        isSelected={selectedBoxId === box.id}
        onClick={handleBoxClick}
        showDetails={showDetails}
        animationType="static"
        animationProgress={0}
        isVisible={true}
      />
    ))
  }

  const renderPlacedBoxes = () => {
    if (!placedBoxes || !Array.isArray(placedBoxes) || placedBoxes.length === 0) {
      return null
    }

    const containerFloorOffset = 0.455

    const sortedBoxesWithIndices = placedBoxes
      .map((box, originalIndex) => ({ box, originalIndex }))
      .filter((item) => item.box && item.box.position && typeof item.box.position.x === "number")
      .sort((a, b) => a.box.position.x - b.box.position.x)

    // If physics mode is enabled, use PhysicsBox components
    if (isPhysicsMode) {
      return sortedBoxesWithIndices.map(({ box, originalIndex }, loadOrderIndex) => {
        if (!box || !box.position || typeof box.position.x !== "number") {
          console.warn("Invalid box data:", box)
          return null
        }

        if (!isBoxFitInContainer(box, container)) {
          return null
        }

        const physicsBody = physicsSimulation.getBodyByBoxId(box.id)
        const staticPosition = [box.position.x, containerFloorOffset + box.position.y, box.position.z]
        if (!physicsBody || !physicsSimulation.bodiesReady) {
          return (
            <PhysicsBox
              key={`physics-${box.id}`}
              box={box}
              staticPosition={staticPosition}
              physicsBody={null}
              isPhysicsMode={false} // Temporarily use static mode
              isSelected={selectedBoxId === box.id}
              onClick={handleBoxClick}
              showDetails={showDetails}
              color={getBoxColor(box)}
              isUnstable={unstableBoxIds.has(box.id)}
            />
          )
        }
        return (
          <PhysicsBox
            key={`physics-${box.id}`}
            box={box}
            staticPosition={staticPosition}
            physicsBody={physicsBody}
            isPhysicsMode={true}
            isSelected={selectedBoxId === box.id}
            onClick={handleBoxClick}
            showDetails={showDetails}
            color={getBoxColor(box)}
            isUnstable={unstableBoxIds.has(box.id)}
          />
        )
      }).filter(Boolean)
    }

    // Standard animation mode (non-physics)
    return sortedBoxesWithIndices
      .map(({ box, originalIndex }, loadOrderIndex) => {
        if (!box || !box.position || typeof box.position.x !== "number") {
          console.warn("Invalid box data:", box)
          return null
        }

        if (!isBoxFitInContainer(box, container)) {
          return null
        }

        let isVisible = true
        let animationType = "static"
        let currentAnimationProgress = 0

        if (animationMode === "loading") {
          // Safeguard: ensure currentBoxIndex is within bounds
          const safeCurrentBoxIndex = Math.min(currentBoxIndex, sortedBoxesWithIndices.length - 1)

          if (loadOrderIndex < safeCurrentBoxIndex) {
            isVisible = loadedBoxes.has(loadOrderIndex)
            animationType = "static"
          } else if (loadOrderIndex === safeCurrentBoxIndex) {
            isVisible = true
            animationType = "load"
            currentAnimationProgress = animationProgress
          } else {
            isVisible = false
          }
        } else if (animationMode === "unloading") {
          const unloadIndex = sortedBoxesWithIndices.length - 1 - loadOrderIndex
          // Safeguard: ensure currentBoxIndex is within bounds
          const safeCurrentBoxIndex = Math.min(currentBoxIndex, sortedBoxesWithIndices.length - 1)

          if (unloadIndex < safeCurrentBoxIndex) {
            isVisible = false
          } else if (unloadIndex === safeCurrentBoxIndex) {
            isVisible = true
            animationType = "unload"
            currentAnimationProgress = animationProgress
          } else {
            isVisible = loadedBoxes.has(loadOrderIndex)
            animationType = "static"
          }
        } else {
          isVisible = true
          animationType = "static"
        }

        return (
          <AnimatedBox
            key={`placed-${box.id}`}
            position={[
              (originalIndex % 3) * (box.length + 0.1),
              container.height + 1,
              Math.floor(originalIndex / 3) * (box.width + 0.1),
            ]}
            targetPosition={[box.position.x, containerFloorOffset + box.position.y, box.position.z]}
            dimensions={{
              length: box.length,
              width: box.width,
              height: box.height,
            }}
            color={getBoxColor(box)}
            box={box}
            isSelected={selectedBoxId === box.id}
            onClick={handleBoxClick}
            showDetails={showDetails}
            animationType={animationType}
            animationProgress={currentAnimationProgress}
            isVisible={isVisible}
          />
        )
      })
      .filter(Boolean)
  }

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const elem = containerRef.current
      if (elem.requestFullscreen) {
        elem.requestFullscreen()
      } else if (elem.webkitRequestFullscreen) {
        elem.webkitRequestFullscreen()
      }
      setIsFullscreen(true)
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen()
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen()
      }
      setIsFullscreen(false)
    }
  }

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement || !!document.webkitFullscreenElement)
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange)
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange)

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange)
    }
  }, [])

  useEffect(() => {
    if (!container) return

    const timer = setTimeout(() => {
      if (controlsRef.current) {
        try {
          zoomToFit()
        } catch (error) {
          console.error("Error adjusting camera:", error)
        }
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [container, placedBoxes])

  return (
    <div
      className={`relative ${isFullscreen ? "fullscreen-container" : ""}`}
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
      ref={containerRef}
    >
      {visualizationError ? (
        <div className="absolute inset-0 flex items-center justify-center z-20">
          <div className="bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-md shadow-lg max-w-md">
            <div className="flex items-center mb-3">
              <AlertCircle className="h-6 w-6 mr-2 text-red-500" />
              <h3 className="text-lg font-semibold">Visualization failed</h3>
            </div>
            <p className="mb-3">{visualizationError}</p>
            <p className="text-sm text-red-600">Please try another container or adjust your box dimensions.</p>
          </div>
        </div>
      ) : null}

      {oversizedBoxes.length > 0 && (
        <div className="absolute top-16 left-1/2 transform -translate-x-1/2 z-20">
          <div className="bg-amber-100 border border-amber-400 text-amber-700 px-4 py-2 rounded-md shadow-md">
            <div className="flex items-center">
              <AlertCircle className="h-4 w-4 mr-2 text-amber-500" />
              <span className="text-sm">
                {oversizedBoxes.length} box{oversizedBoxes.length > 1 ? "es" : ""} too large for container and not shown
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Physics Controls - Only show when Jerk Simulator is enabled */}
      {showJerkSimulator && placedBoxes && placedBoxes.length > 0 && (
        <div className="absolute top-4 left-4 z-20">
          <EnhancedPhysicsControls
            isPhysicsEnabled={isPhysicsMode}
            onTogglePhysics={handleTogglePhysics}
            isSimulating={physicsSimulation.isSimulating}
            isSettled={physicsSimulation.isSettled}
            stabilityMetrics={physicsSimulation.stabilityMetrics}
            simulationTime={physicsSimulation.simulationTime}
            currentMovementPattern={physicsSimulation.currentMovementPattern}
            currentPhase={physicsSimulation.currentPhase}
            cargoType={physicsSimulation.cargoType}
            availablePatterns={physicsSimulation.availablePatterns}
            onStartSimulation={physicsSimulation.startSimulation}
            onStopSimulation={physicsSimulation.stopSimulation}
            onResetSimulation={physicsSimulation.resetSimulation}
            onSimulateTruckMovement={physicsSimulation.simulateTruckMovement}
            onSetCargoType={physicsSimulation.setCargoTypeAndReinitialize}
            disabled={isAnimating || showOriginalPositions}
            showDebugBounds={showDebugBounds}
            onToggleDebugBounds={handleToggleDebugBounds}
          />
        </div>
      )}

      {/* Cargo Animation Controls - Only show when Cargo Animation is enabled */}
      {showCargoAnimation && !showOriginalPositions && !isPhysicsMode && placedBoxes && placedBoxes.length > 0 && (
        <div className="absolute top-2 left-1/2 transform -translate-x-1/2 z-20">
          <div className="bg-background/95 dark:bg-mahindra-darkGray/95 backdrop-blur-sm p-3 rounded-lg border border-border dark:border-mahindra-red/30 shadow-lg">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-medium dark:text-white">Cargo Animation</span>
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground dark:text-white/70">Speed:</span>
                <input
                  type="range"
                  min="0.5"
                  max="10"
                  step="0.5"
                  value={animationSpeed}
                  onChange={(e) => setAnimationSpeed(Number.parseFloat(e.target.value))}
                  className="w-16 h-2 accent-mahindra-red"
                  disabled={isAnimating}
                />
                <span className="text-xs text-muted-foreground dark:text-white/70">{animationSpeed}x</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={startLoadAnimation}
                disabled={isAnimating}
                className="flex items-center gap-1.5 dark:bg-mahindra-red dark:text-white dark:hover:bg-mahindra-darkRed dark:border-transparent"
              >
                <Truck className="h-4 w-4" />
                Load
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={startUnloadAnimation}
                disabled={isAnimating}
                className="flex items-center gap-1.5 dark:bg-mahindra-red dark:text-white dark:hover:bg-mahindra-darkRed dark:border-transparent"
              >
                <Package className="h-4 w-4" />
                Unload
              </Button>
              {isAnimating ? (
                <Button size="sm" variant="outline" onClick={stopAnimation} className="flex items-center gap-1.5">
                  <Pause className="h-4 w-4" />
                  Stop
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                onClick={resetAnimation}
                disabled={isAnimating}
                className="flex items-center gap-1.5"
              >
                <SkipBack className="h-4 w-4" />
                Reset
              </Button>
            </div>
            {isAnimating && (
              <div className="mt-2">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>{animationMode === "loading" ? "Loading" : "Unloading"}</span>
                  <span>
                    Box {currentBoxIndex + 1} of {placedBoxes.length}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-75"
                    style={{ width: `${((currentBoxIndex + animationProgress) / placedBoxes.length) * 100}%` }}
                  ></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div
        className="canvas-container flex-grow"
        style={{ position: "relative", width: "100%", height: isFullscreen ? "100vh" : "100%" }}
      >
        <Canvas
          camera={{
            position: [container.length * 1.2, container.height * 1.2, container.width * 1.2],
            fov: 50,
          }}
          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
          shadows
          gl={{ antialias: true, alpha: false }}
          dpr={[1, 2]}
        >
          <color attach="background" args={["#f1f5f9"]} />
          <OptimizedLighting />
          <Environment preset="city" />

          <TruckContainer dimensions={container} wireframe={true} />
          {showOriginalPositions ? renderOriginalBoxes() : renderPlacedBoxes()}
          {showGrid && (
            <gridHelper args={[Math.max(container.length, container.width) * 2, 20]} position={[0, 0.455, 0]} />
          )}
          <OrbitControls ref={controlsRef} enableDamping={true} dampingFactor={0.05} maxDistance={50} minDistance={1} />
          <SceneExposer onSceneReady={onSceneReady} />

          {/* Physics stepper - must be inside Canvas to use useFrame */}
          <PhysicsStepper
            stepPhysics={physicsSimulation.stepPhysics}
            isEnabled={isPhysicsMode && !showOriginalPositions}
          />

          {/* Physics debug boundaries */}
          <PhysicsDebugger
            container={container}
            isVisible={isPhysicsMode && showDebugBounds}
          />

          <Text
            position={[container.length / 2, container.height + 0.3, container.width / 2]}
            color="black"
            anchorX="center"
            anchorY="middle"
            fontSize={0.2}
          >
            Container: {
              container &&
              typeof container.length === 'number' &&
              typeof container.width === 'number' &&
              typeof container.height === 'number'
                ? `${container.length.toFixed(2)}m × ${container.width.toFixed(2)}m × ${container.height.toFixed(2)}m`
                : 'N/A'
            }
          </Text>
        </Canvas>
      </div>

      {isFullscreen && (
        <style jsx global>{`
          .fullscreen-container {
            width: 100vw !important;
            height: 100vh !important;
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            z-index: 9999 !important;
            background: #f1f5f9 !important;
          }
        `}</style>
      )}

      {/* Legend */}
      <div className="absolute top-16 right-4 bg-background/90 dark:bg-mahindra-darkGray/95 backdrop-blur-sm p-2 rounded-lg border border-border dark:border-mahindra-red/30 shadow-sm z-10">
        <div className="text-xs font-medium mb-1 dark:text-white flex items-center gap-2">
          Box Legend
          {isPhysicsMode && (
            <span className="text-xs bg-blue-100 text-blue-800 px-1 py-0.5 rounded">
              Jerk Mode
            </span>
          )}
        </div>
        
        {hasPrioritizedBoxes ? (
          <>
            <div className="text-xs text-muted-foreground dark:text-white/70 mb-1">Priority-Based Colors</div>
            <div className="flex items-center gap-2 text-xs dark:text-white/90">
              <div className="w-3 h-3 rounded-full bg-[#10b981] dark:bg-[#34d399]"></div>
              <span>Priority 1 (Near Door)</span>
            </div>
            <div className="flex items-center gap-2 text-xs dark:text-white/90">
              <div className="w-3 h-3 rounded-full bg-[#3b82f6] dark:bg-[#4f46e5]"></div>
              <span>Priority 2</span>
            </div>
            <div className="flex items-center gap-2 text-xs dark:text-white/90">
              <div className="w-3 h-3 rounded-full bg-[#8b5cf6]"></div>
              <span>Priority 3</span>
            </div>
            <div className="flex items-center gap-2 text-xs dark:text-white/90">
              <div className="w-3 h-3 rounded-full bg-[#f97316]"></div>
              <span>Priority 4</span>
            </div>
            <div className="flex items-center gap-2 text-xs dark:text-white/90">
              <div className="w-3 h-3 rounded-full bg-[#ef4444]"></div>
              <span>Priority 5+ (Back)</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs dark:text-white/90">
              <div className="w-3 h-3 rounded-full bg-[#3182ce]"></div>
              <span>Light</span>
            </div>
            <div className="flex items-center gap-2 text-xs dark:text-white/90">
              <div className="w-3 h-3 rounded-full bg-[#38a169]"></div>
              <span>Medium</span>
            </div>
            <div className="flex items-center gap-2 text-xs dark:text-white/90">
              <div className="w-3 h-3 rounded-full bg-[#e53e3e]"></div>
              <span>Heavy</span>
            </div>
            <div className="flex items-center gap-2 text-xs dark:text-white/90">
              <div className="w-3 h-3 rounded-full bg-[#d69e2e]"></div>
              <span>Fragile</span>
            </div>
          </>
        )}
      </div>

      {/* Fullscreen Button */}
      <div className="absolute top-4 right-4">
        <Button
          size="sm"
          variant="default"
          onClick={toggleFullscreen}
          className="shadow-lg flex items-center gap-1.5"
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Mode"}
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="h-4 w-4" />
              <span>Exit Fullscreen</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-4 w-4" />
              <span>Fullscreen</span>
            </>
          )}
        </Button>
      </div>

      {/* Control Buttons */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-2">
        <Button size="icon" variant="secondary" onClick={resetCamera} title="Reset Camera" className="shadow-md">
          <RefreshCw className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant={showGrid ? "default" : "secondary"}
          onClick={toggleGrid}
          title={showGrid ? "Hide Grid" : "Show Grid"}
          className="shadow-md"
        >
          <Grid3X3Icon className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant={showOriginalPositions ? "default" : "secondary"}
          onClick={togglePositions}
          title={showOriginalPositions ? "Show Optimized Positions" : "Show Original Positions"}
          className="shadow-md"
        >
          <RotateCw className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant={showDetails ? "default" : "secondary"}
          onClick={() => setShowDetails((prev) => !prev)}
          title={showDetails ? "Hide Box Details" : "Show Box Details"}
          className="shadow-md"
        >
          <ViewIcon className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

export default BoxVisualization
