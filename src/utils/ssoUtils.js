import axios from 'axios';

const API_URL = import.meta.env.VITE_BACKEND_URL
  ? `${import.meta.env.VITE_BACKEND_URL}/auth`
  : 'http://localhost:3001/api/auth';

/**
 * Cookie utility functions
 */
export const cookieUtils = {
  /**
   * Get cookie value by name
   * @param {string} name - Cookie name
   * @returns {string|null} Cookie value or null if not found
   */
  get: (name) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
      return parts.pop().split(';').shift();
    }
    return null;
  },

  /**
   * Set cookie
   * @param {string} name - Cookie name
   * @param {string} value - Cookie value
   * @param {number} days - Expiration in days
   * @param {Object} options - Additional cookie options
   */
  set: (name, value, days = 1, options = {}) => {
    const expires = new Date();
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
    
    const cookieOptions = {
      expires: expires.toUTCString(),
      path: '/',
      secure: window.location.protocol === 'https:',
      sameSite: 'lax',
      ...options
    };

    const cookieString = Object.entries(cookieOptions)
      .map(([key, val]) => `${key}=${val}`)
      .join('; ');

    document.cookie = `${name}=${value}; ${cookieString}`;
  },

  /**
   * Delete cookie
   * @param {string} name - Cookie name
   */
  delete: (name) => {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
  },

  /**
   * Check if access token exists
   * @returns {boolean} True if access token exists
   */
  hasAccessToken: () => {
    return !!(cookieUtils.get('access_token') || cookieUtils.get('token'));
  },

  /**
   * Get access token from cookies
   * @returns {string|null} Access token or null
   */
  getAccessToken: () => {
    return cookieUtils.get('access_token') || cookieUtils.get('token');
  }
};

/**
 * SSO API functions
 */
export const ssoAPI = {
  /**
   * Get SSO login URL
   * @param {string} redirectUri - Optional redirect URI after login
   * @returns {Promise<Object>} SSO login URL and server info
   */
  getLoginUrl: async (redirectUri = null) => {
    try {
      const params = redirectUri ? `?redirect_uri=${encodeURIComponent(redirectUri)}` : '';
      const response = await axios.get(`${API_URL}/sso/login-url${params}`);
      return response.data;
    } catch (error) {
      console.error('Error getting SSO login URL:', error);
      throw error;
    }
  },

  /**
   * Validate SSO token and login user
   * @param {string} accessToken - Access token from SSO
   * @returns {Promise<Object>} User data and login result
   */
  callback: async (accessToken) => {
    try {
      const response = await axios.post(`${API_URL}/sso/callback`, {
        access_token: accessToken
      }, {
        withCredentials: true
      });
      return response.data;
    } catch (error) {
      console.error('SSO callback error:', error);
      throw error;
    }
  },

  /**
   * Logout from SSO and revoke token
   * @returns {Promise<Object>} Logout result
   */
  logout: async () => {
    try {
      const response = await axios.post(`${API_URL}/sso/logout`, {}, {
        withCredentials: true
      });
      return response.data;
    } catch (error) {
      console.error('SSO logout error:', error);
      throw error;
    }
  },

  /**
   * Register user in SSO system
   * @param {Object} userData - User registration data
   * @returns {Promise<Object>} Registration result
   */
  register: async (userData) => {
    try {
      const response = await axios.post(`${API_URL}/sso/register`, userData);
      return response.data;
    } catch (error) {
      console.error('SSO registration error:', error);
      throw error;
    }
  },

  /**
   * Validate current token
   * @returns {Promise<Object>} Validation result
   */
  validateToken: async () => {
    try {
      const response = await axios.get(`${API_URL}/me`, {
        withCredentials: true
      });
      return response.data;
    } catch (error) {
      console.error('Token validation error:', error);
      throw error;
    }
  }
};

/**
 * SSO redirect utilities
 */
export const ssoRedirect = {
  /**
   * Redirect to SSO login page
   * @param {string} redirectUri - Optional redirect URI after login
   */
  toLogin: async (redirectUri = null) => {
    try {
      const result = await ssoAPI.getLoginUrl(redirectUri);
      if (result.success && result.loginUrl) {
        window.location.href = result.loginUrl;
      } else {
        throw new Error('Failed to get SSO login URL');
      }
    } catch (error) {
      console.error('Error redirecting to SSO login:', error);
      throw error;
    }
  },

  /**
   * Direct redirect to SSO (for load-optimizer client)
   * @param {string} redirectUri - Optional redirect URI after login
   */
  directRedirect: async (redirectUri = null) => {
    try {
      const params = redirectUri ? `?redirect_uri=${encodeURIComponent(redirectUri)}` : '';
      const redirectUrl = `${API_URL}/sso/redirect${params}`;
      window.location.href = redirectUrl;
    } catch (error) {
      console.error('Error in direct SSO redirect:', error);
      throw error;
    }
  },

  /**
   * Handle SSO callback from URL parameters
   * @returns {Promise<Object>} Callback handling result
   */
  handleCallback: async () => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const accessToken = urlParams.get('access_token') || urlParams.get('token');
      
      if (!accessToken) {
        throw new Error('No access token found in URL parameters');
      }

      const result = await ssoAPI.callback(accessToken);
      
      // Clean up URL parameters
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
      
      return result;
    } catch (error) {
      console.error('Error handling SSO callback:', error);
      throw error;
    }
  },

  /**
   * Check if current URL contains SSO callback parameters
   * @returns {boolean} True if callback parameters are present
   */
  isCallback: () => {
    const urlParams = new URLSearchParams(window.location.search);
    return !!(urlParams.get('access_token') || urlParams.get('token'));
  }
};

/**
 * Error handling utilities
 */
export const ssoErrorHandler = {
  /**
   * Check if error requires SSO authentication
   * @param {Object} error - Error object
   * @returns {boolean} True if SSO auth is required
   */
  requiresAuth: (error) => {
    return error.response?.data?.requiresAuth || 
           error.response?.status === 401;
  },

  /**
   * Get user-friendly error message
   * @param {Object} error - Error object
   * @returns {string} User-friendly error message
   */
  getMessage: (error) => {
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    if (error.message) {
      return error.message;
    }
    return 'An unexpected error occurred';
  },

  /**
   * Handle authentication errors
   * @param {Object} error - Error object
   * @param {Function} redirectToLogin - Function to redirect to login
   */
  handleAuthError: (error, redirectToLogin) => {
    if (ssoErrorHandler.requiresAuth(error)) {
      console.log('Authentication required, redirecting to SSO login');
      redirectToLogin();
    }
  }
};

export default {
  cookieUtils,
  ssoAPI,
  ssoRedirect,
  ssoErrorHandler
};
