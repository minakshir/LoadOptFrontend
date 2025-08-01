import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';

// No specific custom props are defined for ProtectedRoute.
// React.FC implicitly types children.
const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    // Show a loading spinner or a blank page while auth status is being determined
    // This prevents a flash of the login page before the user is identified.
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white dark:bg-mahindra-darkGray z-50">
        <img 
          src="/newpreeload.gif" // Assuming you have this preloader, same as in App.tsx
          alt="Loading authentication..." 
          className="w-64 h-64 object-contain"
        />
      </div>
    );
  }

  if (!isAuthenticated) {
    // Redirect them to the SSO redirect page, but save the current location they were
    // trying to go to so we can send them along after they login.
    return <Navigate to="/sso-redirect" state={{ from: location }} replace />;
  }

  return <Outlet />; // If authenticated, render the child routes/components
};

export default ProtectedRoute;
