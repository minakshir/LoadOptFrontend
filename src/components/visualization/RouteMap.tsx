import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icons for different marker types
const createCustomIcon = (color: string, isOrigin: boolean = false) => {
  const iconHtml = isOrigin 
    ? `<div style="background-color: ${color}; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center;">
         <div style="background-color: white; width: 8px; height: 8px; border-radius: 50%;"></div>
       </div>`
    : `<div style="background-color: ${color}; width: 16px; height: 16px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`;
  
  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: isOrigin ? [20, 20] : [16, 16],
    iconAnchor: isOrigin ? [10, 10] : [8, 8],
  });
};

// Component to fit map bounds to show all markers
const FitBounds: React.FC<{ bounds: L.LatLngBounds | null }> = ({ bounds }) => {
  const map = useMap();
  
  useEffect(() => {
    if (bounds && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [20, 20] });
    }
  }, [bounds, map]);
  
  return null;
};

interface RouteMapProps {
  origin: {
    lat: number;
    lng: number;
    display_name: string;
  };
  destinations: Array<{
    lat: number;
    lng: number;
    display_name: string;
    priority: number;
    distance_km: number;
  }>;
  optimizedRoute?: Array<{
    lat: number;
    lng: number;
    display_name: string;
    priority: number;
  }>;
  routePath?: Array<[number, number]>;
  className?: string;
}

const RouteMap: React.FC<RouteMapProps> = ({
  origin,
  destinations,
  optimizedRoute,
  routePath,
  className = "h-96 w-full rounded-lg overflow-hidden border"
}) => {
  const mapRef = useRef<L.Map | null>(null);

  // Calculate bounds to include all points
  const bounds = React.useMemo(() => {
    const allPoints = [origin, ...destinations];
    if (allPoints.length === 0) return null;
    
    const latLngs = allPoints.map(point => [point.lat, point.lng] as [number, number]);
    return L.latLngBounds(latLngs);
  }, [origin, destinations]);

  // Generate colors for priority levels
  const getPriorityColor = (priority: number, maxPriority: number) => {
    const hue = ((maxPriority - priority) / maxPriority) * 120; // Red to Green
    return `hsl(${hue}, 70%, 50%)`;
  };

  const maxPriority = Math.max(...destinations.map(d => d.priority));

  // Create route path coordinates
  const routeCoordinates = React.useMemo(() => {
    if (routePath && routePath.length > 0) {
      return routePath;
    }
    
    // If no specific route path, create a simple path through optimized route
    if (optimizedRoute && optimizedRoute.length > 0) {
      return [
        [origin.lat, origin.lng] as [number, number],
        ...optimizedRoute.map(point => [point.lat, point.lng] as [number, number])
      ];
    }
    
    // Fallback: direct lines from origin to each destination
    return [];
  }, [origin, optimizedRoute, routePath]);

  return (
    <div className={className}>
      <MapContainer
        ref={mapRef}
        center={[origin.lat, origin.lng]}
        zoom={6}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Fit bounds to show all markers */}
        <FitBounds bounds={bounds} />
        
        {/* Origin marker */}
        <Marker
          position={[origin.lat, origin.lng]}
          icon={createCustomIcon('#e11d48', true)}
        >
          <Popup>
            <div className="text-sm">
              <strong>Origin</strong><br />
              {origin.display_name}
            </div>
          </Popup>
        </Marker>
        
        {/* Destination markers */}
        {destinations.map((destination, index) => (
          <Marker
            key={index}
            position={[destination.lat, destination.lng]}
            icon={createCustomIcon(getPriorityColor(destination.priority, maxPriority))}
          >
            <Popup>
              <div className="text-sm">
                <strong>Priority {destination.priority}</strong><br />
                {destination.display_name}<br />
                <span className="text-muted-foreground">
                  Distance: {destination.distance_km} km
                </span>
              </div>
            </Popup>
          </Marker>
        ))}
        
        {/* Route path */}
        {routeCoordinates.length > 1 && (
          <Polyline
            positions={routeCoordinates}
            color="#2563eb"
            weight={3}
            opacity={0.7}
            dashArray="5, 10"
          />
        )}
        
        {/* Individual route lines from origin to each destination if no optimized route */}
        {!optimizedRoute && destinations.map((destination, index) => (
          <Polyline
            key={`route-${index}`}
            positions={[
              [origin.lat, origin.lng],
              [destination.lat, destination.lng]
            ]}
            color={getPriorityColor(destination.priority, maxPriority)}
            weight={2}
            opacity={0.5}
            dashArray="3, 6"
          />
        ))}
      </MapContainer>
    </div>
  );
};

export default RouteMap;
