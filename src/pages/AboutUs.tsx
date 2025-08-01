import { useNavigate } from 'react-router-dom';
import { Building2, Users, Award, BookOpen, Globe, CheckCircle, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useState } from "react";

const AboutUs = () => {
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const values = [
    {
      icon: <Users className="h-8 w-8 text-mahindra-red" />,
      title: "Customer First",
      description: "We prioritize our customers' needs in every solution we develop."
    },
    {
      icon: <Award className="h-8 w-8 text-mahindra-red" />,
      title: "Excellence",
      description: "We strive for excellence in all our services and operations."
    },
    {
      icon: <BookOpen className="h-8 w-8 text-mahindra-red" />,
      title: "Innovation",
      description: "We constantly innovate to provide cutting-edge logistics solutions."
    },
    {
      icon: <Globe className="h-8 w-8 text-mahindra-red" />,
      title: "Sustainability",
      description: "We are committed to environmentally sustainable logistics practices."
    }
  ];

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
            <div className="hidden lg:flex items-center space-x-4">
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
              <Button
                className="bg-mahindra-red hover:bg-mahindra-red/90 text-white"
                onClick={() => navigate('/')}
              >
                Home
              </Button>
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
                <Button
                  onClick={() => { navigate('/'); setIsMobileMenuOpen(false); }}
                  className="w-full bg-mahindra-red hover:bg-mahindra-red/90 text-white"
                >
                  Home
                </Button>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight text-mahindra-darkGray dark:text-white mb-6">
            About <span className="text-mahindra-red">Mahindra</span> Logistics
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto mb-12">
            A trusted name in logistics for over 7 decades, delivering excellence and innovation across the supply chain.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mt-12">
          <div className="relative rounded-2xl overflow-hidden shadow-xl">
            <img 
              src="/placeholder.svg" 
              alt="Mahindra Logistics Headquarters" 
              className="w-full h-auto"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex items-end">
              <div className="p-8">
                <h3 className="text-2xl font-bold text-white mb-2">Our Headquarters</h3>
                <p className="text-white/90">Mumbai, Maharashtra, India</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-mahindra-darkGray dark:text-white">
              Our Journey
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              Founded as part of the renowned Mahindra Group, Mahindra Logistics has grown to become one of India's largest integrated logistics service providers. With a focus on innovation and customer satisfaction, we've been transforming the logistics landscape since our inception.
            </p>
            <p className="text-gray-600 dark:text-gray-300">
              Today, we offer a comprehensive range of logistics solutions, from supply chain management to enterprise mobility services, helping businesses optimize their operations and achieve greater efficiency.
            </p>
            <div className="pt-4">
              <Button 
                variant="outline" 
                className="border-mahindra-red text-mahindra-red hover:bg-mahindra-red/5"
                onClick={() => navigate('/contact')}
              >
                Get in Touch with Us
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-mahindra-darkGray dark:text-white mb-4">
            Our Core Values
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            The principles that guide our decisions and define our approach to logistics
          </p>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {values.map((value, index) => (
            <Card key={index} className="border border-gray-200 dark:border-mahindra-darkGray/60 shadow-md hover:shadow-lg transition-shadow duration-300 bg-white dark:bg-mahindra-darkGray/80 overflow-hidden">
              <CardContent className="p-8">
                <div className="bg-mahindra-red/10 dark:bg-mahindra-red/5 rounded-full w-16 h-16 flex items-center justify-center mb-6">
                  {value.icon}
                </div>
                <h3 className="text-xl font-bold text-mahindra-darkGray dark:text-white mb-3">
                  {value.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300">
                  {value.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Achievements Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="bg-white dark:bg-mahindra-darkGray/80 rounded-3xl overflow-hidden shadow-lg border border-gray-200 dark:border-mahindra-darkGray/60">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
            <div className="p-12 flex flex-col justify-center">
              <h2 className="text-3xl font-bold text-mahindra-darkGray dark:text-white mb-6">
                Our Achievements
              </h2>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <CheckCircle className="h-6 w-6 text-mahindra-red flex-shrink-0 mt-0.5" />
                  <span className="text-gray-600 dark:text-gray-300">Listed on the National Stock Exchange (NSE) and Bombay Stock Exchange (BSE)</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="h-6 w-6 text-mahindra-red flex-shrink-0 mt-0.5" />
                  <span className="text-gray-600 dark:text-gray-300">ISO 9001:2015, ISO 14001:2015, and OHSAS 18001:2007 certified</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="h-6 w-6 text-mahindra-red flex-shrink-0 mt-0.5" />
                  <span className="text-gray-600 dark:text-gray-300">Recognized for excellence in supply chain management with multiple industry awards</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="h-6 w-6 text-mahindra-red flex-shrink-0 mt-0.5" />
                  <span className="text-gray-600 dark:text-gray-300">Expanded operations to over 500 cities across India</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="h-6 w-6 text-mahindra-red flex-shrink-0 mt-0.5" />
                  <span className="text-gray-600 dark:text-gray-300">Developed innovative solutions that have revolutionized the logistics industry</span>
                </li>
              </ul>
            </div>
            <div className="bg-gradient-to-br from-mahindra-red to-mahindra-red/80 p-12 flex flex-col justify-center">
              <div className="text-center">
                <Building2 className="h-16 w-16 text-white mx-auto mb-6" />
                <h3 className="text-2xl font-bold text-white mb-4">Company Facts</h3>
                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <p className="text-4xl font-bold text-white">70+</p>
                    <p className="text-white/80">Years of Experience</p>
                  </div>
                  <div>
                    <p className="text-4xl font-bold text-white">500+</p>
                    <p className="text-white/80">Cities Covered</p>
                  </div>
                  <div>
                    <p className="text-4xl font-bold text-white">10,000+</p>
                    <p className="text-white/80">Employees</p>
                  </div>
                  <div>
                    <p className="text-4xl font-bold text-white">300+</p>
                    <p className="text-white/80">Business Partners</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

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
                © {new Date().getFullYear()} Mahindra Logistics. All rights reserved.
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
    </div>
  );
};

export default AboutUs;
