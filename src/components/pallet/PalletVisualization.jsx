import React, { useRef, useEffect, useState, Suspense } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Move3D,
  Eye,
  Package,
  Maximize2,
  Grid3X3,
  Lightbulb
} from "lucide-react";

// Import React Three Fiber components
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text, Box, Plane, Environment, ContactShadows } from '@react-three/drei';

// Error Boundary for 3D Canvas
class Canvas3DErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.warn('3D Canvas Error:', error, errorInfo);
    if (this.props.onError) {
      this.props.onError(error);
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="w-full h-full flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <Package className="h-8 w-8 mx-auto mb-2 text-gray-400" />
            <p className="text-sm text-muted-foreground">3D rendering failed</p>
            <p className="text-xs text-muted-foreground">Using 2D fallback</p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Fallback 2D visualization component
const Fallback2DVisualization = ({ palletSpec, optimizationResult, boxes, title, height }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !palletSpec) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();

    // Set canvas size
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Clear canvas
    ctx.clearRect(0, 0, rect.width, rect.height);

    // Calculate scale to fit pallet in canvas
    const padding = 40;
    const scaleX = (rect.width - padding * 2) / palletSpec.length;
    const scaleY = (rect.height - padding * 2) / palletSpec.width;
    const scale = Math.min(scaleX, scaleY);

    // Center the pallet
    const offsetX = (rect.width - palletSpec.length * scale) / 2;
    const offsetY = (rect.height - palletSpec.width * scale) / 2;

    // Draw pallet base
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(offsetX, offsetY, palletSpec.length * scale, palletSpec.width * scale);

    // Draw pallet slats
    ctx.fillStyle = '#654321';
    for (let i = 0; i < 5; i++) {
      const y = offsetY + (i * palletSpec.width * scale / 4);
      ctx.fillRect(offsetX, y, palletSpec.length * scale, 4);
    }

    // Draw boxes
    const boxesToRender = optimizationResult?.solution || boxes;
    boxesToRender.forEach((box, index) => {
      const boxLength = box.length || box.dimensions?.length || 0.2;
      const boxWidth = box.width || box.dimensions?.width || 0.2;

      let x, y;
      if (optimizationResult && box.x !== undefined) {
        x = offsetX + box.x * scale;
        y = offsetY + box.y * scale;
      } else {
        // Simple grid layout
        const cols = Math.ceil(Math.sqrt(boxesToRender.length));
        const row = Math.floor(index / cols);
        const col = index % cols;
        x = offsetX + (col * palletSpec.length * scale / cols);
        y = offsetY + (row * palletSpec.width * scale / cols);
      }

      // Box color
      let color = '#74c0fc';
      if (box.fragility === 'fragile') color = '#ff6b6b';
      if (box.priority > 1) color = '#339af0';

      ctx.fillStyle = color;
      ctx.fillRect(x, y, boxLength * scale, boxWidth * scale);

      // Box outline
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, boxLength * scale, boxWidth * scale);

      // Box label
      ctx.fillStyle = '#000000';
      ctx.font = '10px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`${index + 1}`, x + boxLength * scale / 2, y + boxWidth * scale / 2);
    });

  }, [palletSpec, optimizationResult, boxes]);

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        className="w-full border rounded"
        style={{ height: `${height}px` }}
      />
      <div className="absolute top-2 left-2 bg-white/80 rounded px-2 py-1 text-xs">
        2D Top View
      </div>
    </div>
  );
};

// Pallet Base Component
const PalletBase = ({ palletSpec }) => {
  const palletRef = useRef();

  useFrame((state) => {
    if (palletRef.current) {
      // Subtle breathing animation
      palletRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.002;
    }
  });

  if (!palletSpec) {
    return null;
  }

  const length = palletSpec.length || 1.2;
  const width = palletSpec.width || 0.8;
  const height = palletSpec.height || 0.144;

  return (
    <group ref={palletRef}>
      {/* Main pallet base */}
      <Box
        args={[length, height, width]}
        position={[0, height / 2, 0]}
      >
        <meshStandardMaterial
          color="#8B4513"
          roughness={0.8}
          metalness={0.1}
        />
      </Box>

      {/* Pallet slats for realism */}
      {Array.from({ length: 5 }, (_, i) => (
        <Box
          key={i}
          args={[length, 0.02, 0.1]}
          position={[
            0,
            height + 0.01,
            -width/2 + (i * width/4)
          ]}
        >
          <meshStandardMaterial
            color="#654321"
            roughness={0.9}
            metalness={0.05}
          />
        </Box>
      ))}

      {/* Support beams */}
      {Array.from({ length: 3 }, (_, i) => (
        <Box
          key={`beam-${i}`}
          args={[0.1, height, width]}
          position={[
            -length/2 + (i * length/2),
            height / 2,
            0
          ]}
        >
          <meshStandardMaterial
            color="#654321"
            roughness={0.9}
            metalness={0.05}
          />
        </Box>
      ))}
    </group>
  );
};

// Individual Box Component
const PalletBox = ({ box, index, palletSpec, isOptimized = false }) => {
  const boxRef = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (boxRef.current) {
      // Gentle floating animation when hovered
      if (hovered) {
        boxRef.current.position.y += Math.sin(state.clock.elapsedTime * 3) * 0.001;
      }
    }
  });

  // Get box color based on properties
  const getBoxColor = () => {
    if (box.fragility === 'fragile') return '#ff6b6b';
    if (box.priority > 1) return '#339af0';
    return '#74c0fc';
  };

  // Calculate position with safe defaults
  const palletLength = palletSpec?.length || 1.2;
  const palletWidth = palletSpec?.width || 0.8;
  const palletHeight = palletSpec?.height || 0.144;

  const position = isOptimized && box.x !== undefined ? [
    box.x + (box.length || 0.2) / 2 - palletLength / 2,
    box.z + (box.height || 0.2) / 2 + palletHeight,
    box.y + (box.width || 0.2) / 2 - palletWidth / 2
  ] : [
    // Simple grid positioning for non-optimized
    (index % 3 - 1) * 0.3,
    palletHeight + (box.height || box.dimensions?.height || 0.2) / 2,
    Math.floor(index / 3) * 0.3 - 0.3
  ];

  const dimensions = [
    box.length || box.dimensions?.length || 0.2,
    box.height || box.dimensions?.height || 0.2,
    box.width || box.dimensions?.width || 0.2
  ];

  return (
    <group>
      <Box
        ref={boxRef}
        args={dimensions}
        position={position}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <meshStandardMaterial
          color={getBoxColor()}
          transparent
          opacity={hovered ? 0.9 : 0.8}
          roughness={0.3}
          metalness={0.1}
        />
      </Box>

      {/* Box outline */}
      <Box
        args={dimensions}
        position={position}
      >
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={0.2}
          wireframe
        />
      </Box>

      {/* Box label */}
      {hovered && (
        <Text
          position={[position[0], position[1] + dimensions[1]/2 + 0.1, position[2]]}
          fontSize={0.08}
          color="black"
          anchorX="center"
          anchorY="middle"
        >
          Box {index + 1}{'\n'}{box.weight || 0}kg
        </Text>
      )}
    </group>
  );
};

// Camera Controller
const CameraController = ({ palletSpec, reset }) => {
  const { camera } = useThree();

  useEffect(() => {
    if (reset) {
      // Safe camera positioning with validated values
      const safeLength = (palletSpec?.length && typeof palletSpec.length === 'number' && palletSpec.length > 0) ? palletSpec.length : 1.2;
      const safeWidth = (palletSpec?.width && typeof palletSpec.width === 'number' && palletSpec.width > 0) ? palletSpec.width : 0.8;
      const safeHeight = (palletSpec?.height && typeof palletSpec.height === 'number' && palletSpec.height > 0) ? palletSpec.height : 0.144;

      camera.position.set(
        safeLength * 1.5,
        safeHeight * 3 + 1,
        safeWidth * 1.5
      );
      camera.lookAt(0, safeHeight, 0);
    }
  }, [reset, camera, palletSpec]);

  return null;
};

const PalletVisualization = ({
  palletSpec,
  optimizationResult,
  boxes = [],
  title = "Pallet Visualization",
  height = 400
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetCamera, setResetCamera] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [lighting, setLighting] = useState('soft');
  const [use3D, setUse3D] = useState(true);
  const [error, setError] = useState(null);

  // Safe camera configuration with validated values
  const getCameraConfig = () => {
    // Validate palletSpec and provide safe defaults
    const safeLength = (palletSpec?.length && typeof palletSpec.length === 'number' && palletSpec.length > 0) ? palletSpec.length : 1.2;
    const safeWidth = (palletSpec?.width && typeof palletSpec.width === 'number' && palletSpec.width > 0) ? palletSpec.width : 0.8;
    const safeHeight = (palletSpec?.height && typeof palletSpec.height === 'number' && palletSpec.height > 0) ? palletSpec.height : 0.144;

    return {
      position: [
        safeLength * 1.5,
        safeHeight * 3 + 1, // Add extra height for better view
        safeWidth * 1.5
      ],
      fov: 50,
      near: 0.1,
      far: 1000
    };
  };

  // Get boxes to render
  const boxesToRender = optimizationResult?.solution || boxes;
  const isOptimized = !!optimizationResult?.solution;

  const handleResetCamera = () => {
    setResetCamera(prev => !prev);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const toggleGrid = () => {
    setShowGrid(!showGrid);
  };

  const cycleLighting = () => {
    setLighting(prev => {
      switch(prev) {
        case 'soft': return 'bright';
        case 'bright': return 'dramatic';
        case 'dramatic': return 'soft';
        default: return 'soft';
      }
    });
  };

  const toggle3D = () => {
    setUse3D(!use3D);
    setError(null);
  };

  // Error boundary for 3D rendering
  const handle3DError = (error) => {
    console.warn('3D rendering failed, falling back to 2D:', error);
    setError(error);
    setUse3D(false);
  };

  // Validate that we have minimum required data for 3D rendering
  const canRender3D = () => {
    try {
      // Check if React Three Fiber components are available
      if (!Canvas || !Box || !OrbitControls) {
        return false;
      }

      // Validate camera config
      const cameraConfig = getCameraConfig();
      if (!cameraConfig.position || cameraConfig.position.some(val => !isFinite(val))) {
        return false;
      }

      return true;
    } catch (error) {
      console.warn('3D validation failed:', error);
      return false;
    }
  };

  if (!palletSpec) {
    return (
      <Card className={isFullscreen ? "fixed inset-0 z-50 rounded-none" : ""}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription>No pallet specification provided</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
            <p className="text-muted-foreground">No pallet data available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={isFullscreen ? "fixed inset-0 z-50 rounded-none" : ""}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              {title}
            </CardTitle>
            <CardDescription>
              {palletSpec ? `${palletSpec.name} (${palletSpec.length}×${palletSpec.width}×${palletSpec.height}m)` : 'Pallet visualization'}
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            {optimizationResult && (
              <Badge variant="outline" className="text-xs">
                {optimizationResult.placedBoxes}/{optimizationResult.totalBoxes} boxes
              </Badge>
            )}

            <Button size="sm" variant="outline" onClick={handleResetCamera}>
              <RotateCcw className="h-3 w-3" />
            </Button>

            <Button size="sm" variant="outline" onClick={toggleGrid}>
              <Grid3X3 className="h-3 w-3" />
            </Button>

            <Button size="sm" variant="outline" onClick={cycleLighting} disabled={!use3D}>
              <Lightbulb className="h-3 w-3" />
            </Button>

            <Button size="sm" variant="outline" onClick={toggle3D}>
              {use3D ? '2D' : '3D'}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={toggleFullscreen}
            >
              <Maximize2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div
          style={{
            width: '100%',
            height: isFullscreen ? 'calc(100vh - 120px)' : `${height}px`,
          }}
          className="border rounded-b-lg overflow-hidden"
        >
          {use3D && !error && canRender3D() ? (
            <Canvas3DErrorBoundary onError={handle3DError}>
              <Suspense fallback={
                <div className="w-full h-full flex items-center justify-center bg-gray-50">
                  <div className="text-center">
                    <Package className="h-8 w-8 mx-auto mb-2 animate-spin" />
                    <p className="text-sm text-muted-foreground">Loading 3D visualization...</p>
                  </div>
                </div>
              }>
                <Canvas
                  camera={getCameraConfig()}
                  shadows
                  gl={{
                    antialias: true,
                    alpha: false,
                    preserveDrawingBuffer: true
                  }}
                  onCreated={({ gl }) => {
                    gl.setClearColor('#f5f5f5');
                  }}
                  onError={handle3DError}
                >
            <Suspense fallback={null}>
              {/* Lighting based on selected mode */}
              {lighting === 'soft' && (
                <>
                  <ambientLight intensity={0.6} />
                  <directionalLight
                    position={[10, 10, 5]}
                    intensity={0.8}
                    castShadow
                    shadow-mapSize-width={2048}
                    shadow-mapSize-height={2048}
                  />
                </>
              )}

              {lighting === 'bright' && (
                <>
                  <ambientLight intensity={0.8} />
                  <directionalLight position={[10, 10, 5]} intensity={1.2} castShadow />
                  <directionalLight position={[-10, 10, -5]} intensity={0.5} />
                </>
              )}

              {lighting === 'dramatic' && (
                <>
                  <ambientLight intensity={0.3} />
                  <directionalLight position={[5, 15, 5]} intensity={1.5} castShadow />
                  <pointLight position={[-5, 5, -5]} intensity={0.8} color="#ff6b6b" />
                </>
              )}

              {/* Environment */}
              <Environment preset="warehouse" />

              {/* Ground */}
              <Plane
                args={[10, 10]}
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -0.01, 0]}
                receiveShadow
              >
                <meshStandardMaterial color="#f0f0f0" />
              </Plane>

              {/* Grid */}
              {showGrid && (
                <gridHelper args={[10, 20, "#cccccc", "#eeeeee"]} position={[0, 0, 0]} />
              )}

              {/* Contact shadows for better depth perception */}
              <ContactShadows
                position={[0, 0, 0]}
                opacity={0.4}
                scale={10}
                blur={2}
                far={4}
              />

              {/* Pallet Base */}
              <PalletBase palletSpec={palletSpec} />

              {/* Boxes */}
              {boxesToRender.map((box, index) => (
                <PalletBox
                  key={box.id || index}
                  box={box}
                  index={index}
                  palletSpec={palletSpec}
                  isOptimized={isOptimized}
                />
              ))}

              {/* Camera Controller */}
              <CameraController palletSpec={palletSpec} reset={resetCamera} />

              {/* Orbit Controls */}
              <OrbitControls
                enablePan={true}
                enableZoom={true}
                enableRotate={true}
                minDistance={1}
                maxDistance={10}
                target={[0, (palletSpec?.height && typeof palletSpec.height === 'number' ? palletSpec.height : 0.5), 0]}
                makeDefault
              />
              </Suspense>
            </Canvas>
          </Suspense>
        </Canvas3DErrorBoundary>
      ) : (
        <Fallback2DVisualization
          palletSpec={palletSpec}
          optimizationResult={optimizationResult}
          boxes={boxes}
          title={title}
          height={isFullscreen ? window.innerHeight - 120 : height}
        />
      )}
    </div>

    <div className="p-4 border-t bg-gray-50">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-400 rounded"></div>
            <span>Normal boxes</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-400 rounded"></div>
            <span>Fragile boxes</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-amber-600 rounded"></div>
            <span>Pallet base</span>
          </div>
        </div>

        <div className="text-xs text-muted-foreground">
          {use3D ? 'Drag to rotate • Scroll to zoom • Right-click to pan' : 'Top-down 2D view of pallet layout'}
        </div>
      </div>

      {error && (
        <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
          3D rendering failed. Using 2D fallback. Click "3D" button to retry.
        </div>
      )}
    </div>
      </CardContent>
    </Card>
  );

};

export default PalletVisualization;
