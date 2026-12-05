import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { NavigationArrow } from '@phosphor-icons/react';

export interface LiveRiderPosition {
  lat: number;
  lng: number;
  heading: number;
  vehicleType?: string;
}

function getVehicleSvg(vehicleType = 'BIKE', heading = 0): string {
  const vt = vehicleType.toUpperCase();
  let inner = '';

  if (vt.includes('AUTO')) {
    inner = `
      <svg width="32" height="32" viewBox="0 0 36 36" style="transform: rotate(${heading}deg);">
        <rect x="4" y="8" width="28" height="20" rx="7" fill="#111318" stroke="#ffae2e" stroke-width="2.5"/>
        <rect x="10" y="11" width="15" height="14" rx="3" fill="#ffae2e"/>
        <path d="M27 14 L32 18 L27 22 Z" fill="#FFFFFF"/>
      </svg>`;
  } else if (vt.includes('CAB') || vt.includes('CAR') || vt.includes('SEDAN')) {
    inner = `
      <svg width="34" height="34" viewBox="0 0 38 38" style="transform: rotate(${heading}deg);">
        <rect x="3" y="9" width="32" height="20" rx="7" fill="#111318" stroke="#FFFFFF" stroke-width="2.5"/>
        <rect x="10" y="12" width="16" height="14" rx="3" fill="#ffae2e"/>
        <path d="M28 15 L34 19 L28 23 Z" fill="#10B981"/>
      </svg>`;
  } else if (vt.includes('PARCEL')) {
    inner = `
      <svg width="30" height="30" viewBox="0 0 32 32" style="transform: rotate(${heading}deg);">
        <circle cx="16" cy="16" r="13" fill="#111318" stroke="#ffae2e" stroke-width="2.5"/>
        <rect x="9" y="9" width="14" height="14" rx="2.5" fill="#ffae2e"/>
        <path d="M9 16 L23 16 M16 9 L16 23" stroke="#111318" stroke-width="1.8"/>
      </svg>`;
  } else if (vt.includes('SCOOTY')) {
    inner = `
      <svg width="32" height="32" viewBox="0 0 36 36" style="transform: rotate(${heading}deg);">
        <ellipse cx="18" cy="18" rx="14" ry="8.5" fill="#111318" stroke="#ffae2e" stroke-width="2.5"/>
        <circle cx="23" cy="18" r="3.8" fill="#ffae2e"/>
        <path d="M28 15 L33 18 L28 21 Z" fill="#FFFFFF"/>
      </svg>`;
  } else {
    inner = `
      <svg width="32" height="32" viewBox="0 0 36 36" style="transform: rotate(${heading}deg);">
        <ellipse cx="18" cy="18" rx="14" ry="8" fill="#111318" stroke="#ffae2e" stroke-width="2.5"/>
        <circle cx="11" cy="18" r="2.6" fill="#FFFFFF"/>
        <circle cx="24" cy="18" r="2.6" fill="#ffae2e"/>
        <path d="M28 15 L34 18 L28 21 Z" fill="#ffae2e"/>
      </svg>`;
  }

  return `<div class="bacride-vehicle-marker" style="display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.35));">${inner}</div>`;
}

export const MobileMap: React.FC<{
  variant: 'customer-home' | 'searching' | 'route-live';
  etaText?: string;
  distText?: string;
  pickupCoords?: { lat: number; lng: number };
  dropCoords?: { lat: number; lng: number };
  routePoints?: [number, number][];
  riderPosition?: LiveRiderPosition | null;
  nearbyDrivers?: LiveRiderPosition[];
  onRecenter?: () => void;
}> = ({
  variant,
  etaText = 'Arriving in 4 min',
  distText = '1.2 km away',
  pickupCoords = { lat: 17.4435, lng: 78.3772 },
  dropCoords = { lat: 17.4401, lng: 78.3489 },
  routePoints = [],
  riderPosition,
  nearbyDrivers = [],
  onRecenter,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [pickupCoords.lat, pickupCoords.lng],
      zoom: 15,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['0', '1', '2', '3'],
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      riderMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    riderMarkerRef.current = null;

    if (variant === 'customer-home') {
      map.setView([pickupCoords.lat, pickupCoords.lng], 15, { animate: true });

      const userIcon = L.divIcon({
        className: '',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        html: `<div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
          <span style="position:absolute;width:24px;height:24px;border-radius:9999px;background:rgba(37,99,235,0.22);"></span>
          <span style="width:13px;height:13px;border-radius:9999px;background:#2563EB;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></span>
        </div>`,
      });
      L.marker([pickupCoords.lat, pickupCoords.lng], { icon: userIcon }).addTo(group);

      nearbyDrivers.forEach((d) => {
        const icon = L.divIcon({
          className: '',
          iconSize: [34, 34],
          iconAnchor: [17, 17],
          html: getVehicleSvg(d.vehicleType, d.heading),
        });
        L.marker([d.lat, d.lng], { icon }).addTo(group);
      });
    } else if (variant === 'searching') {
      map.setView([pickupCoords.lat, pickupCoords.lng], 15, { animate: true });

      const radarIcon = L.divIcon({
        className: '',
        iconSize: [120, 120],
        iconAnchor: [60, 60],
        html: `<div style="position:relative;width:120px;height:120px;">
          <div class="bacride-radar-ring"></div>
          <div class="bacride-radar-ring" style="animation-delay:0.7s;"></div>
          <div class="bacride-radar-ring" style="animation-delay:1.4s;"></div>
          <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:14px;height:14px;border-radius:9999px;background:#111318;border:2.5px solid #fff;"></div>
        </div>`,
      });
      L.marker([pickupCoords.lat, pickupCoords.lng], { icon: radarIcon }).addTo(group);
    } else if (variant === 'route-live') {
      const pickupIcon = L.divIcon({
        className: '',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
        html: `<div style="width:16px;height:16px;border-radius:9999px;background:#10B981;border:2.5px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,0.3);"></div>`,
      });
      const dropIcon = L.divIcon({
        className: '',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#EF4444;border:2.5px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,0.3);"></div>`,
      });

      L.marker([pickupCoords.lat, pickupCoords.lng], { icon: pickupIcon }).addTo(group);
      L.marker([dropCoords.lat, dropCoords.lng], { icon: dropIcon }).addTo(group);

      const routePath: [number, number][] =
        routePoints.length > 1
          ? routePoints
          : [
              [pickupCoords.lat, pickupCoords.lng],
              [dropCoords.lat, dropCoords.lng],
            ];

      const routeLine = L.polyline(routePath, {
        color: '#2563EB',
        weight: 4.5,
        opacity: 0.85,
      }).addTo(group);

      map.fitBounds(routeLine.getBounds(), { padding: [36, 36] });
    }
  }, [variant, pickupCoords.lat, pickupCoords.lng, dropCoords.lat, dropCoords.lng, nearbyDrivers, routePoints]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (variant !== 'route-live' || !group || !riderPosition) return;

    const icon = L.divIcon({
      className: '',
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      html: getVehicleSvg(riderPosition.vehicleType, riderPosition.heading),
    });

    if (riderMarkerRef.current) {
      riderMarkerRef.current.setLatLng([riderPosition.lat, riderPosition.lng]);
      riderMarkerRef.current.setIcon(icon);
    } else {
      riderMarkerRef.current = L.marker([riderPosition.lat, riderPosition.lng], { icon }).addTo(group);
    }
  }, [variant, riderPosition?.lat, riderPosition?.lng, riderPosition?.heading, riderPosition?.vehicleType, routePoints]);

  const handleRecenter = () => {
    if (onRecenter) {
      onRecenter();
    } else if (mapRef.current) {
      mapRef.current.setView([pickupCoords.lat, pickupCoords.lng], 15, { animate: true });
    }
  };

  return (
    <div className="relative w-full h-full bg-[#EBF0F5] overflow-hidden select-none">
      <div ref={containerRef} className="w-full h-full z-0" />

      {variant === 'customer-home' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-md border border-gray-200/90 flex items-center gap-2 text-xs font-bold text-gray-800 whitespace-nowrap z-[400] pointer-events-none">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 ring-2 ring-blue-100" />
          <span>Live GPS Map</span>
        </div>
      )}

      {variant === 'searching' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-md border border-amber-200 flex items-center gap-2 text-xs font-extrabold text-gray-900 whitespace-nowrap z-[400] pointer-events-none">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ffae2e] animate-ping" />
          <span>Scanning nearby riders...</span>
        </div>
      )}

      {variant === 'route-live' && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md px-4 py-2 rounded-2xl shadow-lg border border-gray-100 flex items-center gap-2.5 whitespace-nowrap z-[400] pointer-events-none">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-100" />
          <div className="text-left">
            <div className="text-xs font-extrabold text-gray-900 leading-tight">{etaText}</div>
            <div className="text-[10px] text-gray-500 font-medium leading-tight">{distText}</div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleRecenter}
        className="absolute right-3 bottom-3 w-9 h-9 bg-white/95 backdrop-blur-md rounded-full shadow-md border border-gray-200 flex items-center justify-center text-gray-800 hover:bg-gray-50 active:scale-95 transition cursor-pointer z-[400]"
        aria-label="Recenter map"
      >
        <NavigationArrow size={17} weight="fill" className="text-gray-800" />
      </button>
    </div>
  );
};
