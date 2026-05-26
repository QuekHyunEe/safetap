'use client';

import React, { useEffect, useState } from 'react';
import { ActiveTab } from '@/types';

interface PhoneMockupProps {
  currentTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  isSosTriggered: boolean;
  missedCheckInAlert: boolean;
  children: React.ReactNode;
}

export default function PhoneMockup({
  currentTab,
  onChangeTab,
  isSosTriggered,
  missedCheckInAlert,
  children,
}: PhoneMockupProps) {
  const [time, setTime] = useState('15:30');

  useEffect(() => {
    // Basic dynamic clock matching the user's localized mockup time
    const updateClock = () => {
      const now = new Date();
      let hours = now.getHours().toString().padStart(2, '0');
      let minutes = now.getMinutes().toString().padStart(2, '0');
      setTime(`${hours}:${minutes}`);
    };
    updateClock();
    const interval = setInterval(updateClock, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative mx-auto flex items-center justify-center py-4 px-2">
      {/* Flashing Red/Amber alert ring for visual wow factor when SOS is active */}
      {isSosTriggered && (
        <div className="absolute inset-0 bg-red-600/20 rounded-[50px] filter blur-xl animate-pulse -z-10" />
      )}
      {!isSosTriggered && missedCheckInAlert && (
        <div className="absolute inset-0 bg-amber-600/10 rounded-[50px] filter blur-xl animate-pulse -z-10" />
      )}

      {/* Main Phone Frame */}
      <div
        className={`relative w-[375px] h-[780px] bg-slate-900 rounded-[50px] p-[10px] shadow-2xl border-4 transition-all duration-300 ${
          isSosTriggered
            ? 'border-rose-500 shadow-rose-900/40'
            : 'border-slate-800 shadow-slate-900/60'
        }`}
      >
        {/* Outer Bezel Accents */}
        <div className="absolute left-[-5px] top-[140px] w-1 h-12 bg-slate-800 rounded-l" />
        <div className="absolute left-[-5px] top-[200px] w-1 h-12 bg-slate-800 rounded-l" />
        <div className="absolute right-[-5px] top-[160px] w-1 h-16 bg-slate-800 rounded-r" />

        {/* Screen Container */}
        <div className="relative w-full h-full bg-slate-50 dark:bg-zinc-950 rounded-[42px] overflow-hidden flex flex-col shadow-inner select-none border border-slate-900">
          
          {/* Status Bar */}
          <div className="w-full h-11 bg-slate-50 dark:bg-zinc-950 flex items-center justify-between px-6 z-30 shrink-0">
            {/* Time */}
            <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
              {time}
            </span>

            {/* Dynamic Camera Notch (Dynamic Island mockup style) */}
            <div className="absolute left-1/2 -translate-x-1/2 top-2.5 w-24 h-5 bg-black rounded-full flex items-center justify-center z-40 transition-all duration-300">
              <div className="w-1.5 h-1.5 bg-zinc-800 rounded-full absolute right-3" />
            </div>

            {/* System Icons */}
            <div className="flex items-center gap-1.5 text-slate-800 dark:text-zinc-200">
              {/* Cellular Signal Strength Icon */}
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M2 22h20V2z" opacity="0.3" />
                <path d="M17 22V7L2 22z" />
              </svg>
              {/* Wi-Fi Icon */}
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M12 21l-12-14.3c.4-.3 5.2-4.7 12-4.7s11.6 4.4 12 4.7l-12 14.3z" />
              </svg>
              {/* Battery Icon */}
              <div className="w-5 h-2.5 border border-current rounded-sm p-0.5 flex items-center relative">
                <div className="h-full w-[85%] bg-current rounded-2xs" />
                <div className="absolute right-[-3px] top-1/2 -translate-y-1/2 w-0.5 h-1 bg-current rounded-r-xs" />
              </div>
            </div>
          </div>

          {/* Page Content Viewport */}
          <div className="flex-1 overflow-y-auto px-4 pb-20 pt-1.5 scrollbar-none flex flex-col">
            {children}
          </div>

          {/* Bottom Bar Navigation */}
          <div className="absolute bottom-0 inset-x-0 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md border-t border-slate-200/50 dark:border-zinc-800/40 rounded-b-[40px] px-4 pt-2 pb-6 z-30 shrink-0">
            <div className="flex items-center justify-around">
              
              {/* Home Tab Button */}
              <button
                onClick={() => onChangeTab('home')}
                className={`flex flex-col items-center gap-1.5 transition-all duration-200 ${
                  currentTab === 'home'
                    ? 'text-indigo-600 dark:text-indigo-400 scale-105'
                    : 'text-slate-400 dark:text-zinc-500 hover:text-slate-600'
                }`}
              >
                <div className={`p-1 rounded-xl transition-all duration-200 ${
                  currentTab === 'home' ? 'bg-indigo-50 dark:bg-indigo-950/40' : ''
                }`}>
                  <span className="text-xl">🏠</span>
                </div>
                <span className="text-[10px] font-bold tracking-wider">Home</span>
              </button>

              {/* Habits Tab Button */}
              <button
                onClick={() => onChangeTab('habits')}
                className={`flex flex-col items-center gap-1.5 transition-all duration-200 ${
                  currentTab === 'habits'
                    ? 'text-emerald-600 dark:text-emerald-400 scale-105'
                    : 'text-slate-400 dark:text-zinc-500 hover:text-slate-600'
                }`}
              >
                <div className={`p-1 rounded-xl transition-all duration-200 ${
                  currentTab === 'habits' ? 'bg-emerald-50 dark:bg-emerald-950/40' : ''
                }`}>
                  <span className="text-xl">🗓️</span>
                </div>
                <span className="text-[10px] font-bold tracking-wider">Habits</span>
              </button>

              {/* Rewards Tab Button */}
              <button
                onClick={() => onChangeTab('rewards')}
                className={`flex flex-col items-center gap-1.5 transition-all duration-200 ${
                  currentTab === 'rewards'
                    ? 'text-amber-600 dark:text-amber-400 scale-105'
                    : 'text-slate-400 dark:text-zinc-500 hover:text-slate-600'
                }`}
              >
                <div className={`p-1 rounded-xl transition-all duration-200 ${
                  currentTab === 'rewards' ? 'bg-amber-50 dark:bg-amber-950/40' : ''
                }`}>
                  <span className="text-xl">🎁</span>
                </div>
                <span className="text-[10px] font-bold tracking-wider">Rewards</span>
              </button>

              {/* Parent Dashboard Tab Button */}
              <button
                onClick={() => onChangeTab('parent')}
                className={`flex flex-col items-center gap-1.5 transition-all duration-200 relative ${
                  currentTab === 'parent'
                    ? 'text-rose-600 dark:text-rose-400 scale-105'
                    : 'text-slate-400 dark:text-zinc-500 hover:text-slate-600'
                }`}
              >
                <div className={`p-1 rounded-xl transition-all duration-200 ${
                  currentTab === 'parent' ? 'bg-rose-50 dark:bg-rose-950/40' : ''
                }`}>
                  <span className="text-xl">🛡️</span>
                </div>
                {/* Alert Badge on Parent Tab Icon */}
                {(isSosTriggered || missedCheckInAlert) && (
                  <span className="absolute top-1 right-2 w-2.5 h-2.5 bg-rose-500 border-2 border-white dark:border-zinc-950 rounded-full animate-ping" />
                )}
                <span className="text-[10px] font-bold tracking-wider">Parent</span>
              </button>

            </div>

            {/* Apple Home Indicator Bar mockup */}
            <div className="w-32 h-1.5 bg-zinc-300 dark:bg-zinc-800 rounded-full mx-auto mt-4 shrink-0" />
          </div>

        </div>
      </div>
    </div>
  );
}
