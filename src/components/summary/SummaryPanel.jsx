// src/components/summary/SummaryPanel.jsx

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Download,
  Box as BoxIcon,
  AlertCircle,
  TrendingUp,
  Package,
  Timer,
  Weight,
  Info,
  LayoutList,
  Maximize,
  ChevronDown,
  Truck,
  BarChart3,
  Scale,
  MapPin,
} from "lucide-react";
import { exportToJSON } from "@/lib/boxUtils";
import { useToast } from "@/components/ui/use-toast";
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter';
import { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import saveAs from 'file-saver';
import api from '@/lib/api';

export const SummaryPanel = ({
  boxes,
  container,
  optimizationResult = null,
  optimizationTime = 0,
  threeSceneRef,
  visualizationError = null,
  hasPrioritizedBoxes = false
}) => {
  const { toast } = useToast();
  const [scene, setScene] = useState(null);
  const [showUnplacedBoxes, setShowUnplacedBoxes] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [hasAutoSaved, setHasAutoSaved] = useState(false);
  const [savedTripId, setSavedTripId] = useState(null);

  useEffect(() => {
    if (threeSceneRef) {
      setScene(threeSceneRef);
    }
  }, [threeSceneRef]);

  // Automatically save trip when optimization is completed
  useEffect(() => {
    if (optimizationResult && !hasAutoSaved) {
      // Add a small delay to ensure all optimization data is properly set
      const timer = setTimeout(async () => {
        try {
          const tripId = await handleSaveTrip();
          if (tripId) {
            setHasAutoSaved(true);
            setSavedTripId(tripId);
          }
        } catch (error) {
          console.error('Auto-save failed:', error);
          // Don't set hasAutoSaved to true if save failed, so user can try manual save
        }
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [optimizationResult, hasAutoSaved]);

  // Reset auto-save flag when optimization result changes or is cleared
  useEffect(() => {
    if (!optimizationResult) {
      setHasAutoSaved(false);
      setSavedTripId(null);
    }
  }, [optimizationResult]);

  // Calculate volume utilization (before optimization or if no result)
  const calculateInitialVolumeUtilization = () => {
    if (!boxes || !boxes.length || !container) return 0;

    const boxesVolume = boxes.reduce((total, box) => {
      const length = typeof box.length === 'number' ? box.length : 0;
      const width = typeof box.width === 'number' ? box.width : 0;
      const height = typeof box.height === 'number' ? box.height : 0;
      return total + (length * width * height);
    }, 0);

    const containerLength = typeof container.length === 'number' ? container.length : 0;
    const containerWidth = typeof container.width === 'number' ? container.width : 0;
    const containerHeight = typeof container.height === 'number' ? container.height : 0;
    const containerVolume = containerLength * containerWidth * containerHeight;

    if (containerVolume === 0) return 0;
    return (boxesVolume / containerVolume) * 100;
  };

  // Export data as JSON
  const handleExportJSON = () => {
    const data = {
      container,
      boxes: optimizationResult ? optimizationResult.solution : boxes,
      unplacedBoxes: optimizationResult?.unplacedBoxes || [],
      optimizationResult: optimizationResult ? {
        solution: optimizationResult.solution,
        fitness: optimizationResult.fitness,
        fitnessDetails: optimizationResult.fitnessDetails,
        unplacedBoxes: optimizationResult.unplacedBoxes || []
      } : null,
      optimizationTime,
      timestamp: new Date().toISOString(),
    };

    exportToJSON(data, "cargo-optimization-data.json");

    toast({
      title: "Data exported",
      description: "The optimization data and results have been saved as JSON",
    });
  };

  // Export 3D scene as GLB
  const handleExportGLB = () => {
    if (!scene) {
      toast({
        title: "Export GLB failed",
        description: "3D scene is not available yet. Please wait a moment and try again.",
        variant: "destructive",
      });
      return;
    }

    const exporter = new GLTFExporter();

    const options = {
      binary: true,
      trs: false,
      onlyVisible: true,
      truncateDrawRange: true,
    };

    exporter.parse(
      scene,
      (glb) => {
        const blob = new Blob([glb], { type: 'model/gltf-binary' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'cargo-optimization-scene.glb';
        link.click();
        URL.revokeObjectURL(link.href);

        toast({
          title: "GLB exported",
          description: "The 3D scene has been saved as GLB.",
        });
      },
      (error) => {
        console.error('Error exporting GLB:', error);
        toast({
          title: "Export GLB failed",
          description: "An error occurred during GLB export. Check console for details.",
          variant: "destructive",
        });
      },
      options
    );
  };

  // Export optimization result as JSON
  const handleExport = () => {
    if (!optimizationResult) return;

    const exportData = {
      container,
      solution: optimizationResult.solution,
      unplacedBoxes: optimizationResult.unplacedBoxes,
      volumeUtilization: optimizationResult.fitnessDetails.volumeUtilization,
      optimizationTime,
      timestamp: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {type: "application/json"});
    saveAs(blob, `cargo-optimization-${new Date().toISOString()}.json`);
  };

  // Export comprehensive CSV (same as trip history)
  const handleExportCSV = async () => {
    if (!optimizationResult) {
      toast({
        title: "Export failed",
        description: "No optimization result available. Please run optimization first.",
        variant: "destructive",
      });
      return;
    }

    try {
      let tripId = savedTripId;

      // If no saved trip ID, save the trip first
      if (!tripId) {
        tripId = await handleSaveTrip();
        if (tripId) {
          setSavedTripId(tripId);
          setHasAutoSaved(true);
        }
      }

      if (!tripId) {
        throw new Error('Unable to save trip for export');
      }

      // Export the trip as CSV using the same API as trip history
      const response = await api.get(`/trips/${tripId}/export?format=csv`, {
        responseType: 'blob'
      });

      // Handle CSV download
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `trip_${tripId}_report.csv`;
      link.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "CSV exported successfully",
        description: `Comprehensive trip report downloaded: trip_${tripId}_report.csv`,
      });
    } catch (error) {
      console.error('Error exporting CSV:', error);
      toast({
        title: "Export failed",
        description: error.response?.data?.message || error.message || "An error occurred while exporting the CSV.",
        variant: "destructive",
      });
    }
  };

  // Export screenshot if Three.js scene is available
  const handleScreenshot = () => {
    if (!threeSceneRef) return;
    
    try {
      // Get renderer from scene
      const renderer = threeSceneRef.renderer;
      if (!renderer) return;
      
      // Render and get data URL
      renderer.render(threeSceneRef.scene, threeSceneRef.camera);
      const dataUrl = renderer.domElement.toDataURL('image/png');
      
      // Create download link
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `cargo-visualization-${new Date().toISOString()}.png`;
      link.click();
    } catch (error) {
      console.error('Error taking screenshot:', error);
    }
  };

  // Save trip to history
  const handleSaveTrip = async () => {
    if (!optimizationResult) {
      toast({
        title: "No optimization result",
        description: "Please run optimization first before saving the trip.",
        variant: "destructive",
      });
      return null;
    }

    try {
      // Get origin and trip data from route planner store
      const routePlannerStore = JSON.parse(localStorage.getItem('route-planner-storage') || '{}');
      const origin = routePlannerStore?.state?.origin || '';
      const tripId = routePlannerStore?.state?.tripId || null;

      // Expand items by quantity to create individual box records
      const expandedBoxes = [];

      // Process placed boxes from optimization solution
      if (optimizationResult.solution && optimizationResult.solution.length > 0) {
        optimizationResult.solution.forEach((item, itemIndex) => {
          // console.log('Processing placed box:', item);
          expandedBoxes.push({
            id: item.id || item.originalId,
            itemId: item.originalId || item.id,
            destination: item.destination || null,
            dimensions: {
              length: item.length || 0,
              width: item.width || 0,
              height: item.height || 0
            },
            weight: item.weight || 0,
            category: item.category || 'normal',
            priority: item.priority || 1,
            is_placed: 1,
            position_x: item.position?.x ||  0,
            position_y: item.position?.y || 0,
            position_z: item.position?.z ||  0,
            loading_sequence: itemIndex+1,
          });
        });
      }

      // Process unplaced boxes
      if (optimizationResult.unplacedBoxes && optimizationResult.unplacedBoxes.length > 0) {
        optimizationResult.unplacedBoxes.forEach((item, itemIndex) => {
          // console.log('Processing unplaced box:', item);
          expandedBoxes.push({
            id: item.id|| item.originalId ,
            itemId: item.originalId || item.id,
            destination: item.destination || null,
            dimensions: {
              length: item.dimensions?.length || item.length || 0,
              width: item.dimensions?.width || item.width || 0,
              height: item.dimensions?.height || item.height || 0
            },
            weight: item.weight || 0,
            category: item.category || 'normal',
            priority: item.priority || 1,
            is_placed: false,
            position_x: null,
            position_y: null,
            position_z: null,
            loading_sequence: null,
          });
        });
      }

      // console.log(expandedBoxes)

      const tripData = {
        name: `Trip ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`,
        origin: origin, // Include origin from route planner store
        tripId: tripId, // Include original trip ID if available
        boxes: expandedBoxes
      };

      const containerConfig = {
        dimensions: {
          length: container.length || 0,
          width: container.width || 0,
          height: container.height || 0
        },
        maxWeight: container.maxWeight || null,
        type: container.containerType || 'standard'
      };

      const optimizationSettings = {
        generations: 100,
        populationSize: 50,
        mutationRate: 0.2,
        crossoverRate: 0.7,
        eliteSize: 5
      };

      const executionMetrics = {
        executionTime: optimizationTime,
        generationsCompleted: optimizationSettings.generations,
        convergenceGeneration: null // Could be enhanced to track this
      };

      // Debug logging for frontend data
      console.log('=== FRONTEND SAVE TRIP DEBUG ===');
      console.log('Boxes being sent:', tripData.boxes.slice(0, 3).map(b => ({ id: b.id, originalId: b.originalId })));
      console.log('Optimization solution:', optimizationResult.solution?.slice(0, 3).map(s => ({ id: s.id, originalId: s.originalId })));
      console.log('Total boxes in tripData:', tripData.boxes.length);
      console.log('Total solution boxes:', optimizationResult.solution?.length || 0);

      const response = await api.post('/trips/save', {
        tripData,
        optimizationResult,
        optimizationSettings,
        containerConfig,
        executionMetrics
      });

      if (response.data.success) {
        toast({
          title: "Trip saved successfully",
          description: "Your optimization results have been saved to trip history.",
          variant: "default",
        });
        // Return the trip ID from the response
        return response.data.data?.tripId;
      } else {
        throw new Error(response.data.message || 'Failed to save trip');
      }
    } catch (error) {
      console.error('Error saving trip:', error);
      toast({
        title: "Failed to save trip",
        description: error.response?.data?.message || "An error occurred while saving the trip.",
        variant: "destructive",
      });
      return null;
    }
  };

  // Group priority data for summary if prioritized boxes are available
  const getPriorityData = () => {
    if (!hasPrioritizedBoxes || !boxes.length) return null;
    
    // Count boxes by priority
    const priorityCounts = {};
    const priorityDestinations = {};
    
    boxes.forEach(box => {
      const priority = box.priority || 1;
      
      if (!priorityCounts[priority]) {
        priorityCounts[priority] = 0;
        priorityDestinations[priority] = new Set();
      }
      
      priorityCounts[priority]++;
      if (box.destination) {
        priorityDestinations[priority].add(box.destination);
      }
    });
    
    // Convert to array of objects for rendering
    return Object.keys(priorityCounts).map(priority => ({
      priority: parseInt(priority),
      count: priorityCounts[priority],
      destinations: Array.from(priorityDestinations[priority])
    })).sort((a, b) => a.priority - b.priority); // Sort by priority (ascending)
  };

  const priorityData = getPriorityData();

  const volumeUtilization = typeof (optimizationResult?.fitnessDetails?.volumeUtilization) === 'number'
    ? optimizationResult.fitnessDetails.volumeUtilization
    : calculateInitialVolumeUtilization();
  const totalOptimizedBoxes = optimizationResult?.solution?.length ?? 0;

  // Calculate total boxes considering quantities
  const calculateTotalBoxesWithQuantities = (boxList) => {
    if (!boxList || !Array.isArray(boxList)) return 0;
    return boxList.reduce((total, box) => total + (parseInt(box.quantity) || 1), 0);
  };

  const initialTotalBoxes = calculateTotalBoxesWithQuantities(boxes);
  const displayTotalBoxes = optimizationResult ? optimizationResult.totalBoxes || initialTotalBoxes : initialTotalBoxes;
  const unplacedBoxes = optimizationResult?.unplacedBoxes || [];
  const hasUnplacedBoxes = unplacedBoxes.length > 0;

  // Calculate total weight based on the relevant set of boxes
  const currentBoxList = optimizationResult ? optimizationResult.solution : boxes;
  const totalWeight = currentBoxList && Array.isArray(currentBoxList)
    ? currentBoxList.reduce((sum, box) => sum + (typeof box.weight === 'number' ? box.weight : 0), 0)
    : 0;
  const fragileItemsCount = currentBoxList
    ? currentBoxList.filter(box => box.fragility === 'fragile').length
    : 0;

  // Determine quality level based on volume utilization
  const getUtilizationClass = (utilization) => {
    if (utilization >= 90) return "bg-emerald-500";
    if (utilization >= 75) return "bg-emerald-400";
    if (utilization >= 60) return "bg-amber-400";
    if (utilization >= 40) return "bg-amber-500";
    return "bg-red-500";
  };

  // Format container dimensions for display
  const formatDimensions = (container) => {
    if (!container) return 'N/A';

    // Check if all required properties exist and are numbers
    const length = typeof container.length === 'number' ? container.length : 0;
    const width = typeof container.width === 'number' ? container.width : 0;
    const height = typeof container.height === 'number' ? container.height : 0;

    return `${length.toFixed(2)}m × ${width.toFixed(2)}m × ${height.toFixed(2)}m`;
  };

  // Calculate container volume
  const containerVolume = container &&
    typeof container.length === 'number' &&
    typeof container.width === 'number' &&
    typeof container.height === 'number'
    ? (container.length * container.width * container.height).toFixed(2)
    : 'N/A';

  // Get placed and unplaced box counts
  const getBoxCounts = () => {
    if (!optimizationResult) return { placed: 0, total: initialTotalBoxes };

    const placed = optimizationResult.solution ? optimizationResult.solution.length : 0;
    const unplaced = optimizationResult.unplacedBoxes ? optimizationResult.unplacedBoxes.length : 0;

    return {
      placed,
      unplaced,
      total: displayTotalBoxes // Use the calculated total that considers quantities
    };
  };

  // Get weight of placed boxes
  const getPlacedWeight = () => {
    if (!optimizationResult || !optimizationResult.solution) return 0;
    
    return optimizationResult.solution.reduce((sum, box) => sum + box.weight, 0);
  };

  const boxCounts = getBoxCounts();

  return (
    <div className="space-y-6">
      <Card className="rounded-xl overflow-hidden border-border/40 shadow-md bg-gradient-to-br from-card/90 to-card dark:from-mahindra-darkGray/95 dark:to-mahindra-darkGray">
        <CardHeader className="pb-2 border-b border-border/10">
          <CardTitle className="flex items-center gap-2 text-xl">
            <TrendingUp className="h-5 w-5 text-primary dark:text-mahindra-red" />
            Optimization Results
          </CardTitle>
          <CardDescription>
            Summary of cargo arrangement performance
          </CardDescription>
        </CardHeader>
        
        <CardContent className="p-4">
          <div className="space-y-6">
            {/* Visualization Error Alert */}
            {visualizationError && (
              <Alert variant="destructive" className="bg-red-50 border-red-200 shadow-sm">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertTitle className="text-red-800 text-sm font-medium">Visualization Failed</AlertTitle>
                <AlertDescription className="text-red-700 text-xs">
                  {visualizationError}
                </AlertDescription>
              </Alert>
            )}
            
            {/* Volume Utilization */}
            <div className="space-y-2">
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                  <Maximize className="h-4 w-4 text-muted-foreground dark:text-mahindra-red/70" />
                  <span className="font-medium">Volume Utilization</span>
                </div>
                <Badge className={getUtilizationClass(volumeUtilization)}>
                  {typeof volumeUtilization === 'number' ? volumeUtilization.toFixed(1) : '0.0'}%
                </Badge>
              </div>
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-muted/60 dark:bg-mahindra-darkGray/60">
                <div 
                  className={`h-full rounded-full transition-all ${getUtilizationClass(volumeUtilization)}`}
                  style={{ width: `${Math.min(100, volumeUtilization)}%` }}
                ></div>
              </div>
            </div>
            
            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* Boxes */}
              <div className="bg-muted/20 dark:bg-mahindra-darkGray/40 p-3 rounded-lg flex flex-col">
                <span className="text-xs text-muted-foreground mb-1">Boxes</span>
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary dark:text-mahindra-red" />
                  <span className="text-lg font-semibold">
                    {totalOptimizedBoxes}/{displayTotalBoxes}
                  </span>
                </div>
              </div>
              
              {/* Container */}
              <div className="bg-muted/20 dark:bg-mahindra-darkGray/40 p-3 rounded-lg flex flex-col">
                <span className="text-xs text-muted-foreground mb-1">Container</span>
                <div className="flex items-center gap-2">
                  <BoxIcon className="h-4 w-4 text-primary dark:text-mahindra-red" />
                  <span className="text-lg font-semibold">
                    {containerVolume}m³
                  </span>
                </div>
              </div>
              
              {/* Weight */}
              <div className="bg-muted/20 dark:bg-mahindra-darkGray/40 p-3 rounded-lg flex flex-col">
                <span className="text-xs text-muted-foreground mb-1">Total Weight</span>
                <div className="flex items-center gap-2">
                  <Weight className="h-4 w-4 text-primary dark:text-mahindra-red" />
                  <span className="text-lg font-semibold">
                    {typeof totalWeight === 'number' ? totalWeight.toFixed(1) : '0.0'} kg
                    {container?.maxWeight ? (
                      <span className="text-xs text-muted-foreground ml-1">
                        / {container.maxWeight} kg max
                      </span>
                    ) : null}
                  </span>
                </div>
                {container?.maxWeight && totalWeight > container.maxWeight && (
                  <span className="text-xs text-red-500 mt-1 font-medium">
                    Exceeds maximum weight limit!
                  </span>
                )}
              </div>
              
              {/* Time */}
              {optimizationResult && (
                <div className="bg-muted/20 dark:bg-mahindra-darkGray/40 p-3 rounded-lg flex flex-col">
                  <span className="text-xs text-muted-foreground mb-1">Compute Time</span>
                  <div className="flex items-center gap-2">
                    <Timer className="h-4 w-4 text-primary" />
                    <span className="text-lg font-semibold">
                      {typeof optimizationTime === 'number' ? optimizationTime.toFixed(1) : '0.0'}s
                    </span>
                  </div>
                </div>
              )}
            </div>
            
            {/* Container Details */}
            <div className="bg-muted/30 rounded-lg p-4 space-y-3">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <BoxIcon className="h-4 w-4 text-primary dark:text-mahindra-red" />
                Container Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground dark:text-white/70">Dimensions:</span>
                    <span className="font-medium">{formatDimensions(container)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground dark:text-white/70">Volume:</span>
                    <span className="font-medium">{containerVolume}m³</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground dark:text-white/70">Loading Option:</span>
                    <Badge variant="outline" className="font-mono dark:text-mahindra-red dark:border-mahindra-red/30">
                      {container?.loadingOption === 'lifo' ? 'LIFO' : container?.loadingOption === 'fifo' ? 'FIFO' : 'N/A'}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground dark:text-white/70">Fragile Items:</span>
                    <span className="font-medium">{fragileItemsCount}</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Optimization Details */}
            {optimizationResult && (
              <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                <h3 className="text-sm font-medium flex items-center gap-2">
                  <LayoutList className="h-4 w-4 text-primary" />
                  Optimization Details
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Fitness Score:</span>
                    <span className="font-medium">{optimizationResult.fitness?.toFixed(2) ?? 'N/A'}</span>
                  </div>
                  
                  {/* Penalties */}
                  {(optimizationResult.fitnessDetails?.penalties?.overlap3D > 0 ||
                    optimizationResult.fitnessDetails?.penalties?.insufficientSupport > 0 ||
                    optimizationResult.fitnessDetails?.penalties?.outOfBounds > 0) && (
                    <div className="mt-2 space-y-1">
                      <div className="text-sm font-medium text-amber-600">Penalties:</div>
                      <div className="flex flex-wrap gap-2">
                        {optimizationResult.fitnessDetails?.penalties?.overlap3D > 0 && (
                          <Badge variant="outline" className="border-amber-300 text-amber-700 text-xs bg-amber-50">
                            3D Overlap: {optimizationResult.fitnessDetails.penalties.overlap3D.toFixed(0)}
                          </Badge>
                        )}
                        {optimizationResult.fitnessDetails?.penalties?.insufficientSupport > 0 && (
                          <Badge variant="outline" className="border-amber-300 text-amber-700 text-xs bg-amber-50">
                            Support: {optimizationResult.fitnessDetails.penalties.insufficientSupport.toFixed(0)}
                          </Badge>
                        )}
                        {optimizationResult.fitnessDetails?.penalties?.outOfBounds > 0 && (
                          <Badge variant="outline" className="border-amber-300 text-amber-700 text-xs bg-amber-50">
                            Out of Bounds: {optimizationResult.fitnessDetails.penalties.outOfBounds.toFixed(0)}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {/* Unplaced Boxes Section */}
            {hasUnplacedBoxes && (
              <Alert variant="warning" className="bg-amber-50 border-amber-200 shadow-sm">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <AlertTitle className="text-amber-800 text-sm font-medium">Unplaced Boxes ({unplacedBoxes.length})</AlertTitle>
                <AlertDescription className="text-amber-700 text-xs">
                  <div className="flex items-center justify-between">
                    <div>These boxes could not be placed in the container due to space constraints.</div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-amber-800 h-8 hover:bg-amber-100 hover:text-amber-900"
                      onClick={() => setShowUnplacedBoxes(!showUnplacedBoxes)}
                    >
                      {showUnplacedBoxes ? 'Hide details' : 'Show details'}
                    </Button>
                  </div>
                  
                  {showUnplacedBoxes && (
                    <div className="mt-3 max-h-36 overflow-y-auto text-xs p-2 bg-amber-100/50 rounded-md border border-amber-200">
                      <div className="font-medium mb-2">Unplaced Box IDs:</div>
                      <div className="flex flex-wrap gap-1.5">
                        {unplacedBoxes.map((box, index) => (
                          <TooltipProvider key={index}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="px-2 py-1 bg-white rounded-md flex gap-1.5 items-center border border-amber-200/70 shadow-sm cursor-help">
                                  <BoxIcon className="h-3 w-3 text-amber-600" />
                                  <span className="font-medium">{box.id}</span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent side="top">
                                <div className="text-xs space-y-1">
                                  <div>Dimensions: {
                                    box.dimensions &&
                                    typeof box.dimensions.length === 'number' &&
                                    typeof box.dimensions.width === 'number' &&
                                    typeof box.dimensions.height === 'number'
                                      ? `${box.dimensions.length.toFixed(2)} × ${box.dimensions.width.toFixed(2)} × ${box.dimensions.height.toFixed(2)}m`
                                      : 'N/A'
                                  }</div>
                                  {box.weight && <div>Weight: {box.weight}kg</div>}
                                  {box.fragility && <div>Fragility: {box.fragility}</div>}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        ))}
                      </div>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
        
        <CardFooter className="flex justify-between border-t border-border/10 px-6 py-4 bg-muted/20">
          <div className="text-xs text-muted-foreground">
            {optimizationResult
              ? `Optimized solution with ${typeof volumeUtilization === 'number' ? volumeUtilization.toFixed(2) : '0.00'}% volume utilization`
              : 'Configure parameters and start optimization'
            }
          </div>
          <div className="flex flex-wrap gap-2">
            {/* <Button
              variant="outline"
              onClick={handleExportJSON}
              size="sm"
              className="gap-2 border-primary/20 text-primary hover:bg-primary/10"
            >
              <Download size={16} />
              Export JSON
            </Button> */}
            {/* <Button
              variant="outline"
              onClick={handleExportGLB}
              size="sm"
              className="gap-2 border-primary/20 text-primary hover:bg-primary/10"
              disabled={!scene}
            >
              <BoxIcon size={16} />
              Export GLB
            </Button> */}
            {/* <Button
              variant="outline"
              onClick={handleExport}
              size="sm"
              className="gap-2 border-primary/20 text-primary hover:bg-primary/10"
            >
              <Download className="h-3.5 w-3.5" />
              Export Result
            </Button> */}
            <Button
              variant="outline"
              onClick={handleExportCSV}
              size="sm"
              className="gap-2 border-primary/20 text-primary hover:bg-primary/10"
              disabled={!optimizationResult}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            {optimizationResult && (
              <Button
                onClick={handleSaveTrip}
                size="sm"
                className={`gap-2 ${hasAutoSaved
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-mahindra-red hover:bg-mahindra-red/90 text-white'
                }`}
                disabled={hasAutoSaved}
              >
                {hasAutoSaved ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20,6 9,17 4,12"></polyline>
                  </svg>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                    <polyline points="17,21 17,13 7,13 7,21"></polyline>
                    <polyline points="7,3 7,8 15,8"></polyline>
                  </svg>
                )}
                {hasAutoSaved ? 'Saved to History' : 'Save to History'}
              </Button>
            )}
            {/* {threeSceneRef && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleScreenshot}
                className="gap-2 border-primary/20 text-primary hover:bg-primary/10"
              >
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  width="14" 
                  height="14" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path>
                  <circle cx="12" cy="13" r="3"></circle>
                </svg>
                Screenshot
              </Button>
            )} */}
          </div>
        </CardFooter>
      </Card>

      {/* Priority Information Section */}
      {hasPrioritizedBoxes && priorityData && (
        <div className="mt-4">
          <Separator className="my-3" />
          <Collapsible open={isOpen} onOpenChange={setIsOpen} className="w-full">
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-1 w-full justify-between">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  Priority Grouping Details
                </span>
                <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isOpen ? "transform rotate-180" : ""}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-2">
              <div className="space-y-2 text-sm">
                {priorityData.map((group) => (
                  <div 
                    key={group.priority} 
                    className={`p-2 rounded-md ${
                      group.priority === 1 
                        ? 'bg-emerald-50 border border-emerald-100' 
                        : group.priority === 2
                          ? 'bg-blue-50 border border-blue-100'
                          : group.priority === 3
                            ? 'bg-purple-50 border border-purple-100'
                            : group.priority === 4
                              ? 'bg-orange-50 border border-orange-100'
                              : 'bg-red-50 border border-red-100'
                    }`}
                  >
                    <div className="flex justify-between">
                      <span className="font-medium flex items-center gap-1.5">
                        Priority {group.priority}
                        {group.priority === 1 && <span className="text-xs text-muted-foreground">(near door)</span>}
                        {group.priority >= 4 && <span className="text-xs text-muted-foreground">(back of container)</span>}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        group.priority === 1 
                          ? 'bg-emerald-100 text-emerald-700' 
                          : group.priority === 2
                            ? 'bg-blue-100 text-blue-700'
                            : group.priority === 3
                              ? 'bg-purple-100 text-purple-700'
                              : group.priority === 4
                                ? 'bg-orange-100 text-orange-700'
                                : 'bg-red-100 text-red-700'
                      }`}>
                        {group.count} boxes
                      </span>
                    </div>
                    {group.destinations.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {group.destinations.map((destination, i) => (
                          <Badge key={i} variant="outline" className={`text-xs ${
                            group.priority === 1 
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                              : group.priority === 2
                                ? 'bg-blue-50 border-blue-200 text-blue-700'
                                : group.priority === 3
                                  ? 'bg-purple-50 border-purple-200 text-purple-700'
                                  : group.priority === 4
                                    ? 'bg-orange-50 border-orange-200 text-orange-700'
                                    : 'bg-red-50 border-red-200 text-red-700'
                          }`}>
                            <MapPin className="h-2.5 w-2.5 mr-1" />
                            {destination}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}
    </div>
  );
};

export default SummaryPanel; 