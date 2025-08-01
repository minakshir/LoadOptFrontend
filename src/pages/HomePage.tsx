import { useNavigate, Link } from 'react-router-dom';
import { ChevronRight, Truck, Package, BarChart3, Shield, Clock, MapPin, ArrowRight, Box, Zap, Brain, Target, Route, Calculator, Award, Star, CheckCircle, ArrowDown, Sparkles, Cpu, Database, Globe, Gauge, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion, useScroll, useTransform, AnimatePresence, useAnimation } from "framer-motion";
import { useRef, useEffect, useState } from "react";

import { useAuth } from '../contexts/AuthContext.jsx';
import AuthDebug from '../components/debug/AuthDebug.jsx';
 


const HomePage = () => {
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const featuresRef = useRef(null);
  const ctaRef = useRef(null);
  
  // Define features first to avoid reference error
  const features = [
    {
      icon: <Package className="h-10 w-10 text-mahindra-red" />,
      title: "Optimized Cargo Loading",
      description: "Maximize container utilization with our advanced genetic algorithms for efficient cargo arrangement."
    },
    {
      icon: <Truck className="h-10 w-10 text-mahindra-red" />,
      title: "Fleet Management",
      description: "Efficiently manage your entire logistics fleet with real-time tracking and performance analytics."
    },
    {
      icon: <BarChart3 className="h-10 w-10 text-mahindra-red" />,
      title: "Performance Analytics",
      description: "Gain insights into your logistics operations with comprehensive data visualization tools."
    },
    {
      icon: <Shield className="h-10 w-10 text-mahindra-red" />,
      title: "Secure Transport",
      description: "Ensure the safety of your cargo with our advanced security monitoring systems."
    },
    {
      icon: <Clock className="h-10 w-10 text-mahindra-red" />,
      title: "Time Optimization",
      description: "Reduce delivery times with our intelligent routing and scheduling algorithms."
    },
    {
      icon: <MapPin className="h-10 w-10 text-mahindra-red" />,
      title: "Route Planner",
      description: "Calculate the most efficient routes to minimize fuel consumption and delivery times."
    }
  ];
  
  // Animation states
  const [isHeroVisible, setIsHeroVisible] = useState(false);
  const [activeFeature, setActiveFeature] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Scroll animations
  const { scrollYProgress } = useScroll();
  const opacity = useTransform(scrollYProgress, [0, 0.2], [1, 0.8]);
  const scale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);
  
  // Auto-rotate features
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature(prev => (prev + 1) % features.length);
    }, 3000);
    
    return () => clearInterval(interval);
  }, [features.length]);
  
  // Intersection observer for animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsHeroVisible(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    const currentHeroRef = heroRef.current;
    if (currentHeroRef) {
      observer.observe(currentHeroRef);
    }

    return () => {
      if (currentHeroRef) {
        observer.unobserve(currentHeroRef);
      }
    };
  }, []);

  // Scroll progress tracking
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = (window.scrollY / totalHeight) * 100;
      setScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const { isAuthenticated, user, logout, ssoLogin } = useAuth();
  const handleLogout = async () => {
    await logout();
    navigate('/'); // Navigate to home after logout
  };

  const handleSSOLogin = async () => {
    try {
      await ssoLogin();
    } catch (err) {
      console.error('SSO login failed:', err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50 dark:from-mahindra-darkGray dark:to-mahindra-darkGray/95">
      {/* Navigation */}
      <nav className="bg-white dark:bg-mahindra-darkGray border-b border-gray-200 dark:border-mahindra-darkGray/60 fixed w-full z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <img
                src="/Mahinda Logistics.png"
                alt="Mahindra Logistics"
                className="h-10 w-auto cursor-pointer"
                onClick={() => navigate('/')}
              />
            </div>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center space-x-2 md:space-x-4">
              <Button
                variant="ghost"
                onClick={() => navigate('/about-us')}
                className="text-mahindra-darkGray dark:text-white hover:bg-gray-100 dark:hover:bg-mahindra-darkGray/80"
              >
                About Us
              </Button>
              <Button
                variant="ghost"
                onClick={() => navigate('/contact')}
                className="text-mahindra-darkGray dark:text-white hover:bg-gray-100 dark:hover:bg-mahindra-darkGray/80"
              >
                Contact
              </Button>
              <Button
                variant="ghost"
                onClick={() => navigate('/cargo-optimizer')}
                className="text-mahindra-darkGray dark:text-white hover:bg-gray-100 dark:hover:bg-mahindra-darkGray/80"
              >
                Cargo Optimizer
              </Button>
              <Button
                variant="ghost"
                onClick={() => navigate('/route-planner')}
                className="text-mahindra-darkGray dark:text-white hover:bg-gray-100 dark:hover:bg-mahindra-darkGray/80"
              >
                Route Planner
              </Button>
              {isAuthenticated && user ? (
                <>
                  <span className="text-mahindra-darkGray dark:text-white mr-2 md:mr-4 hidden sm:inline items-center">
                    {user.email}
                  </span>
                  <Button
                    variant="outline"
                    className="border-mahindra-red text-mahindra-red hover:bg-mahindra-red/10 dark:border-mahindra-red dark:text-mahindra-red dark:hover:bg-mahindra-red/20"
                    onClick={handleLogout}
                  >
                    Logout
                  </Button>
                </>
              ) : (
                <Button
                  onClick={handleSSOLogin}
                  className="bg-mahindra-red hover:bg-mahindra-red/90 text-white"
                >
                  Get Started
                </Button>
              )}
            </div>

            {/* Mobile Menu Button */}
            <div className="lg:hidden flex items-center">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="text-mahindra-darkGray dark:text-white hover:bg-gray-100 dark:hover:bg-mahindra-darkGray/80"
              >
                {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </Button>
            </div>
          </div>

          {/* Mobile Menu */}
          {isMobileMenuOpen && (
            <div className="lg:hidden border-t border-gray-200 dark:border-mahindra-darkGray/60">
              <div className="px-4 py-3 space-y-2">
                <Button
                  variant="ghost"
                  onClick={() => { navigate('/about-us'); setIsMobileMenuOpen(false); }}
                  className="w-full justify-start text-mahindra-darkGray dark:text-white hover:bg-gray-100 dark:hover:bg-mahindra-darkGray/80"
                >
                  About Us
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => { navigate('/contact'); setIsMobileMenuOpen(false); }}
                  className="w-full justify-start text-mahindra-darkGray dark:text-white hover:bg-gray-100 dark:hover:bg-mahindra-darkGray/80"
                >
                  Contact
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => { navigate('/cargo-optimizer'); setIsMobileMenuOpen(false); }}
                  className="w-full justify-start text-mahindra-darkGray dark:text-white hover:bg-gray-100 dark:hover:bg-mahindra-darkGray/80"
                >
                  Cargo Optimizer
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => { navigate('/route-planner'); setIsMobileMenuOpen(false); }}
                  className="w-full justify-start text-mahindra-darkGray dark:text-white hover:bg-gray-100 dark:hover:bg-mahindra-darkGray/80"
                >
                  Route Planner
                </Button>
                {isAuthenticated && user ? (
                  <div className="pt-2 border-t border-gray-200 dark:border-mahindra-darkGray/60">
                    <div className="text-mahindra-darkGray dark:text-white mb-2 px-3 py-2 text-sm">
                      {user.email}
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}
                      className="w-full justify-start border-mahindra-red text-mahindra-red hover:bg-mahindra-red/10 dark:border-mahindra-red dark:text-mahindra-red dark:hover:bg-mahindra-red/20"
                    >
                      Logout
                    </Button>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-gray-200 dark:border-mahindra-darkGray/60">
                    <Button
                      onClick={() => { handleSSOLogin(); setIsMobileMenuOpen(false); }}
                      className="w-full bg-mahindra-red hover:bg-mahindra-red/90 text-white"
                    >
                      Get Started
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <motion.section 
        ref={heroRef}
        className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
        style={{ opacity, scale }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div 
            className="space-y-6"
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <motion.h1 
              className="text-5xl font-bold tracking-tight text-mahindra-darkGray dark:text-white"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.2 }}
            >
              <motion.span 
                className="text-mahindra-red"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity, repeatType: "reverse" }}
              >
                Mahindra
              </motion.span> Logistics
              <motion.span 
                className="block mt-2"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
              >
                Intelligent Cargo Solutions
              </motion.span>
            </motion.h1>
            <motion.p 
              className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.6 }}
            >
              Revolutionize your logistics operations with our cutting-edge cargo optimization technology. 
              Maximize efficiency, reduce costs, and enhance delivery performance.
            </motion.p>
            <motion.div 
              className="pt-4 flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.8 }}
            >
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button 
                  className="bg-mahindra-red hover:bg-mahindra-red/90 text-white px-8 py-6 text-lg"
                  onClick={() => navigate('/cargo-optimizer')}
                >
                  Try Cargo Optimizer <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button 
                  variant="outline" 
                  className="border-mahindra-red text-mahindra-red hover:bg-mahindra-red/5 px-8 py-6 text-lg"
                  onClick={() => navigate('/route-planner')}
                >
                  Explore Route Planner
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>
          {/* cargo loading image */}
       <motion.div
           initial={{ opacity: 0, scale: 0.95 }}
           animate={{ opacity: 1, scale: 1 }}
           transition={{ duration: 0.8, ease: "easeOut" }}
           whileHover={{ scale: 1.03 }}
           className="hidden lg:block h-96 w-full"
         >
           <img
             src="/home_image.jpg"
             alt="Cargo Loading"
             className="h-96 w-full object-cover rounded-lg"
           />
      </motion.div>
        </div>
        

      </motion.section>

      {/* Features Section */}
      <motion.section 
        ref={featuresRef}
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true, margin: "-100px" }}
      >
        <motion.div 
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <motion.h2 
            className="text-3xl font-bold text-mahindra-darkGray dark:text-white mb-4"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            Powerful Features
          </motion.h2>
          <motion.p 
            className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true }}
          >
            Our intelligent logistics platform offers a comprehensive suite of tools to optimize your cargo operations.
          </motion.p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true, margin: "-50px" }}
            >
              <motion.div
                whileHover={{ y: -8, boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)" }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <Card className="border-gray-200 dark:border-gray-800 transition-all duration-300 h-full">
                  <CardContent className="p-6">
                    <motion.div 
                      className="mb-5 bg-mahindra-red/10 p-3 rounded-full w-fit"
                      whileHover={{ scale: 1.1, backgroundColor: "rgba(227, 30, 37, 0.2)" }}
                      animate={activeFeature === index ? { 
                        scale: [1, 1.1, 1],
                        backgroundColor: ["rgba(227, 30, 37, 0.1)", "rgba(227, 30, 37, 0.2)", "rgba(227, 30, 37, 0.1)"]
                      } : {}}
                      transition={{ duration: 1 }}
                    >
                      {feature.icon}
                    </motion.div>
                    <motion.h3 
                      className="text-xl font-bold mb-2 text-mahindra-darkGray dark:text-white"
                      animate={activeFeature === index ? { color: "#E31E25" } : {}}
                      transition={{ duration: 0.3 }}
                    >
                      {feature.title}
                    </motion.h3>
                    <motion.p 
                      className="text-gray-600 dark:text-gray-300"
                      initial={{ opacity: 0.8 }}
                      whileHover={{ opacity: 1 }}
                    >
                      {feature.description}
                    </motion.p>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Process Flow Section */}
      <motion.section
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto bg-gradient-to-r from-mahindra-red/5 to-orange-100/30"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true, margin: "-100px" }}
      >
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <motion.div className="flex items-center justify-center mb-4">
            <Badge variant="secondary" className="bg-mahindra-red/10 text-mahindra-red border-mahindra-red/20 px-4 py-2">
              <Sparkles className="h-4 w-4 mr-2" />
              Our Intelligent Process
            </Badge>
          </motion.div>
          <motion.h2
            className="text-4xl font-bold text-mahindra-darkGray dark:text-white mb-4"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            How Our Route Planner Works
          </motion.h2>
          <motion.p
            className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true }}
          >
            Experience the power of intelligent logistics optimization with our cutting-edge route planning technology
          </motion.p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              step: "01",
              icon: <MapPin className="h-8 w-8" />,
              title: "Input Locations",
              description: "Enter your origin and multiple destination points with cargo details",
              color: "from-blue-500 to-blue-600"
            },
            {
              step: "02",
              icon: <Calculator className="h-8 w-8" />,
              title: "Distance Calculation",
              description: "Our system calculates optimal distances using advanced routing algorithms",
              color: "from-green-500 to-green-600"
            },
            {
              step: "03",
              icon: <Brain className="h-8 w-8" />,
              title: "Route Optimization",
              description: "Advanced routing algorithms find the most efficient delivery sequence",
              color: "from-purple-500 to-purple-600"
            },
            {
              step: "04",
              icon: <Target className="h-8 w-8" />,
              title: "Priority Assignment",
              description: "Boxes are prioritized for optimal loading based on delivery sequence",
              color: "from-mahindra-red to-red-600"
            }
          ].map((process, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.15 }}
              viewport={{ once: true, margin: "-50px" }}
              className="relative"
            >
              <motion.div
                whileHover={{ y: -8, scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
                className="bg-white dark:bg-mahindra-darkGray rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-800 h-full"
              >
                {/* Step Number */}
                <div className="absolute -top-4 -left-4">
                  <motion.div
                    className={`bg-gradient-to-r ${process.color} text-white rounded-full w-12 h-12 flex items-center justify-center font-bold text-lg shadow-lg`}
                    whileHover={{ scale: 1.1, rotate: 5 }}
                  >
                    {process.step}
                  </motion.div>
                </div>

                {/* Icon */}
                <motion.div
                  className={`bg-gradient-to-r ${process.color} text-white p-3 rounded-xl w-fit mb-4 mt-4`}
                  whileHover={{ scale: 1.1 }}
                  transition={{ type: "spring", stiffness: 400 }}
                >
                  {process.icon}
                </motion.div>

                {/* Content */}
                <h3 className="text-xl font-bold mb-3 text-mahindra-darkGray dark:text-white">
                  {process.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">
                  {process.description}
                </p>
              </motion.div>

              {/* Connecting Arrow */}
              {index < 3 && (
                <motion.div
                  className="hidden lg:block absolute top-1/2 -right-4 transform -translate-y-1/2"
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.15 + 0.3 }}
                  viewport={{ once: true }}
                >
                  <ArrowRight className="h-6 w-6 text-mahindra-red" />
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Platform Capabilities Section */}
      <motion.section
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true, margin: "-100px" }}
      >
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <motion.div className="flex items-center justify-center mb-4">
            <Badge variant="secondary" className="bg-mahindra-red/10 text-mahindra-red border-mahindra-red/20 px-4 py-2">
              <Target className="h-4 w-4 mr-2" />
              Platform Capabilities
            </Badge>
          </motion.div>
          <motion.h2
            className="text-4xl font-bold text-mahindra-darkGray dark:text-white mb-4"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            Intelligent Logistics Solutions
          </motion.h2>
          <motion.p
            className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true }}
          >
            Experience the power of advanced routing algorithms and intelligent cargo optimization
          </motion.p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              title: "Smart Loading",
              description: "Optimize cargo placement with genetic algorithms for maximum efficiency",
              icon: <Package className="h-8 w-8" />,
              color: "text-blue-600",
              bgColor: "bg-blue-50",
              features: ["3D Visualization", "Weight Distribution", "Space Optimization"]
            },
            {
              title: "Route Planning",
              description: "Advanced routing algorithms find the most efficient delivery paths",
              icon: <Route className="h-8 w-8" />,
              color: "text-green-600",
              bgColor: "bg-green-50",
              features: ["Multi-Stop Routes", "Real-time Updates", "Distance Calculation"]
            },
            {
              title: "Fleet Analytics",
              description: "Comprehensive insights into your logistics operations and performance",
              icon: <BarChart3 className="h-8 w-8" />,
              color: "text-purple-600",
              bgColor: "bg-purple-50",
              features: ["Performance Metrics", "Cost Analysis", "Efficiency Reports"]
            },
            {
              title: "Time Optimization",
              description: "Minimize delivery times with intelligent scheduling and routing",
              icon: <Clock className="h-8 w-8" />,
              color: "text-mahindra-red",
              bgColor: "bg-red-50",
              features: ["Schedule Planning", "Priority Handling", "Time Tracking"]
            }
          ].map((capability, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              viewport={{ once: true, margin: "-50px" }}
            >
              <motion.div
                whileHover={{ y: -8, scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
                className="bg-white dark:bg-mahindra-darkGray rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-800 h-full"
              >
                <motion.div
                  className={`${capability.bgColor} ${capability.color} p-4 rounded-2xl w-fit mb-6`}
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ type: "spring", stiffness: 400 }}
                >
                  {capability.icon}
                </motion.div>

                <h3 className="text-xl font-bold mb-3 text-mahindra-darkGray dark:text-white">
                  {capability.title}
                </h3>

                <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed mb-4">
                  {capability.description}
                </p>

                <div className="space-y-2">
                  {capability.features.map((feature, idx) => (
                    <motion.div
                      key={idx}
                      className="flex items-center gap-2"
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: index * 0.1 + idx * 0.1 }}
                      viewport={{ once: true }}
                    >
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-xs text-gray-600 dark:text-gray-300">{feature}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Technology Stack Section */}
      <motion.section
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto bg-gradient-to-br from-gray-50 to-blue-50/30 dark:from-mahindra-darkGray/50 dark:to-mahindra-darkGray/80"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true, margin: "-100px" }}
      >
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <motion.div className="flex items-center justify-center mb-4">
            <Badge variant="secondary" className="bg-blue-100 text-blue-700 border-blue-200 px-4 py-2">
              <Cpu className="h-4 w-4 mr-2" />
              Cutting-Edge Technology
            </Badge>
          </motion.div>
          <motion.h2
            className="text-4xl font-bold text-mahindra-darkGray dark:text-white mb-4"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            Powered by Advanced Algorithms
          </motion.h2>
          <motion.p
            className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true }}
          >
            Built with state-of-the-art technologies to deliver unmatched performance and reliability
          </motion.p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              title: "Genetic Algorithms",
              description: "Advanced evolutionary computing for optimal cargo arrangement and space utilization",
              icon: <Brain className="h-12 w-12" />,
              technologies: ["Mutation & Crossover", "Fitness Optimization", "Multi-objective Goals"],
              color: "from-purple-500 to-indigo-600"
            },
            {
              title: "Route Optimization",
              description: "Advanced routing algorithms for the most efficient delivery routes",
              icon: <Route className="h-12 w-12" />,
              technologies: ["Dynamic Programming", "Heuristic Methods", "Real-time Calculation"],
              color: "from-green-500 to-emerald-600"
            },
            {
              title: "3D Physics Engine",
              description: "Real-time physics simulation for accurate cargo loading visualization",
              icon: <Box className="h-12 w-12" />,
              technologies: ["Collision Detection", "Weight Distribution", "Stability Analysis"],
              color: "from-mahindra-red to-orange-600"
            }
          ].map((tech, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.2 }}
              viewport={{ once: true, margin: "-50px" }}
            >
              <motion.div
                whileHover={{ y: -8, scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
                className="bg-white dark:bg-mahindra-darkGray rounded-2xl p-8 shadow-xl border border-gray-100 dark:border-gray-800 h-full"
              >
                <motion.div
                  className={`bg-gradient-to-r ${tech.color} text-white p-4 rounded-2xl w-fit mb-6`}
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ type: "spring", stiffness: 400 }}
                >
                  {tech.icon}
                </motion.div>

                <h3 className="text-2xl font-bold mb-4 text-mahindra-darkGray dark:text-white">
                  {tech.title}
                </h3>

                <p className="text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">
                  {tech.description}
                </p>

                <div className="space-y-2">
                  {tech.technologies.map((item, idx) => (
                    <motion.div
                      key={idx}
                      className="flex items-center gap-2"
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: index * 0.2 + idx * 0.1 }}
                      viewport={{ once: true }}
                    >
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm text-gray-600 dark:text-gray-300">{item}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Interactive Demo Preview Section */}
      <motion.section
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true, margin: "-100px" }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div
            className="space-y-6"
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <motion.div className="flex items-center gap-2 mb-4">
              <Badge variant="secondary" className="bg-mahindra-red/10 text-mahindra-red border-mahindra-red/20 px-4 py-2">
                <Zap className="h-4 w-4 mr-2" />
                Live Demo
              </Badge>
            </motion.div>

            <motion.h2
              className="text-4xl font-bold text-mahindra-darkGray dark:text-white"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              viewport={{ once: true }}
            >
              See Our Platform in Action
            </motion.h2>

            <motion.p
              className="text-xl text-gray-600 dark:text-gray-300"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              viewport={{ once: true }}
            >
              Experience the power of intelligent logistics optimization with our interactive tools.
              From route planning to cargo loading, see how advanced algorithms transform your operations.
            </motion.p>

            <motion.div
              className="space-y-4"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              viewport={{ once: true }}
            >
              {[
                { icon: <MapPin className="h-5 w-5" />, text: "Real-time route optimization" },
                { icon: <Package className="h-5 w-5" />, text: "3D cargo loading simulation" },
                { icon: <BarChart3 className="h-5 w-5" />, text: "Performance analytics dashboard" },
                { icon: <Gauge className="h-5 w-5" />, text: "Environmental impact tracking" }
              ].map((feature, index) => (
                <motion.div
                  key={index}
                  className="flex items-center gap-3"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.6 + index * 0.1 }}
                  viewport={{ once: true }}
                >
                  <div className="bg-mahindra-red/10 p-2 rounded-full">
                    <div className="text-mahindra-red">
                      {feature.icon}
                    </div>
                  </div>
                  <span className="text-gray-700 dark:text-gray-300">{feature.text}</span>
                </motion.div>
              ))}
            </motion.div>

            <motion.div
              className="pt-6 flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.8 }}
              viewport={{ once: true }}
            >
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  className="bg-mahindra-red hover:bg-mahindra-red/90 text-white px-8 py-6 text-lg"
                  onClick={() => navigate('/route-planner')}
                >
                  Try Route Planner <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  variant="outline"
                  className="border-mahindra-red text-mahindra-red hover:bg-mahindra-red/5 px-8 py-6 text-lg"
                  onClick={() => navigate('/cargo-optimizer')}
                >
                  Try Cargo Optimizer
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Interactive Preview */}
          <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            viewport={{ once: true }}
          >
            <motion.div
              className="bg-gradient-to-br from-mahindra-red/10 to-orange-100/50 rounded-3xl p-8 relative overflow-hidden"
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              {/* Animated Background Elements */}
              <motion.div
                className="absolute top-4 right-4 w-20 h-20 bg-mahindra-red/20 rounded-full"
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.3, 0.6, 0.3]
                }}
                transition={{ duration: 3, repeat: Infinity }}
              />
              <motion.div
                className="absolute bottom-4 left-4 w-16 h-16 bg-blue-500/20 rounded-full"
                animate={{
                  scale: [1, 1.3, 1],
                  opacity: [0.2, 0.5, 0.2]
                }}
                transition={{ duration: 4, repeat: Infinity, delay: 1 }}
              />

              {/* Demo Content */}
              <div className="relative z-10 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-bold text-mahindra-darkGray">Live Optimization</h3>
                  <motion.div
                    className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium"
                    animate={{ opacity: [1, 0.7, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    ● Active
                  </motion.div>
                </div>

                {/* Mock Progress Bars */}
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-600">Route Optimization</span>
                      <span className="text-mahindra-red font-medium">92%</span>
                    </div>
                    <Progress value={92} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-600">Cargo Loading</span>
                      <span className="text-blue-600 font-medium">87%</span>
                    </div>
                    <Progress value={87} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-600">Space Utilization</span>
                      <span className="text-green-600 font-medium">95%</span>
                    </div>
                    <Progress value={95} className="h-2" />
                  </div>
                </div>

                {/* Mock Stats */}
                <div className="grid grid-cols-2 gap-4 pt-4">
                  <div className="bg-white/50 rounded-lg p-4 text-center">
                    <motion.div
                      className="text-2xl font-bold text-mahindra-red"
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      847km
                    </motion.div>
                    <div className="text-sm text-gray-600">Total Distance</div>
                  </div>
                  <div className="bg-white/50 rounded-lg p-4 text-center">
                    <motion.div
                      className="text-2xl font-bold text-green-600"
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
                    >
                      12.5h
                    </motion.div>
                    <div className="text-sm text-gray-600">Est. Time</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </motion.section>



      {/* Enhanced CTA Section */}
      <motion.section
        ref={ctaRef}
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true, margin: "-100px" }}
      >
        <motion.div
          className="bg-gradient-to-br from-mahindra-red via-red-600 to-orange-600 rounded-3xl overflow-hidden shadow-2xl relative"
          initial={{ y: 50, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, type: "spring", stiffness: 100 }}
          viewport={{ once: true }}
          whileHover={{ scale: 1.02 }}
        >
          {/* Animated Background Pattern */}
          <motion.div
            className="absolute inset-0 opacity-10"
            animate={{
              backgroundPosition: ["0% 0%", "100% 100%"],
            }}
            transition={{ duration: 20, repeat: Infinity, repeatType: "reverse" }}
            style={{
              backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
              backgroundSize: "50px 50px"
            }}
          />

          <div className="relative px-6 py-16 sm:p-16 md:p-20 lg:p-24 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="text-white space-y-6">
              <motion.div
                className="flex items-center gap-2 mb-4"
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                viewport={{ once: true }}
              >
              
              </motion.div>

              <motion.h2
                className="text-4xl lg:text-5xl font-bold tracking-tight"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                viewport={{ once: true }}
              >
                Ready to Transform Your Logistics Operations?
              </motion.h2>

              <motion.p
                className="text-white/90 text-xl max-w-2xl leading-relaxed"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                viewport={{ once: true }}
              >
                Join the logistics revolution with our intelligent platform. Experience the future of cargo optimization and route planning today.
              </motion.p>

              {/* Feature highlights */}
              <motion.div
                className="grid grid-cols-2 gap-4 py-4"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.5 }}
                viewport={{ once: true }}
              >
                {[
                  { icon: <Zap className="h-4 w-4" />, text: "Instant Results" },
                  { icon: <Brain className="h-4 w-4" />, text: "Smart Algorithms" },
                  { icon: <Globe className="h-4 w-4" />, text: "Global Scale" },
                  { icon: <Shield className="h-4 w-4" />, text: "Enterprise Ready" }
                ].map((feature, index) => (
                  <motion.div
                    key={index}
                    className="flex items-center gap-2 text-white/90"
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.5 + index * 0.1 }}
                    viewport={{ once: true }}
                  >
                    {feature.icon}
                    <span className="text-sm">{feature.text}</span>
                  </motion.div>
                ))}
              </motion.div>

              <motion.div
                className="pt-6 flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.6 }}
                viewport={{ once: true }}
              >
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button
                    className="bg-white text-mahindra-red hover:bg-white/90 px-8 py-6 text-lg font-semibold shadow-lg"
                    onClick={isAuthenticated ? () => navigate('/cargo-optimizer') : handleSSOLogin}
                  >
                    Get Started Now <ChevronRight className="ml-2 h-5 w-5" />
                  </Button>
                </motion.div>
              
              </motion.div>
            </div>

            <motion.div
              className="relative lg:h-full flex items-center justify-center"
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.3, type: "spring" }}
              viewport={{ once: true }}
            >
              <motion.div
                className="bg-white/10 rounded-full p-8 lg:p-12 relative"
                animate={{
                  boxShadow: [
                    "0px 0px 0px rgba(255, 255, 255, 0.3)",
                    "0px 0px 40px rgba(255, 255, 255, 0.6)",
                    "0px 0px 0px rgba(255, 255, 255, 0.3)"
                  ]
                }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                {/* Orbiting elements */}
                <motion.div
                  className="absolute inset-0"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                >
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-2">
                    <div className="w-3 h-3 bg-white rounded-full opacity-60"></div>
                  </div>
                  <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-2">
                    <div className="w-2 h-2 bg-white rounded-full opacity-40"></div>
                  </div>
                </motion.div>

                <motion.div
                  animate={{
                    rotate: [0, 5, 0, -5, 0],
                    scale: [1, 1.05, 1]
                  }}
                  transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                >
                  <Truck className="h-28 w-28 lg:h-36 lg:w-36 text-white" />
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </motion.section>

      {/* Footer */}
      <footer className="bg-white dark:bg-mahindra-darkGray border-t border-gray-200 dark:border-mahindra-darkGray/60 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center mb-6 md:mb-0">
              <img 
                src="/Mahinda Logistics.png" 
                alt="Mahindra Logistics" 
                className="h-10 w-auto mr-4"
              />
              <p className="text-gray-600 dark:text-gray-300">
                &copy; {new Date().getFullYear()} Mahindra Logistics. All rights reserved.
              </p>
            </div>
            <div className="flex space-x-6">
              <Button 
                variant="ghost" 
                className="text-gray-600 dark:text-gray-300 hover:text-mahindra-red"
                onClick={() => navigate('/about-us')}
              >
                About Us
              </Button>
              <Button 
                variant="ghost" 
                className="text-gray-600 dark:text-gray-300 hover:text-mahindra-red"
                onClick={() => navigate('/contact')}
              >
                Contact
              </Button>
              <Button 
                variant="ghost" 
                className="text-gray-600 dark:text-gray-300 hover:text-mahindra-red"
                onClick={() => navigate('/privacy-policy')}
              >
                Privacy Policy
              </Button>
            </div>
          </div>
        </div>
      </footer>

      {/* Scroll Progress Indicator */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-mahindra-red z-50 origin-left"
        style={{ scaleX: scrollProgress / 100 }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: scrollProgress / 100 }}
        transition={{ duration: 0.1 }}
      />

      {/* Floating Action Button */}
      <motion.div
        className="fixed bottom-8 right-8 z-40"
        initial={{ opacity: 0, scale: 0 }}
        animate={{
          opacity: scrollProgress > 10 ? 1 : 0,
          scale: scrollProgress > 10 ? 1 : 0
        }}
        transition={{ duration: 0.3 }}
      >
        <motion.div
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <Button
            className="bg-mahindra-red hover:bg-mahindra-red/90 text-white rounded-full w-14 h-14 shadow-lg"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <ArrowDown className="h-6 w-6 rotate-180" />
          </Button>
        </motion.div>
      </motion.div>

      {/* Floating Demo Button */}
      <motion.div
        className="fixed bottom-8 left-8 z-40"
        initial={{ opacity: 0, x: -100 }}
        animate={{
          opacity: scrollProgress > 20 ? 1 : 0,
          x: scrollProgress > 20 ? 0 : -100
        }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.95 }}
          className="bg-white dark:bg-mahindra-darkGray rounded-full shadow-xl border border-gray-200 dark:border-gray-700 p-4"
        >
          <Button
            variant="ghost"
            className="text-mahindra-red hover:bg-mahindra-red/10 rounded-full"
            onClick={() => navigate('/cargo-optimizer')}
          >
            <Zap className="h-5 w-5 mr-2" />
            Try Demo
          </Button>
        </motion.div>
      </motion.div>

      {/* Debug Panel - only show when debug=true in URL */}
      {new URLSearchParams(window.location.search).has('debug') && (
        <AuthDebug />
      )}
    </div>
  );
};

export default HomePage;
