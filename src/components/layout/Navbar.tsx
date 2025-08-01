import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LogIn, UserPlus, LogOut, UserCircle, Menu, X, Home, Package, Map } from 'lucide-react'; // Added icons

const Navbar: React.FC = () => {
  const { isAuthenticated, user, logout, isLoading, ssoLogin } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/'); // Redirect to home page after logout
  };

  const handleSSOLogin = async () => {
    try {
      await ssoLogin();
    } catch (err) {
      console.error('SSO login failed:', err);
    }
  };

  const navLinks = [
    { href: '/', label: 'Home', icon: <Home size={18} /> },
    { href: '/cargo-optimizer', label: 'Optimizer', icon: <Package size={18} /> },
    { href: '/route-planner', label: 'Planner', icon: <Map size={18} /> },
    // Add other main navigation links here
  ];

  return (
    <nav className="bg-gradient-to-r from-gray-900 via-gray-800 to-black text-white shadow-lg sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo and Title */}
          <div className="flex-shrink-0">
            <Link to="/" className="flex items-center space-x-2">
              <img className="h-10 w-auto" src="/mahindra-logo.png" alt="Mahindra Logistics" /> {/* Replace with actual logo path */}
              <span className="font-bold text-xl text-red-500 hover:text-red-400 transition-colors">Cargo Genetics</span>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-6">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                to={link.href}
                className="px-3 py-2 rounded-md text-sm font-medium text-gray-300 hover:bg-red-700 hover:text-white transition-colors flex items-center space-x-2"
              >
                {link.icon}<span>{link.label}</span>
              </Link>
            ))}
          </div>

          {/* Auth Links - Desktop */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-gray-400 flex items-center">
                  <UserCircle size={20} className="mr-2 text-red-500" />
                  {user?.email}
                </span>
                <button
                  onClick={handleLogout}
                  disabled={isLoading}
                  className="px-4 py-2 rounded-md text-sm font-medium bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center space-x-2 disabled:opacity-70"
                >
                  <LogOut size={18} /> <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={handleSSOLogin}
                  className="px-4 py-2 rounded-md text-sm font-medium text-gray-300 hover:bg-red-700 hover:text-white transition-colors flex items-center space-x-2"
                >
                  <LogIn size={18} /> <span>Login</span>
                </button>
                <button
                  onClick={handleSSOLogin}
                  className="px-4 py-2 rounded-md text-sm font-medium bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center space-x-2"
                >
                  <UserPlus size={18} /> <span>Sign Up</span>
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-red-500 transition-all"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */} 
      {isMobileMenuOpen && (
        <div className="md:hidden bg-gray-800 bg-opacity-95 absolute w-full shadow-xl">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                to={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:bg-red-700 hover:text-white transition-colors flex items-center space-x-3"
              >
                {link.icon}<span>{link.label}</span>
              </Link>
            ))}
          </div>
          <div className="pt-4 pb-3 border-t border-gray-700">
            {isAuthenticated ? (
              <div className="px-5 flex flex-col space-y-3">
                 <div className="flex items-center">
                    <UserCircle size={24} className="mr-3 text-red-500" />
                    <span className="text-base font-medium text-gray-300">{user?.email}</span>
                 </div>
                <button
                  onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}
                  disabled={isLoading}
                  className="w-full flex items-center justify-center px-4 py-2 rounded-md text-base font-medium bg-red-600 hover:bg-red-700 text-white transition-colors disabled:opacity-70 space-x-3"
                >
                  <LogOut size={20} /> <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="px-2 space-y-2">
                <button
                  onClick={() => { handleSSOLogin(); setIsMobileMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:bg-red-700 hover:text-white transition-colors flex items-center space-x-3"
                >
                  <LogIn size={20} /> <span>Login</span>
                </button>
                <button
                  onClick={() => { handleSSOLogin(); setIsMobileMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 rounded-md text-base font-medium bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center space-x-3"
                >
                  <UserPlus size={20} /> <span>Sign Up</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
