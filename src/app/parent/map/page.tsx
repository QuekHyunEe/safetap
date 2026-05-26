'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import MapboxViewer from '@/components/MapboxViewer';
import Link from 'next/link';
import ParentHeader from '@/components/ParentHeader';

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

export default function ParentMapPage() {
  const [destinations, setDestinations] = useState<MapDestination[]>([]);
  const [childLocations, setChildLocations] = useState<ChildLocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    fetchLocationsData();
  }, []);

  const fetchLocationsData = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Resolve Family
    const { data: membership } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', user.id)
      .single();

    if (!membership) {
      setErrorMsg('No family linked.');
      setIsLoading(false);
      return;
    }

    // Resolve Destinations in family
    const { data: dests } = await supabase
      .from('destinations')
      .select('id, name, type, latitude, longitude, radius_meters')
      .eq('family_id', membership.family_id);

    if (dests) {
      setDestinations(dests as MapDestination[]);
    }

    // Resolve Children locations in family
    const { data: childMembers } = await supabase
      .from('family_members')
      .select('user_id, profiles(full_name)')
      .eq('family_id', membership.family_id)
      .eq('role', 'child');

    if (childMembers && childMembers.length > 0) {
      const locationsList: ChildLocation[] = [];

      for (const member of childMembers) {
        // Query child's most recent valid GPS check-in (not 0s)
        const { data: checks } = await supabase
          .from('check_ins')
          .select('latitude, longitude, created_at, message')
          .eq('child_id', member.user_id)
          .neq('latitude', 0)
          .neq('longitude', 0)
          .order('created_at', { ascending: false })
          .limit(1);

        if (checks && checks.length > 0) {
          const profileData: any = member.profiles;
          locationsList.push({
            child_name: profileData?.full_name || 'Child',
            latitude: checks[0].latitude,
            longitude: checks[0].longitude,
            timestamp: new Date(checks[0].created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: checks[0].message || 'Checked In',
          });
        }
      }

      setChildLocations(locationsList);
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        
        {/* Navigation Header */}
        <ParentHeader activePage="map" />

        {errorMsg && (
          <div className="bg-rose-500/10 border border-rose-500/35 p-3 rounded-2xl text-xs text-rose-400 font-medium text-center">
            ⚠️ {errorMsg}
          </div>
        )}

        {isLoading ? (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl h-[500px] flex items-center justify-center shadow">
            <span className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Mapbox Canvas */}
            <MapboxViewer destinations={destinations} childLocations={childLocations} />

            {/* Helper Map legends */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-wrap gap-4 items-center justify-around text-xs text-slate-400 text-left">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-500/20 border border-emerald-500" />
                <span>🏡 Home Geofence Bounds</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-indigo-500/20 border border-indigo-500" />
                <span>🏫 School/Tuition Geofences</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-indigo-500 border border-white flex items-center justify-center text-xs">👦</span>
                <span>Child reported GPS location</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
