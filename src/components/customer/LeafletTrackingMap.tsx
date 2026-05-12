import { useEffect, useRef } from 'react';
import L from 'leaflet';

interface LeafletTrackingMapProps {
  warehouseName?: string;
  warehousePos?: [number, number] | null;
  destinationLabel?: string;
  destinationPos?: [number, number] | null;
  driverName?: string;
  driverPos?: [number, number] | null;
  driverEta?: string;
}

export function LeafletTrackingMap({
  warehouseName = 'Warehouse',
  warehousePos,
  destinationLabel = 'Delivery destination',
  destinationPos,
  driverName = 'Driver',
  driverPos,
  driverEta
}: LeafletTrackingMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);

  useEffect(() => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    if (!mapRef.current || mapInstanceRef.current) {
      return;
    }

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: false
    }).setView([14.577, 121.004], 12);
    L.control.zoom({
      position: 'bottomright'
    }).addTo(map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19
    }).addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    if (!document.getElementById('driver-pulse-css')) {
      const style = document.createElement('style');
      style.id = 'driver-pulse-css';
      style.textContent = `
        @keyframes pulse-driver {
          0%, 100% { box-shadow: 0 2px 12px rgba(5,150,105,0.4); }
          50% { box-shadow: 0 2px 20px rgba(5,150,105,0.7); }
        }
      `;
      document.head.appendChild(style);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) {
      return;
    }

    markersLayer.clearLayers();
    if (routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }

    const points: [number, number][] = [];
    const warehouseIcon = L.divIcon({
      html: `<div style="background: #7c3aed; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg></div>`,
      className: '',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });
    const destinationIcon = L.divIcon({
      html: `<div style="background: #dc2626; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
      className: '',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });
    const driverIcon = L.divIcon({
      html: `<div style="background: #059669; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 2px 12px rgba(5,150,105,0.4); animation: pulse-driver 2s ease-in-out infinite;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="2" ry="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg></div>`,
      className: '',
      iconSize: [40, 40],
      iconAnchor: [20, 20]
    });

    if (warehousePos) {
      points.push(warehousePos);
      L.marker(warehousePos, { icon: warehouseIcon })
        .addTo(markersLayer)
        .bindPopup(`<strong>${warehouseName}</strong><br/>Warehouse pickup point`);
    }
    if (driverPos) {
      points.push(driverPos);
      L.marker(driverPos, { icon: driverIcon })
        .addTo(markersLayer)
        .bindPopup(`<strong>${driverName}</strong><br/>Driver en route${driverEta ? `<br/><em>${driverEta}</em>` : ''}`);
    }
    if (destinationPos) {
      points.push(destinationPos);
      L.marker(destinationPos, { icon: destinationIcon })
        .addTo(markersLayer)
        .bindPopup(`<strong>${destinationLabel}</strong><br/>Delivery destination`);
    }

    const routePoints = [warehousePos, driverPos, destinationPos].filter(Boolean) as [number, number][];
    if (routePoints.length >= 2) {
      routeLayerRef.current = L.polyline(routePoints, {
        color: '#7c3aed',
        weight: 4,
        opacity: 0.85,
        dashArray: driverPos ? undefined : '8, 12'
      }).addTo(map);
    }

    if (points.length > 0) {
      map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });
    }
  }, [destinationLabel, destinationPos, driverEta, driverName, driverPos, warehouseName, warehousePos]);

  return <div className="rounded-xl border border-slate-200 overflow-hidden shadow-sm">
      <div className="bg-white px-3 sm:px-4 py-2 sm:py-2.5 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[11px] sm:text-xs font-semibold text-slate-700">
            Live GPS Tracking
          </span>
        </div>
        <span className="text-[9px] sm:text-[10px] text-slate-400">
          Backend location data
        </span>
      </div>
      <div ref={mapRef} className="w-full" style={{
      height: 'clamp(200px, 40vw, 320px)'
    }} />
      <div className="bg-white px-3 sm:px-4 py-1.5 sm:py-2 border-t border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <div className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-purple-500 border-2 border-white shadow-sm" />
            <span className="text-[9px] sm:text-[10px] text-slate-500">
              Warehouse
            </span>
          </div>
          <div className="flex items-center gap-1 sm:gap-1.5">
            <div className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-emerald-500 border-2 border-white shadow-sm" />
            <span className="text-[9px] sm:text-[10px] text-slate-500">
              Driver
            </span>
          </div>
          <div className="flex items-center gap-1 sm:gap-1.5">
            <div className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-red-500 border-2 border-white shadow-sm" />
            <span className="text-[9px] sm:text-[10px] text-slate-500">
              Destination
            </span>
          </div>
        </div>
      </div>
    </div>;
}