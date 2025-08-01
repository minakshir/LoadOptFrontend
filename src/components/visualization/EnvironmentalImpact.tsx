import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Leaf, TreePine, Fuel, DollarSign, AlertTriangle, CheckCircle, Lightbulb } from "lucide-react";

interface EnvironmentalImpactProps {
  environmentalData: {
    carbon_footprint: {
      total_co2_kg: number;
      trees_equivalent: number;
      fuel_consumed_liters: number;
      estimated_fuel_cost_inr: number;
      environmental_grade: string;
      eco_suggestions: string[];
    };
    sustainability_score: string;
    eco_recommendations: string[];
    fuel_efficiency: {
      estimated_fuel_consumption: number;
      estimated_cost: number;
      currency: string;
    };
  };
  totalDistance: number;
  totalWeight: number;
}

const EnvironmentalImpact: React.FC<EnvironmentalImpactProps> = ({
  environmentalData,
  totalDistance,
  totalWeight
}) => {
  const { carbon_footprint, sustainability_score } = environmentalData;

  // Get grade color and description
  const getGradeInfo = (grade: string) => {
    switch (grade) {
      case 'A':
        return { color: 'bg-green-500', textColor: 'text-green-700', description: 'Excellent', icon: CheckCircle };
      case 'B':
        return { color: 'bg-blue-500', textColor: 'text-blue-700', description: 'Good', icon: CheckCircle };
      case 'C':
        return { color: 'bg-yellow-500', textColor: 'text-yellow-700', description: 'Fair', icon: AlertTriangle };
      case 'D':
        return { color: 'bg-red-500', textColor: 'text-red-700', description: 'Poor', icon: AlertTriangle };
      default:
        return { color: 'bg-gray-500', textColor: 'text-gray-700', description: 'Unknown', icon: AlertTriangle };
    }
  };

  const gradeInfo = getGradeInfo(sustainability_score);
  const GradeIcon = gradeInfo.icon;

  // Calculate efficiency metrics
  const co2PerKm = (carbon_footprint.total_co2_kg / totalDistance).toFixed(2);
  const fuelPerKm = (carbon_footprint.fuel_consumed_liters / totalDistance).toFixed(2);

  return (
    <Card className="bg-gradient-to-br from-green-50 to-blue-50 border-green-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-green-800">
          <Leaf className="h-5 w-5" />
          Environmental Impact Analysis
        </CardTitle>
        
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Sustainability Score */}
       

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Carbon Footprint */}
          <div className="bg-white p-4 rounded-lg border text-center">
            <div className="flex items-center justify-center mb-2">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                <Leaf className="h-4 w-4 text-red-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900">{carbon_footprint.total_co2_kg}</div>
            <div className="text-xs text-gray-600">kg CO₂</div>
            <div className="text-xs text-gray-500 mt-1">{co2PerKm} kg/km</div>
          </div>

          {/* Trees Equivalent */}
          <div className="bg-white p-4 rounded-lg border text-center">
            <div className="flex items-center justify-center mb-2">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <TreePine className="h-4 w-4 text-green-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900">{carbon_footprint.trees_equivalent}</div>
            <div className="text-xs text-gray-600">trees needed</div>
            <div className="text-xs text-gray-500 mt-1">to offset CO₂</div>
          </div>

          {/* Fuel Consumption */}
          <div className="bg-white p-4 rounded-lg border text-center">
            <div className="flex items-center justify-center mb-2">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <Fuel className="h-4 w-4 text-blue-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900">{carbon_footprint.fuel_consumed_liters}</div>
            <div className="text-xs text-gray-600">liters</div>
            <div className="text-xs text-gray-500 mt-1">{fuelPerKm} L/km</div>
          </div>

          {/* Fuel Cost */}
          <div className="bg-white p-4 rounded-lg border text-center">
            <div className="flex items-center justify-center mb-2">
              <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                <DollarSign className="h-4 w-4 text-yellow-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900">₹{carbon_footprint.estimated_fuel_cost_inr}</div>
            <div className="text-xs text-gray-600">fuel cost</div>
            <div className="text-xs text-gray-500 mt-1">estimated</div>
          </div>
        </div>

        {/* Efficiency Progress Bars */}
        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600">Carbon Efficiency</span>
              <span className="text-gray-900">{co2PerKm} kg CO₂/km</span>
            </div>
            <Progress 
              value={Math.max(0, 100 - (parseFloat(co2PerKm) * 100))} 
              className="h-2"
            />
          </div>
          
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600">Fuel Efficiency</span>
              <span className="text-gray-900">{fuelPerKm} L/km</span>
            </div>
            <Progress 
              value={Math.max(0, 100 - (parseFloat(fuelPerKm) * 20))} 
              className="h-2"
            />
          </div>
        </div>
 

        {/* Route Summary */}
        <div className="bg-gradient-to-r from-blue-50 to-green-50 p-4 rounded-lg border border-blue-200">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <div className="text-lg font-bold text-blue-900">{totalDistance} km</div>
              <div className="text-xs text-blue-700">Total Distance</div>
            </div>
            <div>
              <div className="text-lg font-bold text-green-900">{totalWeight.toFixed(1)} kg</div>
              <div className="text-xs text-green-700">Total Load</div>
            </div>
           
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EnvironmentalImpact;
