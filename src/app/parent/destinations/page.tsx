'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import Link from 'next/link';
import ParentHeader from '@/components/ParentHeader';

interface ChildProfile {
  id: string;
  full_name: string;
}

interface Destination {
  id: string;
  name: string;
  type: 'home' | 'school' | 'tuition' | 'other';
  postal_code: string;
  address: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  child_id: string;
}

export default function DestinationsPage() {
  const [childrenList, setChildrenList] = useState<ChildProfile[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [familyId, setFamilyId] = useState<string | null>(null);
  
  // Form fields
  const [name, setName] = useState('');
  const [type, setType] = useState<'home' | 'school' | 'tuition' | 'other'>('home');
  const [selectedChildId, setSelectedChildId] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [radiusMeters, setRadiusMeters] = useState(100);

  // Geocoding feedback states
  const [resolvedAddress, setResolvedAddress] = useState('');
  const [resolvedLat, setResolvedLat] = useState<number | null>(null);
  const [resolvedLng, setResolvedLng] = useState<number | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    fetchMetadata();
  }, []);

  const fetchMetadata = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Resolve Family ID
    const { data: membership } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', user.id)
      .single();

    if (!membership) {
      setErrorMsg('No linked family found.');
      setIsLoading(false);
      return;
    }
    setFamilyId(membership.family_id);

    // Resolve children profiles in this family
    const { data: members } = await supabase
      .from('family_members')
      .select('user_id')
      .eq('family_id', membership.family_id)
      .eq('role', 'child');

    if (members && members.length > 0) {
      const childIds = members.map((m) => m.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', childIds);

      if (profiles) {
        setChildrenList(profiles);
        setSelectedChildId(profiles[0]?.id || '');
      }
    }

    // Resolve current destinations
    const { data: dests } = await supabase
      .from('destinations')
      .select('*')
      .eq('family_id', membership.family_id);

    if (dests) {
      setDestinations(dests as Destination[]);
    }

    setIsLoading(false);
  };

  const handlePostalLookup = async () => {
    if (!/^\d{6}$/.test(postalCode.trim())) {
      setErrorMsg('Singapore postal codes must be exactly 6 digits.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setResolvedAddress('');
    setResolvedLat(null);
    setResolvedLng(null);

    try {
      const res = await fetch(`/api/geocode?postal=${postalCode.trim()}`);
      const data = await res.json();

      if (data.error) {
        throw new Error(data.error);
      }

      setResolvedAddress(data.address);
      setResolvedLat(data.latitude);
      setResolvedLng(data.longitude);
      setSuccessMsg('Singapore postal code successfully verified via OneMap!');
      setTimeout(() => setSuccessMsg(null), 3000);

    } catch (err: any) {
      setErrorMsg(err.message || 'Lookup failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedLat || !resolvedLng || !familyId) {
      setErrorMsg('Please perform postal code verification first.');
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);

    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('destinations')
      .insert({
        family_id: familyId,
        child_id: selectedChildId,
        created_by: user?.id,
        name: name.trim(),
        type,
        postal_code: postalCode.trim(),
        address: resolvedAddress,
        latitude: resolvedLat,
        longitude: resolvedLng,
        radius_meters: radiusMeters,
      })
      .select()
      .single();

    if (error) {
      setErrorMsg(error.message);
      setIsSaving(false);
      return;
    }

    setDestinations((prev) => [...prev, data as Destination]);
    
    // Clear form
    setName('');
    setPostalCode('');
    setResolvedAddress('');
    setResolvedLat(null);
    setResolvedLng(null);
    setIsSaving(false);

    setSuccessMsg('Geofence destination saved successfully!');
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleDeleteDestination = async (id: string) => {
    const { error } = await supabase.from('destinations').delete().eq('id', id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setDestinations((prev) => prev.filter((d) => d.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        
        {/* Navigation Header */}
        <ParentHeader activePage="destinations" />

        {errorMsg && (
          <div className="bg-rose-500/10 border border-rose-500/35 p-3 rounded-2xl text-xs text-rose-400 font-medium text-center">
            ⚠️ {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/35 p-3 rounded-2xl text-xs text-emerald-400 font-medium text-center">
            ✅ {successMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Geofence Editor Panel (Left) */}
          <div className="md:col-span-1 bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-4">
            <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider pl-1">
              Add New Destination
            </h2>

            <form onSubmit={handleAddDestination} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-300 uppercase pl-0.5">Destination Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. SJI Junior School"
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-white"
                />
              </div>

              <div className="flex grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-300 uppercase pl-0.5">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-xs focus:outline-none focus:border-indigo-500 text-white"
                  >
                    <option value="home">🏡 Home</option>
                    <option value="school">🏫 School</option>
                    <option value="tuition">📚 Tuition</option>
                    <option value="other">📍 Other</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-300 uppercase pl-0.5">Target Child</label>
                  <select
                    value={selectedChildId}
                    onChange={(e) => setSelectedChildId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-xs focus:outline-none focus:border-indigo-500 text-white"
                  >
                    {childrenList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-300 uppercase pl-0.5 flex justify-between">
                  <span>SG Postal Code (6 Digits)</span>
                  <span className="text-[8px] text-slate-500 normal-case">OneMap Verification</span>
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="e.g. 189064"
                    required
                    maxLength={6}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-white font-bold"
                  />
                  <button
                    type="button"
                    onClick={handlePostalLookup}
                    className="bg-indigo-600 hover:bg-indigo-700 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center shrink-0"
                  >
                    Verify
                  </button>
                </div>
              </div>

              {resolvedAddress && (
                <div className="bg-slate-950 border border-indigo-950/40 p-3 rounded-xl flex flex-col gap-1">
                  <span className="text-[8px] font-bold text-indigo-400 uppercase tracking-wide">OneMap Resolved Address</span>
                  <span className="text-[10px] text-slate-300 leading-snug">{resolvedAddress}</span>
                  <span className="text-[8px] text-slate-500 mt-1 font-mono">
                    GPS: {resolvedLat?.toFixed(6)}, {resolvedLng?.toFixed(6)}
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-300 uppercase pl-0.5 flex justify-between">
                  <span>Geofence Radius</span>
                  <span className="text-indigo-400 font-bold">{radiusMeters}m</span>
                </label>
                <input
                  type="range"
                  min={20}
                  max={500}
                  step={10}
                  value={radiusMeters}
                  onChange={(e) => setRadiusMeters(parseInt(e.target.value))}
                  className="w-full accent-indigo-500 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-[8px] text-slate-500 pl-0.5">Allowed check-in accuracy bounds.</span>
              </div>

              <button
                type="submit"
                disabled={isSaving || !resolvedLat}
                className={`w-full py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center ${
                  resolvedLat
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/60'
                }`}
              >
                {isSaving ? 'Saving Destination...' : 'Save Geofence Area'}
              </button>
            </form>
          </div>

          {/* Destinations Catalog list (Right) */}
          <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-4">
            <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider pl-1">
              Active Geofence List
            </h2>

            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <span className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : destinations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-slate-800 rounded-2xl p-6 text-slate-500">
                <span className="text-2xl mb-2">😴</span>
                <span className="text-xs font-bold text-slate-400">No Destinations Configured</span>
                <span className="text-[10px] text-slate-500 mt-1 max-w-[240px]">
                  Use the left configuration panel to add your child&apos;s home, school, or tuition geofence bounds.
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {destinations.map((dest) => {
                  const targetChild = childrenList.find((c) => c.id === dest.child_id);
                  return (
                    <div
                      key={dest.id}
                      className="bg-slate-950 border border-slate-850 p-4 rounded-2xl flex flex-col gap-2.5 relative shadow-sm hover:border-slate-800 transition"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">
                            {dest.type === 'home' && '🏡'}
                            {dest.type === 'school' && '🏫'}
                            {dest.type === 'tuition' && '📚'}
                            {dest.type === 'other' && '📍'}
                          </span>
                          <div className="flex flex-col items-start">
                            <span className="text-xs font-bold text-slate-100">{dest.name}</span>
                            <span className="text-[9px] bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded text-indigo-400 font-semibold uppercase tracking-wider mt-0.5">
                              {dest.type}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleDeleteDestination(dest.id)}
                          className="text-[9px] bg-rose-950/40 hover:bg-rose-900 text-rose-400 border border-rose-900/35 py-1 px-2 rounded-lg transition"
                        >
                          Delete
                        </button>
                      </div>

                      <div className="flex flex-col gap-1 border-t border-slate-900 pt-2 text-[10px] text-slate-400 text-left">
                        <span className="leading-snug truncate">📍 Address: {dest.address}</span>
                        <span>📮 Postal: {dest.postal_code}</span>
                        <span className="font-bold text-slate-300">🛰️ Allowed Radius: {dest.radius_meters}m</span>
                        {targetChild && (
                          <span className="font-bold text-indigo-400 mt-0.5">
                            👦 Child: {targetChild.full_name}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
