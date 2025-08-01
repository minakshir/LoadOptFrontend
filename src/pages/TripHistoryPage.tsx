import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Search,
  Calendar as CalendarIcon,
  Download,
  Trash2,
  Eye,
  Package,
  Truck,
  BarChart3,
  Filter,
  RefreshCw,
  UserCircle
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import api from '@/lib/api';
import { useRoutePlannerStore } from '../stores/routePlannerStore';
import { useAuth } from '@/contexts/AuthContext';

interface Trip {
  id: number;
  trip_id: string;
  name: string;
  origin: string;
  status: string;
  created_at: string;
  updated_at: string;
  optimization_id: number;
  execution_time: number;
  original_total_boxes: number;
  optimized_placed_boxes: number;
  optimized_unplaced_boxes: number;
  volume_utilization: number;
  weight_utilization: number;
  improvement_percentage: number;
  container_type: string;
  fitness_score: number;
  vehicle_type?: string;
  vehicle_number?: string;
}

interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

const TripHistoryPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  // Zustand store for transferring data to cargo optimizer
  const {
    setOrigin,
    setContainerData,
    setTripId,
    setVehicleInfo,
    initializeBoxes,
    reset: resetStore
  } = useRoutePlannerStore();
  
  // State management
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [currentPage, setCurrentPage] = useState(1);
  
  // UI states
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Fetch trips data
  const fetchTrips = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        sortBy,
        sortOrder,
      });

      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter && statusFilter !== 'all') params.append('status', statusFilter);
      if (dateFrom) params.append('dateFrom', dateFrom.toISOString());
      if (dateTo) params.append('dateTo', dateTo.toISOString());

      const response = await api.get(`/trips/history?${params}`);

      if (response.data.success) {
        setTrips(response.data.data.trips);
        setPagination(response.data.data.pagination);
        setCurrentPage(page);
      } else {
        throw new Error(response.data.message || 'Failed to fetch trips');
      }
    } catch (error: any) {
      console.error('Error fetching trips:', error);

      // Handle authentication errors
      if (error.response?.status === 401) {
        toast({
          title: "Authentication Required",
          description: "Please log in to view your trip history",
          variant: "destructive",
        });
        navigate('/login');
        return;
      }

      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to fetch trip history",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [searchTerm, statusFilter, dateFrom, dateTo, sortBy, sortOrder, toast]);

  // Delete trip
  const deleteTrip = async (tripId: number) => {
    if (!confirm('Are you sure you want to delete this trip? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await api.delete(`/trips/${tripId}`);

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Trip deleted successfully",
          variant: "default",
        });
        fetchTrips(currentPage);
      } else {
        throw new Error(response.data.message || 'Failed to delete trip');
      }
    } catch (error: any) {
      console.error('Error deleting trip:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to delete trip",
        variant: "destructive",
      });
    }
  };

  // Export trip
  const exportTrip = async (tripId: number, format: 'json' | 'csv' = 'json') => {
    try {
      const response = await api.get(`/trips/${tripId}/export?format=${format}`, {
        responseType: format === 'csv' ? 'blob' : 'json'
      });

      if (format === 'csv') {
        // Handle CSV download
        const blob = new Blob([response.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `trip_${tripId}_report.csv`;
        link.click();
        window.URL.revokeObjectURL(url);
      } else {
        // Handle JSON download
        const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `trip_${tripId}_report.json`;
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

  // View trip details
  const viewTripDetails = (tripId: number) => {
    navigate(`/trip-details/${tripId}`);
  };

  // Navigate to cargo optimizer with trip data
  const optimizeTrip = async (trip: Trip) => {
    try {
      // Fetch detailed trip data including boxes
      const response = await api.get(`/trips/${trip.id}/details`);

      if (response.data.success) {
        const tripDetails = response.data.data;

        // Reset the store first
        resetStore();

        // Set basic trip information
        setOrigin(trip.origin || '');
        setTripId(trip.trip_id || '');

        // Set vehicle information if available
        if (trip.vehicle_type || trip.vehicle_number) {
          setVehicleInfo({
            vehicleType: trip.vehicle_type || 'Standard',
            vehicleNumber: trip.vehicle_number || 'N/A'
          });
        }

        // Set container data from optimization details
        if (tripDetails.containers && tripDetails.containers[0]) {
          const container = tripDetails.containers[0];
          setContainerData({
            length: container.dimensions_length || 6,
            width: container.dimensions_width || 2.4,
            height: container.dimensions_height || 2.6,
            maxWeight: container.max_weight || 20000,
            source: trip.origin,
            containerType: container.container_type || trip.container_type || 'Standard'
          });
        }

        // Convert boxes to the format expected by cargo optimizer
        if (tripDetails.boxes && tripDetails.boxes.length > 0) {
          const storeBoxes = tripDetails.boxes.map((box: any, index: number) => ({
            id: box.box_id || `item-${index + 1}`,
            destination: box.destination || 'Unknown',
            dimensions: {
              length: Number(box.dimensions_length) || 1,
              width: Number(box.dimensions_width) || 1,
              height: Number(box.dimensions_height) || 1
            },
            weight: Number(box.weight) || 1,
            quantity: Number(box.quantity) || 1,
            category: box.category || 'normal'
          }));

          initializeBoxes(storeBoxes);
        }

        // Navigate to route planner (which leads to cargo optimizer)
        navigate('/route-planner');

        toast({
          title: "Trip Data Loaded",
          description: `Trip ${trip.name} data has been loaded for optimization`,
          variant: "default",
        });
      } else {
        throw new Error(response.data.message || 'Failed to fetch trip details');
      }
    } catch (error: any) {
      console.error('Error loading trip for optimization:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to load trip data for optimization",
        variant: "destructive",
      });
    }
  };

  // Apply filters
  const applyFilters = () => {
    setCurrentPage(1);
    fetchTrips(1);
  };

  // Auto-apply filters when filter values change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm !== '' || (statusFilter !== 'all' && statusFilter !== '') || dateFrom || dateTo) {
        fetchTrips(1);
      }
    }, 500); // Debounce search

    return () => clearTimeout(timeoutId);
  }, [searchTerm, statusFilter, dateFrom, dateTo, sortBy, sortOrder, fetchTrips]);

  // Reset filters
  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setDateFrom(undefined);
    setDateTo(undefined);
    setSortBy('created_at');
    setSortOrder('desc');
    setCurrentPage(1);
    fetchTrips(1);
  };

  // Load data on component mount
  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  // Get status badge variant
  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'completed': return 'default';
      case 'optimized': return 'secondary';
      case 'draft': return 'outline';
      default: return 'outline';
    }
  };

  // Calculate summary statistics
  const summaryStats = {
    totalTrips: pagination?.totalItems || 0,
    avgVolumeUtilization: trips.length > 0 ?
      trips.reduce((sum, trip) => sum + (Number(trip.volume_utilization) || 0), 0) / trips.length : 0,
    totalBoxesOptimized: trips.reduce((sum, trip) => sum + (Number(trip.optimized_placed_boxes) || 0), 0)
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-mahindra-red mb-4">
            Trip History & Analytics
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl">
            View and analyze your optimization history with detailed performance metrics and insights.
          </p>
          {user && (
            <div className="mt-4 flex items-center gap-2 text-sm text-gray-500">
              <UserCircle className="h-4 w-4" />
              <span>Showing trips for: <span className="font-medium text-gray-700">{user.email}</span></span>
            </div>
          )}
        </div>

        {/* Summary Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Trips</CardTitle>
              <Truck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryStats.totalTrips}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Volume Utilization</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryStats.avgVolumeUtilization.toFixed(1)}%</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Boxes Optimized</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryStats.totalBoxesOptimized}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filters & Search
              </CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  {showFilters ? 'Hide Filters' : 'Show Filters'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetFilters}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reset
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search trips by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Advanced Filters */}
              {showFilters && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t">
                  {/* Status Filter */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">Status</label>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="All statuses" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="optimized">Optimized</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Sort By */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">Sort By</label>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="created_at">Created Date</SelectItem>
                        <SelectItem value="updated_at">Updated Date</SelectItem>
                        <SelectItem value="name">Name</SelectItem>
                        <SelectItem value="status">Status</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Sort Order */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">Order</label>
                    <Select value={sortOrder} onValueChange={setSortOrder}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="desc">Newest First</SelectItem>
                        <SelectItem value="asc">Oldest First</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Date Range */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">Date Range</label>
                    <div className="flex gap-2">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !dateFrom && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateFrom ? format(dateFrom, "PPP") : "From"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={dateFrom}
                            onSelect={setDateFrom}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                </div>
              )}

              {/* Apply Filters Button */}
              <div className="flex justify-end">
                <Button onClick={applyFilters} className="bg-mahindra-red hover:bg-mahindra-red/90">
                  Apply Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Trips List */}
        <Card>
          <CardHeader>
            <CardTitle>Trip History</CardTitle>
            <CardDescription>
              {pagination && `Showing ${((pagination.currentPage - 1) * pagination.itemsPerPage) + 1}-${Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of ${pagination.totalItems} trips`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center items-center py-8">
                 <div className="fixed inset-0 flex items-center justify-center bg-white dark:bg-mahindra-darkGray z-50">
        <img 
          src="/newpreeload.gif" 
          alt="Loading..." 
          className="w-64 h-64 object-contain"
        />
      </div>
              </div>
            ) : trips.length === 0 ? (
              <div className="text-center py-8">
                <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No trips found</h3>
                <p className="text-gray-500">Try adjusting your filters or create a new trip.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {trips.map((trip) => (
                  <Card key={trip.id} className="border border-gray-200 hover:border-mahindra-red/50 transition-colors">
                    <CardContent className="p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Trip Info */}
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-gray-900">{trip.name}</h3>
                            <Badge variant={getStatusBadgeVariant(trip.status)}>
                              {trip.status}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm text-gray-600">
                            <div>
                              <span className="font-medium">Origin:</span> {trip.origin || 'N/A'}
                            </div>
                            <div>
                              <span className="font-medium">Created:</span> {format(new Date(trip.created_at), 'MMM dd, yyyy')}
                            </div>
                            <div>
                              <span className="font-medium">Container:</span> {trip.container_type || 'Standard'}
                            </div>
                            <div>
                              <span className="font-medium">Execution:</span> {trip.execution_time ? `${trip.execution_time}s` : 'N/A'}
                            </div>
                            {trip.vehicle_type && (
                              <div>
                                <span className="font-medium">Vehicle Type:</span> {trip.vehicle_type}
                              </div>
                            )}
                            {trip.vehicle_number && (
                              <div>
                                <span className="font-medium">Vehicle:</span> {trip.vehicle_number}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Metrics */}
                        {trip.optimization_id && (
                          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 text-center">
                            <div>
                              <div className="text-2xl font-bold text-mahindra-red">
                                {trip.optimized_placed_boxes || 0}
                              </div>
                              <div className="text-xs text-gray-500">Boxes Placed</div>
                            </div>
                            <div>
                              <div className="text-2xl font-bold text-green-600">
                                {trip.volume_utilization ? `${Number(trip.volume_utilization).toFixed(1)}%` : '0%'}
                              </div>
                              <div className="text-xs text-gray-500">Volume Used</div>
                            </div>
                            <div>
                              <div className="text-2xl font-bold text-blue-600">
                                {trip.weight_utilization ? `${Number(trip.weight_utilization).toFixed(1)}%` : '0%'}
                              </div>
                              <div className="text-xs text-gray-500">Weight Used</div>
                            </div>
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex flex-col gap-2">
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => viewTripDetails(trip.id)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              View
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => exportTrip(trip.id, 'csv')}
                            >
                              <Download className="h-4 w-4 mr-2" />
                              Export
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteTrip(trip.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          {trip.optimization_id && (
                            <Button
                              size="sm"
                              onClick={() => optimizeTrip(trip)}
                              className="bg-mahindra-red hover:bg-mahindra-red/90 text-white"
                            >
                              <Truck className="h-4 w-4 mr-2" />
                              Re-optimize
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-6">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchTrips(currentPage - 1)}
                  disabled={!pagination.hasPrevPage}
                >
                  Previous
                </Button>

                <div className="flex gap-1">
                  {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                    const page = i + 1;
                    return (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => fetchTrips(page)}
                        className={currentPage === page ? "bg-mahindra-red hover:bg-mahindra-red/90" : ""}
                      >
                        {page}
                      </Button>
                    );
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchTrips(currentPage + 1)}
                  disabled={!pagination.hasNextPage}
                >
                  Next
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default TripHistoryPage;
