import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, Truck, Eye, ArrowRightLeft } from "lucide-react";
import { geneticAPI } from "@/lib/api";
import { trucks } from "@/lib/truckData";
import { findOversizedBoxes } from "@/lib/boxUtils";

export const TruckPredictor = ({ boxes, setContainer, container, setOptimizationResult, setActiveTab }) => {
  const { toast } = useToast();
  const [isPredicting, setIsPredicting] = useState(false);
  const [result, setResult] = useState(null);
  const [selectedTruckId, setSelectedTruckId] = useState(null);

  const predictBestTruck = async () => {
    if (boxes.length === 0) {
      toast({
        title: "No boxes defined",
        description: "Please add at least one box before predicting a truck",
        variant: "destructive",
      });
      return;
    }

    setIsPredicting(true);
    setResult(null);

    try {
      // Normalize box data for validation
      const validBoxes = boxes.map(box => ({
        id: box.id,
        length: typeof box.length === 'number' ? box.length : parseFloat(box.length) || 0.1,
        width: typeof box.width === 'number' ? box.width : parseFloat(box.width) || 0.1,
        height: typeof box.height === 'number' ? box.height : parseFloat(box.height) || 0.1,
        weight: typeof box.weight === 'number' ? box.weight : parseFloat(box.weight) || 0,
        quantity: typeof box.quantity === 'number' ? box.quantity : parseInt(box.quantity) || 1,
        fragility: box.fragility || 'normal',
        canRotate: box.canRotate !== false
      }));
      
      // Call the API with maximum constraints
      const response = await geneticAPI.predictBestTruck(validBoxes, {
        populationSize: 100,
        generations: 200,
        crossoverRate: 1.0,
        mutationRate: 0.9
      });
      
      if (response.success) {
        setResult(response.data);
        setSelectedTruckId(response.data.bestTruck.id);
        toast({
          title: "Prediction successful",
          description: `Recommended: ${response.data.bestTruck.name}`,
          variant: "success",
        });
      } else {
        throw new Error(response.message || "Failed to predict best truck");
      }
    } catch (error) {
      console.error('Error during truck prediction:', error);
      toast({
        title: "Prediction failed",
        description: error.response?.data?.message || error.message,
        variant: "destructive",
      });
    } finally {
      setIsPredicting(false);
    }
  };

  // New function to visualize a specific truck
  const visualizeTruck = (truckId) => {
    if (!result) return;
    
    // Find the selected truck data
    const selectedTruck = result.allTrucks.find(truck => truck.id === truckId);
    if (!selectedTruck) return;
    
    // Find the matching truck data from our truck definitions to get dimensions
    const truckData = trucks.find(truck => truck.id === truckId);
    if (!truckData) return;

    // Save the current container settings before changing
    const previousContainer = { ...container };
    
    // Update container dimensions based on selected truck
    const updatedContainer = {
      length: truckData.length,
      width: truckData.width,
      height: truckData.height,
      maxWeight: truckData.maxWeight,
      // Add the loading option to comply with validation
      loadingOption: container.loadingOption || 'lifo'
    };
    
    // First update the container
    setContainer(updatedContainer);

    // Show loading toast
    toast({
      title: "Loading visualization",
      description: "Preparing visualization for the selected truck...",
    });

    // Normalize box data to make sure all required fields are present and properly formatted
    let validBoxes = boxes.map(box => {
      // Ensure box has all required fields in the proper format
      return {
        id: box.id,
        length: typeof box.length === 'number' ? box.length : parseFloat(box.length) || 0.1,
        width: typeof box.width === 'number' ? box.width : parseFloat(box.width) || 0.1,
        height: typeof box.height === 'number' ? box.height : parseFloat(box.height) || 0.1,
        weight: typeof box.weight === 'number' ? box.weight : parseFloat(box.weight) || 0,
        quantity: typeof box.quantity === 'number' ? box.quantity : parseInt(box.quantity) || 1,
        fragility: box.fragility || 'normal',
        canRotate: box.canRotate !== false
      };
    });
    
    // Check if any box is larger than the container
    const oversizedBoxes = findOversizedBoxes(validBoxes, updatedContainer);
    
    if (oversizedBoxes.length > 0) {
      // Filter out oversized boxes instead of showing an error
      const fittingBoxes = validBoxes.filter(box => !oversizedBoxes.includes(box));
      validBoxes = fittingBoxes;
      
      toast({
        title: "Some boxes are too large",
        description: `${oversizedBoxes.length} box(es) are larger than the container and will be excluded from visualization`,
        variant: "warning",
      });
      
      // If all boxes are oversized, show a message and return
      if (fittingBoxes.length === 0) {
        toast({
          title: "Visualization failed",
          description: "All boxes are larger than the container. Please adjust box dimensions or select a larger truck.",
          variant: "destructive",
        });
        // Restore original container settings
        setContainer(previousContainer);
        return;
      }
    }
    
    // Check if we need to limit the boxes for synchronous processing
    const useAsyncApi = validBoxes.length > 20;
    
    // If too many boxes, either limit them or use async API
    if (useAsyncApi) {
      // Option 1: Limit the boxes to 20 for visualization
      validBoxes = validBoxes.slice(0, 20); 
      
      toast({
        title: "Limiting visualization",
        description: "Showing only the first 20 boxes for better performance",
        variant: "warning",
      });
      
      // Option 2: Use the asynchronous API (uncomment this if you prefer async)
      // handleAsyncVisualization(validBoxes, updatedContainer);
      // return; // Early return if using async approach
    }
    
    // Define optimization settings with smaller generations for sync processing
    const optimizationSettings = {
      populationSize: 20,
      generations: 15, // Reduced from 20 to ensure we stay under the limit
      crossoverRate: 0.7,
      mutationRate: 0.2
    };

    // Trigger optimization with updated container
    geneticAPI.optimizeSync(validBoxes, updatedContainer, optimizationSettings)
    .then(response => {
      if (response.success) {
        // Update the optimization result to show visualization
        setOptimizationResult({
          solution: response.data.solution || [],
          unplacedBoxes: response.data.unplacedBoxes || [],
          fitness: response.data.fitness,
          fitnessDetails: response.data.fitnessDetails,
          loadingSequence: response.data.loadingSequence || []
        });
        
        toast({
          title: "Visualization loaded",
          description: `Showing ${truckData.name} with ${response.data.solution.length} boxes placed`,
          variant: "success",
        });
        
        // Switch to the visualization tab
        setTimeout(() => {
          setActiveTab && setActiveTab("container");
        }, 300);
      }
    })
    .catch(error => {
      console.error('Error during visualization:', error);
      console.error('Error details:', error.response?.data);
      
      if (error.response?.data?.message?.includes('too large for synchronous processing')) {
        // If still getting the "too large" error, try the async approach
        handleAsyncVisualization(validBoxes, updatedContainer);
      } else {
        toast({
          title: "Visualization failed",
          description: error.response?.data?.errors?.[0] || "Failed to generate visualization for the selected truck",
          variant: "destructive",
        });
        // Restore original container settings
        setContainer(previousContainer);
      }
    });
  };
  
  // Handle the asynchronous optimization for visualization
  const handleAsyncVisualization = async (boxes, container) => {
    try {
      // Start asynchronous optimization job
      const startResponse = await geneticAPI.startOptimization(boxes, container, {
        populationSize: 20,
        generations: 20,
        crossoverRate: 0.7,
        mutationRate: 0.2
      });
      
      if (!startResponse.success) {
        throw new Error(startResponse.message || "Failed to start optimization");
      }
      
      const jobId = startResponse.data.id;
      
      // Show progress toast
      toast({
        title: "Processing visualization",
        description: "This may take a moment for larger cargo sets...",
        variant: "info",
        duration: 5000,
      });
      
      // Poll for results
      let completed = false;
      let attempts = 0;
      
      while (!completed && attempts < 30) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
        
        const statusResponse = await geneticAPI.getJobStatus(jobId);
        
        if (statusResponse.data.status === 'completed') {
          completed = true;
          
          // Get the results
          const resultResponse = await geneticAPI.getJobResult(jobId);
          
          if (resultResponse.success) {
            // Update the optimization result to show visualization
            setOptimizationResult({
              solution: resultResponse.data.result.solution || [],
              unplacedBoxes: resultResponse.data.result.unplacedBoxes || [],
              fitness: resultResponse.data.result.fitness,
              fitnessDetails: resultResponse.data.result.fitnessDetails,
              loadingSequence: resultResponse.data.result.loadingSequence || []
            });
            
            toast({
              title: "Visualization loaded",
              description: `Showing arrangement with ${resultResponse.data.result.solution.length} boxes placed`,
              variant: "success",
            });
            
            // Switch to the visualization tab
            setTimeout(() => {
              setActiveTab && setActiveTab("container");
            }, 300);
          }
        } else if (statusResponse.data.status === 'failed') {
          throw new Error("Optimization job failed");
        }
        
        attempts++;
      }
      
      if (!completed) {
        throw new Error("Optimization timed out");
      }
    } catch (error) {
      console.error('Error during async visualization:', error);
      toast({
        title: "Visualization failed",
        description: error.message || "Failed to generate visualization for the selected truck",
        variant: "destructive",
      });
      // Restore original container settings if needed
    }
  };

  const handleSelectTruck = (truckId) => {
    setSelectedTruckId(truckId);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Predict Best Truck</h3>
        <Button 
          onClick={predictBestTruck}
          disabled={isPredicting || boxes.length === 0}
        >
          {isPredicting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Predicting...
            </>
          ) : (
            <>
              <Truck className="mr-2 h-4 w-4" />
              Find Best Truck
            </>
          )}
        </Button>
      </div>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>Recommended Truck</CardTitle>
            <CardDescription>Best truck for your cargo</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="font-bold text-lg">{result.bestTruck.name}</div>
                <div className="text-sm text-muted-foreground">
                  Fit: {result.placedBoxes}/{result.totalBoxes} boxes ({(result.volumeUtilization).toFixed(2)}% volume)
                </div>
              </div>
              
              <div className="text-sm space-y-1">
                <div>Dimensions: {result.bestTruck.length}m × {result.bestTruck.width}m × {result.bestTruck.height}m</div>
                <div>Max Weight: {result.bestTruck.maxWeight.toLocaleString()} kg</div>
                <div>Total Weight: {result.totalWeight.toLocaleString()} kg of {result.bestTruck.maxWeight.toLocaleString()} kg ({(result.weightUtilization).toFixed(2)}%)</div>
              </div>

              <Button 
                onClick={() => visualizeTruck(result.bestTruck.id)} 
                className="w-full mt-4"
                variant="secondary"
              >
                <Eye className="mr-2 h-4 w-4" />
                View Visualization
              </Button>
              
              {result.allTrucks && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium mb-2">All Trucks Comparison</h4>
                  <div className="space-y-2">
                    {result.allTrucks.map((truck) => (
                      <div 
                        key={truck.id} 
                        className={`text-xs p-2 rounded-md ${
                          truck.id === result.bestTruck.id ? 'bg-primary/10 border border-primary/20' : 'bg-muted'
                        }`}
                      >
                        <div className="flex justify-between mb-1">
                          <span>{truck.name}</span>
                          <span>{truck.placedBoxes}/{result.totalBoxes} boxes - {(truck.volumeUtilization).toFixed(2)}% volume</span>
                        </div>
                        {truck.id !== result.bestTruck.id && (
                          <div className="flex justify-end mt-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 px-2 text-xs"
                              onClick={() => visualizeTruck(truck.id)}
                            >
                              <Eye className="mr-1 h-3 w-3" />
                              Visualize
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TruckPredictor; 