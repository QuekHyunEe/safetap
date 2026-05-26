'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { requestNotificationPermission } from '@/utils/firebase/client';
import Link from 'next/link';

interface Destination {
  id: string;
  name: string;
  type: 'home' | 'school' | 'tuition' | 'other';
  postal_code: string;
}

interface CatalogReward {
  id: string;
  title: string;
  description: string;
  points_cost: number;
  limit_type: 'daily' | 'weekly' | 'once';
}

interface RewardRequest {
  id: string;
  status: 'pending' | 'approved' | 'rejected';
  points_cost: number;
  requested_at: string;
  reward_catalog: {
    title: string;
    description: string;
  } | null;
}

interface CheckInLog {
  id: string;
  created_at: string;
  check_in_type: string;
  verification_status: 'verified' | 'rejected' | 'unverified';
  message: string;
  points_awarded: number;
  destinations?: {
    name: string;
  } | null;
}

type TabType = 'check-in' | 'rewards' | 'habits' | 'profile';

export default function ChildDashboard() {
  const [activeTab, setActiveTab] = useState<TabType>('check-in');
  const [fullName, setFullName] = useState('');
  const [points, setPoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [trustScore, setTrustScore] = useState(100);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [latestStatus, setLatestStatus] = useState('Not Checked In Yet');
  
  // Rewards & Logs states
  const [catalogRewards, setCatalogRewards] = useState<CatalogReward[]>([]);
  const [myRequests, setMyRequests] = useState<RewardRequest[]>([]);
  const [pastLogs, setPastLogs] = useState<CheckInLog[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckInLoading, setIsCheckInLoading] = useState(false);
  const [isRewardLoading, setIsRewardLoading] = useState(false);
  const [isNotificationLoading, setIsNotificationLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Privacy Geolocation Consent Modal
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [activeCheckInType, setActiveCheckInType] = useState<any>(null);
  const [activeDestId, setActiveDestId] = useState<string | null>(null);

  // Success celebration overlay state
  const [activeNotification, setActiveNotification] = useState<{
    status: 'verified' | 'rejected' | 'cooldown_violated';
    message: string;
    pointsEarned: number;
    distance?: number;
  } | null>(null);

  const [hasNotificationPermission, setHasNotificationPermission] = useState(false);

  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    fetchStatsAndDestinations();
    checkNotificationPermission();
  }, []);

  const checkNotificationPermission = () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setHasNotificationPermission(Notification.permission === 'granted');
    }
  };

  const fetchStatsAndDestinations = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    try {
      // 1. Resolve Profile Name
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single();

      if (profile) setFullName(profile.full_name);

      // 2. Resolve Stats
      const { data: stats } = await supabase
        .from('child_stats')
        .select('*')
        .eq('child_id', user.id)
        .single();

      if (stats) {
        setPoints(stats.points);
        setStreak(stats.streak_count);
        setTrustScore(stats.trust_score);
      }

      // 3. Resolve Destinations
      const { data: dests } = await supabase
        .from('destinations')
        .select('id, name, type, postal_code')
        .eq('child_id', user.id);

      if (dests) {
        setDestinations(dests as Destination[]);
      }

      // 4. Resolve Family links & rewards info
      const { data: membership } = await supabase
        .from('family_members')
        .select('family_id')
        .eq('user_id', user.id)
        .single();

      if (membership) {
        // Fetch reward catalog
        const { data: catalog } = await supabase
          .from('reward_catalog')
          .select('*')
          .eq('family_id', membership.family_id)
          .order('created_at', { ascending: false });
        if (catalog) setCatalogRewards(catalog as CatalogReward[]);

        // Fetch reward requests (joining reward_catalog info)
        const { data: reqs } = await supabase
          .from('reward_requests')
          .select('id, status, points_cost, requested_at, reward_catalog(title, description)')
          .eq('child_id', user.id)
          .order('requested_at', { ascending: false });
        
        if (reqs) {
          setMyRequests(reqs as any);
        }
      }

      // 5. Fetch past check-ins
      const { data: checks } = await supabase
        .from('check_ins')
        .select('id, created_at, check_in_type, verification_status, message, points_awarded, destinations(name)')
        .eq('child_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (checks) {
        setPastLogs(checks as any);
        if (checks.length > 0) {
          setLatestStatus(checks[0].message || 'Checked In');
        }
      }

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to fetch dashboard data.');
    } finally {
      setIsLoading(false);
    }
  };

  const triggerCheckInRequest = (type: any, destinationId: string | null = null) => {
    setActiveCheckInType(type);
    setActiveDestId(destinationId);
    setShowConsentModal(true); // open geolocator privacy warning modal
  };

  const handleAgreeAndCheckIn = () => {
    setShowConsentModal(false);
    setIsCheckInLoading(true);
    setErrorMsg(null);

    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser.');
      setIsCheckInLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          const res = await fetch('/api/check-in', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              checkInType: activeCheckInType,
              latitude,
              longitude,
              destinationId: activeDestId || undefined,
            }),
          });

          const data = await res.json();

          if (res.status === 429) {
            setActiveNotification({
              status: 'cooldown_violated',
              message: data.message || 'Check-in cooldown active.',
              pointsEarned: 0,
            });
            setTimeout(() => setActiveNotification(null), 4000);
            return;
          }

          if (data.error) {
            throw new Error(data.error);
          }

          setActiveNotification({
            status: data.status,
            message: data.message,
            pointsEarned: data.pointsEarned,
            distance: data.distance,
          });

          // Refresh metadata to reflect stats adjustments
          fetchStatsAndDestinations();
          
          setTimeout(() => setActiveNotification(null), 4000);

        } catch (err: any) {
          setErrorMsg(err.message || 'Check-in request failed.');
        } finally {
          setIsCheckInLoading(false);
        }
      },
      async (error) => {
        setErrorMsg('Location permission denied. GPS check-in could not be completed.');
        setIsCheckInLoading(false);

        // Submit unverified check-in log explaining GPS was blocked
        try {
          const { data: { user } } = await supabase.auth.getUser();
          const { data: membership } = await supabase
            .from('family_members')
            .select('family_id')
            .eq('user_id', user!.id)
            .single();

          if (membership) {
            await fetch('/api/check-in', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                checkInType: activeCheckInType,
                latitude: 0,
                longitude: 0,
                destinationId: activeDestId || undefined,
                message: 'GPS location access denied by child.',
              }),
            });

            await supabase.from('alerts').insert({
              family_id: membership.family_id,
              child_id: user!.id,
              alert_type: 'location_denied',
              severity: 'medium',
              title: 'Location Permission Denied',
              message: `${fullName} attempted a check-in but blocked browser GPS permission access.`,
            });

            fetchStatsAndDestinations();
          }
        } catch {
          // ignore background logs error
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSos = async () => {
    setIsCheckInLoading(true);
    setErrorMsg(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        await submitSos(position.coords.latitude, position.coords.longitude);
      },
      async () => {
        await submitSos(0, 0); // Location unavailable SOS
      },
      { timeout: 5000 }
    );
  };

  const submitSos = async (lat: number, lng: number) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: membership } = await supabase
        .from('family_members')
        .select('family_id')
        .eq('user_id', user!.id)
        .single();

      if (!membership) throw new Error('No family found.');

      await supabase.from('alerts').insert({
        family_id: membership.family_id,
        child_id: user!.id,
        alert_type: 'sos',
        severity: 'critical',
        title: '🆘 SOS Emergency Panic Alarm',
        message: `${fullName} triggered the emergency panic button! GPS: ${
          lat !== 0 ? `${lat.toFixed(6)}, ${lng.toFixed(6)}` : 'Coordinates Unavailable'
        }`,
      });

      await supabase.from('check_ins').insert({
        child_id: user!.id,
        family_id: membership.family_id,
        check_in_type: 'sos',
        latitude: lat,
        longitude: lng,
        verification_status: 'unverified',
        message: '🚨 SOS Emergency panic triggered by child.',
        points_awarded: 0,
      });

      setActiveNotification({
        status: 'rejected',
        message: '🆘 EMERGENCY ALARM ACTIVE. Your parents have been alerted immediately.',
        pointsEarned: 0,
      });

      setLatestStatus('🆘 SOS Alarm Active!');
      fetchStatsAndDestinations();
      setTimeout(() => setActiveNotification(null), 5000);

    } catch (err: any) {
      setErrorMsg(err.message || 'SOS dispatch failed.');
    } finally {
      setIsCheckInLoading(false);
    }
  };

  const handleRequestReward = async (rewardId: string) => {
    setIsRewardLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch('/api/rewards/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ rewardId }),
      });

      const data = await res.json();

      if (data.error) {
        throw new Error(data.error);
      }

      setSuccessMsg('Reward request successfully submitted to parent for review!');
      fetchStatsAndDestinations();
      setTimeout(() => setSuccessMsg(null), 4000);

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit reward request.');
    } finally {
      setIsRewardLoading(false);
    }
  };

  const handleEnableNotifications = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setIsNotificationLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const token = await requestNotificationPermission(user.id);
    if (token) {
      setHasNotificationPermission(true);
      setSuccessMsg('Push notifications enabled successfully!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setErrorMsg('Failed to enable notifications. Please verify browser notification settings.');
    }
    setIsNotificationLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-2 relative select-none">
      
      {/* Dynamic Celebration Toast */}
      {activeNotification && (
        <div className="absolute top-10 inset-x-4 max-w-sm mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl z-50 animate-bounce text-left flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <span className="text-3xl">
              {activeNotification.status === 'verified' ? '🎉' : '⚠️'}
            </span>
            <div>
              <span className="text-xs font-bold text-slate-400 block uppercase">
                {activeNotification.status === 'verified'
                  ? 'Verification Success'
                  : 'Check-In System Notice'}
              </span>
              <h4 className="text-sm font-extrabold text-slate-100 mt-0.5">
                {activeNotification.message}
              </h4>
            </div>
          </div>
          {activeNotification.pointsEarned > 0 && (
            <div className="bg-emerald-500/10 border border-emerald-500/25 p-2 rounded-xl text-center text-xs font-bold text-emerald-400">
              🪙 Earned +{activeNotification.pointsEarned} Points!
            </div>
          )}
        </div>
      )}

      {/* Geolocation Privacy Consent Modal */}
      {showConsentModal && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center text-white">
          <div className="w-full max-w-xs bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl flex flex-col gap-4 text-left">
            <h3 className="text-sm font-black text-indigo-400 flex items-center gap-1.5 uppercase">
              <span>📍</span> Geolocation Request
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              SafeTap uses your location only when you check in, to verify that you are near your approved destination.
            </p>
            <div className="flex gap-2.5 mt-2">
              <button
                onClick={() => setShowConsentModal(false)}
                className="flex-1 py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-400 border border-slate-800 rounded-xl text-xs font-bold transition"
              >
                Cancel
              </button>
              <button
                onClick={handleAgreeAndCheckIn}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow"
              >
                Agree & Check In
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Phone Viewport Wrapper */}
      <div className="relative w-[375px] h-[780px] bg-slate-900 rounded-[50px] p-[10px] shadow-2xl border-4 border-slate-850 overflow-hidden flex flex-col">
        <div className="relative w-full h-full bg-slate-950 rounded-[42px] overflow-hidden flex flex-col border border-slate-900">
          
          {/* Status Bar */}
          <div className="w-full h-11 bg-slate-950 flex items-center justify-between px-6 z-30 shrink-0 border-b border-slate-900/40">
            <span className="text-xs font-semibold text-zinc-200">15:40</span>
            <div className="absolute left-1/2 -translate-x-1/2 top-2.5 w-24 h-5 bg-black rounded-full z-40" />
            <div className="flex items-center gap-1.5 text-zinc-200">
              <span className="text-[10px] font-bold text-slate-500">SG Network</span>
              <div className="w-5 h-2.5 border border-current rounded-sm p-0.5 relative flex items-center">
                <div className="h-full w-[85%] bg-current rounded-2xs" />
              </div>
            </div>
          </div>

          {/* Core Panel Content */}
          <div className="flex-1 overflow-y-auto px-4 pb-24 pt-3 flex flex-col gap-4 scrollbar-none">
            
            {/* Header stats block */}
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-5 text-white shadow relative overflow-hidden flex flex-col gap-4 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex flex-col items-left text-left">
                  <span className="text-[10px] text-indigo-200 font-bold uppercase tracking-wider">SafeTap Active</span>
                  <h2 className="text-xl font-black mt-0.5 truncate max-w-[140px]">Hi {fullName || 'Explorer'}! 👋</h2>
                </div>
                <div className="bg-white/15 px-3 py-1.5 rounded-full backdrop-blur border border-white/10 flex items-center gap-1">
                  <span className="text-xs font-bold">⚡ {streak}d Streak</span>
                </div>
              </div>

              <div className="flex items-center justify-between bg-white/10 p-3 rounded-2xl border border-white/5 text-left font-sans">
                <div className="flex flex-col">
                  <span className="text-[9px] text-indigo-200 font-bold uppercase">Latest Status</span>
                  <span className="text-xs font-extrabold truncate max-w-[150px]">{latestStatus}</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-[9px] text-indigo-200 font-bold uppercase">Points</span>
                  <span className="text-xs font-black text-amber-300">🪙 {points}</span>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="bg-rose-500/10 border border-rose-500/35 p-3 rounded-2xl text-[10px] text-rose-400 font-medium text-center leading-normal">
                ⚠️ {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="bg-emerald-500/10 border border-emerald-500/35 p-3 rounded-2xl text-[10px] text-emerald-400 font-medium text-center leading-normal">
                ✅ {successMsg}
              </div>
            )}

            {/* TAB VIEW 1: CHECK-IN */}
            {activeTab === 'check-in' && (
              <div className="flex flex-col gap-4">
                
                {/* Geofence Destinations */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between pl-1">
                    <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Approved Destination Check-in
                    </h3>
                    {isCheckInLoading && (
                      <span className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin shrink-0" />
                    )}
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {isLoading ? (
                      <div className="flex items-center justify-center py-6">
                        <span className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                      </div>
                    ) : destinations.length === 0 ? (
                      <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl text-center text-xs text-slate-500 leading-normal">
                        😴 No destination geofences have been set up by your parent yet.
                      </div>
                    ) : (
                      destinations.map((dest) => (
                        <button
                          key={dest.id}
                          onClick={() => triggerCheckInRequest(dest.type, dest.id)}
                          disabled={isCheckInLoading}
                          className="w-full py-3.5 px-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between hover:border-slate-700 transition group active:scale-98"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-center text-xl shrink-0">
                              {dest.type === 'home' && '🏡'}
                              {dest.type === 'school' && '🏫'}
                              {dest.type === 'tuition' && '📚'}
                              {dest.type === 'other' && '📍'}
                            </div>
                            <div className="flex flex-col items-start text-left">
                              <span className="text-xs font-bold text-slate-100 leading-snug">{dest.name}</span>
                              <span className="text-[9px] text-slate-500 mt-0.5">Singapore {dest.postal_code}</span>
                            </div>
                          </div>
                          <span className="text-[10px] font-black bg-indigo-500/10 text-indigo-400 px-2.5 py-1 rounded-full group-hover:bg-indigo-600 group-hover:text-white transition">
                            +10 Pts 🪙
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                {/* General/Transit Check-ins */}
                <div className="flex flex-col gap-3">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">
                    Transit Check-In Tags
                  </h3>

                  <div className="flex gap-2">
                    <button
                      onClick={() => triggerCheckInRequest('way')}
                      disabled={isCheckInLoading}
                      className="flex-1 py-3 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl text-[10px] font-bold text-slate-200 flex flex-col items-center gap-1.5 active:scale-98 transition"
                    >
                      <span className="text-lg">🚲</span>
                      <span>On The Way</span>
                    </button>
                    <button
                      onClick={() => triggerCheckInRequest('late')}
                      disabled={isCheckInLoading}
                      className="flex-1 py-3 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl text-[10px] font-bold text-slate-200 flex flex-col items-center gap-1.5 active:scale-98 transition"
                    >
                      <span className="text-lg">🏃‍♂️</span>
                      <span>Running Late</span>
                    </button>
                    <button
                      onClick={() => triggerCheckInRequest('checkin')}
                      disabled={isCheckInLoading}
                      className="flex-1 py-3 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl text-[10px] font-bold text-slate-200 flex flex-col items-center gap-1.5 active:scale-98 transition"
                    >
                      <span className="text-lg">✨</span>
                      <span>Quick Check</span>
                    </button>
                  </div>
                </div>

                {/* Trust score preview */}
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl shrink-0 flex items-center justify-between text-left">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-bold uppercase">Safety Score</span>
                    <span className={`text-xs font-black mt-0.5 ${
                      trustScore >= 80 ? 'text-emerald-400' : trustScore >= 50 ? 'text-amber-400' : 'text-rose-400'
                    }`}>Trust Level: {trustScore}%</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 max-w-[125px] text-right leading-tight">
                    {trustScore >= 80 ? '🔒 Super Secure Explorer' : '⚠️ Keep check-ins verified'}
                  </span>
                </div>

                {/* SOS EMERGENCY PANIC BUTTON */}
                <div className="mt-2 pb-2 shrink-0">
                  <button
                    onClick={handleSos}
                    disabled={isCheckInLoading}
                    className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow shadow-rose-900/20 active:scale-98 transition-transform"
                  >
                    <span className="text-base">⚠️</span>
                    <span className="text-xs uppercase tracking-wider">SOS EMERGENCY PANIC</span>
                  </button>
                </div>

              </div>
            )}

            {/* TAB VIEW 2: REWARDS SHOP */}
            {activeTab === 'rewards' && (
              <div className="flex flex-col gap-4 text-left">
                
                {/* Rewards Balance Display */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-950 px-3 py-1 rounded-full border border-slate-800">
                    Points Balance
                  </span>
                  
                  <div className="flex items-center gap-1.5 mt-3">
                    <span className="text-3xl">🪙</span>
                    <h3 className="text-3xl font-black text-amber-300">{points}</h3>
                    <span className="text-xs font-bold text-slate-400">Pts</span>
                  </div>
                </div>

                {/* Available Catalog Items */}
                <div className="flex flex-col gap-3">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">
                    Choose Family Rewards
                  </h3>

                  <div className="flex flex-col gap-2.5">
                    {isRewardLoading && (
                      <div className="flex items-center justify-center py-4">
                        <span className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}

                    {catalogRewards.length === 0 ? (
                      <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl text-center text-xs text-slate-500 leading-normal">
                        🎁 No rewards have been added by your parent yet. Ask them to create some on their dashboard!
                      </div>
                    ) : (
                      catalogRewards.map((reward) => {
                        const canAfford = points >= reward.points_cost;
                        const pointsNeeded = reward.points_cost - points;

                        return (
                          <div
                            key={reward.id}
                            className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between"
                          >
                            <div className="flex flex-col items-start gap-1 pr-2">
                              <span className="text-xs font-bold text-slate-100">{reward.title}</span>
                              <span className="text-[10px] text-slate-400">{reward.description}</span>
                              <span className="text-[9px] bg-slate-950 border border-slate-800 text-slate-500 px-1.5 py-0.5 rounded-md font-medium capitalize mt-1">
                                Limit: {reward.limit_type}
                              </span>
                            </div>

                            <div className="flex flex-col items-end gap-2 shrink-0">
                              <span className="text-xs font-extrabold text-amber-300">{reward.points_cost} Pts</span>
                              <button
                                onClick={() => handleRequestReward(reward.id)}
                                disabled={!canAfford || isRewardLoading}
                                className={`py-1.5 px-3 rounded-xl text-[10px] font-bold transition-all duration-200 active:scale-95 ${
                                  canAfford
                                    ? 'bg-amber-500 hover:bg-amber-600 text-zinc-950 cursor-pointer shadow-xs'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/60'
                                }`}
                              >
                                {canAfford ? 'Request' : `Need ${pointsNeeded}🪙`}
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Past Claims History */}
                <div className="flex flex-col gap-3 mt-1">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">
                    My Claims History
                  </h3>

                  <div className="flex flex-col gap-2 max-h-40 overflow-y-auto pr-1">
                    {myRequests.length === 0 ? (
                      <div className="text-[10px] text-slate-600 text-center py-4">No reward claims history yet.</div>
                    ) : (
                      myRequests.map((req) => (
                        <div
                          key={req.id}
                          className="bg-slate-950 border border-slate-900 p-3 rounded-xl flex items-center justify-between text-xs"
                        >
                          <div className="flex flex-col text-left">
                            <span className="font-extrabold text-slate-200">
                              {req.reward_catalog?.title || 'Catalog Reward'}
                            </span>
                            <span className="text-[9px] text-slate-500">
                              {new Date(req.requested_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400">-{req.points_cost}🪙</span>
                            <span
                              className={`text-[9px] font-bold border px-1.5 py-0.5 rounded capitalize ${
                                req.status === 'approved'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                                  : req.status === 'rejected'
                                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                                  : 'bg-slate-900 text-slate-400 border-slate-800'
                              }`}
                            >
                              {req.status}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            )}

            {/* TAB VIEW 3: HABITS & STREAK */}
            {activeTab === 'habits' && (
              <div className="flex flex-col gap-4 text-left">
                
                {/* Stats Summary cards */}
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl flex flex-col">
                    <span className="text-[9px] text-slate-500 font-bold uppercase">Consecutive Checkins</span>
                    <span className="text-xl font-black text-emerald-400 mt-1 flex items-center gap-1">
                      <span>⚡</span>
                      <span>{streak} Days</span>
                    </span>
                    <span className="text-[8px] text-slate-500 mt-1.5 leading-snug">
                      Checked in at approved destinations daily.
                    </span>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl flex flex-col">
                    <span className="text-[9px] text-slate-500 font-bold uppercase">Safety Score</span>
                    <span className="text-xl font-black text-indigo-400 mt-1 flex items-center gap-1">
                      <span>🛡️</span>
                      <span>{trustScore}%</span>
                    </span>
                    <span className="text-[8px] text-slate-500 mt-1.5 leading-snug">
                      Resets with false/incorrect attempts.
                    </span>
                  </div>
                </div>

                {/* Detailed Past 10 Check-In Logs */}
                <div className="flex flex-col gap-3">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">
                    Check-In History List
                  </h3>

                  <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
                    {pastLogs.length === 0 ? (
                      <div className="text-xs text-slate-500 text-center py-10">No check-in history logged yet.</div>
                    ) : (
                      pastLogs.map((log) => {
                        let statusColor = 'bg-slate-900 text-slate-400 border-slate-800';
                        if (log.verification_status === 'verified') {
                          statusColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
                        } else if (log.verification_status === 'rejected') {
                          statusColor = 'bg-rose-500/10 text-rose-400 border-rose-500/25';
                        }

                        return (
                          <div
                            key={log.id}
                            className="bg-slate-900 border border-slate-850 p-3 rounded-2xl flex items-center justify-between text-xs"
                          >
                            <div className="flex items-start gap-2 max-w-[70%]">
                              <span className="text-base shrink-0 mt-0.5">
                                {log.check_in_type === 'home' && '🏡'}
                                {log.check_in_type === 'school' && '🏫'}
                                {log.check_in_type === 'way' && '🚲'}
                                {log.check_in_type === 'late' && '🏃‍♂️'}
                                {log.check_in_type === 'checkin' && '✨'}
                                {log.check_in_type === 'sos' && '⚠️'}
                              </span>
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-100 truncate">
                                  {log.destinations?.name || log.message || log.check_in_type}
                                </span>
                                <span className="text-[8px] text-slate-500 mt-0.5">
                                  {new Date(log.created_at).toLocaleString([], {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <span className={`text-[8px] font-bold border px-1 rounded uppercase ${statusColor}`}>
                                {log.verification_status}
                              </span>
                              {log.points_awarded > 0 && (
                                <span className="text-[9px] text-emerald-400 font-extrabold">+{log.points_awarded}🪙</span>
                              )}
                              {log.points_awarded < 0 && (
                                <span className="text-[9px] text-rose-400 font-extrabold">{log.points_awarded}🪙</span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

              </div>
            )}

            {/* TAB VIEW 4: PROFILE & NOTIFICATIONS */}
            {activeTab === 'profile' && (
              <div className="flex flex-col gap-4 text-left">
                
                {/* Profile Card Info */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Account Info
                  </span>
                  <div className="flex flex-col gap-1 border-t border-slate-800 pt-3">
                    <span className="text-[10px] text-slate-500 uppercase">Child Profile Name</span>
                    <span className="text-sm font-bold text-slate-200">{fullName || 'Alex Lim'}</span>
                  </div>
                  <div className="flex flex-col gap-1 border-t border-slate-800 pt-3">
                    <span className="text-[10px] text-slate-500 uppercase">Points Balance</span>
                    <span className="text-sm font-extrabold text-amber-300">🪙 {points} Points</span>
                  </div>
                </div>

                {/* Trust score rules explanations */}
                <div className="bg-slate-900 border border-slate-850 p-4 rounded-3xl flex flex-col gap-2.5">
                  <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
                    🛡️ Safety Rating Rules
                  </h4>
                  <p className="text-[10px] text-slate-400 leading-normal">
                    SafeTap keeps family travel trustable. Point and score rules are verified server-side:
                  </p>
                  <ul className="text-[9px] text-slate-400 flex flex-col gap-1.5 pl-1.5">
                    <li className="flex items-start gap-1.5">
                      <span>✅</span>
                      <span>Verified check-in inside safety geofence rewards <strong>+10 points</strong> and increases streak.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span>⚠️</span>
                      <span>Tapping check-in while outside the destination radius triggers a bluff warning.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span>❌</span>
                      <span>Having 3+ consecutive false check-in attempts deducts <strong>5 points</strong> and <strong>5% trust score</strong>.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span>📈</span>
                      <span>Every successful verified check-in slowly recovers <strong>1% trust score</strong> (max 100%).</span>
                    </li>
                  </ul>
                </div>

                {/* Real-time Push Notification Consent Banner */}
                {!hasNotificationPermission ? (
                  <div className="bg-indigo-950/40 border border-indigo-900/60 rounded-3xl p-4 flex flex-col gap-3 shadow-xs">
                    <div className="flex items-start gap-2.5">
                      <span className="text-xl">🔔</span>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-indigo-300">Enable Safety Alerts</span>
                        <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                          SafeTap sends safety alerts and reward updates to your family.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleEnableNotifications}
                      disabled={isNotificationLoading}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow"
                    >
                      {isNotificationLoading ? (
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        'Allow Alerts'
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="bg-emerald-950/20 border border-emerald-900/40 rounded-3xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base text-emerald-400">🔔</span>
                      <span className="text-[10px] font-bold text-emerald-400">Push Notifications Enabled</span>
                    </div>
                    <span className="text-[8px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-black uppercase">
                      ACTIVE
                    </span>
                  </div>
                )}

              </div>
            )}

          </div>

          {/* Bottom navigation bar */}
          <div className="absolute bottom-0 inset-x-0 bg-slate-950/90 backdrop-blur border-t border-slate-900 px-3 pt-2 pb-6 flex items-center justify-around z-30 shrink-0">
            
            <button
              onClick={() => setActiveTab('check-in')}
              className={`flex flex-col items-center gap-1 transition-all ${
                activeTab === 'check-in' ? 'text-indigo-400 scale-105' : 'text-slate-500 hover:text-slate-350'
              }`}
            >
              <span className="text-lg">🏡</span>
              <span className="text-[9px] font-bold">Check-In</span>
            </button>

            <button
              onClick={() => setActiveTab('rewards')}
              className={`flex flex-col items-center gap-1 transition-all ${
                activeTab === 'rewards' ? 'text-amber-400 scale-105' : 'text-slate-500 hover:text-slate-355'
              }`}
            >
              <span className="text-lg">🎁</span>
              <span className="text-[9px] font-bold">Rewards</span>
            </button>

            <button
              onClick={() => setActiveTab('habits')}
              className={`flex flex-col items-center gap-1 transition-all ${
                activeTab === 'habits' ? 'text-emerald-400 scale-105' : 'text-slate-500 hover:text-slate-350'
              }`}
            >
              <span className="text-lg">⚡</span>
              <span className="text-[9px] font-bold">History</span>
            </button>

            <button
              onClick={() => setActiveTab('profile')}
              className={`flex flex-col items-center gap-1 transition-all ${
                activeTab === 'profile' ? 'text-purple-400 scale-105' : 'text-slate-500 hover:text-slate-350'
              }`}
            >
              <span className="text-lg">👦</span>
              <span className="text-[9px] font-bold">Profile</span>
            </button>

            <button
              onClick={handleLogout}
              className="flex flex-col items-center gap-1 text-slate-500 hover:text-rose-450 transition-colors"
            >
              <span className="text-lg">🚪</span>
              <span className="text-[9px] font-bold">Log Out</span>
            </button>

          </div>

        </div>
      </div>

    </div>
  );
}
