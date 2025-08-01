import React, { useState } from 'react';
import { useToast } from "@/components/ui/use-toast";
import {geneticAPI} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, MapPin, PackageCheck, ArrowDownUp, Trash2, Plus, Package, ArrowRightToLine, Route, Clock, Target, Truck, Calculator, Zap, Map, Brain, Leaf } from "lucide-react";
import Layout from "@/components/layout/Layout.jsx";
import { useNavigate, useLocation } from "react-router-dom";
import RouteMap from "@/components/visualization/RouteMap";
import EnvironmentalImpact from "@/components/visualization/EnvironmentalImpact";
import { useRoutePlannerStore, useTransferStore } from "../stores/routePlannerStore";

const RoutePlanner = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Zustand store
  const {
    origin,
    boxes,
    loading,
    result,
    tripId,
    containerData,
    vehicleInfo,
    setOrigin,
    setLoading,
    setResult,
    addBox,
    removeBox,
    updateBox,
    initializeBoxes,
    getPrioritizedBoxes,
    clearPrioritizedData
  } = useRoutePlannerStore();

  const { setPrioritizedBoxes, setContainerSettings } = useTransferStore();

  interface Box {
    destination: string;
    dimensions: { length: number; width: number; height: number };
    weight: number;
    quantity: number;
    category: string;
    distance_km?: number;
  }

  interface RouteResult {
    boxes: Box[];
    totalDistance?: number;
    routeDetails?: object;
    truck_origin?: string;
  }

  // Initialize from Zustand store on component mount
  React.useEffect(() => {
    console.log('[RoutePlanner] Component mounted, checking store state...');
    console.log('[RoutePlanner] Store origin:', origin);
    console.log('[RoutePlanner] Store boxes:', JSON.stringify(boxes, null, 2));
    console.log('[RoutePlanner] Store containerData:', JSON.stringify(containerData, null, 2));
    console.log('[RoutePlanner] Store tripId:', tripId);

    // If we have data from TripViewer in the store, we're good to go
    // The store already has the data from TripViewerPage
    if (boxes.length === 0 || (boxes.length === 1 && !boxes[0].destination)) {
      console.log('[RoutePlanner] No valid boxes in store, checking location.state...');

      // Fallback to location.state if store is empty (direct navigation)
      const { boxes: boxesFromViewer, container: containerFromViewer, tripId: tripIdFromState } = location.state || {};

      if (boxesFromViewer && Array.isArray(boxesFromViewer) && boxesFromViewer.length > 0) {
        console.log('[RoutePlanner] Found boxes in location.state, initializing store...');
        const transformedBoxes = boxesFromViewer.map((box: any, index: number) => ({
          id: box.id || `item-${index + 1}`,
          destination: box.destination || "",
          dimensions: {
            length: parseFloat(String(box.length)) || 0,
            width: parseFloat(String(box.width)) || 0,
            height: parseFloat(String(box.height)) || 0,
          },
          weight: parseFloat(String(box.weight)) || 0,
          category: box.category || 'normal',
          quantity: (typeof box.quantity === 'number' && !isNaN(box.quantity) && box.quantity >= 0) ? box.quantity : (parseInt(String(box.quantity), 10) >= 0 ? parseInt(String(box.quantity), 10) : 1),
        }));
        initializeBoxes(transformedBoxes);
      }

      if (containerFromViewer && !containerData) {
        console.log('[RoutePlanner] Found container in location.state, setting in store...');
        if (containerFromViewer.source) {
          setOrigin(containerFromViewer.source);
        }
      }
    }
  }, [location.state, boxes, containerData, origin, tripId, setOrigin, initializeBoxes]);

  const handleAddBox = () => {
    addBox();
  };

  const handleRemoveBox = (index: number) => {
    removeBox(index);
  };

  const handleBoxChange = (index: number, field: string, value: string | number) => {
    updateBox(index, field, value);
  };

  // Function to transfer prioritized boxes to home page using Zustand store
  const transferBoxesToHomePage = () => {
    if (!result || !result.boxes || result.boxes.length === 0) {
      toast({
        title: "Error",
        description: "No prioritized boxes available to transfer",
        variant: "destructive",
      });
      return;
    }

    // Use the Zustand store method to get prioritized boxes with preserved categories
    const prioritizedBoxes = getPrioritizedBoxes();
    console.log('[RoutePlanner] Prioritized boxes to transfer:', prioritizedBoxes);
    console.log('[RoutePlanner] Sample box structure:', prioritizedBoxes[0]);

    if (prioritizedBoxes.length === 0) {
      toast({
        title: "Error",
        description: "Failed to process prioritized boxes",
        variant: "destructive",
      });
      return;
    }

    // Prepare container settings for the Load Optimizer
    const containerSettings = containerData ? {
      length: containerData.length,
      width: containerData.width,
      height: containerData.height,
      maxWeight: containerData.maxWeight || 20000,
      containerType: containerData.containerType || containerData.type || 'Standard',
    } : null;

    console.log('[RoutePlanner] Container settings to transfer:', containerSettings);

    // Use Zustand transfer store instead of localStorage
    setPrioritizedBoxes(prioritizedBoxes);
    if (containerSettings) {
      setContainerSettings(containerSettings);
    }

    console.log('[RoutePlanner] Data transferred to Zustand store');

    // Count total boxes (including quantities)
    const totalBoxCount = prioritizedBoxes.reduce((sum: number, box: any) => sum + (box.quantity || 1), 0);

    toast({
      title: "Success",
      description: `${prioritizedBoxes.length} box types (${totalBoxCount} total boxes) transferred to Load Optimizer`,
    });

    // Navigate to the Load Optimizer first, then clear data
    navigate('/cargo-optimizer');

    // Clear the route planner result after navigation (with a small delay)
    setTimeout(() => {
      clearPrioritizedData();
    }, 100);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate input
    if (!origin.trim()) {
      toast({
        title: "Error",
        description: "Origin location is required",
        variant: "destructive",
      });
      return;
    }
    
    const invalidBoxes = boxes.filter(box => !box.destination.trim());
    if (invalidBoxes.length > 0) {
      toast({
        title: "Error",
        description: "All boxes must have a destination",
        variant: "destructive",
      });
      return;
    }
    
    // Validate dimensions and weight
    const invalidDimensions = boxes.filter(box => 
      !box.dimensions.length || !box.dimensions.width || !box.dimensions.height
    );
    if (invalidDimensions.length > 0) {
      toast({
        title: "Error",
        description: "All boxes must have valid dimensions",
        variant: "destructive",
      });
      return;
    }
    
    const invalidWeight = boxes.filter(box => !box.weight);
    if (invalidWeight.length > 0) {
      toast({
        title: "Error",
        description: "All boxes must have a valid weight",
        variant: "destructive",
      });
      return;
    }
    
    setLoading(true);
    try {
      // Make the API call with proper error handling using the api client
      const apiResult = await geneticAPI.calculatePriorities(origin, boxes);

      if (apiResult && apiResult.boxes) {
        console.log('[RoutePlanner] API Response:', apiResult);
        console.log('[RoutePlanner] Original boxes sent to API:', boxes);
        setResult(apiResult);
        toast({
          title: "Success",
          description: `Calculated priorities for ${apiResult.boxes.length} boxes`,
        });
      } else {
        throw new Error("Invalid response format from server");
      }
    } catch (error: any) {
      console.error("Error calculating priorities:", error);
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to calculate priorities. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 text-mahindra-red">Route-Based Priority Optimization</h1>
          <p className="text-muted-foreground">
            Optimize truck loading by prioritizing boxes based on their delivery routes.
            Boxes with closer destinations will be assigned higher priority and placed near the truck gate.
          </p>
          {(tripId || vehicleInfo) && (
            <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-4 text-sm">
                {tripId && (
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-blue-600" />
                    <span className="text-blue-800">Trip ID: <strong>{tripId}</strong></span>
                  </div>
                )}
                {vehicleInfo && (
                  <>
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 text-blue-600" />
                      <span className="text-blue-800">Vehicle: <strong>{vehicleInfo.vehicleNumber}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-blue-800">Type: <strong>{vehicleInfo.vehicleType}</strong></span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle>Truck & Cargo Details</CardTitle>
              <CardDescription>
                Enter your truck's origin and cargo destination details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit}>
                <div className="mb-6">
                  <Label htmlFor="origin" className="flex items-center gap-2 mb-2">
                    <MapPin className="h-4 w-4" />
                    Truck Origin Location
                  </Label>
                  <Input
                    id="origin"
                    placeholder="e.g. Delhi or pincode"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="mb-4"
                  />
                </div>

                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="flex items-center gap-2">
                      <PackageCheck className="h-4 w-4" />
                      Cargo Boxes
                    </Label>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      onClick={handleAddBox}
                      className="flex items-center gap-1"
                    >
                      <Plus className="h-3 w-3" /> Add Box
                    </Button>
                  </div>

                  {boxes.map((box, index) => (
                    <div key={index} className="bg-muted/30 p-4 rounded-md mb-3">
                      <div className="flex justify-between items-center mb-2">
                        <h4 className="font-medium">Box {index + 1}</h4>
                        {boxes.length > 1 && (
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleRemoveBox(index)}
                            className="h-8 w-8 p-0"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Destination */}
                        <div className="md:col-span-3">
                          <Label htmlFor={`destination-${index}`} className="text-sm mb-1 block">Destination</Label>
                          <Input 
                            id={`destination-${index}`} 
                            placeholder="e.g. Mumbai or pincode" 
                            value={box.destination} 
                            onChange={(e) => handleBoxChange(index, "destination", e.target.value)} 
                          />
                        </div>

                        {/* Category */}
                        <div>
                          <Label htmlFor={`category-${index}`} className="text-sm mb-1 block">Category</Label>
                          <select 
                            id={`category-${index}`} 
                            value={box.category} 
                            onChange={(e) => handleBoxChange(index, "category", e.target.value)} 
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <option value="normal">Normal</option>
                            <option value="fragile">Fragile</option>
                          </select>
                        </div>

                        {/* Length */}
                        <div>
                          <Label htmlFor={`length-${index}`} className="text-sm mb-1 block">Length (m)</Label>
                          <Input 
                            id={`length-${index}`} 
                            type="number" 
                            min="0" 
                            step="0.01" 
                            placeholder="Length" 
                            value={box.dimensions.length || ''} 
                            onChange={(e) => handleBoxChange(index, "length", e.target.value)} 
                          />
                        </div>

                        {/* Width */}
                        <div>
                          <Label htmlFor={`width-${index}`} className="text-sm mb-1 block">Width (m)</Label>
                          <Input 
                            id={`width-${index}`} 
                            type="number" 
                            min="0" 
                            step="0.01" 
                            placeholder="Width" 
                            value={box.dimensions.width || ''} 
                            onChange={(e) => handleBoxChange(index, "width", e.target.value)} 
                          />
                        </div>

                        {/* Height */}
                        <div>
                          <Label htmlFor={`height-${index}`} className="text-sm mb-1 block">Height (m)</Label>
                          <Input 
                            id={`height-${index}`} 
                            type="number" 
                            min="0" 
                            step="0.01" 
                            placeholder="Height" 
                            value={box.dimensions.height || ''} 
                            onChange={(e) => handleBoxChange(index, "height", e.target.value)} 
                          />
                        </div>

                        {/* Weight */}
                        <div>
                          <Label htmlFor={`weight-${index}`} className="text-sm mb-1 block">Weight (kg)</Label>
                          <Input 
                            id={`weight-${index}`} 
                            type="number" 
                            min="0" 
                            step="0.01" 
                            placeholder="Weight" 
                            value={box.weight || ''} 
                            onChange={(e) => handleBoxChange(index, "weight", e.target.value)} 
                          />
                        </div>

                        {/* Quantity */}
                        <div>
                          <Label htmlFor={`quantity-${index}`} className="text-sm mb-1 flex items-center gap-1">
                            <Package className="h-3 w-3" />
                            Quantity
                          </Label>
                          <Input 
                            id={`quantity-${index}`} 
                            type="number" 
                            min="1" 
                            placeholder="Quantity" 
                            value={box.quantity || 1} 
                            onChange={(e) => handleBoxChange(index, "quantity", e.target.value)} 
                            className="bg-primary/5" 
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </form>
            </CardContent>
            <CardFooter>
              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Calculating Priorities...
                  </>
                ) : (
                  <>
                    <ArrowDownUp className="mr-2 h-4 w-4" />
                    Calculate Priorities
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>

          {/* Right side content - How It Works or Results */}
          {!result ? (
            <div className="space-y-6">
              {/* How It Works Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-primary" />
                    How It Works
                  </CardTitle>
                  <CardDescription>
                    Understanding the route-based optimization process
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="bg-primary/10 p-2 rounded-full">
                      <Calculator className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-medium mb-1">Distance Calculation</h4>
                      <p className="text-sm text-muted-foreground">
                        Our system calculates the distance from your truck's origin to each destination using advanced routing algorithms.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="bg-primary/10 p-2 rounded-full">
                      <Target className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-medium mb-1">Priority Assignment</h4>
                      <p className="text-sm text-muted-foreground">
                        Boxes are prioritized based on distance - closer destinations get higher priority for easier access during delivery.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="bg-primary/10 p-2 rounded-full">
                      <Truck className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-medium mb-1">Loading Optimization</h4>
                      <p className="text-sm text-muted-foreground">
                        High-priority boxes are placed near the truck gate for quick access, while lower priority items go deeper into the cargo area.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Benefits Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Route className="h-5 w-5 text-green-600" />
                    Key Benefits
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-green-600" />
                    <span>Reduces unloading time by up to 40%</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Target className="h-4 w-4 text-blue-600" />
                    <span>Minimizes cargo rearrangement</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Truck className="h-4 w-4 text-orange-600" />
                    <span>Optimizes delivery route efficiency</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Package className="h-4 w-4 text-purple-600" />
                    <span>Handles multiple quantities intelligently</span>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Tips */}
              <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
                <CardHeader>
                  <CardTitle className="text-blue-900">💡 Pro Tips</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-sm text-blue-800">
                    • Use specific city names or pincodes for more accurate distance calculations
                  </p>
                  <p className="text-sm text-blue-800">
                    • Group boxes with the same destination to optimize loading
                  </p>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Route Map Visualization */}
              {result.route_optimization && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="h-5 w-5 text-primary" />
                      Optimized Route Map
                    </CardTitle>
                    <CardDescription>
                      Visual representation of the TSP-optimized delivery route
                      {result.route_optimization.total_optimized_distance &&
                        ` - Total distance: ${result.route_optimization.total_optimized_distance} km`
                      }
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <RouteMap
                      origin={{
                        lat: result.origin_coordinates.lat,
                        lng: result.origin_coordinates.lng,
                        display_name: result.origin_display
                      }}
                      destinations={result.boxes.map(box => ({
                        lat: box.coordinates.lat,
                        lng: box.coordinates.lng,
                        display_name: box.destination_display || box.destination,
                        priority: box.priority,
                        distance_km: box.distance_km
                      }))}
                      optimizedRoute={result.route_optimization.optimized_route?.map(dest => ({
                        lat: dest.coordinates.lat,
                        lng: dest.coordinates.lng,
                        display_name: dest.display_name,
                        priority: 1 // Will be assigned based on order
                      }))}
                      routePath={result.route_optimization.route_path_coordinates}
                      className="h-96 w-full rounded-lg overflow-hidden border"
                    />

                    {/* Route Summary */}
                    {result.route_optimization.optimized_route && result.route_optimization.optimized_route.length > 0 && (
                      <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                        <h4 className="font-medium text-blue-900 mb-2">Optimized Route Sequence:</h4>
                        <div className="flex flex-wrap gap-2">
                          <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-sm font-medium">
                            {result.origin_display}
                          </span>
                          {result.route_optimization.optimized_route.map((dest, index) => (
                            <React.Fragment key={index}>
                              <span className="text-blue-600">→</span>
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                                {dest.display_name}
                              </span>
                            </React.Fragment>
                          ))}
                          <span className="text-blue-600">→</span>
                          <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-sm font-medium">
                            {result.origin_display}
                          </span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Environmental Impact Analysis */}
              {result.environmental_impact && (
                <EnvironmentalImpact
                  environmentalData={result.environmental_impact}
                  totalDistance={result.route_optimization.total_optimized_distance}
                  totalWeight={result.total_load_weight}
                />
              )}

             
              {/* Priority Results Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Priority Results</CardTitle>
                  <CardDescription>
                    Boxes sorted by TSP-optimized route sequence from {result.truck_origin}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Priority</TableHead>
                        <TableHead>Destination</TableHead>
                        <TableHead>Distance (km)</TableHead>
                        <TableHead>Dimensions (m)</TableHead>
                        <TableHead>Weight (kg)</TableHead>
                        <TableHead>Quantity</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {/* OPTIMIZED: Use priority directly from API response - no recalculation needed */}
                      {result.boxes.map((box, index) => {
                        // Priority is already calculated optimally by the backend
                        const priority = box.priority || 1;

                        return (
                          <TableRow key={index}>
                            <TableCell className="font-medium">
                              {priority}
                              {priority === 1 && " (Gate)"}
                            </TableCell>
                            <TableCell>{box.destination}</TableCell>
                            <TableCell>{box.distance_km}</TableCell>
                            <TableCell>
                              {box.dimensions.length} × {box.dimensions.width} × {box.dimensions.height}
                            </TableCell>
                            <TableCell>{box.weight}</TableCell>
                            <TableCell className="text-center">
                              <div className="inline-flex items-center justify-center bg-primary/10 text-primary px-2 py-1 rounded-full text-xs font-medium">
                                <Package className="h-3 w-3 mr-1" /> {box.quantity || 1}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>

                  {/* Transfer Buttons */}
                  <div className="space-y-3 mt-4">
                    <Button
                      onClick={() => transferBoxesToHomePage()}
                      className="w-full bg-primary/90 hover:bg-primary"
                    >
                      <ArrowRightToLine className="mr-2 h-4 w-4" />
                      Transfer to Direct Cargo Optimizer
                    </Button>

                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default RoutePlanner;