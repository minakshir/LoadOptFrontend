import axios from 'axios';

//const API_URL = 'https://loadoptapi.mlldev.com/api' ;
 const API_URL = 'http://localhost:3001/api' ;
// console.log('API_URL', API_URL);

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

export const geneticAPI = {
  // Start a new optimization job
  startOptimization: async (boxes, container, settings) => {
    const response = await api.post('/ga/optimize', {
      boxes,
      container,
      settings
    });
    return response.data;
  },
  
  // Get status of an existing job
  getJobStatus: async (jobId) => {
    const response = await api.get(`/ga/status/${jobId}`);
    return response.data;
  },
  
  // Get the result of a completed job
  getJobResult: async (jobId) => {
    const response = await api.get(`/ga/result/${jobId}`);
    return response.data;
  },
  
  // Cancel an active job
  cancelJob: async (jobId) => {
    const response = await api.delete(`/ga/cancel/${jobId}`);
    return response.data;
  },
  
  // Update parameters for an active job
  updateParameters: async (jobId, settings) => {
    const response = await api.post(`/ga/update-params/${jobId}`, { settings });
    return response.data;
  },
  
  // Run a small optimization job synchronously
  optimizeSync: async (boxes, container, settings) => {
    const response = await api.post('/ga/optimize-sync', {
      boxes,
      container,
      settings
    });
    return response.data;
  },

  // Alias for optimizeSync to maintain compatibility
  optimizeCargo: async (boxes, container, settings) => {
    const response = await api.post('/ga/optimize-sync', {
      boxes,
      container,
      settings
    });
    return response.data;
  },
  
  // Predict the best truck for given cargo boxes
  predictBestTruck: async (boxes, settings) => {
    const response = await api.post('/ga/predict-truck', {
      boxes,
      settings
    });
    return response.data;
  },
  
  // Calculate box priorities based on distance for more efficient unloading
  calculatePriorities: async (origin, boxes) => {
    // console.log("fsdf " + origin + " " + boxes);
    const response = await api.post('/distance/calculate-priorities', {
      origin,
      boxes
    });
    return response.data;
  },

  // Optimize route using TSP algorithm
  optimizeRoute: async (origin, destinations) => {
    const response = await api.post('/distance/optimize-route', {
      origin,
      destinations
    });
    return response.data;
  }
};

// Export the function for updating optimization parameters
export const updateOptimizationParameters = async (jobId, settings) => {
  if (!jobId) return null;
  try {
    const response = await api.post(`/ga/update-params/${jobId}`, { settings });
    return response.data;
  } catch (error) {
    console.error('Failed to update optimization parameters:', error);
    throw error;
  }
};

export default api; 
