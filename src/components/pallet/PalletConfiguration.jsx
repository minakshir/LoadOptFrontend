import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Package, 
  Trash2, 
  Edit3, 
  Eye,
  AlertTriangle,
  CheckCircle,
  Box,
  Weight,
  Ruler
} from "lucide-react";
import { useRoutePlannerStore, PALLET_TYPES } from "@/stores/routePlannerStore";
import PalletVisualization from "./PalletVisualization";

export const PalletConfiguration = () => {
  const [expandedPallet, setExpandedPallet] = useState(null);
  const [viewing3D, setViewing3D] = useState(null);

  const {
    currentPalletBoxes,
    plannedPallets,
    selectedPalletType,
    removeBoxFromPallet,
    removePlannedPallet
  } = useRoutePlannerStore();

  const currentPalletSpec = PALLET_TYPES[selectedPalletType];

  const formatDimensions = (dimensions) => {
    return `${dimensions.length}×${dimensions.width}×${dimensions.height}m`;
  };

  const getFragilityColor = (fragility) => {
    switch (fragility) {
      case 'fragile': return 'bg-red-100 text-red-800';
      case 'sturdy': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Current Pallet Boxes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Box className="h-5 w-5" />
            Current Pallet Boxes ({currentPalletBoxes.length})
          </CardTitle>
          <CardDescription>
            Boxes being planned for {currentPalletSpec.name}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {currentPalletBoxes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No boxes added to current pallet yet.</p>
              <p className="text-sm">Add boxes using the form above.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {currentPalletBoxes.map((box, index) => (
                <div key={box.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-medium">Box {index + 1}</span>
                      <Badge variant="outline">Qty: {box.quantity}</Badge>
                      <Badge className={getFragilityColor(box.fragility)}>
                        {box.fragility}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Ruler className="h-3 w-3" />
                        {formatDimensions(box.dimensions)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Weight className="h-3 w-3" />
                        {box.weight} kg
                      </div>
                      <div>
                        Total: {(box.weight * box.quantity).toFixed(1)} kg
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => removeBoxFromPallet(box.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Planned Pallets */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Planned Pallets ({plannedPallets.length})
          </CardTitle>
          <CardDescription>
            Completed pallet configurations ready for container loading
          </CardDescription>
        </CardHeader>
        <CardContent>
          {plannedPallets.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No planned pallets yet.</p>
              <p className="text-sm">Create and save your first pallet configuration.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {plannedPallets.map((pallet, index) => (
                <div key={pallet.id} className="border rounded-lg">
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <h4 className="font-medium">
                          Pallet {index + 1} - {pallet.palletSpec.name}
                        </h4>
                        {pallet.isOptimized && (
                          <Badge className="bg-green-100 text-green-800">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Optimized
                          </Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setViewing3D(
                            viewing3D === pallet.id ? null : pallet.id
                          )}
                        >
                          <Box className="h-3 w-3 mr-1" />
                          3D View
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setExpandedPallet(
                            expandedPallet === pallet.id ? null : pallet.id
                          )}
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          {expandedPallet === pallet.id ? 'Hide' : 'Details'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => removePlannedPallet(pallet.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Dimensions:</span>
                        <p className="text-muted-foreground">
                          {pallet.palletSpec.length}×{pallet.palletSpec.width}×{pallet.palletSpec.height}m
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Box Types:</span>
                        <p className="text-muted-foreground">{pallet.boxes.length}</p>
                      </div>
                      <div>
                        <span className="font-medium">Total Weight:</span>
                        <p className="text-muted-foreground">{pallet.totalWeight.toFixed(1)} kg</p>
                      </div>
                      <div>
                        <span className="font-medium">Utilization:</span>
                        <p className="text-muted-foreground">
                          {pallet.optimizationResult?.fitnessDetails?.volumeUtilization?.toFixed(1) || 0}%
                        </p>
                      </div>
                    </div>

                    {pallet.optimizationResult && (
                      <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between text-sm">
                          <span>Optimization Result:</span>
                          <span>
                            {pallet.optimizationResult.placedBoxes}/{pallet.optimizationResult.totalBoxes} boxes placed
                          </span>
                        </div>
                        
                        {pallet.optimizationResult.unplacedBoxes?.length > 0 && (
                          <div className="flex items-center gap-2 mt-2 text-amber-700">
                            <AlertTriangle className="h-4 w-4" />
                            <span className="text-sm">
                              {pallet.optimizationResult.unplacedBoxes.length} boxes couldn't be placed
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 3D Visualization */}
                  {viewing3D === pallet.id && (
                    <>
                      <Separator />
                      <div className="p-4">
                        <PalletVisualization
                          palletSpec={pallet.palletSpec}
                          optimizationResult={pallet.optimizationResult}
                          boxes={pallet.boxes}
                          title={`${pallet.palletSpec.name} - 3D View`}
                          height={350}
                        />
                      </div>
                    </>
                  )}

                  {/* Expanded Details */}
                  {expandedPallet === pallet.id && (
                    <>
                      <Separator />
                      <div className="p-4">
                        <h5 className="font-medium mb-3">Box Details</h5>
                        <div className="space-y-2">
                          {pallet.boxes.map((box, boxIndex) => (
                            <div key={box.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                              <div className="flex items-center gap-3">
                                <span className="text-sm font-medium">Box {boxIndex + 1}</span>
                                <Badge variant="outline" className="text-xs">
                                  Qty: {box.quantity}
                                </Badge>
                                <Badge className={`text-xs ${getFragilityColor(box.fragility)}`}>
                                  {box.fragility}
                                </Badge>
                              </div>

                              <div className="text-sm text-muted-foreground">
                                {formatDimensions(box.dimensions)} • {box.weight}kg
                              </div>
                            </div>
                          ))}
                        </div>

                        {pallet.optimizationResult?.unplacedBoxes?.length > 0 && (
                          <div className="mt-4">
                            <h6 className="font-medium text-amber-700 mb-2">Unplaced Boxes</h6>
                            <div className="space-y-1">
                              {pallet.optimizationResult.unplacedBoxes.map((box, boxIndex) => (
                                <div key={boxIndex} className="text-sm text-amber-600 p-2 bg-amber-50 rounded">
                                  {box.dimensions.length}×{box.dimensions.width}×{box.dimensions.height}m • {box.weight}kg
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary */}
      {plannedPallets.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{plannedPallets.length}</div>
                <div className="text-sm text-blue-700">Planned Pallets</div>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {plannedPallets.reduce((sum, pallet) => 
                    sum + pallet.boxes.reduce((boxSum, box) => boxSum + box.quantity, 0), 0
                  )}
                </div>
                <div className="text-sm text-green-700">Total Boxes</div>
              </div>
              <div className="p-3 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">
                  {plannedPallets.reduce((sum, pallet) => sum + pallet.totalWeight, 0).toFixed(1)}
                </div>
                <div className="text-sm text-purple-700">Total Weight (kg)</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default PalletConfiguration;
