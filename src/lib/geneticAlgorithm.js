// --- Helper Functions ---

// Fast overlap pre-check using bounding box
const checkBoundingBoxOverlap = (min1, max1, min2, max2, epsilon = 0.001) => {
  return min1 <= max2 + epsilon && max1 >= min2 - epsilon;
};

// Check if two 3D boxes overlap with robust floating point comparisons
const checkOverlap3D = (box1Pos, box1Dim, box2Pos, box2Dim) => {
  // Extract dimensions for cleaner code
  const { x: x1, y: y1, z: z1 } = box1Pos;
  const { length: l1, width: w1, height: h1 } = box1Dim;
  const { x: x2, y: y2, z: z2 } = box2Pos;
  const { length: l2, width: w2, height: h2 } = box2Dim;
  
  // Use epsilon for floating point comparisons
  const epsilon = 0.001;
  
  // Check overlap on each axis - using mins and maxes for clarity
  const overlapX = checkBoundingBoxOverlap(x1, x1 + l1, x2, x2 + l2, epsilon);
  const overlapY = checkBoundingBoxOverlap(y1, y1 + h1, y2, y2 + h2, epsilon);
  const overlapZ = checkBoundingBoxOverlap(z1, z1 + w1, z2, z2 + w2, epsilon);

  return overlapX && overlapY && overlapZ;
};

// Check if two boxes overlap in the XZ plane (for support and fragility checks)
const checkOverlapXZ = (box1Pos, box1Dim, box2Pos, box2Dim) => {
  // Extract dimensions for cleaner code
  const { x: x1, z: z1 } = box1Pos;
  const { length: l1, width: w1 } = box1Dim;
  const { x: x2, z: z2 } = box2Pos;
  const { length: l2, width: w2 } = box2Dim;
  
  // Use epsilon for floating point comparisons
  const epsilon = 0.001;
  
  // Check overlap on X and Z axes
  const overlapX = checkBoundingBoxOverlap(x1, x1 + l1, x2, x2 + l2, epsilon);
  const overlapZ = checkBoundingBoxOverlap(z1, z1 + w1, z2, z2 + w2, epsilon);
  
  return overlapX && overlapZ;
};

// Generate all possible orientations for a box
const generateOrientations = (box) => {
  // For each box, we can have up to 6 different orientations
  // (length, width, height), (length, height, width), (width, length, height),
  // (width, height, length), (height, length, width), (height, width, length)
  
  const orientations = [];
  const dimensions = [box.length, box.width, box.height];
  
  // Generate all permutations of dimensions
  const permutations = [
    [0, 1, 2], // original: length, width, height
    [0, 2, 1], // length, height, width
    [1, 0, 2], // width, length, height
    [1, 2, 0], // width, height, length
    [2, 0, 1], // height, length, width
    [2, 1, 0]  // height, width, length
  ];
  
  // Check if box has orientation constraints
  const canRotate = box.canRotate !== false; // Default to true if not specified
  
  if (!canRotate) {
    // If box can't be rotated, only use original orientation
    orientations.push({
      ...box,
      length: dimensions[0],
      width: dimensions[1],
      height: dimensions[2],
      orientation: [0, 1, 2] // Track which orientation is used
    });
  } else {
    // Create all possible orientations
    for (const perm of permutations) {
      orientations.push({
        ...box,
        length: dimensions[perm[0]],
        width: dimensions[perm[1]],
        height: dimensions[perm[2]],
        orientation: perm // Track which orientation is used
      });
    }
  }
  
  return orientations;
};

// Check if a box is adequately supported at a given position
const isBoxAdequatelySupported = (boxToPlace, position, existingBoxes, container) => {
  const { x, y, z } = position;
  const { length: l_new, width: w_new, height: h_new } = boxToPlace;
  const boxToPlaceDims = { length: l_new, width: w_new, height: h_new };
  const EPSILON = 0.001; // Small tolerance value for floating-point comparisons

  // 1. Check container boundaries with tolerance
  if (x < -EPSILON || y < -EPSILON || z < -EPSILON ||
      x + l_new > container.length + EPSILON || 
      y + h_new > container.height + EPSILON ||
      z + w_new > container.width + EPSILON) {
      return false; // Out of bounds
  }

  // 2. Check for 3D overlap with existing boxes
  for (const existingBox of existingBoxes) {
      if (checkOverlap3D(position, boxToPlaceDims, existingBox.position, existingBox)) {
          return false; // Overlaps with an existing box
      }
  }

  // 3. Check for physical support from below
  if (y <= EPSILON) {
      return true; // Box is on the floor, always supported
  }
  
  const baseArea = l_new * w_new;
  // If the box has essentially no base area (very thin)
  if (baseArea < EPSILON) {
      if (l_new < EPSILON || w_new < EPSILON) {
          // For very thin boxes, require direct support
          for (const supportCandidate of existingBoxes) {
              const topOfSupport = supportCandidate.position.y + supportCandidate.height;
              if (Math.abs(topOfSupport - y) < EPSILON &&
                  checkOverlapXZ(position, boxToPlaceDims, supportCandidate.position, supportCandidate)) {
                  return true; // Found direct support for thin box
              }
          }
          return false; // No direct support found for thin box
      }
      return true; // For unusual dimensions, assume supported
  }

  // Regular box support calculation
  // Support requirement varies based on density (approximated by weight/volume if available)
  const boxVolume = l_new * w_new * h_new;
  const boxWeight = boxToPlace.weight || 1;
  const boxDensity = boxVolume > EPSILON ? boxWeight / boxVolume : 1;
  
  // Adjust required support ratio - reduce requirements to encourage more stacking
  // but still ensure stability
  let requiredSupportRatio = 0.3; // Reduced default (was 0.6)
  if (boxToPlace.fragility === 'fragile') {
      requiredSupportRatio = 0.5; // Reduced from 0.8
  } else if (boxDensity > 2) {
      requiredSupportRatio = 0.4; // Reduced from 0.7
  } else if (boxDensity < 0.5) {
      requiredSupportRatio = 0.2; // Reduced from 0.5
  }

  let totalSupportedArea = 0;
  let hasCriticalSupport = false; // Flag for support in critical areas (center)
  let sideTouching = 0; // Track how many sides are touching other boxes

  // Find all supporting boxes (those directly below)
  for (const supportCandidate of existingBoxes) {
      // Check if supportCandidate's top aligns with boxToPlace's base
      const topOfSupport = supportCandidate.position.y + supportCandidate.height;
      if (Math.abs(topOfSupport - y) < EPSILON) {
          // Calculate 2D overlap area in XZ plane
          const overlapL = Math.max(0, Math.min(x + l_new, supportCandidate.position.x + supportCandidate.length) - 
                                      Math.max(x, supportCandidate.position.x));
          const overlapW = Math.max(0, Math.min(z + w_new, supportCandidate.position.z + supportCandidate.width) - 
                                      Math.max(z, supportCandidate.position.z));
          
          const overlapArea = overlapL * overlapW;
          totalSupportedArea += overlapArea;
          
          // Check if support is in critical regions (center or corners)
          const centerX = x + l_new/2;
          const centerZ = z + w_new/2;
          const supportCenterX = supportCandidate.position.x + supportCandidate.length/2;
          const supportCenterZ = supportCandidate.position.z + supportCandidate.width/2;
          
          // Check if support is in critical regions
          const normalizedDistX = Math.abs(centerX - supportCenterX) / (l_new/2);
          const normalizedDistZ = Math.abs(centerZ - supportCenterZ) / (w_new/2);
          
          // If support is near center of box
          if (normalizedDistX < 0.7 && normalizedDistZ < 0.7) { // Increased from 0.6
              hasCriticalSupport = true;
          }
      }
  }

  // Check for side touching (better packing)
  for (const existingBox of existingBoxes) {
      // Check right face touching left face
      if (Math.abs(x + l_new - existingBox.position.x) < EPSILON &&
          checkOverlapYZ(position, boxToPlaceDims, existingBox.position, existingBox)) {
          sideTouching++;
      }
      
      // Check left face touching right face
      if (Math.abs(x - (existingBox.position.x + existingBox.length)) < EPSILON &&
          checkOverlapYZ(position, boxToPlaceDims, existingBox.position, existingBox)) {
          sideTouching++;
      }
      
      // Check back face touching front face
      if (Math.abs(z + w_new - existingBox.position.z) < EPSILON &&
          checkOverlapXY(position, boxToPlaceDims, existingBox.position, existingBox)) {
          sideTouching++;
      }
      
      // Check front face touching back face
      if (Math.abs(z - (existingBox.position.z + existingBox.width)) < EPSILON &&
          checkOverlapXY(position, boxToPlaceDims, existingBox.position, existingBox)) {
          sideTouching++;
      }

      // Check if box is touching container walls
      if (Math.abs(x) < EPSILON || Math.abs(x + l_new - container.length) < EPSILON ||
          Math.abs(z) < EPSILON || Math.abs(z + w_new - container.width) < EPSILON) {
          sideTouching++;
      }
  }

  // Calculate support ratio
  const supportRatio = baseArea > EPSILON ? totalSupportedArea / baseArea : 0;
  
  // Box is adequately supported if:
  // 1. It has enough total support area OR
  // 2. It has side touching to provide lateral stability
  const needsCriticalSupport = baseArea > 1.0 && boxWeight > 10; // Larger/heavier boxes need critical region support
  
  // Reduce support requirement if box has good side contact
  if (sideTouching > 0) {
      requiredSupportRatio = Math.max(0.1, requiredSupportRatio - (sideTouching * 0.05));
  }
  
  if (supportRatio < requiredSupportRatio && sideTouching < 1) {
      return false; // Not enough overall support and no side touching
  }
  
  if (needsCriticalSupport && !hasCriticalSupport && sideTouching < 2) {
      return false; // Large box with no support in critical regions and insufficient side touching
  }
  
  return true; // Box is adequately supported
};

// Helper function to check overlap in YZ plane (for side touching)
const checkOverlapYZ = (box1Pos, box1Dim, box2Pos, box2Dim) => {
  const { y: y1, z: z1 } = box1Pos;
  const { height: h1, width: w1 } = box1Dim;
  const { y: y2, z: z2 } = box2Pos;
  const { height: h2, width: w2 } = box2Dim;
  
  const epsilon = 0.001;
  
  const overlapY = checkBoundingBoxOverlap(y1, y1 + h1, y2, y2 + h2, epsilon);
  const overlapZ = checkBoundingBoxOverlap(z1, z1 + w1, z2, z2 + w2, epsilon);
  
  return overlapY && overlapZ;
};

// Helper function to check overlap in XY plane (for side touching)
const checkOverlapXY = (box1Pos, box1Dim, box2Pos, box2Dim) => {
  const { x: x1, y: y1 } = box1Pos;
  const { length: l1, height: h1 } = box1Dim;
  const { x: x2, y: y2 } = box2Pos;
  const { length: l2, height: h2 } = box2Dim;
  
  const epsilon = 0.001;
  
  const overlapX = checkBoundingBoxOverlap(x1, x1 + l1, x2, x2 + l2, epsilon);
  const overlapY = checkBoundingBoxOverlap(y1, y1 + h1, y2, y2 + h2, epsilon);
  
  return overlapX && overlapY;
};

// Tries to find a stable position for a box with a specific orientation
const findStablePosition = (box, container, existingBoxes, maxAttempts = 60) => {
  // Early exit if no existing boxes and container is valid
  if (existingBoxes.length === 0) {
    const position = { x: 0, y: 0, z: 0 };
    if (isBoxAdequatelySupported(box, position, existingBoxes, container)) {
      return position;
    }
  }

  // Define position evaluation function - higher score is better
  const evaluatePosition = (pos) => {
    // Calculate touching sides and support
    let score = 0;
    
    // Prefer lower positions (closer to ground) - very important
    score -= pos.y * 15;
    
    // Prefer positions touching container walls
    const touchesFloor = pos.y < 0.001;
    const touchesLeftWall = pos.x < 0.001;
    const touchesRightWall = Math.abs(pos.x + box.length - container.length) < 0.001;
    const touchesFrontWall = pos.z < 0.001;
    const touchesBackWall = Math.abs(pos.z + box.width - container.width) < 0.001;
    
    // Count wall touches and give bonus
    const wallTouches = (touchesFloor ? 1 : 0) + 
                       (touchesLeftWall ? 1 : 0) + 
                       (touchesRightWall ? 1 : 0) + 
                       (touchesFrontWall ? 1 : 0) + 
                       (touchesBackWall ? 1 : 0);
    
    score += wallTouches * 10;
    
    // Check box touches - very important for packing density
    let boxTouches = 0;
    for (const eb of existingBoxes) {
      // Right face touching left face
      if (Math.abs(pos.x + box.length - eb.position.x) < 0.001 &&
          checkOverlapYZ({x: pos.x, y: pos.y, z: pos.z}, box, eb.position, eb)) {
        boxTouches++;
      }
      
      // Left face touching right face
      if (Math.abs(pos.x - (eb.position.x + eb.length)) < 0.001 &&
          checkOverlapYZ({x: pos.x, y: pos.y, z: pos.z}, box, eb.position, eb)) {
        boxTouches++;
      }
      
      // Back face touching front face
      if (Math.abs(pos.z + box.width - eb.position.z) < 0.001 &&
          checkOverlapXY({x: pos.x, y: pos.y, z: pos.z}, box, eb.position, eb)) {
        boxTouches++;
      }
      
      // Front face touching back face
      if (Math.abs(pos.z - (eb.position.z + eb.width)) < 0.001 &&
          checkOverlapXY({x: pos.x, y: pos.y, z: pos.z}, box, eb.position, eb)) {
        boxTouches++;
      }
      
      // Bottom face touching top face (support)
      if (Math.abs(pos.y - (eb.position.y + eb.height)) < 0.001 &&
          checkOverlapXZ({x: pos.x, z: pos.z}, box, eb.position, eb)) {
        boxTouches++;
        score += 20; // Extra bonus for bottom support
      }
      
      // Top face touching bottom face (being supported)
      if (Math.abs(pos.y + box.height - eb.position.y) < 0.001 &&
          checkOverlapXZ({x: pos.x, z: pos.z}, box, eb.position, eb)) {
        boxTouches++;
      }
    }
    
    score += boxTouches * 15; // Significant bonus for touching other boxes
    
    // Penalize positions far from other boxes (preference for compactness)
    let minDistance = Number.MAX_VALUE;
    for (const eb of existingBoxes) {
      const centerX1 = pos.x + box.length / 2;
      const centerY1 = pos.y + box.height / 2;
      const centerZ1 = pos.z + box.width / 2;
      
      const centerX2 = eb.position.x + eb.length / 2;
      const centerY2 = eb.position.y + eb.height / 2;
      const centerZ2 = eb.position.z + eb.width / 2;
      
      const distance = Math.sqrt(
        Math.pow(centerX1 - centerX2, 2) +
        Math.pow(centerY1 - centerY2, 2) +
        Math.pow(centerZ1 - centerZ2, 2)
      );
      
      minDistance = Math.min(minDistance, distance);
    }
    
    // Only apply distance penalty if there are existing boxes
    if (existingBoxes.length > 0 && minDistance < Number.MAX_VALUE) {
      score -= minDistance * 2; // Penalize distance from other boxes
    }
    
    // Consider center of mass - evaluate if this position improves balance
    if (existingBoxes.length > 0 && box.weight) {
      const newBoxCenterX = pos.x + box.length / 2;
      const newBoxCenterZ = pos.z + box.width / 2;
      
      // Calculate current center of mass
      let totalWeight = 0;
      let currentCenterX = 0;
      let currentCenterZ = 0;
      
      for (const eb of existingBoxes) {
        const ebWeight = eb.weight || 1;
        totalWeight += ebWeight;
        currentCenterX += (eb.position.x + eb.length / 2) * ebWeight;
        currentCenterZ += (eb.position.z + eb.width / 2) * ebWeight;
      }
      
      if (totalWeight > 0) {
        currentCenterX /= totalWeight;
        currentCenterZ /= totalWeight;
        
        // Calculate the ideal center
        const idealCenterX = container.length / 2;
        const idealCenterZ = container.width / 2;
        
        // Current distance from ideal
        const currentDistX = Math.abs(currentCenterX - idealCenterX);
        const currentDistZ = Math.abs(currentCenterZ - idealCenterZ);
        
        // Calculate new center of mass with this box added
        const newTotalWeight = totalWeight + box.weight;
        const newCenterX = (currentCenterX * totalWeight + newBoxCenterX * box.weight) / newTotalWeight;
        const newCenterZ = (currentCenterZ * totalWeight + newBoxCenterZ * box.weight) / newTotalWeight;
        
        // New distance from ideal
        const newDistX = Math.abs(newCenterX - idealCenterX);
        const newDistZ = Math.abs(newCenterZ - idealCenterZ);
        
        // If new position improves balance, add bonus
        if (newDistX < currentDistX || newDistZ < currentDistZ) {
          score += 15;
        }
      }
    }
    
    return score;
  };

  // Strategy 1: Try corners first (usually more stable)
  const cornerPositions = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: container.width - box.width },
    { x: container.length - box.length, y: 0, z: 0 },
    { x: container.length - box.length, y: 0, z: container.width - box.width }
  ];

  // Track best position and score
  let bestPosition = null;
  let bestScore = -Infinity;

  for (const pos of cornerPositions) {
    let highestY = 0;
    // Find the highest Y at this X,Z position
    for (const eb of existingBoxes) {
      if (checkOverlapXZ({ x: pos.x, z: pos.z }, box, eb.position, eb)) {
        highestY = Math.max(highestY, eb.position.y + eb.height);
      }
    }
    
    const candidatePosition = { x: pos.x, y: highestY, z: pos.z };
    if (isBoxAdequatelySupported(box, candidatePosition, existingBoxes, container)) {
      const score = evaluatePosition(candidatePosition);
      if (score > bestScore) {
        bestScore = score;
        bestPosition = { ...candidatePosition };
      }
    }
  }

  // Strategy 2: Place on top of existing boxes (reduces fragmentation)
  // Try larger boxes first for better support
  const sortedBoxes = [...existingBoxes].sort((a, b) => {
    return (b.length * b.width) - (a.length * a.width); // Sort by base area
  });
  
  for (const existingBox of sortedBoxes) {
    // Skip if fragile box can't support this weight
    if (existingBox.fragility === 'fragile' && (box.weight || 0) > 10) {
      continue;
    }
    
    const topY = existingBox.position.y + existingBox.height;
    // Skip if this would exceed container height
    if (topY + box.height > container.height + 0.001) {
      continue;
    }
    
    // Try multiple positions on top of the supporting box
    const tryPositions = [
      // Center position (preferred for stability)
      {
        x: existingBox.position.x + (existingBox.length - box.length) / 2,
        y: topY,
        z: existingBox.position.z + (existingBox.width - box.width) / 2
      },
      // Corners and edges aligned with supporting box
      { x: existingBox.position.x, y: topY, z: existingBox.position.z },
      { x: existingBox.position.x + existingBox.length - box.length, y: topY, z: existingBox.position.z },
      { x: existingBox.position.x, y: topY, z: existingBox.position.z + existingBox.width - box.width },
      { x: existingBox.position.x + existingBox.length - box.length, y: topY, z: existingBox.position.z + existingBox.width - box.width },
      // Edge middle positions for more options
      { x: existingBox.position.x, y: topY, z: existingBox.position.z + (existingBox.width - box.width) / 2 },
      { x: existingBox.position.x + existingBox.length - box.length, y: topY, z: existingBox.position.z + (existingBox.width - box.width) / 2 },
      { x: existingBox.position.x + (existingBox.length - box.length) / 2, y: topY, z: existingBox.position.z },
      { x: existingBox.position.x + (existingBox.length - box.length) / 2, y: topY, z: existingBox.position.z + existingBox.width - box.width }
    ];
    
    for (const pos of tryPositions) {
      // Skip invalid positions (outside container)
      if (pos.x < 0 || pos.z < 0 || 
          pos.x + box.length > container.length + 0.001 || 
          pos.z + box.width > container.width + 0.001) {
        continue;
      }
      
      if (isBoxAdequatelySupported(box, pos, existingBoxes, container)) {
        const score = evaluatePosition(pos);
        if (score > bestScore) {
          bestScore = score;
          bestPosition = { ...pos };
        }
      }
    }
  }
  
  // Return best position if found
  if (bestPosition) {
    return bestPosition;
  }

  // Strategy 3: Grid-based search with wall alignment
  // Prioritize positions aligned with walls
  const wallAlignedPositions = [];
  
  // Left wall
  for (let z = 0; z <= container.width - box.width; z += box.width) {
    wallAlignedPositions.push({ x: 0, z });
  }
  
  // Right wall
  for (let z = 0; z <= container.width - box.width; z += box.width) {
    wallAlignedPositions.push({ x: container.length - box.length, z });
  }
  
  // Front wall
  for (let x = 0; x <= container.length - box.length; x += box.length) {
    wallAlignedPositions.push({ x, z: 0 });
  }
  
  // Back wall
  for (let x = 0; x <= container.length - box.length; x += box.length) {
    wallAlignedPositions.push({ x, z: container.width - box.width });
  }
  
  // Try wall-aligned positions
  for (const pos of wallAlignedPositions) {
    let highestY = 0;
    for (const eb of existingBoxes) {
      if (checkOverlapXZ({ x: pos.x, z: pos.z }, box, eb.position, eb)) {
        highestY = Math.max(highestY, eb.position.y + eb.height);
      }
    }
    
    // Ensure the box doesn't go above container height
    if (highestY + box.height > container.height + 0.001) {
      continue;
    }
    
    const candidatePosition = { x: pos.x, y: highestY, z: pos.z };
    if (isBoxAdequatelySupported(box, candidatePosition, existingBoxes, container)) {
      const score = evaluatePosition(candidatePosition);
      if (score > bestScore) {
        bestScore = score;
        bestPosition = { ...candidatePosition };
      }
    }
  }
  
  // Return best position if found
  if (bestPosition) {
    return bestPosition;
  }
  
  // Strategy 4: Full grid-based search
  const gridSize = Math.max(3, Math.min(8, Math.floor(maxAttempts / 5)));
  const xStep = (container.length - box.length) / gridSize;
  const zStep = (container.width - box.width) / gridSize;
  
  if (xStep > 0 && zStep > 0) { // Only if box fits in container
    for (let ix = 0; ix <= gridSize; ix++) {
      for (let iz = 0; iz <= gridSize; iz++) {
        const x = ix * xStep;
        const z = iz * zStep;
        
        let highestY = 0;
        for (const eb of existingBoxes) {
          if (checkOverlapXZ({ x, z }, box, eb.position, eb)) {
            highestY = Math.max(highestY, eb.position.y + eb.height);
          }
        }
        
        // Ensure the box doesn't go above container height
        if (highestY + box.height > container.height + 0.001) {
          continue;
        }
        
        const candidatePosition = { x, y: highestY, z };
        if (isBoxAdequatelySupported(box, candidatePosition, existingBoxes, container)) {
          const score = evaluatePosition(candidatePosition);
          if (score > bestScore) {
            bestScore = score;
            bestPosition = { ...candidatePosition };
          }
        }
      }
    }
  }
  
  // Return best position if found
  if (bestPosition) {
    return bestPosition;
  }

  // Strategy 5: Random placement as fallback
  const remainingAttempts = Math.max(10, maxAttempts - 20);
  const maxX = Math.max(0, container.length - box.length);
  const maxZ = Math.max(0, container.width - box.width);

  for (let attempt = 0; attempt < remainingAttempts; attempt++) {
    const currentX = Math.random() * maxX;
    const currentZ = Math.random() * maxZ;

    // Determine potential Y: on floor or on top of highest supporting box
    let potentialY = 0;
    for (const eb of existingBoxes) {
      // Is eb under the footprint of the new box?
      if (checkOverlapXZ({ x: currentX, z: currentZ }, box, eb.position, eb)) {
        potentialY = Math.max(potentialY, eb.position.y + eb.height);
      }
    }

    // Ensure the box doesn't go above container height
    if (potentialY + box.height > container.height + 0.001) {
      continue; // Too tall if placed here
    }
    
    const candidatePosition = { x: currentX, y: potentialY, z: currentZ };

    if (isBoxAdequatelySupported(box, candidatePosition, existingBoxes, container)) {
      const score = evaluatePosition(candidatePosition);
      if (score > bestScore) {
        bestScore = score;
        bestPosition = { ...candidatePosition };
      }
    }
  }
  
  return bestPosition; // Return the best position found, or null if none
};

// --- GA Core Functions with Rotation Support ---

// Generate a new individual solution considering box rotations
const generateIndividual = (boxes, container) => {
  const individual = [];
  const placedBoxesInIndividual = [];

  // Sort boxes for intelligent prioritization
  const sortedBoxes = [...boxes].sort((a, b) => {
    // First priority: volume and fragility
    const volumeA = a.length * a.width * a.height;
    const volumeB = b.length * b.width * b.height;
    
    // Second priority: fragility - consider density and weight
    const densityA = a.weight ? a.weight / volumeA : 1;
    const densityB = b.weight ? b.weight / volumeB : 1;
    
    // Prioritization factors:
    // 1. Fragile items generally go later/higher (but very light fragile items can go early)
    // 2. Larger/heavier boxes generally go earlier/lower (for stability)
    // 3. Items with special constraints (e.g., cannot rotate) get priority
    
    // Special constraint handling
    if (a.canRotate === false && b.canRotate !== false) return -1;
    if (a.canRotate !== false && b.canRotate === false) return 1;
    
    // Fragile handling with weight consideration
    if (a.fragility === 'fragile' && b.fragility !== 'fragile') {
      return a.weight < 5 ? -1 : 1; // Light fragile items first, heavy fragile items last
    }
    if (a.fragility !== 'fragile' && b.fragility === 'fragile') {
      return b.weight < 5 ? 1 : -1; // Light fragile items first, heavy fragile items last
    }
    
    // General case: sort by volume and density
    if (Math.abs(volumeB - volumeA) > 0.01) {
      return volumeB - volumeA; // Larger volume first
    }
    
    // If volumes are similar, heavier density first
    return densityB - densityA;
  });

  // Place boxes one by one
  for (const box of sortedBoxes) {
    // Skip if it's clearly too big for the container
    if (box.length > container.length && box.length > container.width && box.length > container.height) {
      continue;
    }
    
    // Generate all possible orientations for this box
    const orientations = generateOrientations(box);
    let bestPosition = null;
    let bestOrientation = null;
    let bestScore = -Infinity; // Use a scoring system instead of just lowest Y
    
    // Try all orientations to find the best one
    for (const orientation of orientations) {
      // Try multiple attempts with different positioning strategies
      for (let attempt = 0; attempt < 3; attempt++) {
        const position = findStablePosition(orientation, container, placedBoxesInIndividual);
        if (!position) continue;
        
        // Calculate score for this position (lower is better)
        let score = 0;
        
        // Prefer lower positions (closer to ground)
        score -= position.y * 10;
        
        // Prefer positions near walls or corners (less wasted space)
        const distanceToWallX = Math.min(position.x, container.length - (position.x + orientation.length));
        const distanceToWallZ = Math.min(position.z, container.width - (position.z + orientation.width));
        score -= (distanceToWallX + distanceToWallZ) * 2;
        
        // Prefer positions with good support underneath
        let supportScore = 0;
        const boxBottom = { x: position.x, z: position.z, length: orientation.length, width: orientation.width };
        
        for (const placedBox of placedBoxesInIndividual) {
          if (Math.abs(placedBox.position.y + placedBox.height - position.y) < 0.01) {
            // Calculate overlap area with the box below
            const overlapL = Math.max(0, Math.min(position.x + orientation.length, placedBox.position.x + placedBox.length) - 
                                      Math.max(position.x, placedBox.position.x));
            const overlapW = Math.max(0, Math.min(position.z + orientation.width, placedBox.position.z + placedBox.width) - 
                                      Math.max(position.z, placedBox.position.z));
            
            supportScore += overlapL * overlapW;
          }
        }
        score += supportScore * 5; // Good support is important
        
        // Update best placement if this one is better
        if (score > bestScore) {
          bestScore = score;
          bestPosition = position;
          bestOrientation = orientation;
        }
      }
    }
    
    if (bestPosition && bestOrientation) {
      const placedBox = { 
        ...bestOrientation, 
        position: bestPosition,
        originalId: box.id || Math.random().toString(36).substr(2, 9) // Track original box ID
      };
      individual.push(placedBox);
      placedBoxesInIndividual.push(placedBox); // Add to context for next box
    }
    // If no position found for any orientation, box is not placed
  }
  return individual;
};

// Calculate fitness of an individual
const calculateFitness = (individual, container, loadingOption = 'lifo') => {
  let fitness = 0;
  const totalContainerVolume = container.length * container.width * container.height;
  let usedVolume = 0;
  let outOfBoundsPenalty = 0;
  let overlap3DPenalty = 0;
  let insufficientSupportPenalty = 0;
  let fragileItemsPenalty = 0;
  let weightBalancePenalty = 0;
  let weightExcessPenalty = 0; // Penalty for exceeding maximum weight
  let stackingQualityScore = 0;
  let loadingOrderScore = 0;
  let spaceUtilizationScore = 0;
  let touchingScore = 0; // New score for boxes touching each other
  let gapPenalty = 0; // New penalty for gaps between boxes

  // If no boxes placed, return minimal fitness
  if (individual.length === 0) {
    return {
      fitness: 0,
      volumeUtilization: 0,
      placedBoxes: 0,
      penalties: {
        outOfBounds: 0,
        overlap3D: 0,
        insufficientSupport: 0,
        fragileItems: 0,
        weightBalance: 0,
        weightExcess: 0,
        gaps: 0
      }
    };
  }

  // Calculate center of gravity and box statistics
  let totalWeight = 0;
  let weightedX = 0, weightedZ = 0;
  let minY = Infinity, maxY = 0;
  
  // Store box positions in a spatial index for faster overlap checks
  const boxSpatialIndex = [];

  // Build box spatial index and calculate basic metrics
  for (let i = 0; i < individual.length; i++) {
    const box = individual[i];
    const boxDims = { length: box.length, width: box.width, height: box.height };
    const boxWeight = box.weight || 1; // Default weight if not specified
    const boxVolume = box.length * box.width * box.height;
    
    // Update center of gravity calculation
    totalWeight += boxWeight;
    weightedX += (box.position.x + box.length/2) * boxWeight;
    weightedZ += (box.position.z + box.width/2) * boxWeight;
    
    // Track vertical extent for tall item scoring
    minY = Math.min(minY, box.position.y);
    maxY = Math.max(maxY, box.position.y + box.height);
    
    // Add to spatial index
    boxSpatialIndex.push({
      id: i,
      minX: box.position.x,
      maxX: box.position.x + box.length,
      minY: box.position.y,
      maxY: box.position.y + box.height,
      minZ: box.position.z,
      maxZ: box.position.z + box.width,
      box: box
    });

    // Out-of-bounds check with tolerance
    if (box.position.x < -0.001 || box.position.y < -0.001 || box.position.z < -0.001 ||
        box.position.x + box.length > container.length + 0.001 ||
        box.position.y + box.height > container.height + 0.001 ||
        box.position.z + box.width > container.width + 0.001) {
        outOfBoundsPenalty += 1000 * boxVolume / totalContainerVolume; // Scale by size
        continue; // Don't process this box further if out of bounds
    }
    
    usedVolume += boxVolume;
  }

  // Create a 3D grid representation to check for gaps
  const gridCellSize = 0.2; // Grid cell size in meters
  const gridXCells = Math.ceil(container.length / gridCellSize);
  const gridYCells = Math.ceil(container.height / gridCellSize);
  const gridZCells = Math.ceil(container.width / gridCellSize);
  
  // Create a grid to track occupied cells
  const grid = new Array(gridXCells * gridYCells * gridZCells).fill(false);
  
  // Helper function to get grid index
  const getGridIndex = (x, y, z) => {
    const gridX = Math.floor(x / gridCellSize);
    const gridY = Math.floor(y / gridCellSize);
    const gridZ = Math.floor(z / gridCellSize);
    return gridZ + gridZCells * (gridY + gridYCells * gridX);
  };
  
  // Populate grid with boxes
  for (const box of individual) {
    // Skip out-of-bounds boxes
    if (box.position.x < -0.001 || box.position.y < -0.001 || box.position.z < -0.001 ||
        box.position.x + box.length > container.length + 0.001 ||
        box.position.y + box.height > container.height + 0.001 ||
        box.position.z + box.width > container.width + 0.001) {
      continue;
    }
    
    // Mark grid cells occupied by this box
    for (let x = box.position.x; x < box.position.x + box.length; x += gridCellSize) {
      for (let y = box.position.y; y < box.position.y + box.height; y += gridCellSize) {
        for (let z = box.position.z; z < box.position.z + box.width; z += gridCellSize) {
          const idx = getGridIndex(x, y, z);
          if (idx >= 0 && idx < grid.length) {
            grid[idx] = true;
          }
        }
      }
    }
  }
  
  // Count enclosed empty spaces (gaps)
  let gapCount = 0;
  for (let x = 0; x < container.length; x += gridCellSize) {
    for (let y = 0; y < container.height; y += gridCellSize) {
      for (let z = 0; z < container.width; z += gridCellSize) {
        const idx = getGridIndex(x, y, z);
        
        if (idx >= 0 && idx < grid.length && !grid[idx]) {
          // This cell is empty, check if it's an enclosed gap
          let isEnclosed = false;
          
          // Check if there are boxes above, below, and on all sides
          let hasBoxAbove = false;
          let hasBoxBelow = false;
          let hasBoxLeft = false;
          let hasBoxRight = false;
          let hasBoxFront = false;
          let hasBoxBack = false;
          
          // Above
          for (let checkY = y + gridCellSize; checkY < container.height; checkY += gridCellSize) {
            const checkIdx = getGridIndex(x, checkY, z);
            if (checkIdx >= 0 && checkIdx < grid.length && grid[checkIdx]) {
              hasBoxAbove = true;
              break;
            }
          }
          
          // Below
          for (let checkY = y - gridCellSize; checkY >= 0; checkY -= gridCellSize) {
            const checkIdx = getGridIndex(x, checkY, z);
            if (checkIdx >= 0 && checkIdx < grid.length && grid[checkIdx]) {
              hasBoxBelow = true;
              break;
            }
          }
          
          // Check other directions similarly...
          
          // If this cell is enclosed by boxes, count it as a gap
          if (hasBoxAbove && hasBoxBelow && 
              (hasBoxLeft || hasBoxRight) && 
              (hasBoxFront || hasBoxBack)) {
            gapCount++;
          }
        }
      }
    }
  }
  
  // Add gap penalty - more severe for higher-up gaps
  gapPenalty = gapCount * 0.1;

  // Process each box for detailed quality metrics
  for (let i = 0; i < individual.length; i++) {
    const box = individual[i];
    const boxDims = { length: box.length, width: box.width, height: box.height };
    const boxWeight = box.weight || 1; // Default weight if not specified
    const boxVolume = box.length * box.width * box.height;
    
    // Calculate box volume ratio for weighted scoring
    const boxVolumeRatio = boxVolume / totalContainerVolume;

    // Check for 3D overlap with other boxes - should be none in valid placement
    for (let j = i + 1; j < individual.length; j++) {
      const otherBox = individual[j];
      if (checkOverlap3D(box.position, boxDims, otherBox.position, otherBox)) {
        const overlapVolume = calculateOverlapVolume(box, otherBox);
        overlap3DPenalty += 1000 * (overlapVolume / totalContainerVolume);
      }
    }

    // Insufficient Support - using the same support logic as in placement
    if (box.position.y > 0.001) { // Not on floor
      let totalSupportedArea = 0;
      const baseArea = box.length * box.width;
      
      if (baseArea > 0.001) {
        // Calculate required support based on weight and fragility
        let requiredSupportRatio = 0.6; // Default
        if (box.fragility === 'fragile') {
          requiredSupportRatio = 0.75;
        } else if (boxWeight > 20) {
          requiredSupportRatio = 0.7; // Heavier boxes need more support
        }
        
        let hasCentralSupport = false;
        const boxCenterX = box.position.x + box.length/2;
        const boxCenterZ = box.position.z + box.width/2;
        
        // Check support from boxes below
        for (let k = 0; k < individual.length; k++) {
          if (i === k) continue;
          const supportCandidate = individual[k];
          
          // Check if this box is directly below
          if (Math.abs((supportCandidate.position.y + supportCandidate.height) - box.position.y) < 0.01) {
            // Calculate overlap area
            const overlapL = Math.max(0, Math.min(box.position.x + box.length, supportCandidate.position.x + supportCandidate.length) - 
                                      Math.max(box.position.x, supportCandidate.position.x));
            const overlapW = Math.max(0, Math.min(box.position.z + box.width, supportCandidate.position.z + supportCandidate.width) - 
                                      Math.max(box.position.z, supportCandidate.position.z));
            
            const overlapArea = overlapL * overlapW;
            totalSupportedArea += overlapArea;
            
            // Check for central support
            const supportCenterX = supportCandidate.position.x + supportCandidate.length/2;
            const supportCenterZ = supportCandidate.position.z + supportCandidate.width/2;
            const distToCenter = Math.sqrt(
              Math.pow(boxCenterX - supportCenterX, 2) + 
              Math.pow(boxCenterZ - supportCenterZ, 2)
            );
            
            if (distToCenter < Math.min(box.length, box.width) * 0.4) {
              hasCentralSupport = true;
            }
          }
        }
        
        const supportRatio = totalSupportedArea / baseArea;
        
        // Penalize for insufficient support
        if (supportRatio < requiredSupportRatio) {
          const supportDeficit = requiredSupportRatio - supportRatio;
          insufficientSupportPenalty += 800 * supportDeficit * (boxWeight / 10);
        }
        
        // Large/heavy boxes should have central support
        if (baseArea > 1.0 && boxWeight > 15 && !hasCentralSupport) {
          insufficientSupportPenalty += 200;
        }
        
        // Add to stacking quality score if well supported
        if (supportRatio > 0.8) {
          stackingQualityScore += 50 * (supportRatio - 0.8) * boxVolumeRatio;
        }
      }
    }

    // Check touching surfaces - award points for boxes touching each other and the container
    let touchingSides = 0;
    
    // Check container walls
    if (Math.abs(box.position.x) < 0.01) touchingSides++; // Left wall
    if (Math.abs(box.position.z) < 0.01) touchingSides++; // Front wall
    if (Math.abs(box.position.y) < 0.01) touchingSides++; // Floor
    if (Math.abs(box.position.x + box.length - container.length) < 0.01) touchingSides++; // Right wall
    if (Math.abs(box.position.z + box.width - container.width) < 0.01) touchingSides++; // Back wall
    
    // Check other boxes
    for (let j = 0; j < individual.length; j++) {
      if (i === j) continue;
      const otherBox = individual[j];
      
      // Right face touching left face
      if (Math.abs(box.position.x + box.length - otherBox.position.x) < 0.01 &&
          checkOverlapYZ(box.position, boxDims, otherBox.position, otherBox)) {
        touchingSides++;
      }
      
      // Left face touching right face
      if (Math.abs(box.position.x - (otherBox.position.x + otherBox.length)) < 0.01 &&
          checkOverlapYZ(box.position, boxDims, otherBox.position, otherBox)) {
        touchingSides++;
      }
      
      // Back face touching front face
      if (Math.abs(box.position.z + box.width - otherBox.position.z) < 0.01 &&
          checkOverlapXY(box.position, boxDims, otherBox.position, otherBox)) {
        touchingSides++;
      }
      
      // Front face touching back face
      if (Math.abs(box.position.z - (otherBox.position.z + otherBox.width)) < 0.01 &&
          checkOverlapXY(box.position, boxDims, otherBox.position, otherBox)) {
        touchingSides++;
      }
      
      // Top face touching bottom face - already counted in support
    }
    
    // Add to touching score
    touchingScore += 30 * touchingSides * boxVolumeRatio;

    // Fragility: Penalize if a heavy item is on top of this fragile box
    if (box.fragility === 'fragile') {
      for (let k = 0; k < individual.length; k++) {
        if (i === k) continue;
        const otherBox = individual[k]; // Box that might be on top
        const maxSupportableWeight = box.maxSupportableWeight || 5; // Fragile box supports up to 5kg by default
        
        // Check if otherBox is directly above box
        if (Math.abs(box.position.y + box.height - otherBox.position.y) < 0.01 &&
            checkOverlapXZ(box.position, boxDims, otherBox.position, otherBox)) {
            
          const otherBoxWeight = otherBox.weight || 1;
          if (otherBoxWeight > maxSupportableWeight) {
            // Penalty proportional to weight excess and overlap area
            const overlapL = Math.min(box.position.x + box.length, otherBox.position.x + otherBox.length) - 
                             Math.max(box.position.x, otherBox.position.x);
            const overlapW = Math.min(box.position.z + box.width, otherBox.position.z + otherBox.width) - 
                             Math.max(box.position.z, otherBox.position.z);
            const overlapArea = overlapL * overlapW;
            const overlapRatio = overlapArea / (otherBox.length * otherBox.width);
            
            fragileItemsPenalty += 300 * overlapRatio * ((otherBoxWeight - maxSupportableWeight) / maxSupportableWeight);
          }
        }
      }
    }
  }
  
  // Calculate center of gravity - better balance has higher fitness
  if (totalWeight > 0) {
    const centerX = weightedX / totalWeight;
    const centerZ = weightedZ / totalWeight;
    
    // Ideal center is middle of container
    const idealX = container.length / 2;
    const idealZ = container.width / 2;
    
    // Calculate normalized distance from ideal center (0-1 scale)
    const distanceFromIdealX = Math.abs(centerX - idealX) / (container.length / 2);
    const distanceFromIdealZ = Math.abs(centerZ - idealZ) / (container.width / 2);
    
    // Stronger penalty for unbalanced loads - multiplied by 3
    weightBalancePenalty = 600 * (distanceFromIdealX + distanceFromIdealZ);
  }
  
  // Evaluate loading order if specified
  if (loadingOption === 'lifo' || loadingOption === 'fifo') {
    // Sort boxes by Y position (height)
    const boxesByHeight = individual.map((box, index) => ({
      index,
      y: box.position.y,
      box
    })).sort((a, b) => a.y - b.y);
    
    // Calculate order score
    for (let i = 0; i < boxesByHeight.length; i++) {
      const idealPosition = loadingOption === 'lifo' ? 
                           (boxesByHeight.length - 1 - i) : // LIFO: top boxes should have higher indices
                           i;                               // FIFO: bottom boxes should have higher indices
      
      const actualPosition = boxesByHeight[i].index;
      const positionDifference = Math.abs(idealPosition - actualPosition);
      
      // Reward correct positioning, penalize incorrect
      if (positionDifference < boxesByHeight.length * 0.2) {
        loadingOrderScore += 20 * (1 - positionDifference / boxesByHeight.length);
      } else {
        loadingOrderScore -= 10 * (positionDifference / boxesByHeight.length);
      }
    }
  }
  
  // Space utilization score - reward for efficient use of vertical space
  if (maxY > 0) {
    const heightUtilization = maxY / container.height;
    if (heightUtilization > 0.85) {
      // Bonus for nearly full height usage
      spaceUtilizationScore += 100 * (heightUtilization - 0.85) * 6.67; // Max 100 points
    }
  }

  // Check for maximum weight constraint
  if (container.maxWeight && totalWeight > container.maxWeight) {
    // Apply severe penalty for exceeding maximum weight
    const excessRatio = (totalWeight - container.maxWeight) / container.maxWeight;
    weightExcessPenalty = 2000 * excessRatio; // Severe penalty scaled by how much we exceed the limit
  }
  
  // Calculate overall volume utilization
  const volumeUtilization = totalContainerVolume > 0 ? (usedVolume / totalContainerVolume) * 100 : 0;
  
  // Combine scores using weights for different objectives - adjusted to prioritize touching and balance
  fitness = (individual.length * 35) +       // Number of boxes: 35% (reduced)
            (volumeUtilization * 35) +       // Volume utilization: 35% (reduced)
            touchingScore +                  // Touching surfaces: significant bonus
            stackingQualityScore +           // Stacking quality: bonus
            loadingOrderScore +              // Loading order adherence: bonus
            spaceUtilizationScore;           // Space utilization: bonus
  
  // Apply penalties
  fitness -= outOfBoundsPenalty;
  fitness -= overlap3DPenalty;
  fitness -= insufficientSupportPenalty;
  fitness -= fragileItemsPenalty;
  fitness -= weightBalancePenalty;
  fitness -= weightExcessPenalty;
  fitness -= gapPenalty;                    // Apply gap penalty

  return {
    fitness: Math.max(0, fitness), // Fitness shouldn't be negative
    volumeUtilization,
    placedBoxes: individual.length,
    totalWeight,
    penalties: {
      outOfBounds: outOfBoundsPenalty,
      overlap3D: overlap3DPenalty,
      insufficientSupport: insufficientSupportPenalty,
      fragileItems: fragileItemsPenalty,
      weightBalance: weightBalancePenalty,
      weightExcess: weightExcessPenalty,
      gaps: gapPenalty
    }
  };
};

// Helper function to calculate overlap volume between two boxes
const calculateOverlapVolume = (box1, box2) => {
  // Calculate overlap in each dimension
  const overlapX = Math.max(0, 
    Math.min(box1.position.x + box1.length, box2.position.x + box2.length) - 
    Math.max(box1.position.x, box2.position.x));
  
  const overlapY = Math.max(0,
    Math.min(box1.position.y + box1.height, box2.position.y + box2.height) - 
    Math.max(box1.position.y, box2.position.y));
  
  const overlapZ = Math.max(0,
    Math.min(box1.position.z + box1.width, box2.position.z + box2.width) - 
    Math.max(box1.position.z, box2.position.z));
    
  // Return the volume of overlap
  return overlapX * overlapY * overlapZ;
};

// Optional: Apply gravity function - remains the same as before
const applyGravity = (individual, container) => {
  const boxesWithGravity = JSON.parse(JSON.stringify(individual));
  boxesWithGravity.sort((a, b) => a.position.y - b.position.y); // Process from bottom-up

  let changed;
  let iterations = 0;
  const MAX_GRAVITY_ITERATIONS = 5; // Prevent infinite loops

  do {
      changed = false;
      iterations++;
      for (let i = 0; i < boxesWithGravity.length; i++) {
          const box = boxesWithGravity[i];
          if (box.position.y < 0.001) continue; // Already on the floor

          let lowestPossibleY = 0; // Assume floor is the lowest
          const otherBoxes = boxesWithGravity.filter((_, idx) => idx !== i);

          // Find highest surface below current box's footprint
          for (const ob of otherBoxes) {
              if (ob.position.y + ob.height < box.position.y + 0.001 && // ob is below current box
                  checkOverlapXZ(box.position, box, ob.position, ob)) { // XZ overlap
                  lowestPossibleY = Math.max(lowestPossibleY, ob.position.y + ob.height);
              }
          }
          
          // Test if placing at lowestPossibleY is stable
          const testPos = { ...box.position, y: lowestPossibleY };
          if (isBoxAdequatelySupported(box, testPos, otherBoxes, container)) {
              if (box.position.y > lowestPossibleY + 0.01) {
                  box.position.y = lowestPossibleY;
                  changed = true;
              }
          }
      }
  } while (changed && iterations < MAX_GRAVITY_ITERATIONS);

  return boxesWithGravity;
};

// Generate initial population
const generatePopulation = (populationSize, boxes, container) => {
  return Array.from({ length: populationSize }, () => generateIndividual(boxes, container));
};

// Select parents (tournament selection)
const selectParents = (population, fitnessValues, tournamentSize) => {
  const selectedParents = [];
  for (let i = 0; i < 2; i++) { // Select two parents
      let bestCandidateIndex = -1;
      let bestCandidateFitness = -Infinity;
      for (let j = 0; j < tournamentSize; j++) {
          const randomIndex = Math.floor(Math.random() * population.length);
          if (fitnessValues[randomIndex] > bestCandidateFitness) {
              bestCandidateFitness = fitnessValues[randomIndex];
              bestCandidateIndex = randomIndex;
          }
      }
      selectedParents.push(population[bestCandidateIndex]);
  }
  return selectedParents;
};

// Improved crossover that maintains box identities
const crossover = (parent1, parent2, crossoverRate) => {
  if (Math.random() > crossoverRate || parent1.length === 0 || parent2.length === 0) {
      return [JSON.parse(JSON.stringify(parent1)), JSON.parse(JSON.stringify(parent2))];
  }

  // Group boxes by originalId to maintain identity
  const parent1BoxMap = {};
  const parent2BoxMap = {};
  
  parent1.forEach(box => {
      parent1BoxMap[box.originalId] = box;
  });
  
  parent2.forEach(box => {
      parent2BoxMap[box.originalId] = box;
  });
  
  // Get all unique box IDs from both parents
  const allBoxIds = [...new Set([...Object.keys(parent1BoxMap), ...Object.keys(parent2BoxMap)])];
  
  // Generate a crossover point
  const crossPoint = Math.floor(Math.random() * allBoxIds.length);
  
  // Create children
  const child1 = [];
  const child2 = [];
  
  for (let i = 0; i < allBoxIds.length; i++) {
      const boxId = allBoxIds[i];
      
      if (i < crossPoint) {
          // First part
          if (parent1BoxMap[boxId]) child1.push({...parent1BoxMap[boxId]});
          if (parent2BoxMap[boxId]) child2.push({...parent2BoxMap[boxId]});
      } else {
          // Second part
          if (parent2BoxMap[boxId]) child1.push({...parent2BoxMap[boxId]});
          if (parent1BoxMap[boxId]) child2.push({...parent1BoxMap[boxId]});
      }
  }
  
  return [child1, child2];
};

// Enhanced mutation that can change box orientation and position
const mutate = (individual, container, boxesOriginal, mutationRate) => {
  const mutatedIndividual = JSON.parse(JSON.stringify(individual));
  
  // 1. Randomly select boxes to mutate
  for (let i = 0; i < mutatedIndividual.length; i++) {
    if (Math.random() < mutationRate) {
      // Get original box data to check what rotations are allowed
      const originalBox = boxesOriginal.find(b => b.id === mutatedIndividual[i].originalId) || 
                          { ...mutatedIndividual[i] };
      
      // Determine mutation type with adaptive probability
      const isLightBox = (mutatedIndividual[i].weight || 1) < 10;
      const isFragile = mutatedIndividual[i].fragility === 'fragile';
      
      // Calculate mutation probabilities based on box properties
      let positionProb = 0.6;  // Default
      let orientationProb = 0.3;  // Default
      let removeProb = 0.1;   // Default
      
      // Adjust probabilities based on box properties
      if (isLightBox) {
        positionProb = 0.7;  // Light boxes can move more freely
        orientationProb = 0.25;
        removeProb = 0.05;
      } else if (isFragile) {
        positionProb = 0.5;  // Be more careful with fragile items
        orientationProb = 0.2;
        removeProb = 0.3;   // More likely to try removing and replacing fragile items
      }
      
      const mutationType = Math.random();
      
      if (mutationType < positionProb) {
        // Change position only
        const otherBoxes = mutatedIndividual.filter((_, idx) => idx !== i);
        const newPosition = findStablePosition(mutatedIndividual[i], container, otherBoxes);
        if (newPosition) {
          mutatedIndividual[i].position = newPosition;
        }
      } else if (mutationType < positionProb + orientationProb) {
        // Change orientation if possible
        if (originalBox.canRotate !== false) {
          const possibleOrientations = generateOrientations(originalBox);
          const randomOrientationIndex = Math.floor(Math.random() * possibleOrientations.length);
          const newOrientation = possibleOrientations[randomOrientationIndex];
          
          // Update dimensions based on new orientation
          mutatedIndividual[i].length = newOrientation.length;
          mutatedIndividual[i].width = newOrientation.width;
          mutatedIndividual[i].height = newOrientation.height;
          mutatedIndividual[i].orientation = [...newOrientation.orientation];
          
          // Find a valid position for the new orientation
          const otherBoxes = mutatedIndividual.filter((_, idx) => idx !== i);
          const newPosition = findStablePosition(mutatedIndividual[i], container, otherBoxes);
          if (newPosition) {
            mutatedIndividual[i].position = newPosition;
          } else {
            // Revert to original orientation if no valid position
            mutatedIndividual[i].length = individual[i].length;
            mutatedIndividual[i].width = individual[i].width;
            mutatedIndividual[i].height = individual[i].height;
            mutatedIndividual[i].orientation = [...individual[i].orientation];
          }
        }
      } else {
        // Remove the box and try to place it again with a different strategy
        const boxToReplace = { ...mutatedIndividual[i] };
        mutatedIndividual.splice(i, 1);
        
        // Generate all orientations
        const orientations = generateOrientations(originalBox);
        let bestPosition = null;
        let bestOrientation = null;
        
        // Try all orientations
        for (const orientation of orientations) {
          const position = findStablePosition(orientation, container, mutatedIndividual);
          if (position) {
            // If we found a valid position, keep it
            bestPosition = position;
            bestOrientation = orientation;
            break;
          }
        }
        
        if (bestPosition && bestOrientation) {
          // Insert the box at the new position and orientation
          const replacedBox = {
            ...bestOrientation,
            position: bestPosition,
            originalId: boxToReplace.originalId
          };
          mutatedIndividual.splice(i, 0, replacedBox);
        } else {
          // If we couldn't place it, put it back
          mutatedIndividual.splice(i, 0, boxToReplace);
        }
      }
    }
  }
  
  // 2. Try to add a random box from original set that's not in this individual
  if (Math.random() < mutationRate * 2 && boxesOriginal.length > mutatedIndividual.length) {
    // Find boxes that aren't in the current individual
    const placedBoxIds = mutatedIndividual.map(box => box.originalId);
    const unplacedBoxes = boxesOriginal.filter(box => !placedBoxIds.includes(box.id));
    
    if (unplacedBoxes.length > 0) {
      // Try to place a random unplaced box
      const randomIndex = Math.floor(Math.random() * unplacedBoxes.length);
      const boxToAdd = unplacedBoxes[randomIndex];
      
      // Generate all orientations
      const orientations = generateOrientations(boxToAdd);
      let bestPosition = null;
      let bestOrientation = null;
      
      // Try all orientations
      for (const orientation of orientations) {
        const position = findStablePosition(orientation, container, mutatedIndividual);
        if (position) {
          bestPosition = position;
          bestOrientation = orientation;
          break;
        }
      }
      
      if (bestPosition && bestOrientation) {
        // If we found a valid position, add the box
        const newBox = {
          ...bestOrientation,
          position: bestPosition,
          originalId: boxToAdd.id
        };
        mutatedIndividual.push(newBox);
      }
    }
  }
  
  return mutatedIndividual;
};

// Main genetic algorithm function
const optimizeCargo = (
  boxes,
  container,
  options = {}
) => {
  const defaults = {
      populationSize: 80,           // Increased from 50
      generations: 150,             // Increased from 100
      crossoverRate: 0.75,          // Slightly increased from 0.7
      mutationRate: 0.35,           // Significantly increased from 0.2
      elitismCount: 4,              // Increased from 2
      tournamentSize: 5,            // Increased from 3
      onGenerationComplete: null,
      loadingOption: 'lifo',
      applyGravityToSolution: true,
      timeLimit: 180000,            // 3 minutes instead of 2
      convergenceThreshold: 30      // Reduced from 50 for faster convergence
  };
  const settings = { ...defaults, ...options };

  // Add IDs to boxes if they don't have them and validate input
  const boxesCopy = JSON.parse(JSON.stringify(boxes)).map((box, index) => {
      // Validate box dimensions
      if (box.length <= 0 || box.width <= 0 || box.height <= 0) {
          console.warn(`Invalid box dimensions for box ${index}, using default values`);
          box.length = box.length > 0 ? box.length : 0.1;
          box.width = box.width > 0 ? box.width : 0.1;
          box.height = box.height > 0 ? box.height : 0.1;
      }
      return {
          ...box,
          id: box.id || `box_${index}`
      };
  });
  
  // Validate container dimensions
  const containerCopy = JSON.parse(JSON.stringify(container));
  if (containerCopy.length <= 0 || containerCopy.width <= 0 || containerCopy.height <= 0) {
      throw new Error("Container dimensions must be positive values");
  }

  // Start timestamp for timeout detection
  const startTime = Date.now();
  
  // Generate initial population
  let population = [];
  
  // Generate a more diverse initial population with different strategies
  for (let i = 0; i < settings.populationSize; i++) {
      // Use different strategies for different individuals to increase diversity
      const useCornerPriority = i % 3 === 0;
      const useWallPriority = i % 3 === 1;
      // Different box sorting strategies for different individuals
      let sortedBoxes;
      if (i % 5 === 0) {
          // Sort by volume (largest first)
          sortedBoxes = [...boxesCopy].sort((a, b) => (b.length * b.width * b.height) - (a.length * a.width * a.height));
      } else if (i % 5 === 1) {
          // Sort by weight (heaviest first)
          sortedBoxes = [...boxesCopy].sort((a, b) => (b.weight || 1) - (a.weight || 1));
      } else if (i % 5 === 2) {
          // Sort by density (densest first)
          sortedBoxes = [...boxesCopy].sort((a, b) => {
              const volumeA = a.length * a.width * a.height;
              const volumeB = b.length * b.width * b.height;
              const densityA = a.weight ? a.weight / volumeA : 1;
              const densityB = b.weight ? b.weight / volumeB : 1;
              return densityB - densityA;
          });
      } else if (i % 5 === 3) {
          // Sort by base area (largest first)
          sortedBoxes = [...boxesCopy].sort((a, b) => (b.length * b.width) - (a.length * a.width));
      } else {
          // Random order
          sortedBoxes = [...boxesCopy].sort(() => Math.random() - 0.5);
      }
      
      // Generate individual with specific strategy
      const individual = generateIndividual(sortedBoxes, containerCopy);
      population.push(individual);
      
      // Check for timeout
      if (Date.now() - startTime > settings.timeLimit / 2) {
          console.warn("Time limit exceeded during population initialization");
          break;
      }
  }
  
  // Ensure we have at least some minimal population
  while (population.length < Math.min(10, settings.populationSize)) {
      population.push(generateIndividual(boxesCopy, containerCopy));
  }

  let overallBestSolution = null;
  let overallBestFitness = -Infinity;
  let overallBestFitnessDetails = null;
  let generationsWithoutImprovement = 0;

  // Optimization loop
  for (let gen = 0; gen < settings.generations; gen++) {
      // Check for timeout
      if (Date.now() - startTime > settings.timeLimit) {
          console.warn(`Optimization stopped early after ${gen} generations due to time limit`);
          break;
      }
      
      // Check for convergence
      if (generationsWithoutImprovement >= settings.convergenceThreshold) {
          console.log(`Optimization converged after ${gen} generations without improvement`);
          break;
      }
      
      // Calculate fitness for current population
      const fitnessResults = population.map(ind => calculateFitness(ind, containerCopy, settings.loadingOption));
      const fitnessValues = fitnessResults.map(fr => fr.fitness);

      // Find best solution in current generation
      let currentGenBestFitness = -Infinity;
      let currentGenBestSolution = null;
      let currentGenBestFitnessDetails = null;

      for (let i = 0; i < population.length; i++) {
          if (fitnessValues[i] > currentGenBestFitness) {
              currentGenBestFitness = fitnessValues[i];
              currentGenBestSolution = population[i];
              currentGenBestFitnessDetails = fitnessResults[i];
          }
      }
      
      // Update overall best solution
      let improved = false;
      if (currentGenBestFitness > overallBestFitness) {
          overallBestFitness = currentGenBestFitness;
          overallBestSolution = JSON.parse(JSON.stringify(currentGenBestSolution));
          overallBestFitnessDetails = JSON.parse(JSON.stringify(currentGenBestFitnessDetails));
          improved = true;
          generationsWithoutImprovement = 0;
      } else {
          generationsWithoutImprovement++;
      }

      // Report progress
      if (settings.onGenerationComplete) {
          try {
              settings.onGenerationComplete({
                  generation: gen + 1,
                  bestFitness: currentGenBestFitness,
                  fitnessDetails: currentGenBestFitnessDetails,
                  overallBestSolution: overallBestSolution,
                  overallBestFitness: overallBestFitness,
                  totalBoxes: boxesCopy.length,
                  placedBoxes: currentGenBestFitnessDetails.placedBoxes
              });
          } catch (error) {
              console.error("Error in onGenerationComplete callback:", error);
          }
      }
      
      // Exit if this is the last generation
      if (gen >= settings.generations - 1) break;

      // Create new population for next generation
      const newPopulation = [];

      // Elitism: copy best individuals to new population unchanged
      const sortedPopulationIndices = fitnessValues
          .map((fit, idx) => ({ fit, idx }))
          .sort((a, b) => b.fit - a.fit)
          .map(item => item.idx);

      for (let i = 0; i < settings.elitismCount && i < sortedPopulationIndices.length; i++) {
          newPopulation.push(JSON.parse(JSON.stringify(population[sortedPopulationIndices[i]])));
      }

      // Adaptive mutation rate: increase if population is converging
      let adaptiveMutationRate = settings.mutationRate;
      if (generationsWithoutImprovement > 10) {
          adaptiveMutationRate = Math.min(0.8, settings.mutationRate * (1 + generationsWithoutImprovement * 0.02));
      }
      
      // Fill the rest of the population with crossover and mutation
      while (newPopulation.length < settings.populationSize) {
          // Select parents using tournament selection
          const [parent1, parent2] = selectParents(population, fitnessValues, settings.tournamentSize);
          
          // Perform crossover
          let [child1, child2] = crossover(parent1, parent2, settings.crossoverRate);
          
          // Perform mutation
          child1 = mutate(child1, containerCopy, boxesCopy, adaptiveMutationRate);
          child2 = mutate(child2, containerCopy, boxesCopy, adaptiveMutationRate);

          // Add children to new population
          newPopulation.push(child1);
          if (newPopulation.length < settings.populationSize) {
              newPopulation.push(child2);
          }
          
          // Check for timeout
          if (Date.now() - startTime > settings.timeLimit) {
              console.warn("Time limit exceeded during evolution");
              break;
          }
      }
      
      // Replace old population with new one
      population = newPopulation;
  }
  
  // Apply gravity to the best solution if enabled
  if (settings.applyGravityToSolution && overallBestSolution) {
      try {
          overallBestSolution = applyGravity(overallBestSolution, containerCopy);
          overallBestFitnessDetails = calculateFitness(overallBestSolution, containerCopy, settings.loadingOption);
          overallBestFitness = overallBestFitnessDetails.fitness;
      } catch (error) {
          console.error("Error applying gravity to solution:", error);
      }
  }

  // Identify unplaced boxes
  const placedBoxIds = overallBestSolution ? overallBestSolution.map(box => box.originalId) : [];
  const unplacedBoxes = boxesCopy.filter(box => !placedBoxIds.includes(box.id));

  // Convert the solution to a more readable format
  const formattedSolution = overallBestSolution ? overallBestSolution.map(box => {
    // Find original box details
    const originalBox = boxesCopy.find(b => b.id === box.originalId) || {};
    
    // Map dimension indices back to original dimension names
    const orientationMap = ['length', 'width', 'height'];
    const originalDimensions = box.orientation ? box.orientation.map(idx => orientationMap[idx]) : ['length', 'width', 'height'];
    
    return {
      id: box.originalId,
      position: box.position,
      dimensions: {
        length: box.length,
        width: box.width,
        height: box.height
      },
      orientation: {
        x: originalDimensions[0],
        y: originalDimensions[1],
        z: originalDimensions[2]
      },
      originalProperties: {
        length: originalBox.length,
        width: originalBox.width,
        height: originalBox.height,
        weight: box.weight,
        fragility: box.fragility
      }
    };
  }) : [];

  return {
      solution: overallBestSolution || [],
      formattedSolution,
      fitness: overallBestFitness || 0,
      fitnessDetails: overallBestFitnessDetails || { volumeUtilization: 0, penalties: {}, placedBoxes: 0 },
      totalBoxes: boxesCopy.length,
      placedBoxes: overallBestSolution ? overallBestSolution.length : 0,
      unplacedBoxes: unplacedBoxes.map(box => ({
        id: box.id,
        dimensions: {
          length: box.length,
          width: box.width,
          height: box.height
        },
        weight: box.weight,
        fragility: box.fragility
      }))
  };
};

export default optimizeCargo;