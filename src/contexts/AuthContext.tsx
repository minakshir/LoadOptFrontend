import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios, { AxiosInstance } from 'axios';
import { useNavigate } from 'react-router-dom';

// Type definitions
export interface User {
  id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  auth_type: 'local' | 'sso';
  created_at?: string;
  sso_groups?: string[];
  sso_permissions?: string[];
}

export interface SSOUserData {
  email: string;
  firstName: string;
  lastName: string;
  employeeCode?: string;
  designation?: string;
  contactNumber?: string;
  ou?: 'mll-users' | 'external-clients';
  permissions?: string[];
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  ssoEnabled: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  ssoLogin: (redirectUri?: string | null) => Promise<void>;
  ssoRegister: (userData: SSOUserData) => Promise<void>;
  ssoCallback: (accessToken: string) => Promise<any>;
  clearError: () => void;
  refreshAuth: () => Promise<void>;
}

export interface AuthProviderProps {
  children: ReactNode;
}

// Production configuration - always use production API
//const API_URL = 'https://loadoptapi.mlldev.com/api/auth';
 const API_URL = 'http://localhost:3001/api/auth';
// Create context with proper typing
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const apiClient: AxiosInstance = axios.create({
    baseURL: API_URL,
    withCredentials: true, // This ensures cookies are sent with requests
  });

  
  // SSO callback handler
  const handleSSOCallback = async (accessToken: string): Promise<any> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/sso/callback', {
        access_token: accessToken
      });

      if (response.data.success) {
        setUser(response.data.user);
        // Clean up URL parameters
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
        return response.data;
      } else {
        throw new Error(response.data.message || 'SSO callback failed');
      }
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'SSO authentication failed.';
      setError(message);
      console.error('SSO callback error:', message);
      console.error('SSO callback error details:', err.response?.data);
      console.error('SSO callback error status:', err.response?.status);
      console.error('Full error object:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Check authentication status on app load
  useEffect(() => {
    const checkAuthStatus = async (): Promise<void> => {
      try {
        //use dev access cookies here for local SSO validation
        document.cookie="access_token=3fe1c31d-712f-4ecb-95be-83336b8b703d";
        // Following Mahindra guide: Check for access_token in cookies first
        console.log('🔍 SSO Debug - Checking for access_token in cookies...');
        console.log('🔍 SSO Debug - Current URL:', window.location.href);
        console.log('🔍 SSO Debug - Document cookies:', document.cookie);

        // Check if we have an access_token cookie (Mahindra SSO should set this)
        const cookieToken = document.cookie
          .split('; ')
          .find(row => row.startsWith('access_token='))
          ?.split('=')[1];

        console.log('🔍 SSO Debug - Cookie token found:', cookieToken ? `${cookieToken.substring(0, 20)}...` : 'None');

        if (cookieToken) {
          console.log('🔄 SSO token found in cookies, trying direct authentication...');
          console.log('🔄 Token value:', `${cookieToken.substring(0, 20)}...`);

          try {
            // Try direct /me call first - our SSO middleware should handle the cookie automatically
            console.log('🔄 Trying direct /me call with SSO cookie...');
            const response = await apiClient.get('/me');
            console.log('✅ Direct /me call response:', response.data);

            if (response.data.success) {
              setUser(response.data.user);
              console.log('✅ User authenticated via SSO cookie:', response.data.user);
              return;
            } else {
              console.log('❌ Direct /me call failed, trying handle-token fallback...');

              // Fallback: send the token to our backend to process it
              const handleResponse = await apiClient.post('/sso/handle-token', {
                access_token: cookieToken
              });

              console.log('🔄 Backend handle-token response status:', handleResponse.status);
              console.log('🔄 Backend handle-token response data:', handleResponse.data);

              if (handleResponse.data.success) {
                setUser(handleResponse.data.user);
                console.log('✅ User authenticated via SSO token processing:', handleResponse.data.user);
                return;
              } else {
                console.log('❌ Backend token processing failed:', handleResponse.data);
                setError(`SSO authentication failed: ${handleResponse.data.message}`);
              }
            }
          } catch (authErr: any) {
            console.error('❌ SSO authentication failed:', authErr);
            console.error('❌ Error details:', authErr.response?.data);
            console.error('❌ Error status:', authErr.response?.status);

            // If all SSO attempts fail, we'll fall through to normal auth check
            console.log('🔄 SSO authentication failed, falling back to normal auth check...');
          }
        }

        // If no cookie token found, try normal auth check
        console.log('🔍 No SSO cookie found, checking normal auth status...');
        console.log('🔍 API URL:', API_URL);
        console.log('🔍 Full request URL:', `${API_URL}/me`);

        // Try to get user info using any stored token
        const response = await apiClient.get('/me');
        console.log('🔍 Auth check response:', response.data);
        if (response.data.success) {
          setUser(response.data.user);
          console.log('✅ User authenticated via normal auth:', response.data.user);
        } else {
          console.log('❌ Auth check failed:', response.data);
          setUser(null);
        }
      } catch (err: any) {
        // If the request fails, user is not authenticated
        console.log('❌ Auth check error:', err.response?.data || err.message);
        console.log('❌ Error status:', err.response?.status);
        console.log('❌ Error details:', err.response);

        // Only show error to user if it's not a normal 401 (unauthorized)
        if (err.response?.status !== 401) {
          setError(`Authentication check failed: ${err.response?.data?.message || err.message}`);
        }
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthStatus();
  }, []); // Remove token dependency since we're using cookies

  const login = async (email: string, password: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/login', { email, password });
      if (response.data.success) {
        setUser(response.data.user);
        // No need to store token in localStorage since it's in httpOnly cookie
        navigate('/');
      } else {
        setError(response.data.message || 'Login failed');
      }
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'An error occurred during login.';
      setError(message);
      console.error('Login error:', message, err.response?.data);
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (email: string, password: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/signup', { email, password });
      if (response.data.success) {
        setUser(response.data.user);
        // No need to store token in localStorage since it's in httpOnly cookie
        navigate('/');
      } else {
        setError(response.data.message || 'Signup failed');
      }
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'An error occurred during signup.';
      setError(message);
      console.error('Signup error:', message, err.response?.data);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      await apiClient.post('/logout');
      setUser(null);
      // Cookie will be cleared by the backend
      navigate('/login');
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Logout failed. Please try again.';
      setError(message);
      console.error('Logout error:', message, err.response?.data);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const ssoLogin = async (redirectUri: string | null = null): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      // Direct redirect to Mahindra SSO following the guide
      console.log('🔄 Redirecting directly to Mahindra SSO...');
      window.location.href = 'https://login.mlldev.com/sso/login?client_id=load-optimizer';
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'SSO login failed. Please try again.';
      setError(message);
      console.error('❌ SSO login error:', message, err.response?.data);
      setIsLoading(false);
    }
  };

  const ssoRegister = async (userData: SSOUserData): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/sso/register', userData);
      if (response.data.success) {
        setUser(response.data.user);
        navigate('/');
      } else {
        setError(response.data.message || 'SSO registration failed');
      }
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'An error occurred during SSO registration.';
      setError(message);
      console.error('SSO registration error:', message, err.response?.data);
    } finally {
      setIsLoading(false);
    }
  };

  const ssoCallback = async (accessToken: string): Promise<any> => {
    return await handleSSOCallback(accessToken);
  };

  const clearError = (): void => {
    setError(null);
  };

  const refreshAuth = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const response = await apiClient.get('/me');
      if (response.data.success) {
        setUser(response.data.user);
        console.log('✅ Auth refreshed successfully:', response.data.user);
      } else {
        setUser(null);
        console.log('❌ Auth refresh failed:', response.data);
      }
    } catch (err: any) {
      console.error('❌ Auth refresh error:', err);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const contextValue: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    ssoEnabled: true, // Enable SSO functionality
    login,
    signup,
    logout,
    ssoLogin,
    ssoRegister,
    ssoCallback,
    clearError,
    refreshAuth,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};