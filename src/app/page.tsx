'use client';

import React, { useEffect, useState } from 'react';
import { 
  Home, 
  Calendar, 
  Gift, 
  Shield, 
  AlertTriangle, 
  Flame, 
  Bell, 
  Clock, 
  MapPin, 
  Award, 
  User, 
  Check, 
  X, 
  Copy, 
  RefreshCw,
  Lock,
  Smartphone
} from 'lucide-react';

interface ActivityLog {
  text: string;
  time: string;
  verification: string;
}

export default function SafeTapMVP() {
  // Navigation & Role states
  const [role, setRole] = useState<'select' | 'child' | 'parent'>('select');
  const [screen, setScreen] = useState<'select' | 'child-home' | 'child-habits' | 'child-rewards' | 'parent-dashboard'>('select');
  const [inputCode, setInputCode] = useState('');
  const [isHydrated, setIsHydrated] = useState(false);

  // Child statistics state
  const [points, setPoints] = useState(120);
  const [streak, setStreak] = useState(5);
  const [trustScore, setTrustScore] = useState(95);
  const [latestStatus, setLatestStatus] = useState('Reached School');
  const [latestStatusTime, setLatestStatusTime] = useState('10:15 AM');
  const [latestStatusVerification, setLatestStatusVerification] = useState('Verified safe zone');

  // Alarms & Redemptions
  const [sosAlert, setSosAlert] = useState<string | null>(null);
  const [redeemedRewards, setRedeemedRewards] = useState<string[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([
    { text: 'Checked in: Reached School (+10 Pts)', time: '10:15 AM', verification: 'Verified safe zone' },
    { text: 'Checked in: On The Way (+5 Pts)', time: '09:45 AM', verification: 'Transit' },
    { text: 'Woke up check-in (+5 Pts)', time: '07:30 AM', verification: 'Transit' }
  ]);

  // Track session level items
  const [redeemedList, setRedeemedList] = useState<Record<string, boolean>>({});
  const [habitsCompleted, setHabitsCompleted] = useState<boolean[]>([true, true, true, false, false, false, false]);
  const [lastTapTimes, setLastTapTimes] = useState<Record<string, number>>({});

  // Toast notifications
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Hydrate states from localStorage on client-side boot
  useEffect(() => {
    try {
      const savedRole = localStorage.getItem('safetap_role');
      const savedScreen = localStorage.getItem('safetap_screen');
      const savedPoints = localStorage.getItem('safetap_points');
      const savedStreak = localStorage.getItem('safetap_streak');
      const savedTrust = localStorage.getItem('safetap_trust');
      const savedStatus = localStorage.getItem('safetap_status');
      const savedStatusTime = localStorage.getItem('safetap_status_time');
      const savedStatusVerif = localStorage.getItem('safetap_status_verif');
      const savedSos = localStorage.getItem('safetap_sos');
      const savedRedeemed = localStorage.getItem('safetap_redeemed');
      const savedLogs = localStorage.getItem('safetap_logs');
      const savedRedeemedList = localStorage.getItem('safetap_redeemed_list');
      const savedHabits = localStorage.getItem('safetap_habits');

      if (savedRole) setRole(savedRole as any);
      if (savedScreen) setScreen(savedScreen as any);
      if (savedPoints) setPoints(Number(savedPoints));
      if (savedStreak) setStreak(Number(savedStreak));
      if (savedTrust) setTrustScore(Number(savedTrust));
      if (savedStatus) setLatestStatus(savedStatus);
      if (savedStatusTime) setLatestStatusTime(savedStatusTime);
      if (savedStatusVerif) setLatestStatusVerification(savedStatusVerif);
      if (savedSos) setSosAlert(savedSos === 'null' ? null : savedSos);
      if (savedRedeemed) setRedeemedRewards(JSON.parse(savedRedeemed));
      if (savedLogs) setActivityLogs(JSON.parse(savedLogs));
      if (savedRedeemedList) setRedeemedList(JSON.parse(savedRedeemedList));
      if (savedHabits) setHabitsCompleted(JSON.parse(savedHabits));
    } catch (e) {
      console.error('Failed to load local storage state', e);
    }
    setIsHydrated(true);
  }, []);

  // Helper to persist data updates
  const persist = (key: string, value: any) => {
    try {
      if (typeof value === 'object') {
        localStorage.setItem(key, JSON.stringify(value));
      } else {
        localStorage.setItem(key, String(value));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRoleSelection = (selected: 'child' | 'parent') => {
    if (inputCode.trim().toUpperCase() !== 'SAFETAP123') {
      setErrorMessage('Invalid Family Code. Try default: SAFETAP123');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setRole(selected);
    persist('safetap_role', selected);

    if (selected === 'child') {
      setScreen('child-home');
      persist('safetap_screen', 'child-home');
    } else {
      setScreen('parent-dashboard');
      persist('safetap_screen', 'parent-dashboard');
    }
    setSuccessMessage(`Logged in successfully!`);
    setTimeout(() => setSuccessMessage(''), 2500);
  };

  const handleSwitchRole = () => {
    setRole('select');
    setScreen('select');
    setInputCode('');
    persist('safetap_role', 'select');
    persist('safetap_screen', 'select');
  };

  // Child update action helper
  const handleCheckIn = (actionName: string, pointsValue: number, isSafeZone: boolean) => {
    const now = Date.now();
    const lastTap = lastTapTimes[actionName] || 0;

    // 10 second anti-spam block
    if (now - lastTap < 10000) {
      setErrorMessage('Please wait before sending the same update again.');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    const updatedTapTimes = { ...lastTapTimes, [actionName]: now };
    setLastTapTimes(updatedTapTimes);

    // Calculate time format
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Update child details
    const newPoints = points + pointsValue;
    setPoints(newPoints);
    persist('safetap_points', newPoints);

    setLatestStatus(actionName);
    persist('safetap_status', actionName);

    setLatestStatusTime(timeStr);
    persist('safetap_status_time', timeStr);

    const verificationStr = isSafeZone ? 'Verified safe zone' : 'Transit';
    setLatestStatusVerification(verificationStr);
    persist('safetap_status_verif', verificationStr);

    // Update activity logs
    const newLogItem: ActivityLog = {
      text: `Checked in: ${actionName} (+${pointsValue} Pts)`,
      time: timeStr,
      verification: verificationStr
    };
    const updatedLogs = [newLogItem, ...activityLogs].slice(0, 15);
    setActivityLogs(updatedLogs);
    persist('safetap_logs', updatedLogs);

    // Increment trust score slightly if checking in verified zones
    if (isSafeZone && trustScore < 100) {
      const newTrust = Math.min(100, trustScore + 1);
      setTrustScore(newTrust);
      persist('safetap_trust', newTrust);
    }

    setSuccessMessage(`Checked in: ${actionName}! +${pointsValue} Pts`);
    setTimeout(() => setSuccessMessage(''), 2500);
  };

  const handleSos = () => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setLatestStatus('SOS Panic Alert');
    persist('safetap_status', 'SOS Panic Alert');
    setLatestStatusTime(timeStr);
    persist('safetap_status_time', timeStr);
    setLatestStatusVerification('Urgent Alert');
    persist('safetap_status_verif', 'Urgent Alert');

    setSosAlert('SOS alert from Alex');
    persist('safetap_sos', 'SOS alert from Alex');

    // Trust penalty for SOS
    const newTrust = Math.max(50, trustScore - 10);
    setTrustScore(newTrust);
    persist('safetap_trust', newTrust);

    const newLogItem: ActivityLog = {
      text: `🚨 Triggered SOS Urgent Panic Alarm!`,
      time: timeStr,
      verification: 'Urgent Alert'
    };
    const updatedLogs = [newLogItem, ...activityLogs].slice(0, 15);
    setActivityLogs(updatedLogs);
    persist('safetap_logs', updatedLogs);

    setErrorMessage('SOS emergency alarm sent to parents!');
    setTimeout(() => setErrorMessage(''), 4000);
  };

  const handleResolveSos = () => {
    setSosAlert(null);
    persist('safetap_sos', 'null');

    // Reward points for recovery
    const newTrust = Math.min(100, trustScore + 5);
    setTrustScore(newTrust);
    persist('safetap_trust', newTrust);

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newLogItem: ActivityLog = {
      text: `✅ SOS alarm resolved by parent.`,
      time: timeStr,
      verification: 'Verified safe zone'
    };
    const updatedLogs = [newLogItem, ...activityLogs].slice(0, 15);
    setActivityLogs(updatedLogs);
    persist('safetap_logs', updatedLogs);

    setSuccessMessage('SOS Panic Alarm successfully resolved.');
    setTimeout(() => setSuccessMessage(''), 2500);
  };

  const handleRedeem = (rewardName: string, cost: number) => {
    if (points < cost) {
      setErrorMessage('Not enough points balance!');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    if (redeemedList[rewardName]) {
      setErrorMessage('Reward already claimed this session.');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    // Process redemption
    const newPoints = points - cost;
    setPoints(newPoints);
    persist('safetap_points', newPoints);

    const updatedRedeemedList = { ...redeemedList, [rewardName]: true };
    setRedeemedList(updatedRedeemedList);
    persist('safetap_redeemed_list', updatedRedeemedList);

    const updatedRedeemed = [rewardName, ...redeemedRewards];
    setRedeemedRewards(updatedRedeemed);
    persist('safetap_redeemed', updatedRedeemed);

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newLogItem: ActivityLog = {
      text: `🎁 Redeemed: "${rewardName}" (-${cost} Pts)`,
      time: timeStr,
      verification: 'Reward request'
    };
    const updatedLogs = [newLogItem, ...activityLogs].slice(0, 15);
    setActivityLogs(updatedLogs);
    persist('safetap_logs', updatedLogs);

    setSuccessMessage(`Redeemed "${rewardName}"! Check with parent.`);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleApproveReward = (indexToRemove: number, rewardName: string) => {
    const updated = redeemedRewards.filter((_, i) => i !== indexToRemove);
    setRedeemedRewards(updated);
    persist('safetap_redeemed', updated);

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newLogItem: ActivityLog = {
      text: `Parent approved reward: "${rewardName}"`,
      time: timeStr,
      verification: 'System'
    };
    const updatedLogs = [newLogItem, ...activityLogs].slice(0, 15);
    setActivityLogs(updatedLogs);
    persist('safetap_logs', updatedLogs);

    setSuccessMessage(`Approved reward: "${rewardName}"`);
    setTimeout(() => setSuccessMessage(''), 2500);
  };

  const handleRejectReward = (indexToRemove: number, rewardName: string, refundPoints: number) => {
    const updated = redeemedRewards.filter((_, i) => i !== indexToRemove);
    setRedeemedRewards(updated);
    persist('safetap_redeemed', updated);

    // Refund points
    const newPoints = points + refundPoints;
    setPoints(newPoints);
    persist('safetap_points', newPoints);

    // Remove from redeemed session list to allow retry
    const updatedRedeemedList = { ...redeemedList };
    delete updatedRedeemedList[rewardName];
    setRedeemedList(updatedRedeemedList);
    persist('safetap_redeemed_list', updatedRedeemedList);

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newLogItem: ActivityLog = {
      text: `Parent rejected reward: "${rewardName}" (refunded ${refundPoints} pts)`,
      time: timeStr,
      verification: 'System'
    };
    const updatedLogs = [newLogItem, ...activityLogs].slice(0, 15);
    setActivityLogs(updatedLogs);
    persist('safetap_logs', updatedLogs);

    setErrorMessage(`Rejected reward: "${rewardName}". Refunded points.`);
    setTimeout(() => setErrorMessage(''), 2500);
  };

  const handleToggleHabitDay = (index: number) => {
    const updated = [...habitsCompleted];
    updated[index] = !updated[index];
    setHabitsCompleted(updated);
    persist('safetap_habits', updated);

    // Adjust streak based on check-ins
    const totalCompleted = updated.filter(Boolean).length;
    const newStreak = Math.max(1, totalCompleted + 1);
    setStreak(newStreak);
    persist('safetap_streak', newStreak);
  };

  const clearAllData = () => {
    localStorage.clear();
    setPoints(120);
    setStreak(5);
    setTrustScore(95);
    setLatestStatus('Reached School');
    setLatestStatusTime('10:15 AM');
    setLatestStatusVerification('Verified safe zone');
    setSosAlert(null);
    setRedeemedRewards([]);
    setRedeemedList({});
    setHabitsCompleted([true, true, true, false, false, false, false]);
    setActivityLogs([
      { text: 'Checked in: Reached School (+10 Pts)', time: '10:15 AM', verification: 'Verified safe zone' },
      { text: 'Checked in: On The Way (+5 Pts)', time: '09:45 AM', verification: 'Transit' },
      { text: 'Woke up check-in (+5 Pts)', time: '07:30 AM', verification: 'Transit' }
    ]);
    setSuccessMessage('Reset all demo state data.');
    setTimeout(() => setSuccessMessage(''), 2000);
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-400 font-sans">
        <Smartphone className="w-10 h-10 text-indigo-500 animate-bounce mb-3" />
        <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Loading Demo Sandbox...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4 font-sans select-none relative overflow-x-hidden">
      
      {/* Background radial effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[400px] h-[400px] bg-indigo-650/10 rounded-full blur-[80px] -z-10 pointer-events-none" />

      {/* Main Bezel Container simulating Portrait Screen width */}
      <div className="relative w-full max-w-[395px] h-[820px] bg-slate-900 border-[7px] border-slate-950 rounded-[44px] overflow-hidden flex flex-col shadow-2xl z-10">
        
        {/* Device Notch & Status bar info */}
        <div className="w-full h-11 bg-slate-900 flex items-center justify-between px-6 z-30 shrink-0 select-none">
          <span className="text-xs font-black text-slate-350">9:41</span>
          <div className="w-24 h-4.5 bg-slate-950 rounded-full flex items-center justify-center">
            <div className="w-1.5 h-1.5 bg-slate-800 rounded-full" />
          </div>
          <div className="flex items-center gap-1 text-slate-400">
            <span className="text-[10px] font-bold">5G</span>
            <div className="w-5 h-2.5 border border-slate-600 rounded-xs p-0.5 flex items-center">
              <div className="h-full w-[80%] bg-slate-300 rounded-3xs" />
            </div>
          </div>
        </div>

        {/* Dynamic Toast Feedback Overlay inside phone screen */}
        <div className="absolute top-14 inset-x-4 z-50 pointer-events-none space-y-2">
          {successMessage && (
            <div className="w-full bg-emerald-500/90 backdrop-blur-xs border border-emerald-400/20 text-white py-2.5 px-4 rounded-2xl text-xs font-extrabold text-center shadow-lg animate-fade-in">
              ✅ {successMessage}
            </div>
          )}
          {errorMessage && (
            <div className="w-full bg-rose-600/95 backdrop-blur-xs border border-rose-500/20 text-white py-2.5 px-4 rounded-2xl text-xs font-extrabold text-center shadow-lg animate-fade-in">
              ⚠️ {errorMessage}
            </div>
          )}
        </div>

        {/* Viewport Content slot */}
        <div className="flex-1 overflow-y-auto bg-slate-950 px-4 pt-3 pb-24 scrollbar-none flex flex-col">
          
          {/* ==================================================
              1. START SCREEN / ROLE SELECT
              ================================================== */}
          {screen === 'select' && (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8 select-none py-6">
              
              <div className="space-y-3.5">
                <div className="w-16 h-16 rounded-3xl bg-indigo-600 flex items-center justify-center text-slate-100 text-2xl font-black mx-auto shadow-lg border border-indigo-400 shadow-indigo-650/20 animate-pulse">
                  ST
                </div>
                <h1 className="text-3xl font-black tracking-tight text-white">SafeTap</h1>
                <p className="text-xs text-indigo-400 font-bold tracking-wide uppercase px-6">
                  “Quick safety updates for families.”
                </p>
              </div>

              <div className="w-full bg-slate-900/60 border border-slate-800/80 rounded-3xl p-5 space-y-4">
                <div className="space-y-1.5 text-left">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">
                    Family Invite Code
                  </label>
                  <input
                    type="text"
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value)}
                    placeholder="Enter SAFETAP123"
                    className="w-full bg-slate-950 border border-slate-850 rounded-2xl px-4 py-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition text-center font-bold tracking-widest uppercase font-mono"
                  />
                </div>

                <div className="flex flex-col gap-2.5 pt-2">
                  <button
                    onClick={() => handleRoleSelection('child')}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black shadow-md shadow-indigo-600/10 transition active:scale-98 cursor-pointer"
                  >
                    👦 I am a Child
                  </button>
                  <button
                    onClick={() => handleRoleSelection('parent')}
                    className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-750 rounded-2xl text-xs font-black transition active:scale-98 cursor-pointer"
                  >
                    👨‍👩‍👧‍👦 I am a Parent
                  </button>
                </div>
              </div>

              <div className="text-[10px] text-slate-500 leading-normal max-w-[240px] pt-4">
                Enter code <code className="text-indigo-400 font-bold select-all">SAFETAP123</code> to check the interactive demo flow immediately.
              </div>
            </div>
          )}

          {/* ==================================================
              2. CHILD HOME SCREEN
              ================================================== */}
          {screen === 'child-home' && (
            <div className="space-y-4 select-none animate-fade-in w-full">
              {/* Greetings Header */}
              <div className="flex justify-between items-center pt-2">
                <div className="text-left">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Champion Profile</span>
                  <h2 className="text-xl font-black text-slate-100 tracking-tight">Hi, Alex! 👋</h2>
                </div>
                <button
                  onClick={handleSwitchRole}
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-indigo-400 rounded-lg text-[9px] font-bold transition cursor-pointer"
                >
                  Switch Role
                </button>
              </div>

              {/* Child Metrics display */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl text-center flex flex-col items-center justify-between gap-1 shadow-sm">
                  <Award className="w-5 h-5 text-indigo-400" />
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Points</span>
                  <span className="text-sm font-black text-indigo-400 font-mono">{points}</span>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl text-center flex flex-col items-center justify-between gap-1 shadow-sm">
                  <Flame className="w-5 h-5 text-rose-500 fill-current" />
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Streak</span>
                  <span className="text-sm font-black text-rose-450 font-mono">{streak}d</span>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl text-center flex flex-col items-center justify-between gap-1 shadow-sm">
                  <Shield className="w-5 h-5 text-emerald-400" />
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Trust</span>
                  <span className="text-sm font-black text-emerald-400 font-mono">{trustScore}%</span>
                </div>
              </div>

              {/* Geofence verification and status tracker */}
              <div className="bg-slate-900 border border-slate-850 rounded-3xl p-4 space-y-3 shadow-sm">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block text-left">Latest Status Check</span>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-indigo-400 shrink-0" />
                    <div className="text-left min-w-0">
                      <span className="text-xs font-bold text-slate-200 block truncate">{latestStatus}</span>
                      <span className="text-[9px] text-slate-500 mt-0.5 block flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Sent {latestStatusTime}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end">
                    <span className={`text-[9px] font-black border px-2 py-0.5 rounded-lg uppercase tracking-wide ${
                      latestStatusVerification === 'Verified safe zone'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                        : latestStatusVerification === 'Urgent Alert'
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/25 animate-pulse'
                        : 'bg-indigo-500/5 text-indigo-300 border-indigo-500/20'
                    }`}>
                      {latestStatusVerification}
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Big Tap Buttons */}
              <div className="bg-slate-900 border border-slate-850 rounded-3xl p-4 space-y-3.5 shadow-sm text-left">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Quick Status Check-Ins</span>
                
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleCheckIn("I'm Home", 10, true)}
                    className="p-3 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/40 rounded-2xl flex flex-col items-start gap-1 justify-between transition cursor-pointer"
                  >
                    <span className="text-lg">🏡</span>
                    <div className="text-left mt-1">
                      <span className="text-xs font-extrabold text-slate-200 block">I&apos;m Home</span>
                      <span className="text-[8px] text-indigo-400 font-bold block mt-0.5">+10 Points</span>
                    </div>
                  </button>

                  <button
                    onClick={() => handleCheckIn('Reached School', 10, true)}
                    className="p-3 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/40 rounded-2xl flex flex-col items-start gap-1 justify-between transition cursor-pointer"
                  >
                    <span className="text-lg">🏫</span>
                    <div className="text-left mt-1">
                      <span className="text-xs font-extrabold text-slate-200 block">Reached School</span>
                      <span className="text-[8px] text-indigo-400 font-bold block mt-0.5">+10 Points</span>
                    </div>
                  </button>

                  <button
                    onClick={() => handleCheckIn('Reached Venue', 10, true)}
                    className="p-3 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/40 rounded-2xl flex flex-col items-start gap-1 justify-between transition cursor-pointer"
                  >
                    <span className="text-lg">📚</span>
                    <div className="text-left mt-1">
                      <span className="text-xs font-extrabold text-slate-200 block">Reached Venue</span>
                      <span className="text-[8px] text-indigo-400 font-bold block mt-0.5">+10 Points</span>
                    </div>
                  </button>

                  <button
                    onClick={() => handleCheckIn('On The Way', 5, false)}
                    className="p-3 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/40 rounded-2xl flex flex-col items-start gap-1 justify-between transition cursor-pointer"
                  >
                    <span className="text-lg">🚌</span>
                    <div className="text-left mt-1">
                      <span className="text-xs font-extrabold text-slate-200 block">On The Way</span>
                      <span className="text-[8px] text-indigo-400 font-bold block mt-0.5">+5 Points</span>
                    </div>
                  </button>

                  <button
                    onClick={() => handleCheckIn('Running Late', 5, false)}
                    className="p-3 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/40 rounded-2xl flex flex-col items-start gap-1 justify-between transition cursor-pointer"
                  >
                    <span className="text-lg">⚠️</span>
                    <div className="text-left mt-1">
                      <span className="text-xs font-extrabold text-slate-200 block">Running Late</span>
                      <span className="text-[8px] text-indigo-400 font-bold block mt-0.5">+5 Points</span>
                    </div>
                  </button>

                  <button
                    onClick={() => handleCheckIn('Quick Check-In', 5, false)}
                    className="p-3 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/40 rounded-2xl flex flex-col items-start gap-1 justify-between transition cursor-pointer"
                  >
                    <span className="text-lg">⏱️</span>
                    <div className="text-left mt-1">
                      <span className="text-xs font-extrabold text-slate-200 block">Quick Check-In</span>
                      <span className="text-[8px] text-indigo-400 font-bold block mt-0.5">+5 Points</span>
                    </div>
                  </button>
                </div>

                {/* Simulated alert note */}
                <div className="text-[8px] text-slate-500 leading-relaxed text-center pt-1">
                  * Prototype simulation — real GPS can be added later.
                </div>
              </div>

              {/* SOS Emergency button */}
              <button
                onClick={handleSos}
                className="w-full py-4.5 bg-rose-600 hover:bg-rose-700 border border-rose-500/20 text-white rounded-[24px] text-sm font-black flex items-center justify-center gap-2 tracking-wide cursor-pointer transition shadow shadow-rose-900/10 active:scale-98"
              >
                🚨 TRIGGER SOS PANIC ALERT
              </button>
            </div>
          )}

          {/* ==================================================
              3. HABIT TRACKER SCREEN
              ================================================== */}
          {screen === 'child-habits' && (
            <div className="space-y-4 select-none animate-fade-in w-full">
              <div className="flex justify-between items-center pt-2">
                <div className="text-left">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Streak Building</span>
                  <h2 className="text-xl font-black text-slate-100 tracking-tight">Daily Habits</h2>
                </div>
                <button
                  onClick={handleSwitchRole}
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-indigo-400 rounded-lg text-[9px] font-bold transition cursor-pointer"
                >
                  Switch Role
                </button>
              </div>

              {/* Streak info card */}
              <div className="bg-slate-900 border border-slate-850 rounded-3xl p-4 space-y-3 shadow-sm text-left">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Weekly progress check</span>
                  <span className="text-xs font-mono font-black text-indigo-400">{streak}d Streak</span>
                </div>

                {/* Day selector checkboxes */}
                <div className="grid grid-cols-7 gap-1 pt-1 select-none">
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleToggleHabitDay(idx)}
                      className={`py-3.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition cursor-pointer ${
                        habitsCompleted[idx]
                          ? 'bg-indigo-600/25 border-indigo-500/40 text-indigo-300'
                          : 'bg-slate-950 border-slate-850 text-slate-500'
                      }`}
                    >
                      <span className="text-[9px] font-black">{day}</span>
                      <div className={`w-3.5 h-3.5 rounded flex items-center justify-center ${
                        habitsCompleted[idx] ? 'bg-indigo-500 text-white' : 'border border-slate-700'
                      }`}>
                        {habitsCompleted[idx] && <Check className="w-2.5 h-2.5" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Streak Badges Section */}
              <div className="bg-slate-900 border border-slate-850 rounded-3xl p-4 space-y-3.5 shadow-sm text-left">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Earned Streak Badges</span>
                
                <div className="space-y-2">
                  <div className="p-3 bg-slate-950/60 border border-slate-850 rounded-2xl flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-950/40 border border-indigo-900/30 rounded-xl flex items-center justify-center text-lg shrink-0">
                      🚀
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-extrabold text-slate-200">Safety Starter</span>
                      <span className="text-[9px] text-slate-500 mt-0.5">Activated your SafeTap account code.</span>
                    </div>
                  </div>

                  <div className={`p-3 border rounded-2xl flex items-center gap-3 transition ${
                    streak >= 3 
                      ? 'bg-slate-950/60 border-slate-855 text-slate-200' 
                      : 'bg-slate-950/15 border-slate-900/60 text-slate-600'
                  }`}>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${
                      streak >= 3 ? 'bg-amber-950/40 border border-amber-900/30' : 'bg-slate-900 border border-slate-950'
                    }`}>
                      🔥
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-extrabold">3-Day Streak</span>
                      <span className="text-[9px] text-slate-500 mt-0.5">
                        {streak >= 3 ? 'Achieved 3 days streak check-ins!' : 'Log check-ins for 3 days to unlock.'}
                      </span>
                    </div>
                  </div>

                  <div className={`p-3 border rounded-2xl flex items-center gap-3 transition ${
                    streak >= 5 
                      ? 'bg-slate-950/60 border-slate-855 text-slate-200' 
                      : 'bg-slate-950/15 border-slate-900/60 text-slate-600'
                  }`}>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${
                      streak >= 5 ? 'bg-purple-950/40 border border-purple-900/30' : 'bg-slate-900 border border-slate-950'
                    }`}>
                      🛡️
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-extrabold">Responsible Explorer</span>
                      <span className="text-[9px] text-slate-500 mt-0.5">
                        {streak >= 5 ? 'Achieved 5 days safety streak check-ins!' : 'Log check-ins for 5 days to unlock.'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================
              4. REWARDS SCREEN
              ================================================== */}
          {screen === 'child-rewards' && (
            <div className="space-y-4 select-none animate-fade-in w-full">
              <div className="flex justify-between items-center pt-2">
                <div className="text-left">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Points Exchange</span>
                  <h2 className="text-xl font-black text-slate-100 tracking-tight">Rewards Shop</h2>
                </div>
                <button
                  onClick={handleSwitchRole}
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-indigo-400 rounded-lg text-[9px] font-bold transition cursor-pointer"
                >
                  Switch Role
                </button>
              </div>

              {/* Points display banner */}
              <div className="bg-slate-900 border border-slate-850 rounded-3xl p-4 flex items-center justify-between shadow-sm">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Available Points</span>
                <span className="text-lg font-black text-indigo-400 font-mono">{points} Pts</span>
              </div>

              {/* Rewards cards list */}
              <div className="space-y-2.5">
                {[
                  { name: 'Extra 15 minutes screen time', cost: 50, icon: '📱' },
                  { name: 'Choose family dinner', cost: 100, icon: '🍕' },
                  { name: 'Small store treat reward', cost: 150, icon: '🍦' }
                ].map((item) => {
                  const isClaimed = redeemedList[item.name] || false;
                  const canAfford = points >= item.cost;
                  
                  return (
                    <div key={item.name} className="p-3 bg-slate-900 border border-slate-850 rounded-3xl flex items-center justify-between gap-3 text-xs text-left shadow-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-center text-lg shrink-0">
                          {item.icon}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-extrabold text-slate-200 truncate">{item.name}</span>
                          <span className="text-[9px] text-amber-400 font-black mt-1 font-mono">{item.cost} Points required</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleRedeem(item.name, item.cost)}
                        disabled={isClaimed}
                        className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wide shrink-0 transition cursor-pointer ${
                          isClaimed
                            ? 'bg-slate-950 text-slate-650 border border-slate-850'
                            : canAfford
                              ? 'bg-indigo-650 hover:bg-indigo-600 text-white shadow shadow-indigo-900/10'
                              : 'bg-slate-950 text-slate-500 border border-slate-800/80'
                        }`}
                      >
                        {isClaimed ? 'Claimed' : 'Redeem'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================================================
              5. PARENT DASHBOARD SCREEN
              ================================================== */}
          {screen === 'parent-dashboard' && (
            <div className="space-y-4 select-none animate-fade-in w-full text-left">
              <div className="flex justify-between items-center pt-2">
                <div className="text-left">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Portal Console</span>
                  <h2 className="text-xl font-black text-slate-100 tracking-tight">Parent Dashboard</h2>
                </div>
                <button
                  onClick={handleSwitchRole}
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-indigo-400 rounded-lg text-[9px] font-bold transition cursor-pointer"
                >
                  Switch Role
                </button>
              </div>

              {/* Invite link details */}
              <div className="bg-slate-900 border border-slate-850 rounded-3xl p-4 flex items-center justify-between shadow-sm">
                <div className="flex flex-col text-left">
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Family Invite Code</span>
                  <span className="text-sm font-black text-indigo-400 font-mono tracking-widest mt-0.5">SAFETAP123</span>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText('SAFETAP123');
                    setSuccessMessage('Invite code copied!');
                    setTimeout(() => setSuccessMessage(''), 2000);
                  }}
                  className="p-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 rounded-xl text-slate-400 hover:text-indigo-400 transition"
                  title="Copy Code"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* SOS Emergency warning alarm overlay */}
              {sosAlert && (
                <div className="bg-rose-950/40 border border-rose-500/35 rounded-3xl p-4 shadow flex items-center justify-between gap-3 animate-pulse">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-6 h-6 text-rose-550 shrink-0" />
                    <div className="text-left">
                      <span className="text-[9px] font-black text-rose-450 uppercase tracking-widest block">Active Alarm</span>
                      <h4 className="text-xs font-black text-rose-250 mt-0.5">{sosAlert}</h4>
                    </div>
                  </div>
                  <button
                    onClick={handleResolveSos}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-[10px] font-bold shadow cursor-pointer transition active:scale-95"
                  >
                    Resolve
                  </button>
                </div>
              )}

              {/* Child status card */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3 shadow-sm text-left">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Child Safety Monitor</span>
                  <span className="text-xs text-indigo-400 font-bold">Alex</span>
                </div>

                <div className="flex items-center justify-between bg-slate-950/40 p-3 border border-slate-850 rounded-2xl">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-4.5 h-4.5 text-indigo-400 shrink-0" />
                    <div className="text-left min-w-0">
                      <span className="text-xs font-bold text-slate-200 truncate block">{latestStatus}</span>
                      <span className="text-[9px] text-slate-500 mt-0.5 block">{latestStatusTime}</span>
                    </div>
                  </div>
                  <span className={`text-[9px] font-black border px-2 py-0.5 rounded-lg uppercase tracking-wide shrink-0 ${
                    latestStatusVerification === 'Verified safe zone'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                      : latestStatusVerification === 'Urgent Alert'
                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/25 animate-pulse'
                      : 'bg-indigo-500/5 text-indigo-300 border-indigo-500/20'
                  }`}>
                    {latestStatusVerification}
                  </span>
                </div>
              </div>

              {/* Stats overview row */}
              <div className="grid grid-cols-3 gap-2 select-none">
                <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl text-center flex flex-col items-center justify-between gap-1 shadow-sm">
                  <Award className="w-5 h-5 text-indigo-400" />
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Points</span>
                  <span className="text-sm font-black text-indigo-400 font-mono mt-1">{points}</span>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl text-center flex flex-col items-center justify-between gap-1 shadow-sm">
                  <Flame className="w-5 h-5 text-rose-550 fill-current" />
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Streak</span>
                  <span className="text-sm font-black text-rose-455 font-mono mt-1">{streak}d</span>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl text-center flex flex-col items-center justify-between gap-1 shadow-sm">
                  <Shield className="w-5 h-5 text-emerald-400" />
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Trust</span>
                  <span className="text-sm font-black text-emerald-400 font-mono mt-1">{trustScore}%</span>
                </div>
              </div>

              {/* Reward claims review requests block */}
              {redeemedRewards.length > 0 && (
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3.5 shadow-sm text-left">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Redemptions Request Reviews</span>
                  
                  <div className="space-y-2">
                    {redeemedRewards.map((rewardName, idx) => {
                      // Attempt to match cost from typical items
                      const cost = rewardName.includes('screen time') ? 50 : rewardName.includes('dinner') ? 100 : 150;
                      
                      return (
                        <div key={idx} className="p-3 bg-slate-950/60 border border-slate-850 rounded-2xl flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-lg shrink-0">🎁</span>
                            <div className="flex flex-col text-left min-w-0">
                              <span className="font-extrabold text-slate-200 truncate block">{rewardName}</span>
                              <span className="text-[9px] text-slate-500 mt-0.5 block">{cost} Pts required</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleRejectReward(idx, rewardName, cost)}
                              className="w-7 h-7 bg-rose-500/10 hover:bg-rose-500/20 text-rose-455 border border-rose-500/20 rounded-lg flex items-center justify-center transition cursor-pointer"
                              title="Reject Claim"
                            >
                              <X className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleApproveReward(idx, rewardName)}
                              className="w-7 h-7 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-lg flex items-center justify-center transition cursor-pointer"
                              title="Approve Claim"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Activity log tracker */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3 shadow-sm text-left">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Audit Activity History</span>
                
                <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                  {activityLogs.map((log, idx) => (
                    <div key={idx} className="p-2 bg-slate-950/40 border border-slate-850 rounded-xl flex items-center justify-between text-[10px] gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base shrink-0">
                          {log.verification === 'Verified safe zone' ? '✅' : log.verification === 'Urgent Alert' ? '🚨' : log.verification === 'Reward request' ? '🎁' : '🔔'}
                        </span>
                        <div className="flex flex-col text-left min-w-0">
                          <span className="font-bold text-slate-300 block truncate">{log.text}</span>
                          <span className="text-[8px] text-slate-500 mt-0.5 block font-mono">{log.verification}</span>
                        </div>
                      </div>
                      <span className="text-[8px] font-bold text-slate-600 font-mono shrink-0">{log.time}</span>
                    </div>
                  ))}

                  {activityLogs.length === 0 && (
                    <div className="py-6 text-center text-slate-500 text-[10px]">
                      No audit check-in history logged.
                    </div>
                  )}
                </div>
              </div>

              {/* Reset Data Button for testing */}
              <button
                onClick={clearAllData}
                className="w-full py-2.5 bg-slate-900 hover:bg-rose-950/30 hover:text-rose-400 border border-slate-850 hover:border-rose-900/30 rounded-2xl text-[10px] font-extrabold text-slate-500 flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset Sandbox Demo Data</span>
              </button>
            </div>
          )}

        </div>

        {/* Bottom tab bar overlay (Inside phone bezel) */}
        {role !== 'select' && (
          <div className="absolute bottom-0 inset-x-0 bg-slate-900/90 backdrop-blur-md border-t border-slate-800/80 rounded-b-[40px] px-4 pt-2.5 pb-6.5 z-30 shrink-0 select-none">
            <div className="flex items-center justify-around">
              
              {role === 'child' ? (
                <>
                  <button
                    onClick={() => setScreen('child-home')}
                    className={`flex flex-col items-center gap-1 py-1 px-3.5 rounded-xl transition cursor-pointer ${
                      screen === 'child-home' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Home className="w-5 h-5" />
                    <span className="text-[8px] font-black uppercase">Home</span>
                  </button>

                  <button
                    onClick={() => setScreen('child-habits')}
                    className={`flex flex-col items-center gap-1 py-1 px-3.5 rounded-xl transition cursor-pointer ${
                      screen === 'child-habits' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Calendar className="w-5 h-5" />
                    <span className="text-[8px] font-black uppercase">Habits</span>
                  </button>

                  <button
                    onClick={() => setScreen('child-rewards')}
                    className={`flex flex-col items-center gap-1 py-1 px-3.5 rounded-xl transition cursor-pointer ${
                      screen === 'child-rewards' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Gift className="w-5 h-5" />
                    <span className="text-[8px] font-black uppercase">Rewards</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setScreen('parent-dashboard')}
                    className={`flex flex-col items-center gap-1 py-1 px-8 rounded-xl transition cursor-pointer ${
                      screen === 'parent-dashboard' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Shield className="w-5 h-5" />
                    <span className="text-[8px] font-black uppercase">Monitor</span>
                  </button>
                  <button
                    onClick={handleSwitchRole}
                    className="flex flex-col items-center gap-1 py-1 px-8 rounded-xl text-slate-500 hover:text-slate-300 transition cursor-pointer"
                  >
                    <User className="w-5 h-5" />
                    <span className="text-[8px] font-black uppercase">Switch</span>
                  </button>
                </>
              )}

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
