import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

// Sequential ID counter for generating simple IDs
let boxIdCounter = 1;

// Function to generate sequential box IDs
const generateBoxId = () => {
  return `item-${boxIdCounter++}`;
};

// Function to reset the ID counter (useful for new sessions)
const resetBoxIdCounter = () => {
  boxIdCounter = 1;
};

// Types
const createDefaultBox = () => ({
  id: generateBoxId(),
  destination: "",
  dimensions: { length: 0, width: 0, height: 0 },
  weight: 0,
  quantity: 1,
  category: 'normal',
  type: 'box', // 'box' or 'pallet'
  pallet_type: null // euro, iso, gma, etc.
});

// Standard pallet types with dimensions and weight capacity
const PALLET_TYPES = {
  euro: {
    name: 'Euro Pallet (EUR 1)',
    length: 1.2,
    width: 0.8,
    height: 0.144,
    maxWeight: 1500, // kg
    maxStackHeight: 2.0 // meters
  },
  iso: {
    name: 'ISO Standard Pallet',
    length: 1.2,
    width: 1.0,
    height: 0.144,
    maxWeight: 1500,
    maxStackHeight: 2.0
  },
  gma: {
    name: 'North American (GMA)',
    length: 1.219,
    width: 1.016,
    height: 0.144,
    maxWeight: 1500,
    maxStackHeight: 2.0
  },
  half: {
    name: 'Half Pallet',
    length: 0.8,
    width: 0.6,
    height: 0.144,
    maxWeight: 750,
    maxStackHeight: 1.5
  },
  quarter: {
    name: 'Quarter Pallet',
    length: 0.6,
    width: 0.4,
    height: 0.144,
    maxWeight: 375,
    maxStackHeight: 1.2
  },
  industrial: {
    name: 'Industrial Pallet',
    length: 1.2,
    width: 1.2,
    height: 0.144,
    maxWeight: 2000,
    maxStackHeight: 2.5
  }
};

// Sequential ID counter for planned pallets
let palletIdCounter = 1;

// Function to generate sequential pallet IDs
const generatePalletId = () => {
  return `pallet-${palletIdCounter++}`;
};

// Function to reset the pallet ID counter
const resetPalletIdCounter = () => {
  palletIdCounter = 1;
};

const createDefaultPlannedPallet = (palletType = 'euro') => ({
  id: generatePalletId(),
  palletType,
  palletSpec: PALLET_TYPES[palletType],
  boxes: [], // Array of boxes optimized on this pallet
  totalWeight: 0,
  totalVolume: 0,
  optimizationResult: null, // Result from genetic algorithm
  isOptimized: false
});

// Function to create a consolidated pallet entity for cargo optimization
const createConsolidatedPalletEntity = (plannedPallet, palletNumber) => {
  const { palletSpec, boxes, optimizationResult } = plannedPallet;

  // Calculate total dimensions of the loaded pallet
  const palletBaseHeight = palletSpec.height || 0.144; // Default pallet height

  // Calculate maximum stacked height from optimization result or estimate
  let maxStackedHeight = 0;
  if (optimizationResult && optimizationResult.solution) {
    // Find the maximum Z position + box height from optimized placement
    maxStackedHeight = optimizationResult.solution.reduce((maxHeight, placedBox) => {
      const boxTopHeight = (placedBox.z || 0) + (placedBox.height || 0);
      return Math.max(maxHeight, boxTopHeight);
    }, 0);
  } else {
    // Estimate height if no optimization result (simple stacking)
    const totalVolume = boxes.reduce((sum, box) =>
      sum + (box.dimensions.length * box.dimensions.width * box.dimensions.height * box.quantity), 0);
    const palletBaseArea = palletSpec.length * palletSpec.width;
    maxStackedHeight = totalVolume / palletBaseArea;
  }

  // Calculate total weight including pallet base
  const palletBaseWeight = palletSpec.weight || 50; // Default pallet weight in kg
  const totalBoxWeight = boxes.reduce((sum, box) => sum + (box.weight * box.quantity), 0);
  const totalWeight = palletBaseWeight + totalBoxWeight;

  // Determine fragility - if any box is fragile, mark the entire pallet as fragile
  const hasFragileBoxes = boxes.some(box => box.fragility === 'fragile');

  // Determine priority - use the highest priority (lowest number) among all boxes
  const priorities = boxes.map(box => box.priority || 999).filter(p => p !== 999);
  const highestPriority = priorities.length > 0 ? Math.min(...priorities) : 999;

  // Create list of contained box IDs for tracking
  const containedBoxIds = boxes.map(box => box.id);

  // Generate consolidated pallet ID in the requested format
  const consolidatedId = `pallet-${String(palletNumber).padStart(2, '0')}`;

  return {
    id: consolidatedId,
    type: 'planned-pallet',
    palletType: plannedPallet.palletType,

    // Consolidated dimensions
    dimensions: {
      length: palletSpec.length,
      width: palletSpec.width,
      height: palletBaseHeight + maxStackedHeight
    },

    // Total weight
    weight: totalWeight,

    // Always quantity 1 (pallet is a single unit)
    quantity: 1,

    // Fragility based on contained boxes
    fragility: hasFragileBoxes ? 'fragile' : 'normal',

    // Priority based on highest priority box
    priority: highestPriority,

    // Pallet properties
    category: 'pallet',
    canRotate: false, // Pallets typically cannot be rotated

    // Detailed tracking information
    containedBoxes: boxes.map(box => ({
      id: box.id,
      dimensions: box.dimensions,
      weight: box.weight,
      quantity: box.quantity,
      fragility: box.fragility,
      priority: box.priority
    })),

    // Reference to full pallet data for detailed tracking
    plannedPallet: {
      id: plannedPallet.id,
      palletType: plannedPallet.palletType,
      palletSpec: palletSpec,
      optimizationResult: optimizationResult,
      totalBoxCount: boxes.reduce((sum, box) => sum + box.quantity, 0),
      isOptimized: plannedPallet.isOptimized
    },

    // Metadata for identification
    description: `Planned pallet containing ${boxes.length} box types (${boxes.reduce((sum, box) => sum + box.quantity, 0)} total boxes)`,
    containedBoxIds: containedBoxIds
  };
};

export const useRoutePlannerStore = create(
  persist(
    immer((set, get) => ({
      // Initial state
      origin: "",
      boxes: [createDefaultBox()],
      loading: false,
      result: null,
      tripId: null,
      containerData: null,
      vehicleInfo: null, // Store vehicle type and name

      // Pallet planning state
      palletPlanningMode: false,
      currentPalletBoxes: [], // Boxes being planned for current pallet
      plannedPallets: [], // Array of completed planned pallets
      selectedPalletType: 'euro',
      currentPalletOptimization: null,

      // Basic setters
      setOrigin: (origin) => set((state) => {
        state.origin = origin;
      }),

      setTripId: (tripId) => set((state) => {
        state.tripId = tripId;
      }),

      setContainerData: (data) => set((state) => {
        state.containerData = data;
      }),

      setVehicleInfo: (vehicleInfo) => set((state) => {
        state.vehicleInfo = vehicleInfo;
      }),

      setLoading: (loading) => set((state) => {
        state.loading = loading;
      }),

      setResult: (result) => set((state) => {
        state.result = result;
      }),

      // Box management
      createDefaultBox,

      addBox: () => set((state) => {
        state.boxes.push(createDefaultBox());
      }),

      removeBox: (index) => set((state) => {
        if (state.boxes.length > 1) {
          state.boxes.splice(index, 1);
        } else {
          // Reset the last box instead of removing it
          state.boxes[0] = createDefaultBox();
        }
      }),

      updateBox: (index, field, value) => set((state) => {
        const box = state.boxes[index];
        if (!box) return;

        if (field === 'length' || field === 'width' || field === 'height') {
          const numValue = typeof value === 'string' ? parseFloat(value) : value;
          box.dimensions[field] = isNaN(numValue) ? 0 : numValue;
        } else if (field === 'weight') {
          const numValue = typeof value === 'string' ? parseFloat(value) : value;
          box.weight = isNaN(numValue) ? 0 : numValue;
        } else if (field === 'quantity') {
          const numValue = typeof value === 'string' ? parseInt(value) : value;
          box.quantity = isNaN(numValue) || numValue < 1 ? 1 : numValue;
        } else if (field === 'category') {
          box.category = value;
        } else if (field === 'destination') {
          box.destination = String(value);
        } else if (field === 'type') {
          box.type = value;
          // Reset pallet_type if switching to box
          if (value === 'box') {
            box.pallet_type = null;
          }
        } else if (field === 'pallet_type') {
          box.pallet_type = value;
        }
      }),

      initializeBoxes: (boxes) => set((state) => {
        if (boxes && boxes.length > 0) {
          state.boxes = boxes.map(box => ({
            ...box,
            id: box.id || generateBoxId(),
            type: box.type || 'box',
            pallet_type: box.pallet_type || null
          }));
        } else {
          state.boxes = [createDefaultBox()];
        }
      }),

      resetBoxes: () => set((state) => {
        state.boxes = [createDefaultBox()];
      }),

      // Transfer functionality - OPTIMIZED VERSION
      getPrioritizedBoxes: () => {
        const { result, containerData, boxes } = get();

        if (!result?.boxes || result.boxes.length === 0) {
          return [];
        }

        // OPTIMIZATION 1: Use the priority values directly from API response (already calculated optimally)
        // No need to recalculate priorities since backend now provides them efficiently

        // OPTIMIZATION 2: Create indexed maps for O(1) lookups instead of O(n) find operations
        const boxesByDestination = new Map();
        const boxesByDimensions = new Map();
        const usedBoxIndices = new Set();

        // Build lookup maps for efficient matching
        boxes.forEach((box, index) => {
          // Group by destination for faster lookup
          if (!boxesByDestination.has(box.destination)) {
            boxesByDestination.set(box.destination, []);
          }
          boxesByDestination.get(box.destination).push({ box, index });

          // Create dimension key for exact matching
          const dimKey = `${box.dimensions.length}_${box.dimensions.width}_${box.dimensions.height}_${box.weight}`;
          if (!boxesByDimensions.has(dimKey)) {
            boxesByDimensions.set(dimKey, []);
          }
          boxesByDimensions.get(dimKey).push({ box, index });
        });

        // OPTIMIZATION 3: Single-pass mapping with efficient lookups
        return result.boxes.map((apiBox, index) => {
          console.log(`[Store] Processing API box ${index}:`, apiBox);

          let originalBox = null;
          let originalBoxIndex = -1;

          // Try exact dimension match first (most precise)
          const dimKey = `${apiBox.dimensions?.length || 0}_${apiBox.dimensions?.width || 0}_${apiBox.dimensions?.height || 0}_${apiBox.weight || 0}`;
          const dimensionMatches = boxesByDimensions.get(dimKey) || [];

          for (const match of dimensionMatches) {
            if (!usedBoxIndices.has(match.index) && match.box.destination === apiBox.destination) {
              originalBox = match.box;
              originalBoxIndex = match.index;
              break;
            }
          }

          // If no exact match, try destination-based matching
          if (!originalBox) {
            const destinationMatches = boxesByDestination.get(apiBox.destination) || [];
            for (const match of destinationMatches) {
              if (!usedBoxIndices.has(match.index)) {
                originalBox = match.box;
                originalBoxIndex = match.index;
                break;
              }
            }
          }

          // Final fallback - use any unused box
          if (!originalBox) {
            for (let i = 0; i < boxes.length; i++) {
              if (!usedBoxIndices.has(i)) {
                originalBox = boxes[i];
                originalBoxIndex = i;
                break;
              }
            }
            // Ultimate fallback
            if (!originalBox) {
              originalBox = boxes[Math.min(index, boxes.length - 1)];
              originalBoxIndex = Math.min(index, boxes.length - 1);
            }
          }

          // Mark box as used
          if (originalBoxIndex >= 0) {
            usedBoxIndices.add(originalBoxIndex);
          }

          // OPTIMIZATION 4: Use priority directly from API response (no recalculation needed)
          const priority = apiBox.priority || 999;

          // Create a simple sequential ID using the new format
          const boxId = `item-${index + 1}`;

          console.log(`[Store] Mapped box ${index}: API destination=${apiBox.destination}, Original category=${originalBox.category}, ID=${boxId}, Priority=${priority}`);

          return {
            id: boxId,
            length: apiBox.dimensions?.length ?? originalBox.dimensions.length,
            width: apiBox.dimensions?.width ?? originalBox.dimensions.width,
            height: apiBox.dimensions?.height ?? originalBox.dimensions.height,
            weight: apiBox.weight ?? originalBox.weight,
            quantity: apiBox.quantity ?? originalBox.quantity, // Preserve quantity
            destination: apiBox.destination, // Ensure destination is preserved
            distance_km: apiBox.distance_km,
            priority: priority, // Use optimized priority from backend
            category: originalBox.category, // Preserve original category
            fragility: originalBox.category === 'fragile' ? 'fragile' : 'normal',
            canRotate: originalBox.canRotate !== undefined ? originalBox.canRotate : true,
            type: originalBox.type || 'box', // Preserve type (box/pallet)
            pallet_type: originalBox.pallet_type || null, // Preserve pallet type
          };
        });
      },

      clearPrioritizedData: () => set((state) => {
        state.result = null;
      }),

      // Pallet planning actions
      setPalletPlanningMode: (mode) => set((state) => {
        state.palletPlanningMode = mode;
      }),

      setSelectedPalletType: (palletType) => set((state) => {
        state.selectedPalletType = palletType;
      }),

      addBoxToPallet: (box) => set((state) => {
        state.currentPalletBoxes.push(box);
      }),

      removeBoxFromPallet: (boxId) => set((state) => {
        state.currentPalletBoxes = state.currentPalletBoxes.filter(box => box.id !== boxId);
      }),

      updatePalletBox: (boxId, updates) => set((state) => {
        const boxIndex = state.currentPalletBoxes.findIndex(box => box.id === boxId);
        if (boxIndex !== -1) {
          Object.assign(state.currentPalletBoxes[boxIndex], updates);
        }
      }),

      clearCurrentPalletBoxes: () => set((state) => {
        state.currentPalletBoxes = [];
      }),

      setCurrentPalletOptimization: (result) => set((state) => {
        state.currentPalletOptimization = result;
      }),

      savePlannedPallet: () => set((state) => {
        if (state.currentPalletOptimization && state.currentPalletBoxes.length > 0) {
          const plannedPallet = {
            ...createDefaultPlannedPallet(state.selectedPalletType),
            boxes: [...state.currentPalletBoxes],
            optimizationResult: state.currentPalletOptimization,
            isOptimized: true,
            totalWeight: state.currentPalletBoxes.reduce((sum, box) => sum + (box.weight * box.quantity), 0),
            totalVolume: state.currentPalletBoxes.reduce((sum, box) =>
              sum + (box.dimensions.length * box.dimensions.width * box.dimensions.height * box.quantity), 0)
          };

          state.plannedPallets.push(plannedPallet);
          state.currentPalletBoxes = [];
          state.currentPalletOptimization = null;
        }
      }),

      removePlannedPallet: (palletId) => set((state) => {
        state.plannedPallets = state.plannedPallets.filter(pallet => pallet.id !== palletId);
      }),

      updatePlannedPallet: (palletId, updates) => set((state) => {
        const palletIndex = state.plannedPallets.findIndex(pallet => pallet.id === palletId);
        if (palletIndex !== -1) {
          Object.assign(state.plannedPallets[palletIndex], updates);
        }
      }),

      clearPlannedPallets: () => set((state) => {
        state.plannedPallets = [];
      }),

      // Get all loading units (individual boxes + planned pallets) for container optimization
      getAllLoadingUnits: () => {
        const state = get();
        const loadingUnits = [];

        // Get all box IDs that are already included in planned pallets
        const boxesInPallets = new Set();
        state.plannedPallets.forEach(pallet => {
          pallet.boxes.forEach(box => {
            boxesInPallets.add(box.id);
          });
        });

        // Add only individual boxes that are NOT part of any planned pallet
        const individualBoxes = state.boxes.filter(box =>
          box.type === 'box' && !boxesInPallets.has(box.id)
        );
        loadingUnits.push(...individualBoxes);

        // Add planned pallets as consolidated single units
        state.plannedPallets.forEach((pallet, index) => {
          const consolidatedPallet = createConsolidatedPalletEntity(pallet, index + 1);
          loadingUnits.push(consolidatedPallet);
        });

        return loadingUnits;
      },

      // Get only planned pallets (for pallet-only mode)
      getPlannedPalletsOnly: () => {
        const state = get();
        const loadingUnits = [];

        // Add only planned pallets as consolidated single units
        state.plannedPallets.forEach((pallet, index) => {
          const consolidatedPallet = createConsolidatedPalletEntity(pallet, index + 1);
          loadingUnits.push(consolidatedPallet);
        });

        return loadingUnits;
      },

      // Reset ID counters
      resetIdCounters: () => {
        resetBoxIdCounter();
        resetPalletIdCounter();
      },

      // Reset everything
      reset: () => set((state) => {
        // Reset ID counters for new session
        resetBoxIdCounter();
        resetPalletIdCounter();

        state.origin = "";
        state.boxes = [createDefaultBox()];
        state.loading = false;
        state.result = null;
        state.tripId = null;
        state.containerData = null;
        state.palletPlanningMode = false;
        state.currentPalletBoxes = [];
        state.plannedPallets = [];
        state.selectedPalletType = 'euro';
        state.currentPalletOptimization = null;
      }),
    })),
    {
      name: 'route-planner-storage',
      partialize: (state) => ({
        // Only persist essential data, not loading states
        origin: state.origin,
        boxes: state.boxes,
        containerData: state.containerData,
        tripId: state.tripId,
        vehicleInfo: state.vehicleInfo,
        // Persist pallet planning data
        plannedPallets: state.plannedPallets,
        selectedPalletType: state.selectedPalletType,
      }),
    }
  )
);

// Export utility functions and constants for use in components
export { PALLET_TYPES, createDefaultPlannedPallet };

// Separate store for cross-page data transfer
export const useTransferStore = create(
  persist(
    (set, get) => ({
      prioritizedBoxes: [],
      containerSettings: null,

      setPrioritizedBoxes: (boxes) => {
        console.log('[TransferStore] Setting prioritized boxes:', boxes);
        set({ prioritizedBoxes: boxes });
        console.log('[TransferStore] After setting, store state:', get());
      },
      setContainerSettings: (settings) => {
        console.log('[TransferStore] Setting container settings:', settings);
        set({ containerSettings: settings });
      },
      clear: () => {
        console.log('[TransferStore] Clearing store');
        set({ prioritizedBoxes: [], containerSettings: null });
      },
    }),
    {
      name: 'transfer-storage',
    }
  )
);