import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Truck, Package, MapPin, Clock, Gauge, Users } from "lucide-react";

interface FleetDashboardProps {
  fleetData: {
    fleet_assignment: Array<{
      vehicle_id: number;
      vehicle_type: string;
      capacity: number;
      max_weight: number;
      assigned_boxes: Array<any>;
      current_weight: number;
      current_volume: number;
      estimated_distance: number;
      estimated_time: number;
      optimized_route: Array<any>;
    }>;
    optimization_summary: {
      total_boxes: number;
      assigned_boxes: number;
      unassigned_boxes: number;
      vehicles_used: number;
      total_fleet_distance: number;
      estimated_completion_time: number;
      average_utilization: number;
    };
  };
}

const FleetDashboard: React.FC<FleetDashboardProps> = ({ fleetData }) => {
  const { fleet_assignment, optimization_summary } = fleetData;

  const getUtilizationColor = (utilization: number) => {
    if (utilization >= 0.8) return 'text-green-600 bg-green-100';
    if (utilization >= 0.6) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  return (
    <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-blue-800">
          <Users className="h-5 w-5" />
          Multi-Vehicle Fleet Optimization
        </CardTitle>
        <CardDescription>
          Intelligent distribution of cargo across multiple vehicles with capacity optimization
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Fleet Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg border text-center">
            <div className="flex items-center justify-center mb-2">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <Truck className="h-4 w-4 text-blue-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900">{optimization_summary.vehicles_used}</div>
            <div className="text-xs text-gray-600">vehicles used</div>
          </div>

          <div className="bg-white p-4 rounded-lg border text-center">
            <div className="flex items-center justify-center mb-2">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <Package className="h-4 w-4 text-green-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900">{optimization_summary.assigned_boxes}</div>
            <div className="text-xs text-gray-600">boxes assigned</div>
          </div>

          <div className="bg-white p-4 rounded-lg border text-center">
            <div className="flex items-center justify-center mb-2">
              <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                <MapPin className="h-4 w-4 text-purple-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900">{optimization_summary.total_fleet_distance}</div>
            <div className="text-xs text-gray-600">total km</div>
          </div>

          <div className="bg-white p-4 rounded-lg border text-center">
            <div className="flex items-center justify-center mb-2">
              <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                <Clock className="h-4 w-4 text-orange-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900">{formatTime(optimization_summary.estimated_completion_time)}</div>
            <div className="text-xs text-gray-600">completion time</div>
          </div>
        </div>

        {/* Fleet Utilization */}
        <div className="bg-white p-4 rounded-lg border">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-gray-900">Fleet Utilization</h4>
            <Badge className={getUtilizationColor(optimization_summary.average_utilization)}>
              {Math.round(optimization_summary.average_utilization * 100)}% Average
            </Badge>
          </div>
          <Progress value={optimization_summary.average_utilization * 100} className="h-3" />
        </div>

        {/* Individual Vehicle Cards */}
        <div className="space-y-4">
          <h4 className="font-semibold text-gray-900">Vehicle Assignments</h4>
          <div className="grid gap-4">
            {fleet_assignment.map((vehicle) => {
              const weightUtilization = (vehicle.current_weight / vehicle.max_weight) * 100;
              const volumeUtilization = (vehicle.current_volume / vehicle.capacity) * 100;
              
              return (
                <div key={vehicle.vehicle_id} className="bg-white p-4 rounded-lg border">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Truck className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <h5 className="font-semibold text-gray-900">Vehicle {vehicle.vehicle_id}</h5>
                        <p className="text-sm text-gray-600">{vehicle.vehicle_type}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900">{vehicle.assigned_boxes.length} boxes</div>
                      <div className="text-xs text-gray-600">{vehicle.estimated_distance} km route</div>
                    </div>
                  </div>

                  {/* Utilization Bars */}
                  <div className="space-y-2 mb-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-600">Weight Capacity</span>
                        <span className="text-gray-900">{Math.round(weightUtilization)}%</span>
                      </div>
                      <Progress value={weightUtilization} className="h-2" />
                    </div>
                    
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-600">Volume Capacity</span>
                        <span className="text-gray-900">{Math.round(volumeUtilization)}%</span>
                      </div>
                      <Progress value={volumeUtilization} className="h-2" />
                    </div>
                  </div>

                  {/* Route Summary */}
                  <div className="bg-gray-50 p-3 rounded">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="h-4 w-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-900">Optimized Route</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {vehicle.optimized_route?.slice(0, 3).map((dest, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {dest.destination}
                        </Badge>
                      ))}
                      {vehicle.optimized_route?.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{vehicle.optimized_route.length - 3} more
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
                      <span>Distance: {vehicle.estimated_distance} km</span>
                      <span>Time: {formatTime(vehicle.estimated_time)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Optimization Insights */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200">
          <div className="flex items-center gap-2 mb-3">
            <Gauge className="h-4 w-4 text-blue-600" />
            <h4 className="font-semibold text-blue-900">Optimization Insights</h4>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-blue-700">Efficiency Score:</span>
              <span className="ml-2 font-medium text-blue-900">
                {Math.round(optimization_summary.average_utilization * 100)}%
              </span>
            </div>
            <div>
              <span className="text-blue-700">Load Balance:</span>
              <span className="ml-2 font-medium text-blue-900">Optimized</span>
            </div>
          </div>
          {optimization_summary.unassigned_boxes > 0 && (
            <div className="mt-2 p-2 bg-yellow-100 rounded text-sm text-yellow-800">
              ⚠️ {optimization_summary.unassigned_boxes} boxes couldn't be assigned due to capacity constraints
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default FleetDashboard;
