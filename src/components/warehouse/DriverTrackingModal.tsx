import React, { useEffect, useState, useRef, createElement } from 'react';
import { motion } from 'framer-motion';
import L from 'leaflet';
import { XIcon, MapPinIcon, PhoneIcon, TruckIcon, ClockIcon, AlertTriangleIcon, NavigationIcon, PackageIcon } from 'lucide-react';
import { type Order, type Driver } from '../../types/domain';
import { StatusBadge } from '../shared/StatusBadge';
interface DriverTrackingModalProps {
  order: Order;
  driver: Driver;
  onClose: () => void;
}
// Simulated route points
const WAREHOUSE_POS: [number, number] = [14.5547, 121.0244];
const DESTINATION_POS: [number, number] = [14.5995, 120.9842];
const ROUTE_POINTS: [number, number][] = [[14.5547, 121.0244], [14.558, 121.018], [14.562, 121.012], [14.567, 121.006], [14.572, 121.001], [14.576, 120.997], [14.581, 120.993], [14.586, 120.989], [14.591, 120.987], [14.595, 120.985], [14.5995, 120.9842]];
export function DriverTrackingModal({
  order,
  driver,
  onClose
}: DriverTrackingModalProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);
  const [driverIndex, setDriverIndex] = useState(4); // Start partway
  const [isDelayed, setIsDelayed] = useState(false);
  useEffect(() => {
    // Inject Leaflet CSS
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
    // Warehouse marker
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
    }).addTo(map).bindPopup(`<strong>${order.rdcSource}</strong><br/>Origin`);
    // Destination marker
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
    }).addTo(map).bindPopup(`<strong>${order.customerName}</strong><br/>Destination`);
    // Route line (completed)
    const completedRoute = ROUTE_POINTS.slice(0, driverIndex + 1);
    L.polyline(completedRoute, {
      color: '#8b5cf6',
      weight: 5,
      opacity: 1
    }).addTo(map);
    // Route line (remaining)
    const remainingRoute = ROUTE_POINTS.slice(driverIndex);
    L.polyline(remainingRoute, {
      color: '#cbd5e1',
      weight: 5,
      opacity: 0.8,
      dashArray: '10, 10'
    }).addTo(map);
    // Driver marker
    const driverIcon = L.divIcon({
      html: `<div style="background: #10b981; width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 4px 16px rgba(16,185,129,0.5); transition: all 0.3s ease;">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="2" ry="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
      </div>`,
      className: '',
      iconSize: [44, 44],
      iconAnchor: [22, 22]
    });
    const driverMarker = L.marker(ROUTE_POINTS[driverIndex], {
      icon: driverIcon,
      zIndexOffset: 1000
    }).addTo(map).bindPopup(`<strong>${driver.name}</strong><br/>En route`);
    driverMarkerRef.current = driverMarker;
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
  }, []);
  // Simulate movement
  useEffect(() => {
    let tick = 0;
    const interval = setInterval(() => {
      tick++;
      // Simulate a delay at tick 3
      if (tick === 3) {
        setIsDelayed(true);
        if (driverMarkerRef.current) {
          const icon = driverMarkerRef.current.getIcon() as L.DivIcon;
          const newHtml = icon.options.html?.toString().replace('#10b981', '#f59e0b').replace('rgba(16,185,129,0.5)', 'rgba(245,158,11,0.5)');
          if (newHtml) {
            driverMarkerRef.current.setIcon(L.divIcon({
              ...icon.options,
              html: newHtml
            }));
          }
        }
        return;
      }
      if (tick === 5) {
        setIsDelayed(false);
        if (driverMarkerRef.current) {
          const icon = driverMarkerRef.current.getIcon() as L.DivIcon;
          const newHtml = icon.options.html?.toString().replace('#f59e0b', '#10b981').replace('rgba(245,158,11,0.5)', 'rgba(16,185,129,0.5)');
          if (newHtml) {
            driverMarkerRef.current.setIcon(L.divIcon({
              ...icon.options,
              html: newHtml
            }));
          }
        }
      }
      if (!isDelayed) {
        setDriverIndex((prev) => {
          const next = prev < ROUTE_POINTS.length - 1 ? prev + 1 : prev;
          if (driverMarkerRef.current && next !== prev) {
            // Smoothly animate marker
            const startPos = ROUTE_POINTS[prev];
            const endPos = ROUTE_POINTS[next];
            let startTime: number | null = null;
            const duration = 1000;
            const animateMarker = (timestamp: number) => {
              if (!startTime) startTime = timestamp;
              const progress = Math.min((timestamp - startTime) / duration, 1);
              const currentLat = startPos[0] + (endPos[0] - startPos[0]) * progress;
              const currentLng = startPos[1] + (endPos[1] - startPos[1]) * progress;
              driverMarkerRef.current?.setLatLng([currentLat, currentLng]);
              if (progress < 1) {
                requestAnimationFrame(animateMarker);
              }
            };
            requestAnimationFrame(animateMarker);
          }
          return next;
        });
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [isDelayed]);
  const distanceRemaining = (10 - driverIndex) * 1.2; // Mock distance
  const etaMins = Math.round(distanceRemaining * 3.5);
  return <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm">
      <motion.div initial={{
      opacity: 0,
      y: 20,
      scale: 0.95
    }} animate={{
      opacity: 1,
      y: 0,
      scale: 1
    }} exit={{
      opacity: 0,
      y: 20,
      scale: 0.95
    }} transition={{
      duration: 0.4,
      ease: [0.23, 1, 0.32, 1]
    }} className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white z-10">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-xl bg-violet-50 flex items-center justify-center">
              <NavigationIcon className="h-5 w-5 text-violet-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                Live Tracking
                {isDelayed && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 text-xs font-bold animate-pulse">
                    <AlertTriangleIcon className="h-3 w-3" /> Delayed
                  </span>}
              </h2>
              <p className="text-sm text-slate-500 font-medium">
                Order {order.id}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={order.status} size="md" />
            <button onClick={onClose} className="p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
              <XIcon className="h-6 w-6" />
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row flex-1 min-h-0">
          {/* Sidebar Info */}
          <div className="w-full lg:w-80 bg-slate-50 border-r border-slate-100 flex flex-col overflow-y-auto">
            <div className="p-6 space-y-6">
              {/* ETA Card */}
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Estimated Arrival
                </p>
                <div className="flex items-end gap-2 mb-3">
                  <span className="text-3xl font-extrabold text-slate-900">
                    {etaMins > 0 ? `${etaMins} min` : 'Arrived'}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm font-medium text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <MapPinIcon className="h-4 w-4 text-slate-400" />
                    {distanceRemaining.toFixed(1)} km left
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ClockIcon className="h-4 w-4 text-slate-400" />
                    {new Date(Date.now() + etaMins * 60000).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                  </div>
                </div>
              </div>

              {/* Driver Info */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Assigned Driver
                </h3>
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex items-center gap-4">
                  <div className="relative">
                    <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-lg">
                      {driver.name.charAt(0)}
                    </div>
                    <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-emerald-500 border-2 border-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {driver.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate mb-1">
                      {driver.vehicleId} â€¢ {driver.licenseNo}
                    </p>
                    <div className="flex items-center gap-1 text-xs font-medium text-slate-600">
                      <PhoneIcon className="h-3 w-3" />
                      {driver.phone}
                    </div>
                  </div>
                </div>
                {isDelayed && <button className="w-full mt-3 py-2.5 bg-amber-50 text-amber-700 text-sm font-bold rounded-xl border border-amber-200 hover:bg-amber-100 transition-colors flex items-center justify-center gap-2">
                    <PhoneIcon className="h-4 w-4" /> Contact Driver
                  </button>}
              </div>

              {/* Delivery Details */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Delivery Details
                </h3>
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      <div className="h-2 w-2 rounded-full bg-violet-500 ring-4 ring-violet-50" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        Pickup
                      </p>
                      <p className="text-sm font-medium text-slate-900 mt-0.5">
                        {order.rdcSource}
                      </p>
                    </div>
                  </div>
                  <div className="ml-1 w-0.5 h-6 bg-slate-100" />
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      <div className="h-2 w-2 rounded-full bg-rose-500 ring-4 ring-rose-50" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        Dropoff
                      </p>
                      <p className="text-sm font-medium text-slate-900 mt-0.5">
                        {order.customerName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Metro Manila
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Summary */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Order Summary
                </h3>
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                  <div className="space-y-3">
                    {order.items.map((item, idx) => <div key={idx} className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <PackageIcon className="h-4 w-4 text-slate-400 flex-shrink-0 mt-0.5" />
                          <p className="text-sm text-slate-600 truncate">
                            {item.productName}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-slate-900 flex-shrink-0">
                          x{item.quantity}
                        </span>
                      </div>)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Map Area */}
          <div className="flex-1 relative bg-slate-100 min-h-[400px]">
            <div ref={mapRef} className="absolute inset-0 z-0" />

            {/* Map Overlay Legend */}
            <div className="absolute bottom-6 left-6 z-10 bg-white/90 backdrop-blur-md p-3 rounded-xl shadow-lg border border-slate-200/50 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-sm bg-violet-500" />
                <span className="text-xs font-medium text-slate-700">RDC</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-emerald-500" />
                <span className="text-xs font-medium text-slate-700">
                  Driver
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-rose-500" />
                <span className="text-xs font-medium text-slate-700">
                  Destination
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>;
}
