import React, { useState, useEffect } from 'react';
import { CircularProgress, LoadingSpinner } from '@/components/ui/circular-progress';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Play, Pause, RotateCcw } from 'lucide-react';

export const LoaderDemo: React.FC = () => {
  const [progress, setProgress] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isRunning) {
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            setIsRunning(false);
            return 100;
          }
          return prev + 1;
        });
      }, 100); // Update every 100ms for smooth animation
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isRunning]);

  const handleStart = () => {
    setIsRunning(true);
  };

  const handlePause = () => {
    setIsRunning(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setProgress(0);
  };

  return (
    <div className="p-8 space-y-8 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 min-h-screen">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8 text-mahindra-darkGray dark:text-white">
          Enhanced Circular Loader Demo
        </h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Main Circular Progress */}
          <Card className="p-6">
            <CardHeader>
              <CardTitle className="text-center">Main Circular Progress</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center space-y-6">
              <div className="relative inline-block">
                <CircularProgress
                  progress={progress}
                  size={160}
                  strokeWidth={16}
                  animated={isRunning}
                  showPercentage={true}
                  color="#e31837"
                  backgroundColor="#e5e7eb"
                />
                {/* Circular glow effect - no square elements */}
                <div
                  className="absolute inset-0 animate-pulse opacity-25 pointer-events-none"
                  style={{
                    width: '160px',
                    height: '160px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(227, 24, 55, 0.2) 0%, rgba(227, 24, 55, 0.1) 40%, transparent 70%)',
                    filter: 'blur(10px)',
                    transform: 'scale(1.3)'
                  }}
                ></div>
              </div>
              
              <div className="flex space-x-4">
                <Button 
                  onClick={handleStart} 
                  disabled={isRunning || progress >= 100}
                  className="bg-mahindra-red hover:bg-mahindra-red/90"
                >
                  <Play size={16} className="mr-2" />
                  Start
                </Button>
                <Button 
                  onClick={handlePause} 
                  disabled={!isRunning}
                  variant="outline"
                >
                  <Pause size={16} className="mr-2" />
                  Pause
                </Button>
                <Button 
                  onClick={handleReset}
                  variant="outline"
                >
                  <RotateCcw size={16} className="mr-2" />
                  Reset
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Loading Spinners */}
          <Card className="p-6">
            <CardHeader>
              <CardTitle className="text-center">Loading Spinners</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center space-y-8">
              <div className="space-y-6">
                <div className="text-center">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Large Spinner</p>
                  <LoadingSpinner size={60} />
                </div>
                
                <div className="text-center">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Medium Spinner</p>
                  <LoadingSpinner size={40} />
                </div>
                
                <div className="text-center">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Small Spinner</p>
                  <LoadingSpinner size={24} />
                </div>
              </div>
              
              <div className="text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Button with Spinner</p>
                <Button className="bg-mahindra-red hover:bg-mahindra-red/90">
                  <LoadingSpinner size={18} color="#ffffff" className="mr-2" />
                  Processing...
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Progress Information */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-center">Progress Information</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-gray-600 dark:text-gray-400">Current Progress</p>
                <p className="text-2xl font-bold text-mahindra-red">{progress}%</p>
              </div>
              <div>
                <p className="text-gray-600 dark:text-gray-400">Status</p>
                <p className="text-lg font-semibold">
                  {isRunning ? 'Running' : progress >= 100 ? 'Complete' : 'Stopped'}
                </p>
              </div>
              <div>
                <p className="text-gray-600 dark:text-gray-400">Animation</p>
                <p className="text-lg font-semibold">
                  {isRunning ? 'Active' : 'Inactive'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LoaderDemo;
