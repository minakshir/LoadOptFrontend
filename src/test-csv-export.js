// Test script for CSV export functionality
import { exportLoadingSequenceCSV } from './lib/boxUtils.js';

// Mock loading sequence data for testing
const mockLoadingSequence = [
  {
    boxId: 'box-1',
    originalId: 'item-1',
    step: 1,
    position: { x: 0.5, y: 1.2, z: 0.3 },
    dimensions: { length: 1.0, width: 0.8, height: 0.6 },
    weight: 25.5,
    fragility: 'normal',
    color: 'normal',
    priority: 1,
    destination: 'Mumbai',
    category: 'normal'
  },
  {
    boxId: 'box-2',
    originalId: 'item-2',
    step: 2,
    position: { x: 1.5, y: 1.2, z: 0.3 },
    dimensions: { length: 0.8, width: 0.6, height: 0.4 },
    weight: 15.0,
    fragility: 'fragile',
    color: 'normal',
    priority: 2,
    destination: 'Delhi',
    category: 'fragile'
  },
  {
    boxId: 'box-3',
    originalId: 'item-3',
    step: 3,
    position: { x: 2.5, y: 1.2, z: 0.3 },
    dimensions: { length: 1.2, width: 1.0, height: 0.8 },
    weight: 35.0,
    fragility: 'normal',
    color: 'normal',
    priority: 3,
    destination: 'Bangalore',
    category: 'normal'
  }
];

// Test the export function
console.log('Testing CSV export with mock data...');
console.log('Mock loading sequence:', mockLoadingSequence);

try {
  exportLoadingSequenceCSV(mockLoadingSequence, 'test-loading-sequence.csv', 'TEST-TRIP-123');
  console.log('CSV export test completed successfully!');
} catch (error) {
  console.error('CSV export test failed:', error);
}
