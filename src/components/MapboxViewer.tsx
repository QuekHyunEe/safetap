'use client';

import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface MapDestination {
  id: string;
  name: string;
  type: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
}

interface ChildLocation {
  child_name: string;
  latitude: number;
  longitude: number;
  timestamp: string;
  status: string;
}

interface MapboxViewerProps {
  destinations: MapDestination[];
  childLocations: ChildLocation[];
}

export default function MapboxViewer({ destinations, childLocations }: MapboxViewerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [mapboxError, setMapboxError] = useState<string | null>(null);

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!token || token.startsWith('your-mapbox')) {
      setMapboxError('Mapbox Token is missing or invalid. Please configure NEXT_PUBLIC_MAPBOX_TOKEN.');
      return;
    }

    mapboxgl.accessToken = token;

    if (!mapContainerRef.current) return;

    // Center of Singapore
    const SINGAPORE_LAT = 1.352083;
    const SINGAPORE_LNG = 103.819836;

    try {
      // 1. Initialize Map
      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: 'mapbox://styles/mapbox/dark-v11', // modern premium dark style
        center: [SINGAPORE_LNG, SINGAPORE_LAT],
        zoom: 11,
      });

      mapRef.current = map;

      map.on('load', () => {
        // Add geofence circle layers
        destinations.forEach((dest) => {
          const sourceId = `source-circle-${dest.id}`;
          const layerId = `layer-circle-${dest.id}`;

          // Create circle polygon geojson data
          const circleGeoJson = createGeoJsonCircle([dest.longitude, dest.latitude], dest.radius_meters);

          map.addSource(sourceId, {
            type: 'geojson',
            data: circleGeoJson as any,
          });

          map.addLayer({
            id: layerId,
            type: 'fill',
            source: sourceId,
            layout: {},
            paint: {
              'fill-color': dest.type === 'home' ? '#10b981' : '#6366f1',
              'fill-opacity': 0.15,
              'fill-outline-color': dest.type === 'home' ? '#10b981' : '#6366f1',
            },
          });
        });
      });

      return () => {
        map.remove();
        mapRef.current = null;
      };

    } catch (err: any) {
      setMapboxError(err.message || 'Mapbox GL failed to initialize.');
    }
  }, [destinations]);

  // Update Markers when coordinates load
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear old markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    // 1. Plot destinations pins
    destinations.forEach((dest) => {
      const el = document.createElement('div');
      el.className = 'w-6 h-6 rounded-full bg-slate-900 border-2 border-indigo-400 flex items-center justify-center text-xs shadow-md cursor-pointer';
      el.innerHTML = dest.type === 'home' ? '🏡' : dest.type === 'school' ? '🏫' : '📍';

      // Create popup
      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div style="color: #0f172a; font-family: sans-serif; text-align: left; padding: 2px;">
          <h4 style="margin: 0; font-size: 11px; font-weight: 800;">${dest.name}</h4>
          <span style="font-size: 9px; color: #64748b; text-transform: uppercase;">${dest.type} • Geofence: ${dest.radius_meters}m</span>
        </div>
      `);

      const marker = new mapboxgl.Marker(el)
        .setLngLat([dest.longitude, dest.latitude])
        .setPopup(popup)
        .addTo(map);

      markersRef.current.push(marker);
    });

    // 2. Plot latest child coordinates
    childLocations.forEach((child) => {
      if (child.latitude === 0 || child.longitude === 0) return; // ignore blocked coords

      const el = document.createElement('div');
      el.className = 'w-8 h-8 rounded-full bg-indigo-500 border-2 border-white flex items-center justify-center text-lg shadow-lg animate-pulse';
      el.innerHTML = '👦';

      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div style="color: #0f172a; font-family: sans-serif; text-align: left; padding: 2px;">
          <h4 style="margin: 0; font-size: 11px; font-weight: 800;">${child.child_name} is here</h4>
          <p style="margin: 3px 0 0 0; font-size: 9px; color: #475569;">"${child.status}"</p>
          <span style="font-size: 8px; color: #94a3b8; display: block; margin-top: 2px;">Reported: ${child.timestamp}</span>
        </div>
      `);

      const marker = new mapboxgl.Marker(el)
        .setLngLat([child.longitude, child.latitude])
        .setPopup(popup)
        .addTo(map);

      markersRef.current.push(marker);

      // Centering map to child location
      map.flyTo({
        center: [child.longitude, child.latitude],
        zoom: 13,
      });
    });

  }, [destinations, childLocations]);

  // Math helper drawing Mapbox circle polygons from geofence center
  const createGeoJsonCircle = (center: [number, number], radiusInMeters: number, points = 64) => {
    const coords = {
      latitude: center[1],
      longitude: center[0],
    };

    const km = radiusInMeters / 1000;
    const ret = [];
    const distanceX = km / (111.32 * Math.cos((coords.latitude * Math.PI) / 180));
    const distanceY = km / 110.574;

    for (let i = 0; i < points; i++) {
      const theta = (i / points) * (2 * Math.PI);
      const x = distanceX * Math.cos(theta);
      const y = distanceY * Math.sin(theta);
      ret.push([coords.longitude + x, coords.latitude + y]);
    }
    ret.push(ret[0]); // Complete polygon loop

    return {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [ret],
      },
    };
  };

  return (
    <div className="relative w-full h-[500px] bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow">
      {mapboxError ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950/90 z-20">
          <span className="text-3xl mb-2">🗺️</span>
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Live Singapore Map View</h4>
          <p className="text-[10px] text-slate-500 mt-2 max-w-[280px] leading-relaxed">
            {mapboxError}
          </p>
          <div className="mt-4 bg-slate-900 p-3 rounded-xl border border-slate-850 text-left w-full max-w-xs font-mono text-[9px] text-slate-400 leading-normal">
            <div>🛰️ Simulated Maps Loaded:</div>
            <div className="text-indigo-400 font-bold mt-1">✓ Geofence polygons ready</div>
            <div className="text-emerald-400 font-bold">✓ Child coordinate tracker active</div>
          </div>
        </div>
      ) : (
        <div ref={mapContainerRef} className="w-full h-full" />
      )}
    </div>
  );
}
