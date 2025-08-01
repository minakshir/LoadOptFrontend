import React from 'react'; // Import React
import { createRoot } from 'react-dom/client'
import App from "./App.tsx";
import "./index.css";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from './contexts/AuthContext';

// Clear localStorage on page refresh to ensure clean state
const clearLocalStorageOnRefresh = () => {
  // List of localStorage keys used by the application
  const keysToRemove = [
    // Direct localStorage items
    'prioritizedBoxes',
    'tripContainer',
    'tripBoxes',
    'prefilledContainerSettings',
    'startOptimizationAfterLoad',
    'redirectToOptimizerSource',

    // Zustand persist stores
    'route-planner-storage',
    'transfer-storage'
  ];

  // Only clear on actual page refresh (not navigation)
  const isPageRefresh = performance.navigation?.type === 1 ||
                       performance.getEntriesByType('navigation')[0]?.type === 'reload';

  if (isPageRefresh) {
    console.log('Page refresh detected - clearing localStorage');
    keysToRemove.forEach(key => {
      if (localStorage.getItem(key)) {
        localStorage.removeItem(key);
        console.log(`Cleared localStorage key: ${key}`);
      }
    });
  }
};

// Execute cleanup before app initialization
clearLocalStorageOnRefresh();

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
