import { useState, useEffect, useRef } from 'react';
import { useToast } from "@/components/ui/use-toast";
import { geneticAPI } from "@/lib/api";

export const GeneticAlgorithm = ({
  boxes,
  container,
  isOptimizing,
  setIsOptimizing,
  setOptimizationResult,
  setOptimizationStats,
  setProgress,
  setOptimizationTime,
  setCurrentJobId
}) => {
  const { toast } = useToast();
  const jobIdRef = useRef(null);
  const startTimeRef = useRef(null);
  const statusPollingRef = useRef(null);
  const expandedBoxesRef = useRef(null); // Store expanded boxes for use in fetchResult

  // Default GA settings - no longer configurable from UI
  const defaultGaSettings = {
    populationSize: 50,
    generations: 100,
    crossoverRate: 0.7,
    mutationRate: 0.2
  };
  
  useEffect(() => {
    // Setup and cleanup function
    let isMounted = true;
    
    // Start optimization if isOptimizing is true
    if (isOptimizing && boxes.length > 0) {
      startTimeRef.current = performance.now();
      console.log('Starting optimization with default settings:', defaultGaSettings);
      console.log('Container settings:', container);
      console.log('Total boxes:', boxes.length);
      
      try {
        // Calculate total boxes count after expansion
        const totalBoxCount = boxes.reduce((sum, box) => sum + (box.quantity || 1), 0);
        
        // Show initial progress immediately
        setProgress(0);
        setOptimizationStats({
          generation: 0,
          fitness: 0,
          volumeUtilization: 0,
          placedBoxes: 0,
          totalBoxes: totalBoxCount
        });
        
        // Start optimization on the backend
        startOptimization();
      } catch (error) {
        console.error('Optimization setup error:', error);
        toast({
          title: "Optimization failed to start",
          description: error.message,
          variant: "destructive",
        });
        setIsOptimizing(false);
      }
    } else if (!isOptimizing && jobIdRef.current) {
      // Stop polling if optimization is cancelled
      if (statusPollingRef.current) {
        clearTimeout(statusPollingRef.current);
      }
      
      // Optionally cancel the job on the backend
      cancelOptimization();
    }
    
    async function startOptimization() {
      try {
        // Expand boxes based on quantity before sending to the backend
        const expandedBoxes = boxes.flatMap(box => {
          const quantity = box.quantity || 1;
          const boxInstances = [];
          
          // Create the specified number of instances for each box
          for (let i = 0; i < quantity; i++) {
            boxInstances.push({
              ...box,
              id: `${box.id}-${i}`, // Create unique IDs for each instance
              quantity: 1 // Each instance has quantity 1 for backend compatibility
            });
          }
          
          return boxInstances;
        });

        // Store expanded boxes for use in fetchResult
        expandedBoxesRef.current = expandedBoxes;

        console.log(`Expanded ${boxes.length} box types to ${expandedBoxes.length} individual boxes for optimization`);

        // Call backend API to start optimization with expanded boxes
        const result = await geneticAPI.startOptimization(expandedBoxes, container, defaultGaSettings);
        
        if (result.success) {
          jobIdRef.current = result.jobId;
          console.log('Optimization job started with ID:', jobIdRef.current);
          
          // Expose the job ID to the parent component
          if (setCurrentJobId) {
            setCurrentJobId(jobIdRef.current);
          }
          
          // Start polling for updates
          pollJobStatus();
        } else {
          throw new Error(result.message || 'Failed to start optimization');
        }
      } catch (error) {
        console.error('API error starting optimization:', error);
        toast({
          title: "API Error",
          description: error.response?.data?.message || error.message,
          variant: "destructive",
        });
        setIsOptimizing(false);
      }
    }
    
    async function pollJobStatus() {
      if (!jobIdRef.current || !isMounted) return;
      
      try {
        const result = await geneticAPI.getJobStatus(jobIdRef.current);
        
        if (result.success) {
          const { status, progress, stats } = result.data;
          
          // Update progress
          setProgress(progress);
          
          // Update stats if available
          if (stats) {
            setOptimizationStats({
              generation: stats.generation,
              fitness: stats.fitness,
              volumeUtilization: stats.volumeUtilization,
              placedBoxes: stats.placedBoxes,
              totalBoxes: stats.totalBoxes
            });
          }
          
          // Check job status
          if (status === 'completed') {
            // Job is complete, fetch result
            fetchResult();
          } else if (status === 'failed') {
            // Job failed
            toast({
              title: "Optimization failed",
              description: result.data.error || "An error occurred during optimization",
              variant: "destructive",
            });
            setIsOptimizing(false);
          } else {
            // Job is still running, continue polling
            statusPollingRef.current = setTimeout(pollJobStatus, 10000);
          }
        } else {
          throw new Error(result.message || 'Failed to get job status');
        }
      } catch (error) {
        console.error('Error polling job status:', error);
        statusPollingRef.current = setTimeout(pollJobStatus, 20000); // Retry with longer delay
      }
    }
    
    async function fetchResult() {
      if (!jobIdRef.current || !isMounted) return;
      
      try {
        const result = await geneticAPI.getJobResult(jobIdRef.current);
        
        if (result.success) {
          const endTime = performance.now();
          const timeTaken = (endTime - startTimeRef.current) / 1000; // Convert to seconds
          
          const gaResult = result.data.result;

          // Calculate actual placed and total boxes with proper fallbacks
          const actualPlacedBoxes = gaResult.solution?.length || 0;
          const actualTotalBoxes = expandedBoxesRef.current?.length || boxes.reduce((sum, box) => sum + (box.quantity || 1), 0);
          const actualUnplacedBoxes = gaResult.unplacedBoxes?.length || (actualTotalBoxes - actualPlacedBoxes);
          const volumeUtilization = gaResult.fitnessDetails?.volumeUtilization || 0;

          console.log('[GeneticAlgorithm] Optimization result received:', {
            solutionLength: actualPlacedBoxes,
            placedBoxes: gaResult.placedBoxes, // Original value (might be undefined)
            totalBoxes: gaResult.totalBoxes, // Original value (might be undefined)
            calculatedPlaced: actualPlacedBoxes,
            calculatedTotal: actualTotalBoxes,
            calculatedUnplaced: actualUnplacedBoxes,
            sampleSolution: gaResult.solution?.slice(0, 3).map(s => ({
              id: s.id,
              originalId: s.originalId,
              position: s.position
            })) || []
          });

          // Set final optimization result with calculated values
          setOptimizationResult({
            solution: gaResult.solution || [],
            fitness: gaResult.fitness || 0,
            fitnessDetails: gaResult.fitnessDetails || { volumeUtilization: 0 },
            unplacedBoxes: gaResult.unplacedBoxes || [],
            totalBoxes: actualTotalBoxes,
            placedBoxes: actualPlacedBoxes,
            loadingSequence: gaResult.loadingSequence || []
          });

          // Update final statistics with calculated values
          setOptimizationStats({
            generation: defaultGaSettings.generations,
            fitness: gaResult.fitness || 0,
            volumeUtilization: volumeUtilization,
            placedBoxes: actualPlacedBoxes,
            totalBoxes: actualTotalBoxes
          });
          
          // Determine message based on whether all boxes were placed using calculated values
          const placedMessage = actualUnplacedBoxes > 0
            ? `${actualPlacedBoxes}/${actualTotalBoxes} boxes placed with ${volumeUtilization.toFixed(2)}% utilization`
            : `All ${actualPlacedBoxes} boxes placed with ${volumeUtilization.toFixed(2)}% utilization`;
          
          toast({
            title: "Optimization complete",
            description: `${placedMessage} in ${timeTaken.toFixed(2)}s`,
            variant: "success",
          });
          
          setOptimizationTime(timeTaken);
          setProgress(100); // Ensure progress shows as complete
          setIsOptimizing(false);
          jobIdRef.current = null;
        } else {
          throw new Error(result.message || 'Failed to get optimization result');
        }
      } catch (error) {
        console.error('Error fetching optimization result:', error);
        toast({
          title: "Error fetching result",
          description: error.response?.data?.message || error.message,
          variant: "destructive",
        });
        setIsOptimizing(false);
      }
    }
    
    async function cancelOptimization() {
      if (!jobIdRef.current) return;
      
      try {
        await geneticAPI.cancelJob(jobIdRef.current);
        console.log('Optimization job cancelled:', jobIdRef.current);
      } catch (error) {
        console.error('Error cancelling optimization job:', error);
      }
      
      jobIdRef.current = null;
    }
    
    // Clean up function
    return () => {
      isMounted = false;
      
      // Clear any pending timeouts
      if (statusPollingRef.current) {
        clearTimeout(statusPollingRef.current);
      }
      
      // Cancel job if component unmounts during active optimization
      if (jobIdRef.current) {
        cancelOptimization();
        
        // Clear the job ID
        if (setCurrentJobId) {
          setCurrentJobId(null);
        }
      }
    };
  }, [isOptimizing, boxes, container, setIsOptimizing, setOptimizationResult, setOptimizationStats, setProgress, setOptimizationTime, setCurrentJobId]);
  
  return null; // This component doesn't render anything
};

export default GeneticAlgorithm;
