import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  ArrowLeft,
  Download,
  Package,
  Truck,
  BarChart3,
  Clock,
  Target,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  ChevronDown,
  MapPin,
  Box,
  DollarSign,
  Gauge,
  Award,
  Info
} from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from "@/hooks/use-toast";
import api from '@/lib/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';

interface TripDetails {
  trip: {
    id: number;
    name: string;
    origin: string;
    status: string;
    created_at: string;
    updated_at: string;
  };
  optimization: {
    optimization_algorithm: string;
    execution_time_seconds: number;
    generations_completed: number;
    max_generations: number;
    container_type: string;
    original_total_boxes: number;
    original_total_volume: number;
    original_total_weight: number;
    optimized_placed_boxes: number;
    optimized_unplaced_boxes: number;
    optimized_volume_utilization: number;
    optimized_weight_utilization: number;
    optimized_space_efficiency: number;
    fitness_score: number;
    convergence_generation: number;
    improvement_percentage: number;
    fragile_boxes_count: number;
    fragile_boxes_placed: number;
    priority_distribution: string;
    weight_distribution: string;
    stacking_quality_score: number;
    support_quality_score: number;
    loading_sequence_efficiency: number;
    optimization_settings: string;
    penalties_breakdown: string;
  };
  boxes: Array<{
    id: number;
    box_id: string;
    original_id: string;
    destination: string;
    dimensions_length: number;
    dimensions_width: number;
    dimensions_height: number;
    weight: number;
    quantity: number;
    category: string;
    priority: number;
    is_placed: boolean;
    position_x: number;
    position_y: number;
    position_z: number;
    loading_sequence: number;
  }>;
  containers: Array<{
    id: number;
    container_type: string;
    dimensions_length: number;
    dimensions_width: number;
    dimensions_height: number;
    max_weight: number;
    total_boxes_placed: number;
    total_weight_used: number;
    volume_utilization: number;
    weight_utilization: number;
    layout_data: string;
    loading_sequence: string;
  }>;
  analytics: {
    boxPlacementEfficiency: number;
    fragileBoxSuccess: number;
    weightDistribution: any;
    priorityDistribution: any;
    penaltiesBreakdown: any;
  };
}

const TripDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [tripDetails, setTripDetails] = useState<TripDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch trip details
  const fetchTripDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/trips/${id}/details`);

      if (response.data.success) {
        // DEBUG: Log the received data
        console.log('=== FRONTEND RECEIVED DATA ===');
        console.log('Full response:', response.data);
        if (response.data.debug) {
          console.log('Backend debug:', response.data.debug);
        }
        if (response.data.data.boxes) {
          const boxes = response.data.data.boxes;
          const placedBoxes = boxes.filter(box => box.is_placed === true);
          const unplacedBoxes = boxes.filter(box => box.is_placed === false);
          console.log(`Frontend analysis: ${boxes.length} total, ${placedBoxes.length} placed, ${unplacedBoxes.length} unplaced`);
          console.log('Sample boxes:', boxes.slice(0, 3).map(b => ({
            id: b.id,
            box_id: b.box_id,
            is_placed: b.is_placed,
            position_x: b.position_x
          })));
        }
        setTripDetails(response.data.data);
      } else {
        throw new Error(response.data.message || 'Failed to fetch trip details');
      }
    } catch (error: any) {
      console.error('Error fetching trip details:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to fetch trip details",
        variant: "destructive",
      });
      navigate('/history');
    } finally {
      setLoading(false);
    }
  };

  // Export trip
  const exportTrip = async (format: 'json' | 'csv' = 'json') => {
    try {
      const response = await api.get(`/trips/${id}/export?format=${format}`, {
        responseType: format === 'csv' ? 'blob' : 'json'
      });

      if (format === 'csv') {
        const blob = new Blob([response.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `trip_${id}_report.csv`;
        link.click();
        window.URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `trip_${id}_report.json`;
        link.click();
        window.URL.revokeObjectURL(url);
      }

      toast({
        title: "Success",
        description: `Trip report exported as ${format.toUpperCase()}`,
        variant: "default",
      });
    } catch (error: any) {
      console.error('Error exporting trip:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to export trip",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (id) {
      fetchTripDetails();
    }
  }, [id]);

  if (loading) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex justify-center items-center py-12">
             <div className="fixed inset-0 flex items-center justify-center bg-white dark:bg-mahindra-darkGray z-50">
           <img 
             src="/newpreeload.gif" 
             alt="Loading..." 
             className="w-64 h-64 object-contain"
           />
         </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!tripDetails) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Trip not found</h3>
            <p className="text-gray-500 mb-4">The requested trip could not be found.</p>
            <Button onClick={() => navigate('/history')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to History
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  const { trip, optimization, boxes, containers, analytics } = tripDetails;

  // Calculate box placement stats using simplified logic
  const getBoxCounts = () => {
    if (!boxes || boxes.length === 0) {
      return { placed: 0, total: 0, unplaced: 0 };
    }

    // Count total boxes considering quantities
    const totalBoxes = boxes.reduce((sum, box) => sum + (box.quantity || 1), 0);

    // Count placed boxes - use optimization data if available, otherwise count from boxes
    let placedBoxes = 0;
    if (optimization?.optimized_placed_boxes !== undefined && optimization.optimized_placed_boxes !== null) {
      placedBoxes = optimization.optimized_placed_boxes;
    } else {
      // Count placed boxes from box data
      placedBoxes = boxes
        .filter(box => box.is_placed === true)
        .reduce((sum, box) => sum + (box.quantity || 1), 0);
    }

    return {
      placed: placedBoxes,
      total: totalBoxes,
      unplaced: totalBoxes - placedBoxes
    };
  };

  const boxCounts = getBoxCounts();



  // Prepare chart data
  const priorityData = optimization.priority_distribution ? 
    Object.entries(JSON.parse(optimization.priority_distribution)).map(([key, value]) => ({
      name: key.charAt(0).toUpperCase() + key.slice(1),
      value: value as number
    })) : [];

  const weightData = optimization.weight_distribution ? 
    Object.entries(JSON.parse(optimization.weight_distribution)).map(([key, value]) => ({
      name: key.charAt(0).toUpperCase() + key.slice(1),
      value: value as number
    })) : [];

  const utilizationData = [
    { name: 'Volume', utilization: optimization.optimized_volume_utilization || 0 },
    { name: 'Weight', utilization: optimization.optimized_weight_utilization || 0 }
  ];

  const COLORS = ['#dc2626', '#ea580c', '#d97706', '#65a30d', '#059669', '#0891b2', '#0284c7', '#7c3aed'];

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-4 mb-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/history')}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <h1 className="text-3xl font-bold text-mahindra-red">{trip.name}</h1>
              <Badge variant={trip.status === 'completed' ? 'default' : 'secondary'}>
                {trip.status}
              </Badge>
            </div>
            <p className="text-gray-600">
              Created on {format(new Date(trip.created_at), 'MMMM dd, yyyy')} • Origin: {trip.origin || 'N/A'}
            </p>
          </div>
          <div className="flex gap-2">
            {/* <Button
              variant="outline"
              onClick={() => exportTrip('json')}
            >
              <Download className="h-4 w-4 mr-2" />
              Export JSON
            </Button> */}
            <Button
              variant="outline"
              onClick={() => exportTrip('csv')}
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>





       

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Boxes Placed</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {boxCounts.placed}
              </div>
              <p className="text-xs text-muted-foreground">
                of {boxCounts.total} total
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Volume Utilization</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{optimization.optimized_volume_utilization ? `${Number(optimization.optimized_volume_utilization).toFixed(1)}%` : '0%'}</div>
              <Progress value={Number(optimization.optimized_volume_utilization) || 0} className="mt-2" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Execution Time</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{optimization.execution_time_seconds ? `${Number(optimization.execution_time_seconds).toFixed(1)}s` : '0s'}</div>
              <p className="text-xs text-muted-foreground">
                {optimization.generations_completed} generations
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Fitness Score</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{optimization.fitness_score ? Number(optimization.fitness_score).toFixed(2) : '0'}</div>
              <p className="text-xs text-muted-foreground">
                Converged at gen {optimization.convergence_generation}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Analytics Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="boxes">Boxes</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Container Details */}
            {containers && containers[0] && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5 text-mahindra-red" />
                    Container Details
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
                    <div>
                      <div className="text-sm font-medium text-gray-600 mb-1">Container Type:</div>
                      <div className="text-lg font-semibold">
                        {containers[0].container_type || 'Standard'}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-600 mb-1">Dimensions:</div>
                      <div className="text-lg font-semibold">
                        {containers[0].dimensions_length}m × {containers[0].dimensions_width}m × {containers[0].dimensions_height}m
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-600 mb-1">Volume:</div>
                      <div className="text-lg font-semibold">
                        {(containers[0].dimensions_length * containers[0].dimensions_width * containers[0].dimensions_height).toFixed(2)}m³
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-600 mb-1">Loading Option:</div>
                      <div className="text-lg font-semibold">
                        LIFO
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-600 mb-1">Fragile Items:</div>
                      <div className="text-lg font-semibold">
                        {boxes ? boxes.filter(box => box.category === 'fragile').reduce((sum, box) => sum + (box.quantity || 1), 0) : 0}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Utilization Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Container Utilization</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={utilizationData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="utilization" fill="#dc2626" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Priority Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>Priority Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={priorityData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {priorityData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Weight Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>Weight Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={weightData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {weightData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Optimization Progress */}
              <Card>
                <CardHeader>
                  <CardTitle>Optimization Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Generations Completed</span>
                      <span className="text-lg font-bold">{optimization.generations_completed || 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Max Generations</span>
                      <span className="text-lg font-bold">{optimization.max_generations || 0}</span>
                    </div>
                    <Progress
                      value={optimization.generations_completed && optimization.max_generations
                        ? (optimization.generations_completed / optimization.max_generations) * 100
                        : 0}
                      className="mt-2"
                    />
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Convergence Generation</span>
                      <span className="text-lg font-bold">{optimization.convergence_generation || 'N/A'}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Additional Analytics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Fragile Items</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{optimization.fragile_boxes_placed || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    of {optimization.fragile_boxes_count || 0} total fragile
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Space Efficiency</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {optimization.optimized_space_efficiency ? `${Number(optimization.optimized_space_efficiency).toFixed(1)}%` : '0%'}
                  </div>
                  <p className="text-xs text-muted-foreground">Overall efficiency</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Algorithm</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-bold">{optimization.optimization_algorithm || 'N/A'}</div>
                  <p className="text-xs text-muted-foreground">Optimization method</p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Boxes Tab */}
          <TabsContent value="boxes" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Items Overview</CardTitle>
                <CardDescription>
                  View all items with their placed and unplaced boxes. Click on any item to see detailed breakdown.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {boxes && boxes.length > 0 ? (
                  (() => {
                    // Group ALL boxes by item number (extract from box_id like "item-1", "item-2", etc.)
                    const groupedItems = boxes.reduce((acc: Record<string, {
                      itemId: string;
                      itemNumber: number;
                      placedBoxes: typeof boxes;
                      unplacedBoxes: typeof boxes;
                      totalPlaced: number;
                      totalUnplaced: number;
                      totalWeight: number;
                      totalVolume: number;
                      sampleBox: typeof boxes[0];
                    }>, box) => {
                      // Extract item number from box_id (e.g., "item-1" -> "1", "item-2" -> "2")
                      let itemId = 'unknown';
                      let itemNumber = 0;

                      if (box.box_id) {
                        const match = box.box_id.match(/item-(\d+)/);
                        if (match) {
                          itemNumber = parseInt(match[1]);
                          itemId = `item-${itemNumber}`;
                        } else {
                          // Fallback: use the box_id as is
                          itemId = box.box_id;
                          // Try to extract number from any numeric part
                          const numMatch = box.box_id.match(/(\d+)/);
                          if (numMatch) {
                            itemNumber = parseInt(numMatch[1]);
                          }
                        }
                      } else if (box.original_id) {
                        const match = box.original_id.match(/item-(\d+)/);
                        if (match) {
                          itemNumber = parseInt(match[1]);
                          itemId = `item-${itemNumber}`;
                        } else {
                          itemId = box.original_id;
                          const numMatch = box.original_id.match(/(\d+)/);
                          if (numMatch) {
                            itemNumber = parseInt(numMatch[1]);
                          }
                        }
                      }

                      if (!acc[itemId]) {
                        acc[itemId] = {
                          itemId,
                          itemNumber,
                          placedBoxes: [],
                          unplacedBoxes: [],
                          totalPlaced: 0,
                          totalUnplaced: 0,
                          totalWeight: 0,
                          totalVolume: 0,
                          sampleBox: box
                        };
                      }

                      const boxQuantity = box.quantity || 1;
                      const boxWeight = (box.weight || 0) * boxQuantity;
                      const boxVolume = (box.dimensions_length || 0) * (box.dimensions_width || 0) * (box.dimensions_height || 0) * boxQuantity;

                      if (box.is_placed) {
                        acc[itemId].placedBoxes.push(box);
                        acc[itemId].totalPlaced += boxQuantity;
                      } else {
                        acc[itemId].unplacedBoxes.push(box);
                        acc[itemId].totalUnplaced += boxQuantity;
                      }

                      acc[itemId].totalWeight += boxWeight;
                      acc[itemId].totalVolume += boxVolume;

                      return acc;
                    }, {});

                    // Sort items by item number
                    const sortedItems = Object.values(groupedItems).sort((a, b) => a.itemNumber - b.itemNumber);

                    // Calculate totals
                    const totalItems = sortedItems.length;
                    const totalPlaced = sortedItems.reduce((sum, item) => sum + item.totalPlaced, 0);
                    const totalUnplaced = sortedItems.reduce((sum, item) => sum + item.totalUnplaced, 0);
                    const totalBoxes = totalPlaced + totalUnplaced;

                    return (
                      <div className="space-y-6">
                        {/* Summary Stats */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-blue-600">{totalItems}</div>
                            <div className="text-sm text-blue-600">Total Items</div>
                            <div className="text-xs text-gray-500">Unique item types</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-green-600">{totalPlaced}</div>
                            <div className="text-sm text-green-600">Boxes Placed</div>
                            <div className="text-xs text-gray-500">Successfully loaded</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-red-600">{totalUnplaced}</div>
                            <div className="text-sm text-red-600">Boxes Unplaced</div>
                            <div className="text-xs text-gray-500">Could not fit</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-purple-600">
                              {totalBoxes > 0 ? ((totalPlaced / totalBoxes) * 100).toFixed(1) : 0}%
                            </div>
                            <div className="text-sm text-purple-600">Success Rate</div>
                            <div className="text-xs text-gray-500">Placement efficiency</div>
                          </div>
                        </div>

                        {/* Items Details */}
                        {sortedItems.length > 0 ? (
                          <Accordion type="multiple" className="w-full">
                            {sortedItems.map((item, index) => {
                            const sampleBox = item.sampleBox;
                            const totalQuantity = item.totalPlaced + item.totalUnplaced;
                            const hasUnplaced = item.totalUnplaced > 0;
                            const hasPlaced = item.totalPlaced > 0;

                            return (
                              <AccordionItem key={`${item.itemId}-${index}`} value={`${item.itemId}-${index}`}>
                                <AccordionTrigger className="hover:no-underline">
                                  <div className="flex items-center justify-between w-full pr-4">
                                    <div className="flex items-center gap-3">
                                      {hasUnplaced ? (
                                        <AlertTriangle className="h-5 w-5 text-orange-500" />
                                      ) : (
                                        <CheckCircle className="h-5 w-5 text-green-500" />
                                      )}
                                      <div className="text-left">
                                        <div className="font-semibold">{item.itemId}</div>
                                        <div className="text-sm text-muted-foreground">
                                          {sampleBox.destination || 'N/A'} • {totalQuantity} total boxes • {item.totalWeight.toFixed(1)}kg
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {hasPlaced && (
                                        <Badge variant="default" className="bg-green-600">
                                          {item.totalPlaced} Placed
                                        </Badge>
                                      )}
                                      {hasUnplaced && (
                                        <Badge variant="destructive">
                                          {item.totalUnplaced} Unplaced
                                        </Badge>
                                      )}
                                      <Badge variant={sampleBox.category === 'fragile' ? 'destructive' : 'outline'}>
                                        {sampleBox.category || 'normal'}
                                      </Badge>
                                    </div>
                                  </div>
                                </AccordionTrigger>
                                <AccordionContent>
                                  <div className="pt-4 space-y-4">
                                    {/* Item Summary */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                      <div>
                                        <div className="text-sm font-medium text-gray-600">Dimensions</div>
                                        <div className="text-sm">
                                          {sampleBox.dimensions_length}×{sampleBox.dimensions_width}×{sampleBox.dimensions_height}m
                                        </div>
                                      </div>
                                      <div>
                                        <div className="text-sm font-medium text-gray-600">Unit Weight</div>
                                        <div className="text-sm">{sampleBox.weight}kg each</div>
                                      </div>
                                      <div>
                                        <div className="text-sm font-medium text-gray-600">Total Weight</div>
                                        <div className="text-sm font-bold text-blue-600">{item.totalWeight.toFixed(1)}kg</div>
                                      </div>
                                      <div>
                                        <div className="text-sm font-medium text-gray-600">Total Volume</div>
                                        <div className="text-sm font-bold text-blue-600">{item.totalVolume.toFixed(2)}m³</div>
                                      </div>
                                    </div>

                                    {/* Placed Boxes */}
                                    {hasPlaced && (
                                      <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                                        <h4 className="font-medium text-green-800 mb-3">
                                          Placed Boxes ({item.totalPlaced} boxes)
                                        </h4>
                                        <div className="space-y-2">
                                          {item.placedBoxes
                                            .sort((a, b) => (a.loading_sequence || 0) - (b.loading_sequence || 0))
                                            .map((box, boxIndex) => (
                                            <div key={`placed-${box.id}`} className="flex items-center justify-between p-2 bg-white rounded border">
                                              <div className="flex items-center gap-3">
                                                <CheckCircle className="h-4 w-4 text-green-500" />
                                                <div>
                                                  <div className="text-sm font-medium">{item.itemId}-{box.box_id}</div>
                                                  <div className="text-xs text-gray-500">
                                                    Qty: {box.quantity || 1} • Seq: {box.loading_sequence || boxIndex + 1}
                                                  </div>
                                                </div>
                                              </div>
                                              <div className="text-xs text-gray-500">
                                                Position: ({Number(box.position_x || 0).toFixed(1)}, {Number(box.position_y || 0).toFixed(1)}, {Number(box.position_z || 0).toFixed(1)})
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Unplaced Boxes */}
                                    {hasUnplaced && (
                                      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                                        <h4 className="font-medium text-red-800 mb-3">
                                          Unplaced Boxes ({item.totalUnplaced} boxes)
                                        </h4>
                                        <div className="space-y-2">
                                          {item.unplacedBoxes.map((box, boxIndex) => (
                                            <div key={`unplaced-${box.id}`} className="flex items-center justify-between p-2 bg-white rounded border">
                                              <div className="flex items-center gap-3">
                                                <AlertTriangle className="h-4 w-4 text-red-500" />
                                                <div>
                                                  <div className="text-sm font-medium">{item.itemId}-{box.box_id}</div>
                                                  <div className="text-xs text-gray-500">
                                                    Qty: {box.quantity || 1} • Reason: Space constraints
                                                  </div>
                                                </div>
                                              </div>
                                              <Badge variant="destructive" className="text-xs">
                                                Not Placed
                                              </Badge>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                  </div>
                                </AccordionContent>
                            </AccordionItem>
                          );
                            })}
                          </Accordion>
                        ) : (
                          <div className="text-center py-8">
                            <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">No Items Available</h3>
                            <p className="text-gray-500">No item data could be loaded for this trip.</p>
                          </div>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No box data available</h3>
                    <p className="text-gray-500">Box details could not be loaded for this trip.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>



          {/* Performance Tab */}
          <TabsContent value="performance" className="space-y-6">
            {/* Optimization Quality Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Space Efficiency</CardTitle>
                  <Gauge className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {optimization.optimized_space_efficiency ? `${Number(optimization.optimized_space_efficiency).toFixed(1)}%` : '0%'}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {optimization.optimized_space_efficiency >= 85 ? 'Excellent' :
                     optimization.optimized_space_efficiency >= 70 ? 'Good' :
                     optimization.optimized_space_efficiency >= 50 ? 'Fair' : 'Needs Improvement'}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Loading Quality</CardTitle>
                  <Award className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">
                    {optimization.loading_sequence_efficiency ? `${Number(optimization.loading_sequence_efficiency).toFixed(1)}%` : 'N/A'}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Sequence efficiency
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Optimization Time</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600">
                    {optimization.execution_time_seconds ? `${Number(optimization.execution_time_seconds).toFixed(1)}s` : '0s'}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {optimization.execution_time_seconds < 30 ? 'Fast' :
                     optimization.execution_time_seconds < 120 ? 'Normal' : 'Slow'} processing
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Cost & Efficiency Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-green-600" />
                    Cost Efficiency Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                      <span className="text-sm font-medium">Volume Utilization</span>
                      <span className="text-lg font-bold text-green-600">
                        {optimization.optimized_volume_utilization ? `${Number(optimization.optimized_volume_utilization).toFixed(1)}%` : '0%'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <span className="text-sm font-medium">Weight Utilization</span>
                      <span className="text-lg font-bold text-blue-600">
                        {optimization.optimized_weight_utilization ? `${Number(optimization.optimized_weight_utilization).toFixed(1)}%` : '0%'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                      <span className="text-sm font-medium">Placement Success Rate</span>
                      <span className="text-lg font-bold text-purple-600">
                        {boxCounts.total > 0 ? `${((boxCounts.placed / boxCounts.total) * 100).toFixed(1)}%` : '0%'}
                      </span>
                    </div>
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                      <div className="text-sm text-gray-600">
                        <strong>Recommendation:</strong> {
                          optimization.optimized_volume_utilization >= 85 ?
                            'Excellent space utilization! This loading plan maximizes container efficiency.' :
                          optimization.optimized_volume_utilization >= 70 ?
                            'Good utilization. Consider minor adjustments for better efficiency.' :
                            'Consider reorganizing boxes or using a different container size for better efficiency.'
                        }
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Info className="h-5 w-5 text-blue-600" />
                    Loading Insights
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-3 border-l-4 border-green-500 bg-green-50">
                      <div className="text-sm font-medium text-green-800">Fragile Items</div>
                      <div className="text-xs text-green-600">
                        {optimization.fragile_boxes_placed || 0} of {optimization.fragile_boxes_count || 0} fragile items placed safely
                      </div>
                    </div>

                    <div className="p-3 border-l-4 border-blue-500 bg-blue-50">
                      <div className="text-sm font-medium text-blue-800">Loading Sequence</div>
                      <div className="text-xs text-blue-600">
                        LIFO (Last In, First Out) - Items loaded in reverse delivery order
                      </div>
                    </div>

                    <div className="p-3 border-l-4 border-purple-500 bg-purple-50">
                      <div className="text-sm font-medium text-purple-800">Container Type</div>
                      <div className="text-xs text-purple-600">
                        {optimization.container_type || containers?.[0]?.container_type || 'Standard'} container selected
                      </div>
                    </div>

                    {boxCounts.unplaced > 0 && (
                      <div className="p-3 border-l-4 border-red-500 bg-red-50">
                        <div className="text-sm font-medium text-red-800">Unplaced Items</div>
                        <div className="text-xs text-red-600">
                          {boxCounts.unplaced} items could not be placed - consider additional container
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Detailed Performance Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>Detailed Performance Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{boxCounts.placed}</div>
                    <div className="text-xs text-blue-600 font-medium">Boxes Placed</div>
                    <div className="text-xs text-muted-foreground">of {boxCounts.total} total</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {optimization.optimized_volume_utilization ? `${Number(optimization.optimized_volume_utilization).toFixed(1)}%` : '0%'}
                    </div>
                    <div className="text-xs text-green-600 font-medium">Volume Used</div>
                    <div className="text-xs text-muted-foreground">of container space</div>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">
                      {optimization.optimized_weight_utilization ? `${Number(optimization.optimized_weight_utilization).toFixed(1)}%` : '0%'}
                    </div>
                    <div className="text-xs text-purple-600 font-medium">Weight Used</div>
                    <div className="text-xs text-muted-foreground">of max capacity</div>
                  </div>
                  <div className="text-center p-4 bg-orange-50 rounded-lg">
                    <div className="text-2xl font-bold text-orange-600">
                      {optimization.generations_completed || 0}
                    </div>
                    <div className="text-xs text-orange-600 font-medium">Iterations</div>
                    <div className="text-xs text-muted-foreground">to find solution</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default TripDetailsPage;
