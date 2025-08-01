import React, { useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';

const SSORedirectPage: React.FC = () => {
  const { ssoLogin, isLoading, error } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Immediately redirect to SSO login when this page loads
    const initiateSSO = async () => {
      try {
        // Get the original destination from state if available
        const from = location.state?.from?.pathname || '/';
        const redirectUri = `${window.location.origin}${from}`;
        await ssoLogin(redirectUri);
      } catch (err) {
        console.error('SSO redirect failed:', err);
        // If SSO fails, redirect back to home page
        setTimeout(() => {
          navigate('/', { replace: true });
        }, 3000);
      }
    };

    initiateSSO();
  }, [ssoLogin, navigate, location.state]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-white to-gray-50">
        <div className="text-center">
          <div className="mb-4">
            <img 
              src="/Mahinda Logistics.png" 
              alt="Mahindra Logistics" 
              className="h-16 w-auto mx-auto mb-6"
            />
          </div>
          <h2 className="text-2xl font-bold text-red-500 mb-4">
            Authentication Error
          </h2>
          <p className="text-gray-600 mb-4">
            {error}
          </p>
          <p className="text-sm text-gray-500">
            Redirecting to home page in a few seconds...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-white to-gray-50">
      <div className="text-center">
        <div className="mb-4">
          <img 
            src="/Mahinda Logistics.png" 
            alt="Mahindra Logistics" 
            className="h-16 w-auto mx-auto mb-6"
          />
        </div>
        <div className="mb-6">
          <img 
            src="/newpreeload.gif" 
            alt="Loading..." 
            className="w-32 h-32 object-contain mx-auto"
          />
        </div>
        <h2 className="text-2xl font-bold text-red-500 mb-4">
          Redirecting to MLL SSO
        </h2>
        <p className="text-gray-600">
          Please wait while we redirect you to the secure login page...
        </p>
      </div>
    </div>
  );
};

export default SSORedirectPage;
