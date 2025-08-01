import React, { useState, FormEvent, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, UserPlus, ArrowLeftRight } from 'lucide-react'; // Using lucide-react icons
import SSORegister from '../components/auth/SSORegister';

const SignupPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [useSSOMode, setUseSSOMode] = useState(true); // Default to SSO mode
  const { signup, isLoading, error, clearError, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Redirect if user is already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    setPasswordError(null);
    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }
    await signup(email, password);
    // Navigation is handled within the signup function of AuthContext upon success
  };

  const toggleAuthMode = () => {
    clearError();
    setPasswordError(null);
    setUseSSOMode(!useSSOMode);
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md space-y-8">
        <div>
          <h2 className="mt-6 text-center text-4xl font-extrabold text-red-500">
            Create Your Account
          </h2>
          <p className="mt-2 text-center text-sm text-slate-600">
            Join Mahindra Cargo Optimizer today!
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
          <SSORegister onToggleMode={toggleAuthMode} />
        ) : (
          <>
            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {(error || passwordError) && (
            <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded relative" role="alert">
              <strong className="font-bold">Error: </strong>
              <span className="block sm:inline">{error || passwordError}</span>
            </div>
          )}
          <div className="rounded-md shadow-sm">
            <div className="mb-4">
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
            <div className="mb-4">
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
                  autoComplete="new-password"
                  required
                  minLength={6}
                  className="appearance-none rounded-md relative block w-full px-3 py-3 pl-10 border border-slate-300 bg-slate-50 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 focus:bg-slate-100 focus:z-10 sm:text-sm transition-all duration-150 ease-in-out shadow-sm"
                  placeholder="Password (min. 6 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label htmlFor="confirm-password" className="sr-only">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" aria-hidden="true" />
                </div>
                <input
                  id="confirm-password"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  className="appearance-none rounded-md relative block w-full px-3 py-3 pl-10 border border-slate-300 bg-slate-50 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 focus:bg-slate-100 focus:z-10 sm:text-sm transition-all duration-150 ease-in-out shadow-sm"
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 focus:ring-offset-white disabled:opacity-50 transition-all duration-150 ease-in-out shadow-md hover:shadow-lg hover:shadow-red-500/40"
            >
              <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                <UserPlus className={`h-5 w-5 ${isLoading ? 'animate-spin' : 'text-red-300 group-hover:text-red-200'}`} aria-hidden="true" />
              </span>
              {isLoading ? 'Creating account...' : 'Sign up'}
            </button>
          </div>
            </form>
            <p className="mt-4 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-red-500 hover:text-red-400" onClick={clearError}>
                Sign in here
              </Link>
            </p>
          </>
        )}
      </div>
    </AuthLayout>
  );
};

export default SignupPage;
