import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Flame, NavigationArrow } from '@phosphor-icons/react';

export interface Coordinates {
  lat: number;
  lng: number;
}

const DEFAULT_CENTER: Coordinates = { lat: 17.4435, lng: 78.3772 };

function buildVehicleSvg(vehicleType?: string, heading = 0): string {
  const vt = (vehicleType || 'BIKE').toUpperCase();
  let shape = '';
  if (vt.includes('AUTO')) {
    shape = `
      <rect x="-11" y="-14" width="22" height="28" rx="7" fill="#16A34A" stroke="#111318" stroke-width="2"/>
      <rect x="-8" y="-10" width="16" height="10" rx="3" fill="#FEF08A"/>
      <circle cx="0" cy="-14" r="3" fill="#111318"/>
    `;
  } else if (vt.includes('CAB') || vt.includes('CAR')) {
    shape = `
      <rect x="-11" y="-16" width="22" height="32" rx="6" fill="#2563EB" stroke="#FFFFFF" stroke-width="2"/>
      <rect x="-8" y="-10" width="16" height="9" rx="2" fill="#BFDBFE"/>
      <rect x="-8" y="3" width="16" height="7" rx="2" fill="#BFDBFE"/>
    `;
  } else if (vt.includes('PARCEL')) {
    shape = `
      <rect x="-11" y="-11" width="22" height="22" rx="5" fill="#F59E0B" stroke="#111318" stroke-width="2"/>
      <path d="M-11 0 H11 M0 -11 V11" stroke="#111318" stroke-width="1.8"/>
    `;
  } else {
    shape = `
      <ellipse cx="0" cy="0" rx="7" ry="15" fill="#111318" stroke="#FFAE2E" stroke-width="2.2"/>
      <rect x="-3" y="-11" width="6" height="9" rx="3" fill="#FFAE2E"/>
      <line x1="-8" y1="-6" x2="8" y2="-6" stroke="#111318" stroke-width="2.5" stroke-linecap="round"/>
    `;
  }

  return `
    <div style="transform: rotate(${heading}deg); width:36px; height:36px; display:flex; align-items:center; justify-content:center; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
      <svg width="36" height="36" viewBox="-18 -18 36 36" xmlns="http://www.w3.org/2000/svg">
        ${shape}
      </svg>
    </div>
  `;
}

function buildPinHtml(color: string): string {
  return `
    <div style="width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
      <svg width="24" height="24" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8" fill="${color}" stroke="#FFFFFF" stroke-width="3"/>
      </svg>
    </div>
  `;
}

export const RiderMobileMap: React.FC<{
  variant: 'route-live' | 'rider-heatmap';
  etaText?: string;
  distText?: string;
  riderCoords?: Coordinates;
  heading?: number;
  vehicleType?: string;
  pickupCoords?: Coordinates;
  dropCoords?: Coordinates;
  routePoints?: [number, number][];
  onRecenter?: () => void;
}> = ({
  variant,
  etaText = 'Live Route',
  distText = 'GPS Active',
  riderCoords,
  heading = 0,
  vehicleType = 'BIKE',
  pickupCoords,
  dropCoords,
  routePoints,
  onRecenter,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<L.LayerGroup | null>(null);

  const center = riderCoords || pickupCoords || DEFAULT_CENTER;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 14,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      subdomains: ['0', '1', '2', '3'],
      maxZoom: 20,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layersRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layersRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (routePoints && routePoints.length > 1) {
      L.polyline(routePoints, {
        color: '#2563EB',
        weight: 5,
        opacity: 0.9,
      }).addTo(group);
    } else if (pickupCoords && dropCoords) {
      L.polyline(
        [
          [pickupCoords.lat, pickupCoords.lng],
          [dropCoords.lat, dropCoords.lng],
        ],
        {
          color: '#2563EB',
          weight: 4,
          dashArray: '8 8',
          opacity: 0.85,
        }
      ).addTo(group);
    }

    if (pickupCoords) {
      L.marker([pickupCoords.lat, pickupCoords.lng], {
        icon: L.divIcon({
          className: '',
          html: buildPinHtml('#16A34A'),
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
      }).addTo(group);
    }

    if (dropCoords) {
      L.marker([dropCoords.lat, dropCoords.lng], {
        icon: L.divIcon({
          className: '',
          html: buildPinHtml('#DC2626'),
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
      }).addTo(group);
    }

    const rPos = riderCoords || pickupCoords || DEFAULT_CENTER;
    L.marker([rPos.lat, rPos.lng], {
      icon: L.divIcon({
        className: '',
        html: buildVehicleSvg(vehicleType, heading),
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      }),
    }).addTo(group);

    if (routePoints && routePoints.length > 1) {
      const bounds = L.latLngBounds(routePoints.map(([lat, lng]) => [lat, lng] as [number, number]));
      if (riderCoords) bounds.extend([riderCoords.lat, riderCoords.lng]);
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 16 });
    } else if (pickupCoords && dropCoords) {
      const bounds = L.latLngBounds([
        [pickupCoords.lat, pickupCoords.lng],
        [dropCoords.lat, dropCoords.lng],
      ]);
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
    } else {
      map.setView([rPos.lat, rPos.lng], 15, { animate: true });
    }
  }, [
    riderCoords?.lat,
    riderCoords?.lng,
    heading,
    vehicleType,
    pickupCoords?.lat,
    pickupCoords?.lng,
    dropCoords?.lat,
    dropCoords?.lng,
    routePoints,
  ]);

  const handleRecenterClick = () => {
    if (onRecenter) {
      onRecenter();
    } else if (mapRef.current) {
      const rPos = riderCoords || pickupCoords || DEFAULT_CENTER;
      mapRef.current.setView([rPos.lat, rPos.lng], 15, { animate: true });
    }
  };

  return (
    <div className="relative w-full h-full bg-[#EFF2F5] overflow-hidden select-none">
      <div ref={containerRef} className="w-full h-full z-0" />

      {variant === 'route-live' && (
        <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur-sm px-3.5 py-1.5 rounded-xl shadow-md border border-gray-100 flex items-center gap-2 whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <div className="text-left">
            <div className="text-[11px] font-bold text-gray-900 leading-tight">{etaText}</div>
            <div className="text-[10px] text-gray-500 leading-tight">{distText}</div>
          </div>
        </div>
      )}

      {variant === 'rider-heatmap' && (
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-[400] bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-xl shadow-md border border-orange-100 flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center">
            <Flame size={13} weight="fill" />
          </span>
          <div className="text-left">
            <div className="text-[10px] font-bold text-gray-900 leading-tight">Live Partner GPS</div>
            <div className="text-[9px] font-semibold text-emerald-600 leading-tight">OpenStreetMap</div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleRecenterClick}
        className="absolute bottom-3 right-3 z-[400] w-9 h-9 bg-white rounded-full shadow-md border border-gray-200 flex items-center justify-center text-gray-700 cursor-pointer hover:bg-gray-50"
        aria-label="Recenter map"
      >
        <NavigationArrow size={15} weight="fill" />
      </button>
    </div>
  );
};
