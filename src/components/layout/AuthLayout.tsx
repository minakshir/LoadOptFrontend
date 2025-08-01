import React, { ReactNode, useEffect, useState } from 'react';
import { Truck, Package, ArrowRight, Shield, Zap, Globe } from 'lucide-react';

interface AuthLayoutProps {
  children: ReactNode;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isLoaded, setIsLoaded] = useState(false);
  const [time, setTime] = useState(0);

  useEffect(() => {
    setIsLoaded(true);
    
    // Smoother mouse tracking with requestAnimationFrame
    let animationId: number;
    const handleMouseMove = (e: MouseEvent) => {
      if (animationId) cancelAnimationFrame(animationId);
      animationId = requestAnimationFrame(() => {
        setMousePosition({ 
          x: e.clientX / window.innerWidth, 
          y: e.clientY / window.innerHeight 
        });
      });
    };

    // Smooth time-based animation
    const updateTime = () => {
      setTime(Date.now() * 0.001); // Convert to seconds for smoother calculation
      requestAnimationFrame(updateTime);
    };
    updateTime();

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, []);

  const FloatingTruck = () => (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Animated truck paths with smoother gradients */}
      <div 
        className="absolute top-1/4 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-red-500/30 to-transparent"
        style={{
          opacity: 0.6 + Math.sin(time * 0.5) * 0.4,
          transform: `scaleX(${0.8 + Math.sin(time * 0.3) * 0.2})`
        }}
      ></div>
      <div 
        className="absolute top-1/2 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-red-400/20 to-transparent"
        style={{
          opacity: 0.4 + Math.cos(time * 0.7) * 0.3,
          transform: `scaleX(${0.9 + Math.cos(time * 0.4) * 0.1})`
        }}
      ></div>
      <div 
        className="absolute top-3/4 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-red-300/20 to-transparent"
        style={{
          opacity: 0.5 + Math.sin(time * 0.9) * 0.3,
          transform: `scaleX(${0.7 + Math.sin(time * 0.2) * 0.3})`
        }}
      ></div>
      
      {/* Floating truck icon with smoother movement */}
      <div 
        className="absolute transition-transform duration-[2000ms] ease-out will-change-transform"
        style={{
          left: `${20 + Math.sin(time * 0.2) * 15}%`,
          top: `${30 + Math.cos(time * 0.15) * 10}%`,
          transform: `translate3d(${mousePosition.x * 30}px, ${mousePosition.y * 20}px, 0) rotate(${Math.sin(time * 0.1) * 5}deg)`,
        }}
      >
        <Truck 
          className="w-16 h-16 text-red-500/40 drop-shadow-lg" 
          style={{ 
            filter: `drop-shadow(0 0 20px rgba(239, 68, 68, ${0.3 + Math.sin(time * 0.5) * 0.2}))`,
            transform: `scale(${1 + Math.sin(time * 0.3) * 0.1})`
          }} 
        />
      </div>
      
      {/* Floating packages with improved physics */}
      <div 
        className="absolute transition-transform duration-[1500ms] ease-out will-change-transform"
        style={{
          right: `${15 + Math.cos(time * 0.25) * 12}%`,
          top: `${60 + Math.sin(time * 0.18) * 8}%`,
          transform: `translate3d(${mousePosition.x * -20}px, ${mousePosition.y * -15}px, 0) rotate(${Math.cos(time * 0.12) * 3}deg)`
        }}
      >
        <Package 
          className="w-12 h-12 text-red-400/30" 
          style={{ 
            opacity: 0.6 + Math.sin(time * 0.4) * 0.3,
            transform: `scale(${0.9 + Math.sin(time * 0.6) * 0.1})`
          }} 
        />
      </div>
      
      <div 
        className="absolute transition-transform duration-[1800ms] ease-out will-change-transform"
        style={{
          left: `${60 + Math.sin(time * 0.12) * 18}%`,
          bottom: `${20 + Math.cos(time * 0.22) * 12}%`,
          transform: `translate3d(${mousePosition.x * 15}px, ${mousePosition.y * 10}px, 0) rotate(${Math.sin(time * 0.08) * 4}deg)`
        }}
      >
        <Package 
          className="w-8 h-8 text-red-300/35" 
          style={{ 
            opacity: 0.5 + Math.cos(time * 0.7) * 0.3,
            transform: `scale(${0.8 + Math.cos(time * 0.5) * 0.2})`
          }} 
        />
      </div>
    </div>
  );

  const FeatureCard = ({ icon: Icon, title, delay }: { icon: any, title: string, delay: number }) => (
    <div 
      className={`backdrop-blur-sm bg-white/10 rounded-2xl p-4 border border-white/20 hover:border-red-400/50 transition-all duration-700 ease-out hover:scale-105 hover:shadow-xl hover:shadow-red-500/20 will-change-transform ${isLoaded ? 'animate-fade-in-up' : 'opacity-0'}`}
      style={{ 
        animationDelay: `${delay}ms`,
        transform: `translateY(${Math.sin(time * 0.3 + delay * 0.001) * 2}px)`,
        transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.3s ease, box-shadow 0.3s ease, scale 0.3s ease'
      }}
    >
      <Icon className="w-6 h-6 text-red-400 mb-2 transition-all duration-500 ease-out" 
        style={{ 
          transform: `rotate(${Math.sin(time * 0.2 + delay * 0.002) * 3}deg)`,
          filter: `drop-shadow(0 0 8px rgba(239, 68, 68, ${0.3 + Math.sin(time * 0.4) * 0.2}))`
        }} 
      />
      <p className="text-sm text-slate-300 font-medium">{title}</p>
    </div>
  );

  return (
    <div className="h-screen flex flex-col lg:flex-row relative overflow-hidden">
      {/* Background gradient overlay */}
      <div className="fixed inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 -z-10"></div>

      <div className="flex-1 flex flex-col lg:flex-row w-full relative h-full">
        {/* Left Side: Branding & Welcome - Fixed */}
        <div className="w-full lg:w-1/2 lg:fixed lg:left-0 lg:top-0 lg:h-full p-8 sm:p-12 flex flex-col items-center justify-center relative overflow-hidden">
          {/* Animated background elements */}
          <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-red-950"></div>
          
          {/* Animated mesh gradient */}
          <div 
            className="absolute inset-0 opacity-40 transition-all duration-1000 ease-out"
            style={{
              background: `radial-gradient(circle at ${50 + mousePosition.x * 30}% ${50 + mousePosition.y * 30}%, rgba(239, 68, 68, 0.4) 0%, rgba(239, 68, 68, 0.1) 30%, transparent 60%)`
            }}
          ></div>
          
          {/* Floating elements */}
          <FloatingTruck />
          
          {/* Content */}
          <div className={`text-center relative z-10 ${isLoaded ? 'animate-fade-in-up' : 'opacity-0'}`}>
            {/* Logo area with glow effect */}
            <div className="relative mb-8">
              <div 
                className="absolute inset-0 bg-gradient-to-r from-red-500 to-red-600 rounded-full blur-xl opacity-30 scale-150 transition-all duration-1000 ease-out"
                style={{
                  opacity: 0.2 + Math.sin(time * 0.5) * 0.1,
                  transform: `scale(${1.5 + Math.sin(time * 0.3) * 0.1})`
                }}
              ></div>
              <h1 className="text-5xl lg:text-7xl font-black mb-4 relative">
                <span 
                  className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent transition-all duration-1000 ease-out"
                  style={{
                    filter: `drop-shadow(0 0 20px rgba(255, 255, 255, ${0.1 + Math.sin(time * 0.4) * 0.1}))`
                  }}
                >
                  Mahindra
                </span>
                <br />
                <span 
                  className="bg-gradient-to-r from-red-400 via-red-500 to-red-600 bg-clip-text text-transparent transition-all duration-1000 ease-out"
                  style={{
                    filter: `drop-shadow(0 0 30px rgba(239, 68, 68, ${0.3 + Math.sin(time * 0.6) * 0.2}))`
                  }}
                >
                  Logistics
                </span>
              </h1>
            </div>
            
            <div className={`${isLoaded ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '200ms' }}>
              <p className="text-xl lg:text-2xl mb-8 text-slate-300 font-light leading-relaxed">
                Optimizing Your Cargo,<br />
                <span className="text-red-400 font-semibold">Driving Your Success.</span>
              </p>
            </div>
            
            {/* Feature cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 max-w-md mx-auto">
              <FeatureCard icon={Shield} title="Secure Transport" delay={400} />
              <FeatureCard icon={Zap} title="Lightning Fast" delay={600} />
              <FeatureCard icon={Globe} title="Global Network" delay={800} />
            </div>
            
            {/* Call to action */}
            <div className={`flex items-center justify-center gap-2 text-slate-400 text-sm font-medium transition-all duration-1000 ease-out ${isLoaded ? 'animate-fade-in-up' : 'opacity-0'}`} 
              style={{ 
                animationDelay: '1000ms',
                transform: `translateX(${Math.sin(time * 0.2) * 2}px)`
              }}
            >
              <span>Your Journey Starts Here</span>
              <ArrowRight 
                className="w-4 h-4 transition-transform duration-500 ease-out" 
                style={{ 
                  transform: `translateX(${Math.sin(time * 0.8) * 2}px) rotate(${Math.sin(time * 1.2) * 5}deg)`,
                  opacity: 0.7 + Math.sin(time * 0.5) * 0.3
                }} 
              />
            </div>
          </div>
          
          {/* Decorative elements */}
          <div 
            className="absolute bottom-8 left-8 w-32 h-32 border border-red-500/20 rounded-full transition-transform duration-1000 ease-linear will-change-transform"
            style={{ 
              transform: `rotate(${time * 20}deg) scale(${1 + Math.sin(time * 0.5) * 0.1})`,
              opacity: 0.6 + Math.sin(time * 0.3) * 0.2
            }}
          ></div>
          <div 
            className="absolute top-8 right-8 w-24 h-24 border border-red-400/10 rounded-full transition-transform duration-1000 ease-linear will-change-transform"
            style={{ 
              transform: `rotate(${-time * 15}deg) scale(${0.9 + Math.cos(time * 0.4) * 0.1})`,
              opacity: 0.4 + Math.cos(time * 0.6) * 0.2
            }}
          ></div>
        </div>

        {/* Right Side: Form Content - Scrollable */}
        <div className="w-full lg:w-1/2 lg:ml-auto lg:h-full flex flex-col items-center justify-center relative min-h-screen lg:min-h-0 lg:overflow-y-auto">
          {/* Glass morphism background */}
          <div className="absolute inset-0 bg-gradient-to-bl from-white via-slate-50 to-slate-100"></div>
          <div className="absolute inset-0 backdrop-blur-sm bg-white/80"></div>
          
          {/* Subtle pattern overlay */}
          <div 
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: `radial-gradient(circle at 25% 25%, rgba(239, 68, 68, 0.1) 0%, transparent 50%), radial-gradient(circle at 75% 75%, rgba(239, 68, 68, 0.1) 0%, transparent 50%)`
            }}
          ></div>
          
          {/* Content container */}
          <div className={`w-full max-w-md p-8 sm:p-12 relative z-10 my-auto ${isLoaded ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '300ms' }}>
            {/* Decorative top border */}
            <div 
              className="w-20 h-1 bg-gradient-to-r from-red-500 to-red-600 rounded-full mx-auto mb-8 transition-all duration-1000 ease-out"
              style={{
                opacity: 0.8 + Math.sin(time * 0.5) * 0.2,
                transform: `scaleX(${1 + Math.sin(time * 0.3) * 0.1})`
              }}
            ></div>
            
            {children}
            
            {/* Decorative bottom element */}
            <div className="mt-8 text-center">
              <div className="inline-flex items-center gap-2 text-slate-400 text-xs">
                <div className="w-8 h-px bg-gradient-to-r from-transparent to-slate-300"></div>
                <Shield className="w-3 h-3" />
                <span>Secured by Mahindra</span>
                <Shield className="w-3 h-3" />
                <div className="w-8 h-px bg-gradient-to-l from-transparent to-slate-300"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fade-in-up {
          animation: fade-in-up 1.2s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
        
        * {
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        
        .will-change-transform {
          will-change: transform;
        }
      `}</style>
    </div>
  );
};

export default AuthLayout;