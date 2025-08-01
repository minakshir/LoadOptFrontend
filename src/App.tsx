import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route, Navigate } from "react-router-dom"; // Removed BrowserRouter
import { useState, useEffect } from "react";
import HomePage from "./pages/HomePage";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import RoutePlanner from "./pages/RoutePlanner";
import AboutUs from "./pages/AboutUs";
import Contact from "./pages/Contact";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TripViewerPage from "./pages/TripViewerPage.js"; // Added import
import PalletPlannerPage from "./pages/PalletPlannerPage";
import TripHistoryPage from "./pages/TripHistoryPage";
import TripDetailsPage from "./pages/TripDetailsPage";
import ScrollToTop from "./components/utils/ScrollToTop";
import ProtectedRoute from './components/utils/ProtectedRoute';
import SSORedirectPage from './pages/SSORedirectPage';

const queryClient = new QueryClient();

const App = () => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Clear processed trips on app load/reload
    localStorage.removeItem('processedTrips');

    // Simulate loading time
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white dark:bg-mahindra-darkGray z-50">
        <img 
          src="/newpreeload.gif" 
          alt="Loading..." 
          className="w-64 h-64 object-contain"
        />
      </div>
    );
  }

  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      {/* BrowserRouter is in main.tsx */}
      <ScrollToTop />
      <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          {/* Redirect login and signup to SSO */}
          <Route path="/login" element={<SSORedirectPage />} />
          <Route path="/signup" element={<SSORedirectPage />} />
          <Route path="/sso-redirect" element={<SSORedirectPage />} />
          <Route path="/about-us" element={<AboutUs />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/trip-viewer" element={<TripViewerPage />} />

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/cargo-optimizer" element={<Index />} />
            <Route path="/route-planner" element={<RoutePlanner />} />
            <Route path="/pallet-planner" element={<PalletPlannerPage />} />
            <Route path="/history" element={<TripHistoryPage />} />
            <Route path="/trip-details/:id" element={<TripDetailsPage />} />
            {/* Add other protected routes here, e.g., a dashboard */}
            {/* <Route path="/dashboard" element={<DashboardPage />} /> */}
          </Route>
 
          {/* Catch-all for not found */}
          <Route path="*" element={<NotFound />} />
        </Routes>
    </TooltipProvider>
  </QueryClientProvider>
);

}

export default App;
