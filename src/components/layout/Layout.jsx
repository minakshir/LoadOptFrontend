
import { useState, useEffect } from 'react';
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Moon, Sun, Package, Truck, MapPin, BarChart4, TruckIcon, Settings, HelpCircle, ListChecks, History, User, LogOut, UserCircle, Menu, X } from "lucide-react"; // Added profile icons and mobile menu icons
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Layout = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout, isLoading } = useAuth();

  // Check for dark mode preference on component mount
  useEffect(() => {
    // Check if dark mode is already enabled
    const isDark = document.documentElement.classList.contains('dark');
    setIsDarkMode(isDark);
    // We're not forcing light mode anymore, just syncing the state with the actual DOM
  }, []);

  const toggleDarkMode = () => {
    if (isDarkMode) {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
    setIsDarkMode(!isDarkMode);
    toast({
      title: `${isDarkMode ? 'Light' : 'Dark'} mode enabled`,
      duration: 1500,
    });
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast({
        title: "Logged out successfully",
        duration: 2000,
      });
      navigate('/');
    } catch (error) {
      toast({
        title: "Logout failed",
        description: "Please try again",
        variant: "destructive",
        duration: 2000,
      });
    }
  };

  // Define active nav link styles
  const getNavLinkClass = (path) => {
    const isActive = location.pathname === path;
    return isActive
      ? "flex items-center gap-2 px-4 py-2 bg-white/10 text-white rounded-md font-medium"
      : "flex items-center gap-2 px-4 py-2 text-white/80 hover:text-white hover:bg-white/10 rounded-md transition-colors duration-300 ease-in-out";
  };

  return (
    <div className={`min-h-screen flex flex-col ${isDarkMode ? 'bg-black' : 'bg-gradient-to-b from-mahindra-white to-mahindra-lightGray/50'}`}>
      {/* Header with Mahindra Logistics branding */}
      <header className="bg-mahindra-navbarBg shadow-md border-b border-mahindra-darkGray/20 sticky top-0 z-50">
        <div className="container py-3 px-6 flex justify-between items-center">
          <div className="flex items-center gap-3">
           <a href="/">
           <img
              src="/Mahinda Logistics.png"
              alt="Mahindra Logistics"

              className="h-12 bg-white px-2 py-1 rounded-md shadow-md object-contain "
            /></a>
            <div className="h-6 w-px bg-white/20 hidden sm:block"></div>
            <h1 className="text-lg sm:text-xl font-semibold text-white hidden sm:block">Cargo Load Optimizer</h1>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            <Link to="/cargo-optimizer">
              <div className={getNavLinkClass("/cargo-optimizer")}>
                <Truck className="h-4 w-4" />
                <span>Cargo Optimizer</span>
              </div>
            </Link>
            <Link to="/route-planner">
              <div className={getNavLinkClass("/route-planner")}>
                <MapPin className="h-4 w-4" />
                <span>Route Planner</span>
              </div>
            </Link>
            <Link to="/trip-viewer">
              <div className={getNavLinkClass("/trip-viewer")}>
                <ListChecks className="h-4 w-4" /> {/* Using ListChecks icon */}
                <span>Trip Viewer</span>
              </div>
            </Link>
            <Link to="/history">
              <div className={getNavLinkClass("/history")}>
                <History className="h-4 w-4" />
                <span>Trip History</span>
              </div>
            </Link>

            {/* Profile Dropdown - Only show when authenticated */}
            {isAuthenticated && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full text-white/80 hover:text-white hover:bg-white/10 ml-2"
                  >
                    <UserCircle className="h-6 w-6" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                >
                  <DropdownMenuLabel className="text-gray-900 dark:text-gray-100">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {user?.first_name && user?.last_name
                          ? `${user.first_name} ${user.last_name}`
                          :''
                        }
                      </p>
                      <p className="text-xs leading-none text-gray-500 dark:text-gray-400">
                        {user?.email || 'dummy@abc'}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {/* <DropdownMenuItem
                    className="text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                  >
                    <User className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Your Tasks</span>
                  </DropdownMenuItem> */}
                  {/* <DropdownMenuSeparator /> */}
                  <DropdownMenuItem
                    onClick={handleLogout}
                    disabled={isLoading}
                    className="text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer disabled:opacity-50"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleDarkMode}
              className="rounded-full text-white/80 hover:text-white hover:bg-white/10 ml-2"
            >
              {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </div>

          {/* Mobile Menu Button and Controls */}
          <div className="flex items-center gap-2 lg:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleDarkMode}
              className="rounded-full text-white/80 hover:text-white hover:bg-white/10"
            >
              {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            {/* Profile Dropdown for mobile - Only show when authenticated */}
            {isAuthenticated && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full text-white/80 hover:text-white hover:bg-white/10"
                  >
                    <UserCircle className="h-6 w-6" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                >
                  <DropdownMenuLabel className="text-gray-900 dark:text-gray-100">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {user?.first_name && user?.last_name
                          ? `${user.first_name} ${user.last_name}`
                          :''
                        }
                      </p>
                      <p className="text-xs leading-none text-gray-500 dark:text-gray-400">
                        {user?.email || 'dummy@abc'}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    disabled={isLoading}
                    className="text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer disabled:opacity-50"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="rounded-full text-white/80 hover:text-white hover:bg-white/10"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-mahindra-navbarBg border-t border-mahindra-darkGray/20">
            <div className="px-4 py-3 space-y-2">
              <Link
                to="/cargo-optimizer"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`${getNavLinkClass("/cargo-optimizer")} w-full justify-start`}
              >
                <Truck className="h-4 w-4" />
                <span>Cargo Optimizer</span>
              </Link>
              <Link
                to="/route-planner"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`${getNavLinkClass("/route-planner")} w-full justify-start`}
              >
                <MapPin className="h-4 w-4" />
                <span>Route Planner</span>
              </Link>
              <Link
                to="/trip-viewer"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`${getNavLinkClass("/trip-viewer")} w-full justify-start`}
              >
                <ListChecks className="h-4 w-4" />
                <span>Trip Viewer</span>
              </Link>
              <Link
                to="/history"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`${getNavLinkClass("/history")} w-full justify-start`}
              >
                <History className="h-4 w-4" />
                <span>Trip History</span>
              </Link>
            </div>
          </div>
        )}
      </header>
      
      {/* Main content with preloader animation when loading */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <img 
          src="/newpreeload.gif" 
          alt="Loading" 
          className="h-24 absolute opacity-0 pointer-events-none" 
          style={{ opacity: 0 }} 
          id="preloader" 
        />
        <main className="w-full max-w-[1600px] py-8 px-4 animate-fade-in">
          {children}
        </main>
      </div>
      
      {/* Footer with Mahindra Logistics branding */}
      <footer className="bg-mahindra-navbarBg py-4 px-6 text-white/80">
        <div className="container mx-auto flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center gap-2 mb-2 md:mb-0">
            <img src="/Mahinda Logistics.png" alt="Mahindra Logistics" className="h-8 object-contain" />
            <span className="text-sm font-medium">Load Optimization Suite</span>
          </div>
          
          <div className="flex items-center gap-6 text-sm">
            <a href="#" className="text-white/70 hover:text-white transition-colors duration-200 flex items-center gap-1">
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Help</span>
            </a>
            <a href="#" className="text-white/70 hover:text-white transition-colors duration-200 flex items-center gap-1">
              <Settings className="h-3.5 w-3.5" />
              <span>Settings</span>
            </a>
            <div className="text-white/60">
              © {new Date().getFullYear()} Mahindra Logistics Ltd.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
