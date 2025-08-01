import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Package,
  Plus,
  Trash2,
  Play,
  Save,
  ArrowRight,
  AlertTriangle,
  CheckCircle,
  Loader2
} from "lucide-react";
import { useRoutePlannerStore, PALLET_TYPES } from "@/stores/routePlannerStore";
import { geneticAPI } from "@/lib/api";
import PalletVisualization from "./PalletVisualization";

// Sequential ID counter for pallet boxes (persistent across component renders)
let palletBoxIdCounter = 1;

// Function to generate sequential pallet box IDs
const generatePalletBoxId = () => {
  return `item-${palletBoxIdCounter++}`;
};

export const PalletPlanner = ({ onProceedToContainer }) => {
  const { toast } = useToast();
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [newBox, setNewBox] = useState({
    length: '',
    width: '',
    height: '',
    weight: '',
    quantity: 1,
    fragility: 'normal'
  });

  const {
    selectedPalletType,
    currentPalletBoxes,
    plannedPallets,
    currentPalletOptimization,
    setSelectedPalletType,
    addBoxToPallet,
    removeBoxFromPallet,
    clearCurrentPalletBoxes,
    setCurrentPalletOptimization,
    savePlannedPallet,
    removePlannedPallet,
    getAllLoadingUnits
  } = useRoutePlannerStore();

  const currentPalletSpec = PALLET_TYPES[selectedPalletType];

  // Calculate current pallet statistics
  const currentPalletStats = {
    totalWeight: currentPalletBoxes.reduce((sum, box) => sum + (box.weight * box.quantity), 0),
    totalVolume: currentPalletBoxes.reduce((sum, box) => 
      sum + (box.dimensions.length * box.dimensions.width * box.dimensions.height * box.quantity), 0),
    palletVolume: currentPalletSpec.length * currentPalletSpec.width * currentPalletSpec.maxStackHeight,
    isOverWeight: false,
    isOverVolume: false
  };

  currentPalletStats.isOverWeight = currentPalletStats.totalWeight > currentPalletSpec.maxWeight;
  currentPalletStats.isOverVolume = currentPalletStats.totalVolume > currentPalletStats.palletVolume;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewBox(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddBox = () => {
    // Validate inputs
    const length = parseFloat(newBox.length);
    const width = parseFloat(newBox.width);
    const height = parseFloat(newBox.height);
    const weight = parseFloat(newBox.weight);
    const quantity = parseInt(newBox.quantity);

    if (!length || !width || !height || !weight || !quantity) {
      toast({
        title: "Invalid input",
        description: "Please fill in all box dimensions and weight.",
        variant: "destructive"
      });
      return;
    }

    // Check if box fits on pallet
    if (length > currentPalletSpec.length || width > currentPalletSpec.width) {
      toast({
        title: "Box too large",
        description: `Box dimensions exceed pallet size (${currentPalletSpec.length}m × ${currentPalletSpec.width}m)`,
        variant: "destructive"
      });
      return;
    }

    const boxToAdd = {
      id: generatePalletBoxId(),
      dimensions: { length, width, height },
      weight,
      quantity,
      fragility: newBox.fragility,
      type: 'box',
      canRotate: true
    };

    addBoxToPallet(boxToAdd);

    // Reset form
    setNewBox({
      length: '',
      width: '',
      height: '',
      weight: '',
      quantity: 1,
      fragility: 'normal'
    });

    toast({
      title: "Box added",
      description: `Added ${quantity} box(es) to current pallet`
    });
  };

  const handleOptimizePallet = async () => {
    if (currentPalletBoxes.length === 0) {
      toast({
        title: "No boxes to optimize",
        description: "Add some boxes to the pallet first.",
        variant: "destructive"
      });
      return;
    }

    setIsOptimizing(true);

    try {
      // Validate pallet specification
      if (!currentPalletSpec) {
        throw new Error('No pallet specification available. Please select a pallet type.');
      }

      // Create a virtual container representing the pallet with validation
      const palletContainer = {
        length: currentPalletSpec.length || 1.2,
        width: currentPalletSpec.width || 0.8,
        height: currentPalletSpec.maxStackHeight || 2.0
      };

      // Validate pallet container dimensions
      if (palletContainer.length <= 0 || palletContainer.width <= 0 || palletContainer.height <= 0) {
        throw new Error('Invalid pallet dimensions. Please check pallet specification.');
      }

      // Prepare boxes for optimization with validation
      const boxesForOptimization = currentPalletBoxes.map(box => {
        // Validate box data structure
        if (!box || !box.id) {
          throw new Error('Invalid box data found. Missing box ID.');
        }

        if (!box.dimensions) {
          throw new Error(`Box ${box.id} is missing dimensions data.`);
        }

        const dimensions = box.dimensions;
        if (typeof dimensions.length !== 'number' || typeof dimensions.width !== 'number' || typeof dimensions.height !== 'number') {
          throw new Error(`Box ${box.id} has invalid dimension values.`);
        }

        if (dimensions.length <= 0 || dimensions.width <= 0 || dimensions.height <= 0) {
          throw new Error(`Box ${box.id} has invalid dimensions. All dimensions must be greater than 0.`);
        }

        return {
          id: box.id,
          length: dimensions.length,
          width: dimensions.width,
          height: dimensions.height,
          weight: box.weight || 0,
          fragility: box.fragility || 'normal',
          canRotate: box.canRotate !== false,
          quantity: box.quantity || 1
        };
      });

      // Calculate total boxes after quantity expansion
      const totalBoxCount = boxesForOptimization.reduce((sum, box) => sum + (box.quantity || 1), 0);

      if (totalBoxCount === 0) {
        throw new Error('No boxes to optimize. Please check box quantities.');
      }

      console.log(`Starting pallet optimization with ${boxesForOptimization.length} box types (${totalBoxCount} total boxes)`);
      console.log('Pallet container:', palletContainer);
      console.log('Boxes for optimization:', boxesForOptimization);

      let response;

      // Use synchronous optimization for small problems, asynchronous for larger ones
      if (totalBoxCount <= 15) {
        // Use synchronous optimization for small pallet problems
        response = await geneticAPI.optimizeCargo(boxesForOptimization, palletContainer, {
          populationSize: 30,
          generations: 50,
          crossoverRate: 0.7,
          mutationRate: 0.3
        });
      } else {
        // Use asynchronous optimization for larger problems
        const startResponse = await geneticAPI.startOptimization(boxesForOptimization, palletContainer, {
          populationSize: 50,
          generations: 100,
          crossoverRate: 0.7,
          mutationRate: 0.3
        });

        if (!startResponse || !startResponse.success) {
          throw new Error(startResponse?.message || "Failed to start optimization");
        }

        // Validate response structure and extract job ID
        if (!startResponse.data || !startResponse.data.id) {
          console.error('Invalid startResponse structure:', startResponse);
          throw new Error("Invalid response from optimization service - missing job ID");
        }

        const jobId = startResponse.data.id;

        // Poll for completion
        let completed = false;
        let attempts = 0;
        const maxAttempts = 60; // 60 seconds timeout

        while (!completed && attempts < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
          attempts++;

          const statusResponse = await geneticAPI.getJobStatus(jobId);

          // Validate status response structure
          if (!statusResponse || !statusResponse.data || !statusResponse.data.status) {
            console.warn('Invalid status response:', statusResponse);
            continue; // Skip this iteration and try again
          }

          if (statusResponse.data.status === 'completed') {
            completed = true;
            const resultResponse = await geneticAPI.getJobResult(jobId);

            // Validate result response
            if (!resultResponse) {
              throw new Error('Failed to retrieve optimization result');
            }

            response = resultResponse;
          } else if (statusResponse.data.status === 'failed') {
            throw new Error('Optimization job failed');
          }
          // Continue polling for other statuses (running, pending, etc.)
        }

        if (!completed) {
          throw new Error('Optimization timed out');
        }
      }

      // Validate final response
      if (!response) {
        throw new Error('No response received from optimization service');
      }

      if (response.success) {
        const result = response.data?.result || response.data;

        // Validate optimization result structure
        if (!result) {
          throw new Error('No optimization result data received');
        }

        setCurrentPalletOptimization(result);

        // Safe access to result properties with defaults
        const placedBoxes = result.placedBoxes || 0;
        const totalBoxes = result.totalBoxes || 0;

        toast({
          title: "Pallet optimized",
          description: `Placed ${placedBoxes}/${totalBoxes} boxes on pallet`
        });
      } else {
        throw new Error(response.message || 'Optimization failed');
      }

    } catch (error) {
      console.error('Pallet optimization error:', error);
      toast({
        title: "Optimization failed",
        description: error.message || "Failed to optimize pallet layout",
        variant: "destructive"
      });
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleSavePallet = () => {
    if (!currentPalletOptimization) {
      toast({
        title: "No optimization result",
        description: "Please optimize the pallet first.",
        variant: "destructive"
      });
      return;
    }

    savePlannedPallet();
    toast({
      title: "Pallet saved",
      description: "Planned pallet has been saved successfully"
    });
  };

  const handleProceedToContainer = () => {
    const loadingUnits = getAllLoadingUnits();
    
    if (loadingUnits.length === 0) {
      toast({
        title: "No loading units",
        description: "Please create some planned pallets or add individual boxes first.",
        variant: "destructive"
      });
      return;
    }

    onProceedToContainer?.(loadingUnits);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-mahindra-red mb-2">Pallet Planning</h2>
        <p className="text-muted-foreground">
          Plan box arrangements on individual pallets before container loading optimization.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Pallet Configuration */}
        <div className="space-y-6">
          {/* Pallet Type Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Pallet Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="palletType">Pallet Type</Label>
                <Select value={selectedPalletType} onValueChange={setSelectedPalletType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PALLET_TYPES).map(([key, pallet]) => (
                      <SelectItem key={key} value={key}>
                        {pallet.name} ({pallet.length}m × {pallet.width}m)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Dimensions:</span>
                  <p>{currentPalletSpec.length}m × {currentPalletSpec.width}m × {currentPalletSpec.height}m</p>
                </div>
                <div>
                  <span className="font-medium">Max Weight:</span>
                  <p>{currentPalletSpec.maxWeight} kg</p>
                </div>
                <div>
                  <span className="font-medium">Max Stack Height:</span>
                  <p>{currentPalletSpec.maxStackHeight}m</p>
                </div>
                <div>
                  <span className="font-medium">Available Volume:</span>
                  <p>{(currentPalletStats.palletVolume).toFixed(2)} m³</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Add Box Form */}
          <Card>
            <CardHeader>
              <CardTitle>Add Box to Pallet</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="length">Length (m)</Label>
                  <Input
                    id="length"
                    name="length"
                    type="number"
                    step="0.01"
                    value={newBox.length}
                    onChange={handleInputChange}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="width">Width (m)</Label>
                  <Input
                    id="width"
                    name="width"
                    type="number"
                    step="0.01"
                    value={newBox.width}
                    onChange={handleInputChange}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="height">Height (m)</Label>
                  <Input
                    id="height"
                    name="height"
                    type="number"
                    step="0.01"
                    value={newBox.height}
                    onChange={handleInputChange}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input
                    id="weight"
                    name="weight"
                    type="number"
                    step="0.1"
                    value={newBox.weight}
                    onChange={handleInputChange}
                    placeholder="0.0"
                  />
                </div>
                <div>
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    value={newBox.quantity}
                    onChange={handleInputChange}
                  />
                </div>
                <div>
                  <Label htmlFor="fragility">Fragility</Label>
                  <Select value={newBox.fragility} onValueChange={(value) => setNewBox(prev => ({ ...prev, fragility: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="fragile">Fragile</SelectItem>
                      <SelectItem value="sturdy">Sturdy</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button onClick={handleAddBox} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Add Box to Pallet
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Current Pallet Status & Visualization */}
        <div className="space-y-6">
          {/* Current Pallet Statistics */}
          <Card>
            <CardHeader>
              <CardTitle>Current Pallet Status</CardTitle>
              <CardDescription>
                {currentPalletBoxes.length > 0 ?
                  `${currentPalletBoxes.length} box types on ${currentPalletSpec.name}` :
                  'No boxes added yet'
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold">{currentPalletBoxes.length}</div>
                  <div className="text-sm text-muted-foreground">Box Types</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold">
                    {currentPalletBoxes.reduce((sum, box) => sum + box.quantity, 0)}
                  </div>
                  <div className="text-sm text-muted-foreground">Total Boxes</div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Weight:</span>
                  <span className={currentPalletStats.isOverWeight ? "text-red-600 font-bold" : ""}>
                    {currentPalletStats.totalWeight.toFixed(1)} / {currentPalletSpec.maxWeight} kg
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Volume:</span>
                  <span className={currentPalletStats.isOverVolume ? "text-red-600 font-bold" : ""}>
                    {currentPalletStats.totalVolume.toFixed(2)} / {currentPalletStats.palletVolume.toFixed(2)} m³
                  </span>
                </div>
              </div>

              {(currentPalletStats.isOverWeight || currentPalletStats.isOverVolume) && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <span className="text-sm text-red-700">
                    Pallet exceeds {currentPalletStats.isOverWeight ? 'weight' : 'volume'} limits
                  </span>
                </div>
              )}

              <div className="flex gap-2">
                <Button 
                  onClick={handleOptimizePallet} 
                  disabled={currentPalletBoxes.length === 0 || isOptimizing}
                  className="flex-1"
                >
                  {isOptimizing ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4 mr-2" />
                  )}
                  Optimize Layout
                </Button>
                
                <Button 
                  onClick={handleSavePallet}
                  disabled={!currentPalletOptimization}
                  variant="outline"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Pallet
                </Button>
              </div>

              {currentPalletOptimization && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="font-medium text-green-800">Optimization Complete</span>
                  </div>
                  <div className="text-sm text-green-700">
                    Placed {currentPalletOptimization.placedBoxes}/{currentPalletOptimization.totalBoxes} boxes
                    ({(currentPalletOptimization.fitnessDetails?.volumeUtilization || 0).toFixed(1)}% utilization)
                  </div>
                </div>
              )}

              <Button 
                onClick={() => clearCurrentPalletBoxes()}
                variant="outline"
                className="w-full"
                disabled={currentPalletBoxes.length === 0}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Clear Current Pallet
              </Button>
            </CardContent>
          </Card>

          {/* 3D Pallet Visualization */}
          {(currentPalletBoxes.length > 0 || currentPalletOptimization) && (
            <PalletVisualization
              palletSpec={currentPalletSpec}
              optimizationResult={currentPalletOptimization}
              boxes={currentPalletBoxes}
              title={currentPalletOptimization ? "Optimized Pallet Layout" : "Current Pallet Preview"}
              height={300}
            />
          )}
        </div>
      </div>

      {/* Saved Pallets Section */}
      {plannedPallets.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold">Saved Planned Pallets ({plannedPallets.length})</h3>
            <Button
              variant="outline"
              onClick={() => {
                // Navigate to configuration tab or show modal
                toast({
                  title: "View All Pallets",
                  description: "Switch to 'View Configurations' tab to see all saved pallets"
                });
              }}
            >
              View All Pallets
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plannedPallets.slice(0, 3).map((pallet, index) => (
              <Card key={pallet.id} className="border-l-4 border-l-green-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    Pallet {index + 1} - {pallet.palletSpec.name}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {pallet.boxes.length} box types • {pallet.totalWeight.toFixed(1)} kg
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center justify-between text-sm">
                    <span>Utilization:</span>
                    <span className="font-medium">
                      {pallet.optimizationResult?.fitnessDetails?.volumeUtilization?.toFixed(1) || 0}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-1">
                    <span>Boxes Placed:</span>
                    <span className="font-medium">
                      {pallet.optimizationResult?.placedBoxes || 0}/{pallet.optimizationResult?.totalBoxes || 0}
                    </span>
                  </div>

                  <div className="flex gap-2 mt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      onClick={() => {
                        // Switch to configuration tab and show this pallet
                        toast({
                          title: "Switching to 3D view",
                          description: "Opening saved pallets tab with 3D visualization"
                        });
                        // You could add navigation logic here
                      }}
                    >
                      View 3D
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      onClick={() => removePlannedPallet(pallet.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {plannedPallets.length > 3 && (
            <div className="text-center mt-4">
              <p className="text-sm text-muted-foreground">
                And {plannedPallets.length - 3} more pallets.
                <Button variant="link" className="p-0 h-auto ml-1">
                  View all in configurations tab
                </Button>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PalletPlanner;
