// Calculate the total volume of all boxes
export const calculateTotalBoxVolume = (boxes) => {
  return boxes.reduce((total, box) => {
    return total + (box.length * box.width * box.height);
  }, 0);
};

// Calculate the volume of a container
export const calculateContainerVolume = (container) => {
  return container.length * container.width * container.height;
};

// Calculate volume utilization percentage
export const calculateVolumeUtilization = (boxes, container) => {
  const boxesVolume = calculateTotalBoxVolume(boxes);
  const containerVolume = calculateContainerVolume(container);
  return Math.min(100, (boxesVolume / containerVolume) * 100);
};

// Check if a box is outside the container
export const isBoxOutsideContainer = (box, container) => {
  return (
    box.position.x < 0 ||
    box.position.y < 0 ||
    box.position.z < 0 ||
    box.position.x + box.length > container.length ||
    box.position.y + box.height > container.height ||
    box.position.z + box.width > container.width
  );
};

// Count boxes that are outside the container
export const countBoxesOutsideContainer = (boxes, container) => {
  return boxes.filter(box => isBoxOutsideContainer(box, container)).length;
};

// Check if boxes overlap
export const doBoxesOverlap = (box1, box2) => {
  // Check if box1 is to the left of box2
  if (box1.position.x + box1.length < box2.position.x) return false;
  
  // Check if box1 is to the right of box2
  if (box1.position.x > box2.position.x + box2.length) return false;
  
  // Check if box1 is below box2
  if (box1.position.y + box1.height < box2.position.y) return false;
  
  // Check if box1 is above box2
  if (box1.position.y > box2.position.y + box2.height) return false;
  
  // Check if box1 is behind box2
  if (box1.position.z + box1.width < box2.position.z) return false;
  
  // Check if box1 is in front of box2
  if (box1.position.z > box2.position.z + box2.width) return false;
  
  // If none of the above conditions are true, boxes overlap
  return true;
};

// Count overlapping boxes
export const countOverlappingBoxes = (boxes) => {
  let count = 0;
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (doBoxesOverlap(boxes[i], boxes[j])) {
        count++;
      }
    }
  }
  return count;
};

// Calculate the total weight of all boxes
export const calculateTotalWeight = (boxes) => {
  return boxes.reduce((total, box) => total + box.weight, 0);
};

// Calculate weight distribution (center of mass)
export const calculateCenterOfMass = (boxes) => {
  const totalWeight = calculateTotalWeight(boxes);
  if (totalWeight === 0) return { x: 0, y: 0, z: 0 };
  
  let weightedX = 0;
  let weightedY = 0;
  let weightedZ = 0;
  
  boxes.forEach(box => {
    const centerX = box.position.x + box.length / 2;
    const centerY = box.position.y + box.height / 2;
    const centerZ = box.position.z + box.width / 2;
    
    weightedX += centerX * box.weight;
    weightedY += centerY * box.weight;
    weightedZ += centerZ * box.weight;
  });
  
  return {
    x: weightedX / totalWeight,
    y: weightedY / totalWeight,
    z: weightedZ / totalWeight
  };
};

// Export boxes data as JSON
export const exportToJSON = (data) => {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = 'cargo-optimization-results.json';
  a.click();

  URL.revokeObjectURL(url);
};

// Export loading sequence as CSV
export const exportLoadingSequenceCSV = (loadingSequence, filename = 'loading-sequence.csv', tripId = null) => {
  if (!loadingSequence || loadingSequence.length === 0) {
    throw new Error('No loading sequence data available');
  }

  // Create CSV headers - TripID first, Loading Sequence at the end
  const headers = ['TripID', 'Box ID', 'Destination', 'X', 'Y', 'Z', 'Category', 'Priority', 'Loading Sequence'];

  // Create CSV rows with proper error handling
  const rows = loadingSequence.map((item, index) => {
    // Safely extract position data
    const position = item.position || {};
    const x = typeof position.x === 'number' ? Number(position.x.toFixed(3)) : 0;
    const y = typeof position.y === 'number' ? Number(position.y.toFixed(3)) : 0;
    const z = typeof position.z === 'number' ? Number(position.z.toFixed(3)) : 0;

    return [
      tripId || 'N/A', // TripID
      item.originalId || item.boxId || `item-${index + 1}`, // Box ID
      item.destination || 'Unknown', // Destination
      x, // X
      y, // Y
      z, // Z
      item.category || item.fragility || 'normal', // Category
      item.priority || 999, // Priority
      index + 1 // Loading Sequence (moved to end)
    ];
  });

  // Combine headers and rows, properly escaping CSV fields
  const csvContent = [headers, ...rows]
    .map(row => row.map(field => {
      // Convert to string and escape quotes
      const stringField = String(field).replace(/"/g, '""');
      return `"${stringField}"`;
    }).join(','))
    .join('\n');

  // Create and download the file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();

  URL.revokeObjectURL(url);
};

// Format box dimensions for display
export const formatDimensions = (box) => {
  return `${box.length}m × ${box.width}m × ${box.height}m`;
};

// Get random boxes for demo
export const getRandomBoxes = (count = 10, maxDimension = 2) => {
  const fragilityOptions = ['normal', 'fragile', 'sturdy'];
  const boxes = [];
  
  for (let i = 0; i < count; i++) {
    const length = Math.max(0.5, Math.random() * maxDimension).toFixed(1);
    const width = Math.max(0.5, Math.random() * maxDimension).toFixed(1);
    const height = Math.max(0.5, Math.random() * maxDimension).toFixed(1);
    const weight = Math.floor(Math.random() * 80) + 5;
    const fragility = fragilityOptions[Math.floor(Math.random() * fragilityOptions.length)];
    
    boxes.push({
      id: `item-${i + 1}`,
      length: parseFloat(length),
      width: parseFloat(width),
      height: parseFloat(height),
      weight,
      fragility
    });
  }
  console.log(boxes);
  return boxes;
};

// Check if a box is larger than the container dimensions
export const isBoxLargerThanContainer = (box, container) => {
  // First check basic dimensions
  if (box.length > container.length || 
      box.width > container.width || 
      box.height > container.height) {
    return true;
  }
  
  // If box can be rotated, check all possible orientations
  if (box.canRotate !== false) {
    // Check if any rotation can fit
    const dimensions = [box.length, box.width, box.height];
    const containerDimensions = [container.length, container.width, container.height];
    
    // Sort both dimensions from largest to smallest
    dimensions.sort((a, b) => b - a);
    containerDimensions.sort((a, b) => b - a);
    
    // If the largest dimension of the box is smaller than the largest dimension
    // of the container, and so on, then the box can fit in some orientation
    return dimensions[0] > containerDimensions[0] || 
           dimensions[1] > containerDimensions[1] || 
           dimensions[2] > containerDimensions[2];
  }
  
  return false;
};

// Find boxes that are too large for the container
export const findOversizedBoxes = (boxes, container) => {
  return boxes.filter(box => isBoxLargerThanContainer(box, container));
};
