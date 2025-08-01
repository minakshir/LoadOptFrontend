import React from 'react';
import { cn } from '@/lib/utils';

interface CircularProgressProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
  showPercentage?: boolean;
  animated?: boolean;
  color?: string;
  backgroundColor?: string;
}

export const CircularProgress: React.FC<CircularProgressProps> = ({
  progress,
  size = 80,
  strokeWidth = 8,
  className,
  showPercentage = true,
  animated = true,
  color = '#e31837', // Mahindra red
  backgroundColor = '#f5f5f5'
}) => {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className={cn("relative inline-block", className)} style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        className="absolute inset-0 transform -rotate-90"
        style={{ overflow: 'visible' }}
      >
        {/* Background circular track - purely circular */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={backgroundColor}
          strokeWidth={strokeWidth}
          fill="none"
          className="opacity-20"
        />

        {/* Progress circle - shows actual progress */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out opacity-60"
          style={{
            filter: 'drop-shadow(0 0 6px rgba(227, 24, 55, 0.3))'
          }}
        />

        {/* Revolving colored bars - Multiple rotating elements */}
        {animated && (
          <>
            {/* Primary revolving bar - Main colored bar */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={color}
              strokeWidth={strokeWidth + 2}
              fill="none"
              strokeDasharray="25 335" // Creates a prominent revolving bar
              strokeLinecap="round"
              className="animate-revolving-bar"
              style={{
                filter: 'drop-shadow(0 0 12px rgba(227, 24, 55, 0.7))',
                transformOrigin: `${size / 2}px ${size / 2}px`
              }}
            />

            {/* Secondary revolving bar (opposite direction) */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius - strokeWidth / 2}
              stroke={color}
              strokeWidth={strokeWidth - 2}
              fill="none"
              strokeDasharray="18 342" // Smaller inner revolving bar
              strokeLinecap="round"
              className="animate-counter-revolve opacity-70"
              style={{
                filter: 'drop-shadow(0 0 8px rgba(227, 24, 55, 0.5))',
                transformOrigin: `${size / 2}px ${size / 2}px`
              }}
            />

            {/* Outer accent ring */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius + strokeWidth / 2}
              stroke={color}
              strokeWidth={2}
              fill="none"
              strokeDasharray="12 348"
              strokeLinecap="round"
              className="animate-spin-smooth opacity-40"
              style={{
                filter: 'blur(0.5px) drop-shadow(0 0 6px rgba(227, 24, 55, 0.3))',
                transformOrigin: `${size / 2}px ${size / 2}px`
              }}
            />
          </>
        )}
      </svg>

      {/* Percentage text - positioned absolutely in center */}
      {showPercentage && (
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          style={{
            width: size,
            height: size,
            top: 0,
            left: 0
          }}
        >
          <span className="text-lg font-bold text-mahindra-darkGray dark:text-white font-mono drop-shadow-sm">
            {Math.round(progress)}%
          </span>
        </div>
      )}
    </div>
  );
};

interface LoadingSpinnerProps {
  size?: number;
  className?: string;
  color?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 40,
  className,
  color = '#e31837'
}) => {
  const radius = (size - 8) / 2;

  return (
    <div className={cn("relative inline-block", className)} style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        className="absolute inset-0"
        style={{ overflow: 'visible' }}
      >
        {/* Background circular track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth="2"
          fill="none"
          className="opacity-15"
        />

        {/* Main revolving bar */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth="3"
          fill="none"
          strokeDasharray="25 75"
          strokeLinecap="round"
          className="animate-revolving-bar opacity-90"
          style={{
            filter: 'drop-shadow(0 0 4px rgba(227, 24, 55, 0.5))',
            transformOrigin: `${size / 2}px ${size / 2}px`
          }}
        />

        {/* Secondary smaller bar (opposite direction) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius - 3}
          stroke={color}
          strokeWidth="2"
          fill="none"
          strokeDasharray="15 85"
          strokeLinecap="round"
          className="animate-counter-revolve opacity-60"
          style={{
            transformOrigin: `${size / 2}px ${size / 2}px`
          }}
        />
      </svg>
    </div>
  );
};
