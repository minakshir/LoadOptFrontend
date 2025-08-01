import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Papa from 'papaparse';
import { Layout } from '@/components/layout/Layout'; // Added Layout import
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UploadCloud, Search, X, Truck, PackagePlus, AlertCircle, MapPin, Package, FileText, CheckCircle, Circle } from 'lucide-react';
import { useRoutePlannerStore } from '../stores/routePlannerStore';
import { geneticAPI } from '@/lib/api';

const TripViewerPage = () => {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedTrips, setSelectedTrips] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Zustand store
  const {
    setOrigin,
    setContainerData,
    setTripId,
    setVehicleInfo,
    initializeBoxes,
    reset: resetStore
  } = useRoutePlannerStore();

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    setError('');
    setTrips([]);
    setSelectedFile(file);
    if (file) {
      if (file.type !== 'text/csv') {
        setError('Invalid file type. Please upload a CSV file.');
        return;
      }
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.errors.length > 0) {
            console.error('CSV Parsing Errors:', results.errors);
            setError(`Error parsing CSV: ${results.errors[0].message}. Please check file format and column headers.`);
            return;
          }
          if (!results.data || results.data.length === 0) {
            setError('CSV file is empty or has no data rows.');
            return;
          }
          const REQUIRED_COLUMNS = [
            'Trip Number', 'Vehicle Number', 'Product ID', 'source', 'destination', 
            'number_of_items', 'weight_per_box', 'length', 'width', 'height', 
            'Vehicle Type_vehicle', 'length_vehicle', 'width_vehicle', 'height_vehicle',
            'Category', 'maxWeight'
          ];
          const headers = Object.keys(results.data[0]);
          const missingColumns = REQUIRED_COLUMNS.filter(col => !headers.includes(col));

          if (missingColumns.length > 0) {
            setError(`Missing required columns in CSV: ${missingColumns.join(', ')}.`);
            return;
          }
          processData(results.data);
        },
        error: (err) => {
          console.error('Error parsing CSV:', err);
          setError('Error parsing CSV file. Please ensure it is correctly formatted and readable.');
        }
      });
    }
  };

  const processData = (data) => {
    try {
      const groupedTrips = data.reduce((acc, item) => {
        const tripNumber = item['Trip Number']?.trim();
        if (!tripNumber) return acc;

        // Initialize trip data if it doesn't exist
        if (!acc[tripNumber]) {
          acc[tripNumber] = {
            tripId: tripNumber,
            vehicleNumber: item['Vehicle Number']?.trim(),
            source: item['source']?.trim(),
            vehicleType: item['Vehicle Type_vehicle']?.trim() || 'Standard',
            vehicleLength: parseFloat(item['length_vehicle']) || 0,
            vehicleWidth: parseFloat(item['width_vehicle']) || 0,
            vehicleHeight: parseFloat(item['height_vehicle']) || 0,
            maxWeight: parseFloat(item['maxWeight']) || 0,
            items: [],
          };
        }

        // Process the current item
        const productId = item['Product ID']?.trim();
        let numItems = parseInt(item['number_of_items'], 10);
        if (isNaN(numItems) || numItems < 0) {
          console.warn(`[TripViewerPage] Invalid or negative number_of_items ('${item['number_of_items']}') for Product ID ${productId} in Trip ${tripNumber}. Defaulting to 0 for this row's contribution.`);
          numItems = 0;
        }
        const newItem = {
          productId,
          numberOfItems: numItems,
          length: parseFloat(item['length']),
          width: parseFloat(item['width']),
          height: parseFloat(item['height']),
          destination: item['destination']?.trim(),
          weight: item['weight_per_box'] ? parseFloat(item['weight_per_box']) : undefined,
          priority: item['priority'] ? parseInt(item['priority'], 10) : undefined,
          category: item['Category']?.trim()?.toLowerCase() === 'fragile' ? 'fragile' : 'normal',
        };

        const formatNumberForKey = (num, decimalPlaces = 3) => {
          if (typeof num !== 'number' || isNaN(num)) {
            return (num === undefined || num === null) ? '' : String(num).trim();
          }
          return num.toFixed(decimalPlaces);
        };

        // Normalize components for the key from the new item
        const normProductId = (newItem.productId || '').toString().trim();
        const normLength = formatNumberForKey(newItem.length);
        const normWidth = formatNumberForKey(newItem.width);
        const normHeight = formatNumberForKey(newItem.height);
        const normDestination = (newItem.destination || '').toString().trim().toLowerCase();
        const normWeight = formatNumberForKey(newItem.weight);
        const normCategory = (newItem.category || 'normal').toLowerCase().trim();

        // Include category in the item key to keep fragile items separate from normal ones
      const itemKey = `${normProductId}-${normLength}-${normWidth}-${normHeight}-${normDestination}-${normWeight}-${item.category}`;

        const existingItemIndex = acc[tripNumber].items.findIndex(
            (existing) => {
                // Normalize components for the key from the existing item for comparison
                const exNormProductId = (existing.productId || '').toString().trim();
                const exNormLength = formatNumberForKey(existing.length);
                const exNormWidth = formatNumberForKey(existing.width);
                const exNormHeight = formatNumberForKey(existing.height);
                const exNormDestination = (existing.destination || '').toString().trim().toLowerCase();
                const exNormWeight = formatNumberForKey(existing.weight);
                const exNormCategory = (existing.category || 'normal').toLowerCase().trim();
                return `${exNormProductId}-${exNormLength}-${exNormWidth}-${exNormHeight}-${exNormDestination}-${exNormWeight}-${exNormCategory}` === itemKey;
            }
        );

        if (existingItemIndex > -1) {
          // If item type already exists, add to its quantity
          acc[tripNumber].items[existingItemIndex].numberOfItems += newItem.numberOfItems;
        } else {
          // Otherwise, add new item type
          acc[tripNumber].items.push(newItem);
        }
        return acc;
      }, {});
      const processedTrips = Object.values(groupedTrips);
      if(processedTrips.length === 0) {
        setError("No valid trip data found in the CSV after processing.");
      }
      setTrips(processedTrips);
    } catch (e) {
      console.error("Error processing data:", e);
      setError("An error occurred while processing the trip data. Please check data integrity.");
      setTrips([]);
    }
  };

  const filteredTrips = trips.filter(trip =>
    trip.tripId && trip.tripId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Handle trip selection
  const handleTripSelection = (trip, isSelected) => {
    if (isSelected) {
      if (selectedTrips.length >= 5) {
        setError('Maximum 5 trips can be selected for processing.');
        return;
      }
      setSelectedTrips(prev => [...prev, trip]);
    } else {
      setSelectedTrips(prev => prev.filter(t => t.tripId !== trip.tripId));
    }
    // Clear error when selection changes
    if (error && error.includes('Maximum 5 trips')) {
      setError('');
    }
  };

  // Handle processing selected trips
  const handleProcessSelectedTrips = async () => {
    if (selectedTrips.length === 0) {
      setError('Please select at least one trip to process.');
      return;
    }

    setIsProcessing(true);
    try {
      // Process each trip through route planner
      const processedTrips = [];

      for (const trip of selectedTrips) {
        // Convert trip items to the format expected by route planner (keep original quantities)
        const storeBoxes = [];

        trip.items.forEach((item, itemIndex) => {
          storeBoxes.push({
            id: `item-${itemIndex + 1}`, // Use simple item-X format
            destination: item.destination || '',
            dimensions: {
              length: parseFloat(item.length) || 1,
              width: parseFloat(item.width) || 1,
              height: parseFloat(item.height) || 1
            },
            weight: parseFloat(item.weight) || 1,
            quantity: parseInt(item.numberOfItems || 1),
            category: item.category || 'normal'
          });
        });

        // Prepare container data
        const containerData = {
          length: parseFloat(trip.vehicleLength) || 10,
          width: parseFloat(trip.vehicleWidth) || 2.5,
          height: parseFloat(trip.vehicleHeight) || 2.5,
          maxWeight: parseFloat(trip.maxWeight) || 10000
        };

        // Process through route planner API
        try {
          const apiResult = await geneticAPI.calculatePriorities(trip.source || '', storeBoxes);

          processedTrips.push({
            ...trip,
            routePlannerResult: apiResult,
            containerData: containerData,
            processedBoxes: storeBoxes,
            status: 'processed'
          });
        } catch (error) {
          console.error(`Error processing trip ${trip.tripId}:`, error);
          processedTrips.push({
            ...trip,
            containerData: containerData,
            processedBoxes: storeBoxes,
            status: 'error',
            error: error.message
          });
        }
      }

      // Store processed trips in localStorage for cargo optimizer
      localStorage.setItem('processedTrips', JSON.stringify(processedTrips));

      // Navigate to cargo optimizer
      navigate('/cargo-optimizer');

    } catch (error) {
      console.error('Error processing selected trips:', error);
      setError('Failed to process selected trips. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCalculate = (trip) => {
    console.log('[TripViewerPage] handleCalculate - incoming trip.items:', JSON.stringify(trip.items, null, 2)); // DEBUG
    setIsLoading(true);
    setModalError('');

    // Reset the store first
    resetStore();

    // Convert trip items to Zustand store format - PRESERVE CATEGORIES WITH QUANTITIES
    const storeBoxes = [];

    if (trip && trip.items) {
      trip.items.forEach((item, index) => {
        const itemLength = parseFloat(item.length);
        const itemWidth = parseFloat(item.width);
        const itemHeight = parseFloat(item.height);
        const itemWeight = parseFloat(item.weight);
        const quantity = parseInt(item.numberOfItems || 1, 10);

        if (isNaN(itemLength) || itemLength <= 0 ||
            isNaN(itemWidth) || itemWidth <= 0 ||
            isNaN(itemHeight) || itemHeight <= 0 ||
            isNaN(itemWeight) || itemWeight <= 0 ||
            quantity <= 0 || !item.destination) {
          console.warn(`[TripViewerPage] Skipping invalid item:`, item);
          return;
        }

        // Generate simple item ID
        const boxId = `item-${index + 1}`;

        storeBoxes.push({
          id: boxId,
          destination: item.destination,
          dimensions: {
            length: itemLength,
            width: itemWidth,
            height: itemHeight
          },
          weight: itemWeight,
          quantity: quantity, // Keep the original quantity
          category: item.category || 'normal' // Preserve the category (fragile/normal)
        });
      });
    }

    console.log('[TripViewerPage] Store boxes with preserved categories:', JSON.stringify(storeBoxes, null, 2));

    // Basic validation
    if (storeBoxes.length === 0) {
      setModalError('No valid items found in this trip.');
      setIsLoading(false);
      return;
    }

    // Prepare container data
    const containerData = {
      length: trip.vehicleLength,
      width: trip.vehicleWidth,
      height: trip.vehicleHeight,
      maxWeight: trip.maxWeight || 20000,
      source: trip.source,
      containerType: trip.vehicleType || 'Standard'
    };

    if (isNaN(containerData.length) || containerData.length <= 0 ||
        isNaN(containerData.width) || containerData.width <= 0 ||
        isNaN(containerData.height) || containerData.height <= 0) {
      setModalError('Invalid vehicle dimensions for this trip. Cannot optimize.');
      setIsLoading(false);
      return;
    }

    try {
      // Set data in Zustand store
      setOrigin(trip.source || '');
      setContainerData(containerData);
      setTripId(trip.tripId);
      setVehicleInfo({
        vehicleType: trip.vehicleType || 'Standard',
        vehicleNumber: trip.vehicleNumber || 'N/A'
      });
      initializeBoxes(storeBoxes);

      console.log('[TripViewerPage] Data set in store, navigating to route planner...');

      // Navigate to Route Planner
      navigate('/route-planner');
      setIsLoading(false);
    } catch (err) {
      console.error('Error preparing data for route planner:', err);
      setModalError('Failed to prepare data for route planner. Please check console.');
      setIsLoading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
        
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-mahindra-red mb-4">
            Trip Viewer & Planner
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto dark:text-mahindra-white">
            Upload trip data via CSV to visualize details and seamlessly send to the Cargo Optimizer
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 mr-3 flex-shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Upload Section */}
        <Card className="mb-12 border border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center text-xl text-mahindra-red">
              <UploadCloud className="h-6 w-6 mr-3 text-gray-600" />
              Upload Trip Data CSV
            </CardTitle>
            <CardDescription className="text-gray-600 dark:text-mahindra-white">
              Ensure your CSV includes: Vehicle Number, Trip Number, Product ID, source, destination, number_of_items, weight_per_box, length, width, height, Vehicle Type_vehicle, length_vehicle, width_vehicle, height_vehicle, maxWeight, Category.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <label className="flex items-center justify-center px-4 py-2.5 bg-mahindra-red text-white rounded-md cursor-pointer hover:bg-mahindra-red-dark transition-colors">
                <UploadCloud className="h-5 w-5 mr-2" />
                <span>Choose File</span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />
              </label>
              {selectedFile && (
                <span className="text-sm text-gray-600">
                  {selectedFile.name}
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Trips Section */}
        {trips.length > 0 && (
          <div className="space-y-8">
            
            {/* Search and Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">Available Trips</h2>
                <p className="text-gray-600 mt-1">{filteredTrips.length} trips found</p>
              </div>
              
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search by Trip Number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 border-gray-300 focus:border-red-500 focus:ring-red-500"
                />
              </div>
            </div>

            {/* Selection Summary */}
            {selectedTrips.length > 0 && (
              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-blue-600" />
                    <span className="text-blue-800 font-medium">
                      {selectedTrips.length} trip{selectedTrips.length > 1 ? 's' : ''} selected
                    </span>
                    <span className="text-blue-600 text-sm">
                      (Max 5 allowed)
                    </span>
                  </div>
                  <Button
                    onClick={handleProcessSelectedTrips}
                    disabled={isProcessing || selectedTrips.length === 0}
                    className="bg-mahindra-red hover:bg-mahindra-red/90 text-white"
                  >
                    {isProcessing ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Processing...
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <PackagePlus className="h-4 w-4 mr-2" />
                        Process Selected Trips
                      </div>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Trip Cards - Single Column */}
            {filteredTrips.length > 0 ? (
              <div className="space-y-4">
                {filteredTrips.map((trip) => {
                  const totalItems = trip.items.reduce((sum, item) => sum + (item.numberOfItems || 0), 0);
                  const fragileItems = trip.items.filter(item => item.category === 'fragile').length;
                  const destinations = new Set(trip.items.map(item => item.destination)).size;
                  const isSelected = selectedTrips.some(t => t.tripId === trip.tripId);

                  return (
                    <Card
                      key={trip.tripId}
                      className={`transition-all duration-300 border rounded-xl overflow-hidden ${
                        isSelected
                          ? 'border-mahindra-red bg-mahindra-red/5 shadow-lg'
                          : 'border-gray-200 hover:border-mahindra-red/70 hover:shadow-xl'
                      }`}
                    >
                      <CardHeader className={`pb-3 transition-all duration-300 ${
                        isSelected
                          ? 'bg-gradient-to-r from-mahindra-red/10 to-mahindra-red/5'
                          : 'bg-gradient-to-r from-gray-50 to-white hover:from-mahindra-red/5 hover:to-white'
                      }`}>
                        <CardTitle className="flex items-center justify-between text-lg">
                          <div className="flex items-center gap-3">
                            {/* Selection Checkbox */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTripSelection(trip, !isSelected);
                              }}
                              className="flex items-center justify-center transition-colors hover:scale-110"
                            >
                              {isSelected ? (
                                <CheckCircle className="h-5 w-5 text-mahindra-red" />
                              ) : (
                                <Circle className="h-5 w-5 text-gray-400" />
                              )}
                            </button>
                            <div className="flex items-center text-mahindra-red">
                              <Truck className="h-5 w-5 mr-2" />
                              Trip {trip.tripId}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {fragileItems > 0 && (
                              <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">
                                {fragileItems} Fragile
                              </span>
                            )}
                            <Button
                              variant="outline"
                              size="lg"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTrip(trip);
                                setModalError('');
                              }}
                              className="text-s hover:bg-mahindra-red hover:text-white"
                            >
                              View Details
                            </Button>
                          </div>
                        </CardTitle>
                        <CardDescription className="text-gray-600 font-medium ml-8">
                          {trip.vehicleNumber || 'N/A'} • {trip.vehicleType || 'Standard'}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="pt-0 ml-8">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div className="flex items-center text-gray-600">
                            <MapPin className="h-4 w-4 mr-2 text-gray-500" />
                            <div>
                              <div className="text-xs text-gray-500">Source</div>
                              <span className="font-medium truncate">{trip.source || 'N/A'}</span>
                            </div>
                          </div>

                          <div className="flex items-center text-gray-600">
                            <Package className="h-4 w-4 mr-2 text-gray-500" />
                            <div>
                              <div className="text-xs text-gray-500">Total Items</div>
                              <span className="font-medium">{totalItems}</span>
                            </div>
                          </div>

                          <div className="text-gray-600">
                            <div className="text-xs text-gray-500">Item Types</div>
                            <span className="font-medium">{trip.items.length}</span>
                          </div>

                          <div className="text-gray-600">
                            <div className="text-xs text-gray-500">Destinations</div>
                            <span className="font-medium">{destinations}</span>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-gray-100">
                          <div className="text-xs text-gray-500 mb-1">Vehicle Dimensions</div>
                          <div className="text-sm font-medium text-gray-700">
                            {trip.vehicleLength || 'N/A'}m × {trip.vehicleWidth || 'N/A'}m × {trip.vehicleHeight || 'N/A'}m
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-16 bg-white rounded-lg border border-gray-200">
                <Search className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Trips Found</h3>
                <p className="text-gray-600">No trips match your search criteria.</p>
              </div>
            )}
          </div>
        )}

        {/* Modal */}
        {selectedTrip && (
          <div className="fixed inset-0 mt-[73px] bg-black bg-opacity-50 flex items-center justify-center p-2 sm:p-4 z-[100]" onClick={() => setSelectedTrip(null)}>
            <Card
              className="w-full max-w-3xl bg-white max-h-[80vh] sm:max-h-[85vh] flex flex-col shadow-2xl rounded-lg overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <CardHeader className="border-b bg-gradient-to-r from-black to-mahindra-red text-white p-3 sm:p-4 flex-shrink-0 relative z-10">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-base sm:text-xl font-bold truncate">Trip {selectedTrip.tripId}</CardTitle>
                    <p className="text-white/90 mt-1 text-xs sm:text-sm truncate">{selectedTrip.vehicleNumber} • {selectedTrip.vehicleType}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSelectedTrip(null)}
                    className="text-white hover:bg-white/20 flex-shrink-0 ml-2"
                  >
                    <X className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                </div>
              </CardHeader>

              {/* Modal Content */}
              <CardContent className="p-3 sm:p-4 overflow-y-auto flex-grow bg-gray-50 min-h-0 relative z-0 max-h-full">

                {/* Trip Overview Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
                  {/* Vehicle Information */}
                  <div className="bg-white p-3 sm:p-4 rounded-xl shadow-sm border border-gray-200">
                    <h4 className="font-semibold text-gray-900 mb-2 sm:mb-3 flex items-center text-sm sm:text-base">
                      <Truck className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-mahindra-red flex-shrink-0" />
                      Vehicle Information
                    </h4>
                    <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600">Number:</span>
                        <span className="font-medium text-right ml-2 break-all">{selectedTrip.vehicleNumber || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600">Type:</span>
                        <span className="font-medium text-right ml-2">{selectedTrip.vehicleType || 'Standard'}</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600">Dimensions:</span>
                        <span className="font-medium text-right ml-2">{selectedTrip.vehicleLength}×{selectedTrip.vehicleWidth}×{selectedTrip.vehicleHeight}m</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600">Max Weight:</span>
                        <span className="font-medium text-right ml-2">{selectedTrip.maxWeight || 'N/A'} kg</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600">Source:</span>
                        <span className="font-medium text-right ml-2 break-all">{selectedTrip.source || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Trip Analytics */}
                  <div className="bg-white p-3 sm:p-4 rounded-xl shadow-sm border border-gray-200">
                    <h4 className="font-semibold text-gray-900 mb-2 sm:mb-3 flex items-center text-sm sm:text-base">
                      <FileText className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-blue-600 flex-shrink-0" />
                      Trip Analytics
                    </h4>
                    <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600">Total Items:</span>
                        <span className="font-medium text-right ml-2">{selectedTrip.items.reduce((sum, item) => sum + (item.numberOfItems || 0), 0)}</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600">Item Types:</span>
                        <span className="font-medium text-right ml-2">{selectedTrip.items.length}</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600">Destinations:</span>
                        <span className="font-medium text-right ml-2">{new Set(selectedTrip.items.map(item => item.destination)).size}</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600">Total Weight:</span>
                        <span className="font-medium text-right ml-2">
                          {selectedTrip.items.reduce((sum, item) => sum + ((item.weight || 0) * (item.numberOfItems || 0)), 0).toFixed(1)} kg
                        </span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600">Fragile Items:</span>
                        <span className="font-medium text-red-600 text-right ml-2">
                          {selectedTrip.items.filter(item => item.category === 'fragile').length}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Capacity Analysis */}
                  <div className="bg-white p-3 sm:p-4 rounded-xl shadow-sm border border-gray-200">
                    <h4 className="font-semibold text-gray-900 mb-2 sm:mb-3 flex items-center text-sm sm:text-base">
                      <Package className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-green-600 flex-shrink-0" />
                      Capacity Analysis
                    </h4>
                    <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                      {(() => {
                        const vehicleVolume = (selectedTrip.vehicleLength || 0) * (selectedTrip.vehicleWidth || 0) * (selectedTrip.vehicleHeight || 0);
                        const totalItemVolume = selectedTrip.items.reduce((sum, item) => {
                          const itemVolume = (item.length || 0) * (item.width || 0) * (item.height || 0);
                          return sum + (itemVolume * (item.numberOfItems || 0));
                        }, 0);
                        const volumeUtilization = vehicleVolume > 0 ? (totalItemVolume / vehicleVolume * 100) : 0;

                        const totalWeight = selectedTrip.items.reduce((sum, item) => sum + ((item.weight || 0) * (item.numberOfItems || 0)), 0);
                        const weightUtilization = selectedTrip.maxWeight > 0 ? (totalWeight / selectedTrip.maxWeight * 100) : 0;

                        return (
                          <>
                            <div className="flex justify-between items-start">
                              <span className="text-gray-600">Vehicle Volume:</span>
                              <span className="font-medium text-right ml-2">{vehicleVolume.toFixed(2)} m³</span>
                            </div>
                            <div className="flex justify-between items-start">
                              <span className="text-gray-600">Items Volume:</span>
                              <span className="font-medium text-right ml-2">{totalItemVolume.toFixed(2)} m³</span>
                            </div>
                            <div className="flex justify-between items-start">
                              <span className="text-gray-600">Volume Usage:</span>
                              <span className={`font-medium text-right ml-2 ${volumeUtilization > 100 ? 'text-red-600' : volumeUtilization > 80 ? 'text-orange-600' : 'text-green-600'}`}>
                                {volumeUtilization.toFixed(1)}%
                              </span>
                            </div>
                            <div className="flex justify-between items-start">
                              <span className="text-gray-600">Weight Usage:</span>
                              <span className={`font-medium text-right ml-2 ${weightUtilization > 100 ? 'text-red-600' : weightUtilization > 80 ? 'text-orange-600' : 'text-green-600'}`}>
                                {weightUtilization.toFixed(1)}%
                              </span>
                            </div>
                            {(volumeUtilization > 100 || weightUtilization > 100) && (
                              <div className="text-xs text-red-600 mt-2 p-2 bg-red-50 rounded">
                                ⚠️ Capacity exceeded - optimization needed
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Items Section */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                  <div className="p-3 sm:p-4 border-b border-gray-200">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div className="flex items-center">
                        <Package className="h-5 w-5 sm:h-6 sm:w-6 mr-2 sm:mr-3 text-mahindra-red flex-shrink-0" />
                        Cargo Items
                      </div>
                      <span className="text-xs sm:text-sm font-normal text-gray-500">
                        {selectedTrip.items.length} types • {selectedTrip.items.reduce((sum, item) => sum + (item.numberOfItems || 0), 0)} total items
                      </span>
                    </h3>
                  </div>

                  {selectedTrip.items && selectedTrip.items.length > 0 ? (
                    <div className="p-3 sm:p-4">
                      {/* Items Summary */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-3 sm:mb-4 p-2 sm:p-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg">
                        <div className="text-center p-1 sm:p-2">
                          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-mahindra-red">
                            {selectedTrip.items.reduce((sum, item) => sum + (item.numberOfItems || 0), 0)}
                          </div>
                          <div className="text-xs text-gray-600 font-medium">Total Items</div>
                        </div>
                        <div className="text-center p-1 sm:p-2">
                          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-blue-600">
                            {new Set(selectedTrip.items.map(item => item.destination)).size}
                          </div>
                          <div className="text-xs text-gray-600 font-medium">Destinations</div>
                        </div>
                        <div className="text-center p-1 sm:p-2">
                          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-green-600">
                            {selectedTrip.items.filter(item => item.category === 'normal').length}
                          </div>
                          <div className="text-xs text-gray-600 font-medium">Normal</div>
                        </div>
                        <div className="text-center p-1 sm:p-2">
                          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-red-600">
                            {selectedTrip.items.filter(item => item.category === 'fragile').length}
                          </div>
                          <div className="text-xs text-gray-600 font-medium">Fragile</div>
                        </div>
                      </div>

                      {/* Items List */}
                      <div className="space-y-1 sm:space-y-2 max-h-48 sm:max-h-60 overflow-y-auto pr-1 sm:pr-2">
                        {selectedTrip.items.map((item, index) => {
                          const isFragile = item.category === 'fragile';
                          const itemVolume = (item.length || 0) * (item.width || 0) * (item.height || 0);
                          const totalItemWeight = (item.weight || 0) * (item.numberOfItems || 0);

                          return (
                            <div
                              key={index}
                              className={`p-3 sm:p-4 rounded-lg border-2 transition-all hover:shadow-md ${
                                isFragile
                                  ? 'border-red-200 bg-red-50 hover:bg-red-100'
                                  : 'border-gray-200 bg-white hover:bg-gray-50'
                              }`}
                            >
                              <div className="flex justify-between items-start mb-2 sm:mb-3">
                                <div className="min-w-0 flex-1">
                                  <h4 className="font-semibold text-gray-900 text-sm sm:text-lg truncate">
                                    {item.productId || `Item ${index + 1}`}
                                  </h4>
                                  {item.destination && (
                                    <p className="text-xs sm:text-sm text-gray-600 flex items-center mt-1">
                                      <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                                      <span className="truncate">{item.destination}</span>
                                    </p>
                                  )}
                                </div>
                                <div className="flex flex-col items-end gap-1 ml-2 flex-shrink-0">
                                  {isFragile && (
                                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
                                      🔴 Fragile
                                    </span>
                                  )}
                                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                    Qty: {item.numberOfItems}
                                  </span>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 text-xs sm:text-sm">
                                <div className="bg-white/50 p-2 rounded">
                                  <span className="text-gray-500 block">Dimensions</span>
                                  <span className="font-medium text-xs sm:text-sm">{item.length}×{item.width}×{item.height}m</span>
                                </div>
                                <div className="bg-white/50 p-2 rounded">
                                  <span className="text-gray-500 block">Volume</span>
                                  <span className="font-medium">{itemVolume.toFixed(3)} m³</span>
                                </div>
                                {item.weight && (
                                  <div className="bg-white/50 p-2 rounded">
                                    <span className="text-gray-500 block">Unit Weight</span>
                                    <span className="font-medium">{item.weight} kg</span>
                                  </div>
                                )}
                                {item.weight && (
                                  <div className="bg-white/50 p-2 rounded">
                                    <span className="text-gray-500 block">Total Weight</span>
                                    <span className="font-medium">{totalItemWeight.toFixed(1)} kg</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-500">
                      <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <h4 className="text-lg font-medium text-gray-900 mb-2">No Items Found</h4>
                      <p>No items are listed for this trip</p>
                    </div>
                  )}
                </div>

                {/* Error Message */}
                {modalError && (
                  <div className="mt-6 p-4 bg-red-50 border-l-4 border-red-400 text-red-700 rounded-r-lg flex items-center shadow-sm">
                    <AlertCircle className="h-5 w-5 mr-3 flex-shrink-0 text-red-500" />
                    <span className="font-medium">{modalError}</span>
                  </div>
                )}
              </CardContent>

              {/* Modal Footer */}
              <div className="p-3 sm:p-4 border-t border-gray-200 bg-gray-50 flex-shrink-0">
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setSelectedTrip(null)}
                    className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-100 py-2 sm:py-3"
                  >
                    Close
                  </Button>
                  <Button
                    onClick={() => handleCalculate(selectedTrip)}
                    disabled={isLoading}
                    className="flex-2 bg-gradient-to-r from-mahindra-red to-mahindra-red/90 hover:from-mahindra-red/90 hover:to-mahindra-red text-white font-semibold py-2 sm:py-3 px-4 sm:px-6 text-sm sm:text-lg flex items-center justify-center transition-all duration-200 ease-in-out disabled:bg-gray-400 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
                  >
                    {isLoading ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white mr-2 sm:mr-3"></div>
                        <span className="hidden sm:inline">Processing Trip Data...</span>
                        <span className="sm:hidden">Processing...</span>
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <PackagePlus className="h-4 w-4 sm:h-5 sm:w-5 mr-2 sm:mr-3" />
                        <span className="hidden sm:inline">Proceed to Route Planner</span>
                        <span className="sm:hidden">Proceed</span>
                      </div>
                    )}
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default TripViewerPage;