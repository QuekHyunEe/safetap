'use client';

import React, { useState } from 'react';
import { CheckInType } from '@/types';

interface ChildHomeProps {
  childName: string;
  points: number;
  streak: number;
  latestStatus: string;
  lastCheckInTime: string;
  onStatusCheckIn: (type: CheckInType) => void;
  isSosTriggered: boolean;
  onTriggerSos: () => void;
}

export default function ChildHome({
  childName,
  points,
  streak,
  latestStatus,
  lastCheckInTime,
  onStatusCheckIn,
  isSosTriggered,
  onTriggerSos,
}: ChildHomeProps) {
  const [sosConfirm, setSosConfirm] = useState(false);
  const [activeNotification, setActiveNotification] = useState<{
    message: string;
    points: number;
  } | null>(null);

  const handleCheckIn = (type: CheckInType, label: string, pts: number) => {
    onStatusCheckIn(type);
    setActiveNotification({ message: `Successfully checked in: "${label}"!`, points: pts });
    setTimeout(() => {
      setActiveNotification(null);
    }, 3000);
  };

  const handleSos = () => {
    if (!sosConfirm) {
      setSosConfirm(true);
      // Automatically reset confirmation after 3 seconds if not tapped again
      setTimeout(() => setSosConfirm(false), 3000);
    } else {
      onTriggerSos();
      setSosConfirm(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 flex-1 pb-4">
      
      {/* Floating Success Notification */}
      {activeNotification && (
        <div className="absolute top-14 left-4 right-4 bg-emerald-500 text-white rounded-2xl p-3.5 shadow-lg border border-emerald-400 z-50 animate-bounce flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎉</span>
            <div className="flex flex-col">
              <span className="text-xs font-semibold leading-tight">{activeNotification.message}</span>
              <span className="text-[10px] text-emerald-100 font-medium">Earned +{activeNotification.points} Points!</span>
            </div>
          </div>
          <span className="text-xs bg-emerald-600 px-2 py-0.5 rounded-full font-bold">+{activeNotification.points}🪙</span>
        </div>
      )}

      {/* SOS Active Overlay Screen (flashing red alert inside phone) */}
      {isSosTriggered && (
        <div className="absolute inset-0 bg-rose-950/95 backdrop-blur-md z-40 flex flex-col items-center justify-center p-6 text-center text-white">
          <div className="w-24 h-24 bg-rose-600 rounded-full flex items-center justify-center animate-ping absolute -z-10 opacity-70" />
          <div className="w-20 h-20 bg-rose-500 rounded-full flex items-center justify-center shadow-lg shadow-rose-500/40">
            <span className="text-4xl animate-pulse">🆘</span>
          </div>
          <h3 className="text-2xl font-bold mt-8 text-rose-300">SOS Active</h3>
          <p className="text-sm text-slate-300 mt-2 max-w-[240px]">
            Emergency operators and your parents have been notified of your location.
          </p>
          <div className="mt-8 bg-slate-900/60 border border-slate-800 p-4 rounded-2xl w-full">
            <span className="text-xs font-bold text-slate-400 block uppercase tracking-wider">Simulated GPS status</span>
            <span className="text-sm font-semibold text-emerald-400 block mt-1">🛰️ Tracking Live</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-12 italic">
            Tap &quot;Clear&quot; in the Side Control Panel to stop this simulation.
          </p>
        </div>
      )}

      {/* Child Header Card */}
      <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-5 text-white shadow-xl shadow-indigo-500/20 flex flex-col gap-4 relative overflow-hidden">
        {/* Decorative Circles */}
        <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full" />
        <div className="absolute right-12 -bottom-8 w-16 h-16 bg-white/5 rounded-full" />

        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs text-indigo-100 font-semibold uppercase tracking-wider">Good afternoon!</span>
            <h2 className="text-2xl font-black mt-0.5">Hi {childName}! 👋</h2>
          </div>
          <div className="bg-white/15 px-3 py-1.5 rounded-full backdrop-blur-md border border-white/10 flex items-center gap-1">
            <span className="text-base">⚡</span>
            <span className="text-xs font-bold">{streak} Day Streak</span>
          </div>
        </div>

        <div className="flex items-center justify-between bg-white/10 p-3 rounded-2xl backdrop-blur-xs border border-white/5 mt-1">
          <div className="flex flex-col">
            <span className="text-[10px] text-indigo-200 font-semibold uppercase">Latest Status</span>
            <span className="text-sm font-extrabold truncate max-w-[150px]">
              {latestStatus || 'Not Checked In'}
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-indigo-200 font-semibold uppercase">Total Points</span>
            <span className="text-sm font-black flex items-center gap-0.5 text-amber-300">
              🪙 {points}
            </span>
          </div>
        </div>
      </div>

      {/* Main Check-In Buttons Section */}
      <div className="flex flex-col gap-3">
        <h3 className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider pl-1 mt-1">
          Quick Check-In Buttons
        </h3>

        {/* 1. I'm Home Button (Primary High Reward) */}
        <button
          onClick={() => handleCheckIn('home', "🏡 I'm Home", 10)}
          className="w-full py-4 px-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl flex items-center justify-between shadow-xs hover:shadow-md hover:border-indigo-100 dark:hover:border-indigo-950 transition-all duration-200 group active:scale-98"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
              🏡
            </div>
            <div className="flex flex-col items-start">
              <span className="text-sm font-bold text-slate-800 dark:text-zinc-100">I&apos;m Home</span>
              <span className="text-xs text-slate-400 dark:text-zinc-500">Arrived safely at home</span>
            </div>
          </div>
          <span className="text-xs font-black bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 px-3 py-1 rounded-full group-hover:bg-emerald-500 group-hover:text-white transition-colors">
            +10 Pts 🪙
          </span>
        </button>

        {/* 2. Reached School Button (Primary High Reward) */}
        <button
          onClick={() => handleCheckIn('school', "🏫 Reached School", 10)}
          className="w-full py-4 px-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl flex items-center justify-between shadow-xs hover:shadow-md hover:border-indigo-100 dark:hover:border-indigo-950 transition-all duration-200 group active:scale-98"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
              🏫
            </div>
            <div className="flex flex-col items-start">
              <span className="text-sm font-bold text-slate-800 dark:text-zinc-100">Reached School</span>
              <span className="text-xs text-slate-400 dark:text-zinc-500">Arrived at class / playground</span>
            </div>
          </div>
          <span className="text-xs font-black bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 px-3 py-1 rounded-full group-hover:bg-indigo-500 group-hover:text-white transition-colors">
            +10 Pts 🪙
          </span>
        </button>

        {/* 3. On The Way Button */}
        <button
          onClick={() => handleCheckIn('way', "🚲 On The Way", 5)}
          className="w-full py-4 px-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl flex items-center justify-between shadow-xs hover:shadow-md hover:border-indigo-100 dark:hover:border-indigo-950 transition-all duration-200 group active:scale-98"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-sky-50 dark:bg-sky-950/40 rounded-xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
              🚲
            </div>
            <div className="flex flex-col items-start">
              <span className="text-sm font-bold text-slate-800 dark:text-zinc-100">On The Way</span>
              <span className="text-xs text-slate-400 dark:text-zinc-500">Heading to my destination</span>
            </div>
          </div>
          <span className="text-xs font-black bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 px-3 py-1 rounded-full group-hover:bg-sky-500 group-hover:text-white transition-colors">
            +5 Pts 🪙
          </span>
        </button>

        {/* 4. Running Late Button */}
        <button
          onClick={() => handleCheckIn('late', "🏃‍♂️ Running Late", 5)}
          className="w-full py-4 px-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl flex items-center justify-between shadow-xs hover:shadow-md hover:border-indigo-100 dark:hover:border-indigo-950 transition-all duration-200 group active:scale-98"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/40 rounded-xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
              🏃‍♂️
            </div>
            <div className="flex flex-col items-start">
              <span className="text-sm font-bold text-slate-800 dark:text-zinc-100">Running Late</span>
              <span className="text-xs text-slate-400 dark:text-zinc-500">Traffic or taking a bit longer</span>
            </div>
          </div>
          <span className="text-xs font-black bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 px-3 py-1 rounded-full group-hover:bg-amber-500 group-hover:text-white transition-colors">
            +5 Pts 🪙
          </span>
        </button>

        {/* 5. Quick Check-In Button */}
        <button
          onClick={() => handleCheckIn('checkin', "✨ Quick Check-In", 5)}
          className="w-full py-4 px-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl flex items-center justify-between shadow-xs hover:shadow-md hover:border-indigo-100 dark:hover:border-indigo-950 transition-all duration-200 group active:scale-98"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-50 dark:bg-purple-950/40 rounded-xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
              ✨
            </div>
            <div className="flex flex-col items-start">
              <span className="text-sm font-bold text-slate-800 dark:text-zinc-100">Quick Check-In</span>
              <span className="text-xs text-slate-400 dark:text-zinc-500">Just saying hi to let you know!</span>
            </div>
          </div>
          <span className="text-xs font-black bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 px-3 py-1 rounded-full group-hover:bg-purple-500 group-hover:text-white transition-colors">
            +5 Pts 🪙
          </span>
        </button>
      </div>

      {/* SOS Button Area */}
      <div className="mt-4 pb-2">
        <button
          onClick={handleSos}
          className={`w-full py-4 px-6 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg transition-all duration-300 ${
            sosConfirm
              ? 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse shadow-rose-500/20'
              : 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20'
          }`}
        >
          <span className="text-xl">⚠️</span>
          <span>{sosConfirm ? 'TAP AGAIN TO CONFIRM SOS' : 'SOS EMERGENCY CHECK-IN'}</span>
        </button>
      </div>

    </div>
  );
}
