import { useState } from 'react';

export function useGeolocation() {
  const [location, setLocation] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [simulatedZone, setSimulatedZone] = useState<'inside' | 'outside'>('inside');

  const getLocation = async (forceReal = false): Promise<{ latitude: number; longitude: number; accuracy: number } | null> => {
    setIsLoading(true);
    setError(null);

    // Sandbox emulation logic:
    // If not forced to fetch real device GPS, return mock locations based on simulatedZone toggle.
    // This allows developers to test radius check-ins easily without physically moving.
    if (!forceReal) {
      setIsLoading(false);
      
      let lat = 1.380068; // Nanyang Polytechnic (Default Inside)
      let lng = 103.848937;
      let acc = 5; // highly accurate (5 meters)

      if (simulatedZone === 'outside') {
        lat = 1.352083; // Changi Airport (Definitely outside any NYP or AMK geofence)
        lng = 103.944722;
        acc = 15;
      }

      const mockLoc = { latitude: lat, longitude: lng, accuracy: acc };
      setLocation(mockLoc);
      return mockLoc;
    }

    // Real browser GPS lookup:
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      setIsLoading(false);
      return null;
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };
          setLocation(coords);
          setError(null);
          setIsLoading(false);
          resolve(coords);
        },
        (err) => {
          let msg = 'Failed to retrieve GPS location.';
          if (err.code === err.PERMISSION_DENIED) {
            msg = 'GPS location permission denied. Check your browser settings.';
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            msg = 'GPS signal unavailable.';
          } else if (err.code === err.TIMEOUT) {
            msg = 'GPS request timed out.';
          }
          setError(msg);
          setIsLoading(false);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    });
  };

  return {
    location,
    error,
    isLoading,
    getLocation,
    simulatedZone,
    setSimulatedZone,
  };
}
