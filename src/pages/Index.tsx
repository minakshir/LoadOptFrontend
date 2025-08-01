import { useState, useRef, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/animated-tabs";
import { AnimatedTabsContent } from "@/components/ui/animated-tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Layout from "@/components/layout/Layout";
import BoxForm from "@/components/cargo/BoxForm";
import ContainerSettings from "@/components/cargo/ContainerSettings";
import TruckPredictor from "@/components/cargo/TruckPredictor";
import BoxVisualization from "@/components/visualization/BoxVisualization";
import OptimizationControls from "@/components/optimization/OptimizationControls";
import GeneticAlgorithm from "@/components/optimization/GeneticAlgorithm";
import SummaryPanel from "@/components/summary/SummaryPanel";
import { getRandomBoxes } from "@/lib/boxUtils";
import { Loader, Package, Box, Boxes, ArrowRight, HelpCircle, Truck, BadgeAlert, ChevronDown, Eye, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { CircularProgress, LoadingSpinner } from "@/components/ui/circular-progress";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useTransferStore } from '../stores/routePlannerStore';
import { geneticAPI } from '@/lib/api';

const Index = () => {
  const [isReadyForAutoStart, setIsReadyForAutoStart] = useState(false);
  const [autoStartSource, setAutoStartSource] = useState(null);
  const { toast } = useToast();
  const location = useLocation();

  // Zustand transfer store
  const { prioritizedBoxes, containerSettings, clear: clearTransferStore } = useTransferStore();
  
  // State management
  const [boxes, setBoxes] = useState([]);
  const [container, setContainer] = useState({
    length: 5.9,
    width: 2.35,
    height: 2.39,
    maxWeight: 28000,
    loadingOption: 'lifo',
    containerType: 'Standard'
  });
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [optimizationResult, setOptimizationResult] = useState(null);
  const [optimizationStats, setOptimizationStats] = useState(null);
  const [optimizationTime, setOptimizationTime] = useState(0);
  const [activeTab, setActiveTab] = useState("boxes");
  const [hasPrioritizedBoxes, setHasPrioritizedBoxes] = useState(false);

  // State for processed trips
  const [processedTrips, setProcessedTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [isVisualizingTrip, setIsVisualizingTrip] = useState(false);

  // State for visualization controls
  const [showJerkSimulator, setShowJerkSimulator] = useState(false);
  const [showCargoAnimation, setShowCargoAnimation] = useState(false);

  const visualizationRef = useRef(null);
  const [sceneRef, setSceneRef] = useState(null);
  const [currentJobId, setCurrentJobId] = useState(null);

  // Memoize handleOptimize
  const handleOptimize = useCallback(() => {
    if (boxes.length === 0) {
      toast({
        title: "No boxes to optimize",
        description: "Please add some boxes first or load the demo data.",
        variant: "destructive"
      });
      return;
    }

    setIsOptimizing(true);
    setOptimizationStats(null);
    setProgress(0);

    console.log('Starting optimization');
  }, [boxes, toast, setIsOptimizing, setOptimizationStats, setProgress]);
  
  // Effect 1: Load from Zustand transfer store first, then localStorage on mount and check for trip data
  useEffect(() => {
    let loadedBoxesForAutoStart = false;

    // FIRST: Check for Load Planner state (from navigation)
    if (location.state?.fromLoadPlanner && location.state?.optimizationResult) {
      console.log('[Index] Loading data from Load Planner:', location.state);

      const { tripData, optimizationResult } = location.state;

      // Set the optimization result directly
      setOptimizationResult(optimizationResult);

      // Set container data from trip
      if (tripData.containerData) {
        setContainer(prev => ({
          ...prev,
          ...tripData.containerData
        }));
      }

      // Set boxes from processed boxes
      if (tripData.processedBoxes) {
        setBoxes(tripData.processedBoxes);
        setHasPrioritizedBoxes(true);
      }

      toast({
        title: "Load Planner Data Loaded",
        description: `Trip ${tripData.tripId} optimization loaded successfully!`,
      });

      // Clear the navigation state
      window.history.replaceState({}, document.title);
      return;
    }

    // SECOND: Check for processed trips from Trip Viewer (only if not cleared by reload)
    const storedProcessedTrips = localStorage.getItem('processedTrips');
    if (storedProcessedTrips) {
      try {
        const trips = JSON.parse(storedProcessedTrips);
        if (Array.isArray(trips) && trips.length > 0) {
          setProcessedTrips(trips);
          toast({
            title: "Processed Trips Loaded",
            description: `${trips.length} processed trip${trips.length > 1 ? 's' : ''} available for visualization.`,
          });
        }
      } catch (error) {
        console.error('Error parsing processed trips:', error);
        localStorage.removeItem('processedTrips');
      }
    } else {
      // Ensure processed trips state is cleared if localStorage is empty
      setProcessedTrips([]);
      setSelectedTripId('');
    }

    // THIRD: Check Zustand transfer store (from Route Planner)
    console.log('[Index] Checking Zustand transfer store. PrioritizedBoxes:', prioritizedBoxes, 'ContainerSettings:', containerSettings);

    if (prioritizedBoxes && prioritizedBoxes.length > 0) {
      console.log('[Index] Loading boxes from Zustand transfer store:', prioritizedBoxes);

      // Transform prioritized boxes to the format expected by the optimizer
      const transformedBoxes = prioritizedBoxes.map((box: any, index: number) => {
        // Ensure we have a proper ID that includes destination info
        const boxId = box.id || `${(box.destination || 'unknown').toLowerCase().replace(/\s+/g, '-')}-${box.category || 'normal'}-${index}`;

        return {
          id: boxId,
          length: box.length || 1,
          width: box.width || 1,
          height: box.height || 1,
          weight: box.weight || 1,
          quantity: box.quantity || 1,
          destination: box.destination || 'Unknown', // Ensure destination is preserved
          priority: box.priority || 999,
          distance_km: box.distance_km, // Preserve distance info
          category: box.category || 'normal', // PRESERVE CATEGORY FROM ZUSTAND STORE
          fragility: box.fragility || (box.category === 'fragile' ? 'fragile' : 'normal'),
          canRotate: box.canRotate !== undefined ? box.canRotate : true,
        };
      });

      console.log('[Index] Transformed boxes:', transformedBoxes);
      setBoxes(transformedBoxes);
      setHasPrioritizedBoxes(true);
      loadedBoxesForAutoStart = true;

      // Show success message
      const totalBoxes = transformedBoxes.reduce((sum: number, box: any) => sum + (box.quantity || 1), 0);
      toast({
        title: "Route Planner Data Loaded",
        description: `Loaded ${transformedBoxes.length} box types (${totalBoxes} total boxes) with preserved categories from Route Planner.`
      });

      // Load container settings if available
      if (containerSettings) {
        console.log('[Index] Loading container settings from Zustand transfer store:', containerSettings);
        setContainer(prev => ({
          ...prev,
          length: containerSettings.length,
          width: containerSettings.width,
          height: containerSettings.height,
          maxWeight: containerSettings.maxWeight || 28000,
          containerType: containerSettings.containerType || 'Standard'
        }));

        toast({
          title: "Vehicle Settings Loaded",
          description: "Vehicle dimensions automatically set from Route Planner."
        });
      }

      // Clear the transfer store after successful load (with delay for debugging)
      setTimeout(() => {
        console.log('[Index] Clearing transfer store after successful load');
        clearTransferStore();
      }, 1000);
    } else {
      // FALLBACK: Check for trip data from TripViewer (legacy localStorage)
      const tripContainer = localStorage.getItem('tripContainer');
      const tripBoxes = localStorage.getItem('tripBoxes');

      if (tripContainer && tripBoxes) {
        try {
          // Parse and set the container settings
          const containerData = JSON.parse(tripContainer);
          setContainer(prev => ({
            ...prev,
            length: containerData.length,
            width: containerData.width,
            height: containerData.height,
            maxWeight: containerData.maxWeight || 28000
          }));

          // Parse and set the boxes
          const boxesData = JSON.parse(tripBoxes);
          if (Array.isArray(boxesData) && boxesData.length > 0) {
            setBoxes(boxesData);
            setHasPrioritizedBoxes(true);
            loadedBoxesForAutoStart = true;

            // Show success message
            const totalBoxes = boxesData.reduce((sum: number, box: any) => sum + (box.quantity || 1), 0);
            toast({
              title: "Trip Data Loaded",
              description: `Loaded ${boxesData.length} box types (${totalBoxes} total boxes) from trip data.`
            });

            // Clean up the localStorage items
            localStorage.removeItem('tripContainer');
            localStorage.removeItem('tripBoxes');
          }
        } catch (error) {
          console.error("Error loading trip data:", error);
          toast({
            title: "Error Loading Trip Data",
            description: "Could not parse trip data.",
            variant: "destructive"
          });
          // Clean up in case of error
          localStorage.removeItem('tripContainer');
          localStorage.removeItem('tripBoxes');
        }
      } else {
        // Fall back to regular prioritized boxes if no trip data
        const prioritizedBoxesJson = localStorage.getItem('prioritizedBoxes');
        if (prioritizedBoxesJson) {
          try {
            const loadedBoxes = JSON.parse(prioritizedBoxesJson);
            if (Array.isArray(loadedBoxes) && loadedBoxes.length > 0) {
              setBoxes(loadedBoxes);
              setHasPrioritizedBoxes(true);
              loadedBoxesForAutoStart = true;
              toast({ title: "Box Data Loaded", description: `${loadedBoxes.length} box types loaded.` });
            }
          } catch (error) {
            console.error("Error loading prioritized boxes:", error);
            toast({ title: "Error Loading Box Data", description: "Could not parse box data.", variant: "destructive" });
          }
        }
      }
    }

    const containerSettingsJson = localStorage.getItem('prefilledContainerSettings');
    if (containerSettingsJson) {
      try {
        const prefilledContainer = JSON.parse(containerSettingsJson);
        setContainer(prevContainer => ({ ...prevContainer, ...prefilledContainer }));
        localStorage.removeItem('prefilledContainerSettings');
        toast({ title: "Vehicle Settings Loaded", description: "Vehicle dimensions automatically set." });
      } catch (error) {
        console.error("Error loading container settings:", error);
        toast({ title: "Error Loading Vehicle Settings", description: "Could not parse vehicle data.", variant: "destructive" });
      }
    }

    const autoStartFlag = localStorage.getItem('startOptimizationAfterLoad');
    if (autoStartFlag === 'true') {
      const source = localStorage.getItem('redirectToOptimizerSource');
      if (loadedBoxesForAutoStart) { // Crucially, check if boxes were loaded *in this effect pass*
        setIsReadyForAutoStart(true);
        setAutoStartSource(source);
        // Do NOT remove localStorage flags here; Effect 2 will do it after successful start
      } else {
        // No boxes were loaded for an intended auto-start, so clear flags and notify.
        localStorage.removeItem('startOptimizationAfterLoad');
        if (source) localStorage.removeItem('redirectToOptimizerSource');
        if (source) toast({ title: "Auto-Optimization Skipped", description: "No box data was found for auto-start.", variant: "destructive" });
      }
    }
  }, [prioritizedBoxes, containerSettings, clearTransferStore, toast, setBoxes, setContainer, setHasPrioritizedBoxes, setIsReadyForAutoStart, setAutoStartSource, location.state, setProcessedTrips]);

  // Effect 2: Trigger auto-optimization when ready
  useEffect(() => {
    if (isReadyForAutoStart) {
      if (boxes.length > 0) {
        handleOptimize(); // Start optimization without settings
        localStorage.removeItem('startOptimizationAfterLoad');
        if (autoStartSource) {
          localStorage.removeItem('redirectToOptimizerSource');
          toast({ title: "Optimization Auto-Started", description: `Cargo optimization initiated with data from ${autoStartSource}.`, duration: 3000 });
        }
      } else {
        // This case implies isReadyForAutoStart was true, but boxes became empty before this effect ran or boxes were never truly loaded.
        localStorage.removeItem('startOptimizationAfterLoad'); // Ensure flags are cleared
        if (autoStartSource) localStorage.removeItem('redirectToOptimizerSource');
        toast({ title: "Auto-Optimization Aborted", description: "Box data was not available when attempting to start.", variant: "destructive" });
      }
      setIsReadyForAutoStart(false); // Reset flag regardless of outcome
      setAutoStartSource(null);      // Reset source
    }
  }, [isReadyForAutoStart, boxes, handleOptimize, toast, autoStartSource, setIsReadyForAutoStart, setAutoStartSource]);
  
  // Save boxes to localStorage whenever they change
  useEffect(() => {
    if (boxes.length > 0) {
      localStorage.setItem('prioritizedBoxes', JSON.stringify(boxes));
    }
  }, [boxes]);

  // Reset optimization
  const handleReset = () => {
    setOptimizationResult(null);
    setOptimizationStats(null);
    setProgress(0);
  };
  
  // Add demo boxes
  const loadDemoBoxes = () => {
    const demoBoxes = getRandomBoxes(25);
    setBoxes(demoBoxes);

    toast({
      title: "Demo data loaded",
      description: "25 random boxes have been generated for optimization"
    });
  };

  // Handle trip visualization
  const handleVisualizeTrip = async () => {
    if (!selectedTripId) {
      toast({
        title: "No trip selected",
        description: "Please select a trip to visualize.",
        variant: "destructive"
      });
      return;
    }

    const selectedTrip = processedTrips.find(trip => trip.tripId === selectedTripId);
    if (!selectedTrip) {
      toast({
        title: "Trip not found",
        description: "Selected trip could not be found.",
        variant: "destructive"
      });
      return;
    }

    if (!selectedTrip.routePlannerResult || !selectedTrip.routePlannerResult.boxes) {
      toast({
        title: "Trip data incomplete",
        description: "Selected trip does not have route planner results.",
        variant: "destructive"
      });
      return;
    }

    setIsVisualizingTrip(true);

    try {
      // Set container data from trip
      if (selectedTrip.containerData) {
        setContainer(prev => ({
          ...prev,
          ...selectedTrip.containerData
        }));
      }

      // Transform route planner result boxes to optimizer format (keep original quantities)
      const transformedBoxes = selectedTrip.routePlannerResult.boxes.map((box, index) => ({
        id: `item-${index + 1}`, // Use simple item-X format instead of trip number
        length: box.dimensions.length,
        width: box.dimensions.width,
        height: box.dimensions.height,
        weight: box.weight,
        quantity: box.quantity || 1, // Keep the original quantity from the trip
        category: box.category || 'normal',
        destination: box.destination,
        priority: box.priority || 1,
        distance_km: box.distance_km,
        fragility: box.category === 'fragile' ? 'fragile' : 'normal',
        canRotate: true
      }));

      setBoxes(transformedBoxes);
      setHasPrioritizedBoxes(true);

      toast({
        title: "Trip Loaded Successfully",
        description: `Trip ${selectedTrip.tripId} loaded with ${transformedBoxes.length} prioritized boxes.`,
      });

      // Auto-start optimization
      setTimeout(() => {
        handleOptimize(gaSettings);
      }, 500);

    } catch (error) {
      console.error('Error visualizing trip:', error);
      toast({
        title: "Error",
        description: "Failed to load trip data for visualization.",
        variant: "destructive"
      });
    } finally {
      setIsVisualizingTrip(false);
    }
  };

  // Clear processed trips
  const clearProcessedTrips = () => {
    setProcessedTrips([]);
    setSelectedTripId('');
    localStorage.removeItem('processedTrips');
    toast({
      title: "Processed trips cleared",
      description: "All processed trip data has been removed."
    });
  };

  // Toggle handlers for visualization controls
  const handleToggleJerkSimulator = () => {
    setShowJerkSimulator(prev => !prev);
    toast({
      title: showJerkSimulator ? "Jerk Simulator Disabled" : "Jerk Simulator Enabled",
      description: showJerkSimulator
        ? "Physics simulation controls are now hidden"
        : "Physics simulation controls are now available in the visualization"
    });
  };

  const handleToggleCargoAnimation = () => {
    setShowCargoAnimation(prev => !prev);
    toast({
      title: showCargoAnimation ? "Cargo Animation Disabled" : "Cargo Animation Enabled",
      description: showCargoAnimation
        ? "Animation controls are now hidden"
        : "Animation controls are now available in the visualization"
    });
  };
  
  // Calculate placedBoxes for visualization
  const placedBoxes = optimizationResult ? optimizationResult.solution : boxes.map((box, index) => ({
    ...box,
    position: {
      x: (index % 3) * (box.length + 0.1),
      y: 0,
      z: Math.floor(index / 3) * (box.width + 0.1)
    }
  }));
  
  return (
    <Layout>
      <div className="space-y-8 max-w-[1600px] mx-auto">
        {/* Header Section */}
        <header className="flex flex-col md:flex-row justify-between items-center gap-4 bg-gray-50 dark:bg-mahindra-darkGray dark:text-white p-6 rounded-xl border border-mahindra-mediumGray dark:border-mahindra-darkGray/60 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="hidden md:block">
              <div className="bg-mahindra-red p-3 rounded-lg shadow-md">
                <Truck className="h-8 w-8 text-white" />
              </div>
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-2 text-mahindra-darkGray flex items-center gap-2">
                <span className="text-mahindra-red">Mahindra</span> <span className='dark:text-mahindra-white'>Cargo Optimizer</span>
              </h1>
              <p className="text-mahindra-darkGray/70 dark:text-white/80">
                Professional load planning and optimization using genetic algorithms for maximum efficiency
                {processedTrips.length > 0 ? (
                  <span className="block mt-1 text-sm text-mahindra-red font-medium">
                    {processedTrips.length} processed trip{processedTrips.length > 1 ? 's' : ''} available for visualization
                  </span>
                ) : (
                  <span className="block mt-1 text-sm text-gray-500">
                    Process trips from Trip Viewer to enable visualization
                  </span>
                )}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Processed Trips Selection */}
            {processedTrips.length > 0 && (
              <div className="flex items-center gap-2">
                <Select value={selectedTripId} onValueChange={setSelectedTripId}>
                  <SelectTrigger className="w-48 border-mahindra-red/20">
                    <SelectValue placeholder="Select a processed trip" />
                  </SelectTrigger>
                  <SelectContent>
                    {processedTrips.map((trip) => (
                      <SelectItem key={trip.tripId} value={trip.tripId}>
                        <div className="flex items-center gap-2">
                          <Truck className="h-4 w-4" />
                          <span>Trip {trip.tripId}</span>
                          {trip.status === 'error' && (
                            <Badge variant="destructive" className="text-xs">Error</Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  onClick={handleVisualizeTrip}
                  disabled={!selectedTripId || isVisualizingTrip}
                  className="bg-mahindra-red hover:bg-mahindra-red/90 text-white"
                >
                  {isVisualizingTrip ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Loading...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      Load
                    </div>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearProcessedTrips}
                  className="border-gray-300 text-gray-600 hover:bg-gray-50"
                  title="Clear all processed trips"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            {/* Debug info */}
           

            
            
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" className="rounded-full h-9 w-9 border-mahindra-darkGray/20 text-mahindra-darkGray hover:bg-mahindra-lightGray">
                    <HelpCircle className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" align="end" className="max-w-sm bg-white dark:bg-mahindra-darkGray dark:text-white border border-mahindra-mediumGray dark:border-mahindra-darkGray/60">
                  <p className="text-xs text-mahindra-darkGray">
                    Define boxes, set container dimensions, and run the optimization to find the best arrangement.
                    The algorithm will find solutions that maximize both volume utilization and number of boxes placed.
                    {hasPrioritizedBoxes && (
                      <span className="block mt-1 font-medium text-mahindra-warning">
                        Priority information is available for your boxes. Higher priority boxes (destinations further from origin) will be placed at the back of the container.
                      </span>
                    )}
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </header>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Controls */}
          <div className="space-y-6">
            <Card className="overflow-hidden border-none rounded-xl shadow-md bg-white dark:bg-mahindra-darkGray">
              <Tabs defaultValue="boxes" className="w-full" value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="w-full grid grid-cols-3 rounded-lg bg-mahindra-lightGray dark:bg-mahindra-darkGray/50 overflow-hidden p-1 m-1">
                  <TabsTrigger 
                    value="boxes" 
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-white data-[state=active]:text-mahindra-red dark:text-white/80 dark:data-[state=active]:text-mahindra-red data-[state=active]:shadow-sm rounded-sm border-r-0 py-3 transition-all duration-300 ease-in-out hover:bg-white/50 dark:hover:bg-mahindra-red/5 whitespace-nowrap text-sm font-medium"
                  >
                    <Package className="mr-2 h-4 w-4 flex-shrink-0" /> Cargo Boxes
                  </TabsTrigger>
                  <TabsTrigger 
                    value="container" 
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-white data-[state=active]:text-mahindra-red dark:text-white/80 dark:data-[state=active]:text-mahindra-red data-[state=active]:shadow-sm rounded-sm border-r-0 py-3 transition-all duration-300 ease-in-out hover:bg-white/50 dark:hover:bg-mahindra-red/5 whitespace-nowrap text-sm font-medium"
                  >
                    <Box className="mr-2 h-4 w-4 flex-shrink-0" /> Container Settings
                  </TabsTrigger>
                  <TabsTrigger 
                    value="trucks" 
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-white data-[state=active]:text-mahindra-red dark:text-white/80 dark:data-[state=active]:text-mahindra-red data-[state=active]:shadow-sm rounded-sm py-3 transition-all duration-300 ease-in-out hover:bg-white/50 dark:hover:bg-mahindra-red/5 whitespace-nowrap text-sm font-medium"
                  >
                    <Truck className="mr-2 h-4 w-4 flex-shrink-0" /> Best Truck
                  </TabsTrigger>
                </TabsList>
                
                <AnimatedTabsContent value="boxes" activeValue={activeTab} className="p-6 pt-5 m-0 border-t border-mahindra-mediumGray/20">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-semibold flex items-center gap-2 text-mahindra-darkGray">
                      <Package className="h-5 w-5 text-mahindra-red" />
                      <span className='dark:text-mahindra-white'>Cargo Boxes</span>
                      {hasPrioritizedBoxes && (
                        <Badge variant="outline" className="ml-2 text-xs font-normal bg-mahindra-warning/10 dark:bg-mahindra-warning/20 text-mahindra-red dark:text-mahindra-warning border-mahindra-red/20">
                          Priority Info Available
                        </Badge>
                      )}
                    </h2>
                  </div>
                  <BoxForm boxes={boxes} setBoxes={setBoxes} hasPrioritizedBoxes={hasPrioritizedBoxes} />
                </AnimatedTabsContent>
                
                <AnimatedTabsContent value="container" activeValue={activeTab} className="p-6 pt-5 m-0 border-t border-mahindra-mediumGray/20 dark:border-mahindra-darkGray/60">
                  <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-mahindra-darkGray">
                    <Box className="h-5 w-5 text-mahindra-red" />
                    Container Settings
                  </h2>
                  <ContainerSettings container={container} setContainer={setContainer} />
                </AnimatedTabsContent>
                
                <AnimatedTabsContent value="trucks" activeValue={activeTab} className="p-6 pt-5 m-0 border-t border-mahindra-mediumGray/20">
                  <TruckPredictor 
                    boxes={boxes} 
                    setContainer={setContainer} 
                    container={container} 
                    setOptimizationResult={setOptimizationResult}
                    setActiveTab={setActiveTab}
                  />
                </AnimatedTabsContent>
              </Tabs>
            </Card>
            
            <OptimizationControls
              onOptimize={handleOptimize}
              onReset={handleReset}
              isOptimizing={isOptimizing}
              progress={progress}
              optimizationStats={optimizationStats}
              currentJobId={currentJobId}
              showJerkSimulator={showJerkSimulator}
              onToggleJerkSimulator={handleToggleJerkSimulator}
              showCargoAnimation={showCargoAnimation}
              onToggleCargoAnimation={handleToggleCargoAnimation}
            />
            
            {/* Hidden component to run the genetic algorithm */}
            <GeneticAlgorithm
              boxes={boxes}
              container={container}
              isOptimizing={isOptimizing}
              setIsOptimizing={setIsOptimizing}
              setOptimizationResult={setOptimizationResult}
              setOptimizationStats={setOptimizationStats}
              setProgress={setProgress}
              setOptimizationTime={setOptimizationTime}
              setCurrentJobId={setCurrentJobId}
            />
          </div>
          
          {/* Right Column - Visualization and Results */}
          <div className="space-y-6">
            <Card 
              className="overflow-hidden border-none rounded-xl shadow-md relative" 
              style={{ height: '500px' }}
              ref={visualizationRef}
            >
              <CardContent className="p-0 h-full">
                {isOptimizing && (
                  <div className="absolute inset-0 bg-mahindra-white/95 dark:bg-mahindra-darkGray/95 backdrop-blur-sm z-10 flex items-center justify-center flex-col gap-6">
                    {/* Enhanced Circular Progress Indicator */}
                    <div className="flex items-center justify-center mb-6">
                      <div className="relative inline-block">
                        <CircularProgress
                          progress={progress}
                          size={140}
                          strokeWidth={14}
                          animated={true}
                          showPercentage={true}
                          color="#e31837"
                          backgroundColor="#e5e7eb"
                        />
                        {/* Circular glow effect - no square elements */}
                        <div
                          className="absolute inset-0 animate-pulse opacity-30 pointer-events-none"
                          style={{
                            width: '140px',
                            height: '140px',
                            borderRadius: '50%',
                            background: 'radial-gradient(circle, rgba(227, 24, 55, 0.15) 0%, rgba(227, 24, 55, 0.05) 50%, transparent 70%)',
                            filter: 'blur(8px)',
                            transform: 'scale(1.2)'
                          }}
                        ></div>
                      </div>
                    </div>

                    {/* Status Information */}
                    <div className="text-center space-y-3">
                      <h3 className="font-semibold text-2xl text-mahindra-darkGray dark:text-white">
                        Optimizing Cargo Arrangement
                      </h3>

                      <div className="flex items-center justify-center gap-4 text-sm text-mahindra-darkGray/80 dark:text-white/80">
                        <div className="flex items-center gap-2">
                          <LoadingSpinner size={16} />
                          <span>
                            Generation <span className="text-mahindra-red font-semibold">{optimizationStats?.generation || 0}</span>
                          </span>
                        </div>
                      </div>

                      {optimizationStats?.placedBoxes !== undefined && (
                        <p className="text-sm text-mahindra-darkGray/80 dark:text-white/80">
                          Boxes Placed: <span className="text-mahindra-red font-semibold">{optimizationStats?.placedBoxes || 0}</span>
                          {' / '}
                          <span className="font-semibold">{optimizationStats?.totalBoxes || boxes.length}</span>
                        </p>
                      )}

                      {/* Linear Progress Bar */}
                      <div className="w-80 mt-4">
                        <div className="flex justify-between text-xs text-mahindra-darkGray/60 dark:text-white/60 mb-1">
                          <span>Progress</span>
                          <span>{Math.round(progress)}%</span>
                        </div>
                        <Progress
                          value={progress}
                          className="h-3 bg-mahindra-lightGray/50 dark:bg-mahindra-darkGray/50"
                          style={{
                            background: 'linear-gradient(to right, #e61d2f ' + progress + '%, #f5f5f5 0%)'
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}
                
                {boxes.length > 0 ? (
                  <BoxVisualization
                    boxes={boxes}
                    container={container}
                    placedBoxes={placedBoxes}
                    onSceneReady={setSceneRef}
                    showJerkSimulator={showJerkSimulator}
                    showCargoAnimation={showCargoAnimation}
                  />
                ) : (
                  <div className="flex items-center justify-center h-full bg-mahindra-lightGray/50">
                    <div className="text-center p-8 rounded-lg bg-white/90 dark:bg-mahindra-darkGray/95 backdrop-blur-sm border border-mahindra-mediumGray/30 dark:border-mahindra-red/20 shadow-lg max-w-md mx-auto">
                      <div className="bg-mahindra-red/10 dark:bg-mahindra-red/20 h-24 w-24 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Package className="h-12 w-12 text-mahindra-red" />
                      </div>
                      <h3 className="text-xl font-medium mb-2 text-mahindra-darkGray dark:text-white">No Cargo Boxes Added</h3>
                      <p className="text-mahindra-darkGray/70 dark:text-white/80 mb-6">Add boxes to visualize the cargo arrangement in 3D</p>
                      <div className="flex justify-center">
                        {/* <Button 
                          onClick={loadDemoBoxes}
                          className="bg-mahindra-red hover:bg-mahindra-red/90 text-white shadow-md hover:shadow-lg transition-all flex items-center gap-2 px-6 py-5"
                          size="lg"
                        >
                          <Package className="mr-2 h-5 w-5" />
                          Load Demo Boxes
                        </Button> */}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <SummaryPanel
              boxes={boxes}
              container={container}
              optimizationResult={optimizationResult}
              optimizationTime={optimizationTime}
              threeSceneRef={sceneRef}
              hasPrioritizedBoxes={hasPrioritizedBoxes}
            />
          </div>
        </div>
        
        {/* Info section */}
        <Alert className="bg-white dark:bg-mahindra-darkGray border border-mahindra-mediumGray/30 dark:border-mahindra-red/30 rounded-xl shadow-sm">
          <AlertDescription className="flex items-start gap-4 p-2">
            <div className="shrink-0 bg-mahindra-red p-2.5 rounded-full shadow-sm">
              <HelpCircle className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-semibold mb-2 text-mahindra-darkGray dark:text-white text-lg">How Mahindra Load Optimization Works</p>
              <p className="text-sm text-mahindra-darkGray/80 dark:text-white/80 leading-relaxed">
                This professional tool leverages advanced Genetic Algorithms to determine the optimal arrangement for loading cargo boxes into containers.
                The system analyzes multiple factors including volume utilization, box fragility, weight distribution, and loading sequence to maximize space efficiency and ensure safe transport.
                {hasPrioritizedBoxes && (
                  <span className="block mt-2 p-2 bg-mahindra-warning/10 dark:bg-mahindra-warning/20 border-l-2 border-mahindra-warning rounded-r-sm">
                    <strong className="text-mahindra-darkGray dark:text-mahindra-red">Priority-based loading:</strong> Boxes with higher priority numbers (further destinations) will be placed at the back of the container for more efficient unloading sequence.
                  </span>
                )}
                <span className="block mt-2">
                  Our "Best Truck" feature can automatically analyze your cargo requirements and recommend the most suitable truck configuration from Mahindra's fleet options.
                </span>
              </p>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    </Layout>
  );
};

export default Index;
