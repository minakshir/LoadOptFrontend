"use client"

import { useLocation } from "react-router-dom"
import { useEffect, useState } from "react"
import { Truck, Package, ArrowLeft, Home, MapPin } from "lucide-react"

const NotFound = () => {
  const location = useLocation()
  const [isAnimated, setIsAnimated] = useState(false)

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname)
    const timer = setTimeout(() => setIsAnimated(true), 100)
    return () => clearTimeout(timer)
  }, [location.pathname])

  return (
    <div className="h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 p-4">
      <div className="max-w-2xl w-full">
        <div className="bg-white shadow-2xl rounded-2xl overflow-hidden">
          {/* Compact header */}
          <div className="bg-gradient-to-r from-[#e4002b] to-red-600 p-4 text-white">
            <div className="flex items-center justify-center space-x-2">
              <Truck className="w-6 h-6" />
              <h2 className="text-lg font-bold">Mahindra Cargo Optimization</h2>
            </div>
          </div>

          <div className="p-8 text-center">
            {/* Compact animated 404 */}
            <div className="mb-6">
              <div
                className={`transition-all duration-1000 ${isAnimated ? "translate-x-0 opacity-100" : "-translate-x-full opacity-0"}`}
              >
                <div className="flex items-center justify-center space-x-3 mb-3">
                  <Truck className="w-12 h-12 text-[#e4002b]" />
                  <div className="text-6xl font-extrabold text-[#e4002b] leading-none">404</div>
                  <Package className="w-8 h-8 text-gray-400 animate-bounce" />
                </div>
              </div>

              {/* Compact road */}
              <div className="h-1 bg-gray-300 rounded-full mx-auto w-48 relative overflow-hidden mb-2">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-50 animate-pulse"></div>
              </div>
            </div>

            {/* Compact error message */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Cargo Route Not Found!</h1>
              <p className="text-gray-600 mb-3">This delivery route doesn't exist in our system.</p>
              <div className="bg-gray-50 rounded-lg p-3 mb-4 border-l-4 border-[#e4002b]">
                <div className="flex items-center justify-center space-x-2 text-sm text-gray-700">
                  <MapPin className="w-4 h-4 text-[#e4002b]" />
                  <span>Route:</span>
                  <code className="bg-white px-2 py-1 rounded font-mono text-[#e4002b] font-semibold">
                    {location.pathname}
                  </code>
                </div>
              </div>
            </div>

            {/* Compact action buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
              <a
                href="/"
                className="group flex items-center space-x-2 bg-[#e4002b] text-white px-6 py-2 rounded-full font-semibold shadow-lg hover:bg-red-700 hover:shadow-xl transform hover:-translate-y-1 transition-all duration-200"
              >
                <Home className="w-4 h-4" />
                <span>Return to Dashboard</span>
              </a>

              <button
                onClick={() => window.history.back()}
                className="flex items-center space-x-2 bg-gray-100 text-gray-700 px-6 py-2 rounded-full font-semibold hover:bg-gray-200 transition-colors duration-200"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Go Back</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NotFound
