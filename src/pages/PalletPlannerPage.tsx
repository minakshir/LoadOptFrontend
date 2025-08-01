import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { 
  ArrowRight, 
  ArrowLeft, 
  Package, 
  Truck,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import PalletPlanner from "@/components/pallet/PalletPlanner";
import PalletConfiguration from "@/components/pallet/PalletConfiguration";
import { useRoutePlannerStore, useTransferStore } from "@/stores/routePlannerStore";

const PalletPlannerPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("planner");

  const {
    plannedPallets,
    getAllLoadingUnits,
    getPlannedPalletsOnly,
    setPalletPlanningMode
  } = useRoutePlannerStore();

  const { setPrioritizedBoxes, setContainerSettings } = useTransferStore();

  const handleProceedToContainer = () => {
    // In pallet planning mode, only transfer planned pallets (no individual boxes)
    const loadingUnits = getPlannedPalletsOnly();

    if (loadingUnits.length === 0) {
      toast({
        title: "No planned pallets",
        description: "Please create some planned pallets first.",
        variant: "destructive"
      });
      return;
    }

    // Prepare data for container optimization
    const boxesForOptimization = [];
    
    loadingUnits.forEach(unit => {
      if (unit.type === 'planned-pallet') {
        // Add the consolidated pallet as a single unit
        boxesForOptimization.push({
          id: unit.id,
          length: unit.dimensions.length,
          width: unit.dimensions.width,
          height: unit.dimensions.height,
          weight: unit.weight,
          fragility: unit.fragility || 'normal', // Use consolidated fragility
          canRotate: unit.canRotate || false,
          quantity: unit.quantity || 1,
          priority: unit.priority || 999, // Use consolidated priority
          type: 'planned-pallet',
          palletType: unit.palletType,

          // Enhanced tracking information
          plannedPallet: unit.plannedPallet,
          containedBoxes: unit.containedBoxes,
          containedBoxIds: unit.containedBoxIds,
          description: unit.description
        });
      } else {
        // Add individual boxes
        boxesForOptimization.push({
          id: unit.id,
          length: unit.dimensions.length,
          width: unit.dimensions.width,
          height: unit.dimensions.height,
          weight: unit.weight,
          fragility: unit.fragility || unit.category || 'normal',
          canRotate: unit.canRotate !== false,
          quantity: unit.quantity || 1,
          priority: unit.priority || 999,
          type: 'box'
        });
      }
    });

    // Transfer to cargo optimizer
    setPrioritizedBoxes(boxesForOptimization);
    
    // Set container settings for pallet-optimized loading
    setContainerSettings({
      loadingStrategy: 'pallet-optimized',
      palletCount: plannedPallets.length,
      individualBoxCount: loadingUnits.filter(unit => unit.type !== 'planned-pallet').length
    });

    // Exit pallet planning mode
    setPalletPlanningMode(false);

    toast({
      title: "Proceeding to container optimization",
      description: `Transferring ${loadingUnits.length} consolidated planned pallets to cargo optimizer`
    });

    // Navigate to cargo optimizer
    navigate('/cargo-optimizer');
  };

  const handleBackToRoutePlanner = () => {
    setPalletPlanningMode(false);
    navigate('/route-planner');
  };

  const getLoadingUnitsStats = () => {
    // In pallet planning mode, only show planned pallets
    const loadingUnits = getPlannedPalletsOnly();

    return {
      totalUnits: loadingUnits.length,
      palletUnits: loadingUnits.length, // All units are pallets in this mode
      boxUnits: 0, // No individual boxes in pallet planning mode
      totalWeight: loadingUnits.reduce((sum, unit) => sum + (unit.weight * unit.quantity), 0)
    };
  };

  const stats = getLoadingUnitsStats();

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold mb-2 text-mahindra-red">
                Two-Stage Pallet Planning
              </h1>
              <p className="text-muted-foreground">
                Plan box arrangements on individual pallets, then optimize pallet placement in containers.
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <Button variant="outline" onClick={handleBackToRoutePlanner}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Route Planner
              </Button>
              
              <Button 
                onClick={handleProceedToContainer}
                disabled={stats.totalUnits === 0}
                className="bg-mahindra-red hover:bg-mahindra-red/90"
              >
                <Truck className="h-4 w-4 mr-2" />
                Proceed to Container Loading
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>

          {/* Progress Indicator */}
          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                1
              </div>
              <span className="font-medium">Route Planning</span>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </div>
            
            <div className="flex-1 h-px bg-gray-300"></div>
            
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-mahindra-red text-white rounded-full flex items-center justify-center text-sm font-bold">
                2
              </div>
              <span className="font-medium text-mahindra-red">Pallet Planning</span>
            </div>
            
            <div className="flex-1 h-px bg-gray-300"></div>
            
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gray-300 text-gray-600 rounded-full flex items-center justify-center text-sm font-bold">
                3
              </div>
              <span className="text-gray-600">Container Loading</span>
            </div>
          </div>
        </div>

        {/* Stats Overview */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Loading Units Overview
            </CardTitle>
            <CardDescription>
              Summary of all units ready for container optimization
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{stats.totalUnits}</div>
                <div className="text-sm text-blue-700">Total Loading Units</div>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{stats.palletUnits}</div>
                <div className="text-sm text-green-700">Planned Pallets</div>
              </div>
              <div className="text-center p-3 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{stats.boxUnits}</div>
                <div className="text-sm text-purple-700">Individual Boxes</div>
              </div>
              <div className="text-center p-3 bg-orange-50 rounded-lg">
                <div className="text-2xl font-bold text-orange-600">{stats.totalWeight.toFixed(1)}</div>
                <div className="text-sm text-orange-700">Total Weight (kg)</div>
              </div>
            </div>

            {stats.totalUnits === 0 && (
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <span className="text-sm text-amber-700">
                    No loading units configured yet. Create some planned pallets or add individual boxes to proceed.
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="planner" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Pallet Planner
            </TabsTrigger>
            <TabsTrigger value="configuration" className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              Saved Pallets ({plannedPallets.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="planner" className="space-y-6">
            <PalletPlanner onProceedToContainer={handleProceedToContainer} />
          </TabsContent>

          <TabsContent value="configuration" className="space-y-6">
            <PalletConfiguration />
          </TabsContent>
        </Tabs>

        {/* Help Section */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>How Pallet Planning Works</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-2">Stage 1: Pallet Planning</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Select a standard pallet type (Euro, ISO, GMA, etc.)</li>
                  <li>• Add boxes that will be placed on this pallet</li>
                  <li>• Run genetic algorithm optimization for box arrangement</li>
                  <li>• Save the optimized pallet configuration</li>
                  <li>• Repeat for multiple pallets as needed</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Stage 2: Container Loading</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Planned pallets are treated as single loading units</li>
                  <li>• Pallets are prioritized for floor placement</li>
                  <li>• Individual boxes can be stacked on top of pallets</li>
                  <li>• Weight and fragility constraints are maintained</li>
                  <li>• Final optimization considers both pallets and boxes</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default PalletPlannerPage;
