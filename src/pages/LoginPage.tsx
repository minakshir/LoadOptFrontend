import React, { useState, FormEvent, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, LogIn, Shield, ArrowLeftRight } from 'lucide-react'; // Using lucide-react icons
import SSOLogin from '../components/auth/SSOLogin';

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [useSSOMode, setUseSSOMode] = useState(true); // Default to SSO mode
  const { login, isLoading, error, clearError, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Redirect if user is already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError(); // Clear previous errors
    await login(email, password);
    // Navigation is handled within the login function of AuthContext upon success
  };

  const toggleAuthMode = () => {
    clearError();
    setUseSSOMode(!useSSOMode);
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md space-y-8">
        <div>
          <h2 className="mt-6 text-center text-4xl font-extrabold text-red-500">
            Welcome Back
          </h2>
          <p className="mt-2 text-center text-sm text-slate-600">
            Sign in to continue to Mahindra Cargo Optimizer
          </p>
        </div>

        {/* Auth Mode Toggle */}
        <div className="flex justify-center">
          <button
            onClick={toggleAuthMode}
            disabled={isLoading}
            className="flex items-center space-x-2 px-4 py-2 text-sm text-slate-600 hover:text-red-500 transition-colors duration-200 disabled:opacity-50"
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span>
              {useSSOMode ? 'Use Local Account' : 'Use MLL SSO'}
            </span>
          </button>
        </div>

        {useSSOMode ? (
          <SSOLogin onToggleMode={toggleAuthMode} />
        ) : (
          <>
            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded relative" role="alert">
              <strong className="font-bold">Error: </strong>
              <span className="block sm:inline">{error}</span>
            </div>
          )}
          <div className="rounded-md">
            <div>
              <label htmlFor="email-address" className="sr-only">
                Email address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-400" aria-hidden="true" />
                </div>
                <input
                  id="email-address"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="appearance-none rounded-md relative block w-full px-3 py-3 pl-10 border border-slate-300 bg-slate-50 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 focus:bg-slate-100 focus:z-10 sm:text-sm transition-all duration-150 ease-in-out shadow-sm"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="pt-4"> {/* Added padding top for spacing */}
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" aria-hidden="true" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="appearance-none rounded-md relative block w-full px-3 py-3 pl-10 border border-slate-300 bg-slate-50 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 focus:bg-slate-100 focus:z-10 sm:text-sm transition-all duration-150 ease-in-out shadow-sm"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm">
              {/* <a href="#" className="font-medium text-red-500 hover:text-red-400">
                Forgot your password?
              </a> */}
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 focus:ring-offset-white disabled:opacity-50 transition-all duration-150 ease-in-out shadow-md hover:shadow-lg hover:shadow-red-500/40"
            >
              <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                <LogIn className={`h-5 w-5 ${isLoading ? 'animate-spin' : 'text-red-300 group-hover:text-red-200'}`} aria-hidden="true" />
              </span>
              {isLoading ? 'Signing in...' : 'Sign in'}
            </button>
          </div>
            </form>
            <p className="mt-4 text-center text-sm text-slate-600">
              Don't have an account?{' '}
              <Link to="/signup" className="font-medium text-red-500 hover:text-red-400" onClick={clearError}>
                Sign up here
              </Link>
            </p>
          </>
        )}
      </div>
    </AuthLayout>
  );
};

export default LoginPage;
