import React, { useEffect, useRef, createElement } from 'react';
import L from 'leaflet';
interface MapViewProps {
  driverIndex: number;
  isDelivered: boolean;
  warehouseLabel: string;
  destinationLabel: string;
}
const WAREHOUSE_POS: [number, number] = [14.5547, 121.0244];
const DESTINATION_POS: [number, number] = [14.5995, 120.9842];
const ROUTE_POINTS: [number, number][] = [[14.5547, 121.0244], [14.558, 121.018], [14.562, 121.012], [14.567, 121.006], [14.572, 121.001], [14.576, 120.997], [14.581, 120.993], [14.586, 120.989], [14.591, 120.987], [14.595, 120.985], [14.5995, 120.9842]];
export function MapView({
  driverIndex,
  isDelivered,
  warehouseLabel,
  destinationLabel
}: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);
  const completedRouteRef = useRef<L.Polyline | null>(null);
  const remainingRouteRef = useRef<L.Polyline | null>(null);
  useEffect(() => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    if (!mapRef.current || mapInstanceRef.current) return;
    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: false
    }).setView([14.577, 121.004], 13);
    L.control.zoom({
      position: 'bottomright'
    }).addTo(map);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19
    }).addTo(map);
    // Warehouse Marker
    const warehouseIcon = L.divIcon({
      html: `<div style="background: #8b5cf6; width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 4px 12px rgba(139,92,246,0.4); transform: rotate(45deg);">
        <div style="transform: rotate(-45deg);">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        </div>
      </div>`,
      className: '',
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });
    L.marker(WAREHOUSE_POS, {
      icon: warehouseIcon
    }).addTo(map).bindPopup(`<strong>${warehouseLabel}</strong><br/>Origin`);
    // Destination Marker
    const destIcon = L.divIcon({
      html: `<div style="background: #f43f5e; width: 36px; height: 36px; border-radius: 50% 50% 50% 0; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 4px 12px rgba(244,63,94,0.4); transform: rotate(-45deg);">
        <div style="transform: rotate(45deg);">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/></svg>
        </div>
      </div>`,
      className: '',
      iconSize: [36, 36],
      iconAnchor: [18, 36]
    });
    L.marker(DESTINATION_POS, {
      icon: destIcon
    }).addTo(map).bindPopup(`<strong>${destinationLabel}</strong><br/>Destination`);
    // Driver Marker
    const driverIcon = L.divIcon({
      html: `<div style="background: #10b981; width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 4px 16px rgba(16,185,129,0.5); transition: all 0.3s ease;">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="2" ry="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
      </div>`,
      className: '',
      iconSize: [44, 44],
      iconAnchor: [22, 22]
    });
    const initialIndex = isDelivered ? ROUTE_POINTS.length - 1 : driverIndex;
    const driverMarker = L.marker(ROUTE_POINTS[initialIndex], {
      icon: driverIcon,
      zIndexOffset: 1000
    }).addTo(map);
    driverMarkerRef.current = driverMarker;
    // Polylines
    completedRouteRef.current = L.polyline(ROUTE_POINTS.slice(0, initialIndex + 1), {
      color: '#8b5cf6',
      weight: 5,
      opacity: 1
    }).addTo(map);
    remainingRouteRef.current = L.polyline(ROUTE_POINTS.slice(initialIndex), {
      color: '#cbd5e1',
      weight: 5,
      opacity: 0.8,
      dashArray: '10, 10'
    }).addTo(map);
    const bounds = L.latLngBounds(ROUTE_POINTS);
    map.fitBounds(bounds, {
      padding: [50, 50]
    });
    mapInstanceRef.current = map;
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [warehouseLabel, destinationLabel]); // Intentionally not including driverIndex/isDelivered to avoid full re-render
  // Handle driver movement
  useEffect(() => {
    if (!mapInstanceRef.current || !driverMarkerRef.current) return;
    const targetIndex = isDelivered ? ROUTE_POINTS.length - 1 : driverIndex;
    const currentPos = driverMarkerRef.current.getLatLng();
    const targetPos = L.latLng(ROUTE_POINTS[targetIndex]);
    // Smooth animation
    let startTime: number | null = null;
    const duration = 1000;
    const animateMarker = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const currentLat = currentPos.lat + (targetPos.lat - currentPos.lat) * progress;
      const currentLng = currentPos.lng + (targetPos.lng - currentPos.lng) * progress;
      driverMarkerRef.current?.setLatLng([currentLat, currentLng]);
      if (progress < 1) {
        requestAnimationFrame(animateMarker);
      } else {
        // Update polylines when animation completes
        if (completedRouteRef.current && remainingRouteRef.current) {
          completedRouteRef.current.setLatLngs(ROUTE_POINTS.slice(0, targetIndex + 1));
          remainingRouteRef.current.setLatLngs(ROUTE_POINTS.slice(targetIndex));
        }
      }
    };
    requestAnimationFrame(animateMarker);
  }, [driverIndex, isDelivered]);
  return <div className="absolute inset-0 w-full h-full">
      <div ref={mapRef} className="absolute inset-0 z-0" />

      {/* Map Overlay Legend */}
      <div className="absolute bottom-6 left-6 z-10 bg-white/90 backdrop-blur-md p-3 rounded-xl shadow-lg border border-slate-200/50 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm bg-violet-500" />
          <span className="text-xs font-medium text-slate-700">RDC Origin</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-emerald-500" />
          <span className="text-xs font-medium text-slate-700">Driver</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-rose-500" />
          <span className="text-xs font-medium text-slate-700">
            Destination
          </span>
        </div>
      </div>
    </div>;
}