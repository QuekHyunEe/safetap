'use client';

import React from 'react';
import { Home, Calendar, Gift, User, LayoutDashboard, History } from 'lucide-react';

interface BottomNavProps {
  role: 'parent' | 'child';
  activeTab: string;
  onChangeTab: (tab: any) => void;
}

export function BottomNav({ role, activeTab, onChangeTab }: BottomNavProps) {
  if (role === 'child') {
    return (
      <div className="w-full h-16 border-t border-slate-900 bg-slate-950 flex items-center justify-around pb-2 sticky bottom-0 z-30 select-none">
        {/* Child Tab 1: Home */}
        <button
          onClick={() => onChangeTab('home')}
          className={`flex flex-col items-center gap-1 flex-1 py-1.5 transition-all active:scale-95 ${
            activeTab === 'home' ? 'text-purple-400 font-medium' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px]">Home</span>
        </button>

        {/* Child Tab 2: Habits */}
        <button
          onClick={() => onChangeTab('habits')}
          className={`flex flex-col items-center gap-1 flex-1 py-1.5 transition-all active:scale-95 ${
            activeTab === 'habits' ? 'text-purple-400 font-medium' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          <Calendar className="w-5 h-5" />
          <span className="text-[10px]">Habits</span>
        </button>

        {/* Child Tab 3: Rewards */}
        <button
          onClick={() => onChangeTab('rewards')}
          className={`flex flex-col items-center gap-1 flex-1 py-1.5 transition-all active:scale-95 ${
            activeTab === 'rewards' ? 'text-purple-400 font-medium' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          <Gift className="w-5 h-5" />
          <span className="text-[10px]">Rewards</span>
        </button>

        {/* Child Tab 4: Profile */}
        <button
          onClick={() => onChangeTab('profile')}
          className={`flex flex-col items-center gap-1 flex-1 py-1.5 transition-all active:scale-95 ${
            activeTab === 'profile' ? 'text-purple-400 font-medium' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px]">Profile</span>
        </button>
      </div>
    );
  }

  // Parent Role Tabs
  return (
    <div className="w-full h-16 border-t border-slate-900 bg-slate-950 flex items-center justify-around pb-2 sticky bottom-0 z-30 select-none">
      {/* Parent Tab 1: Dashboard */}
      <button
        onClick={() => onChangeTab('dashboard')}
        className={`flex flex-col items-center gap-1 flex-1 py-1.5 transition-all active:scale-95 ${
          activeTab === 'dashboard' ? 'text-purple-400 font-medium' : 'text-slate-500 hover:text-slate-400'
        }`}
      >
        <LayoutDashboard className="w-5 h-5" />
        <span className="text-[10px]">Dashboard</span>
      </button>

      {/* Parent Tab 2: Logs & Management */}
      <button
        onClick={() => onChangeTab('logs')}
        className={`flex flex-col items-center gap-1 flex-1 py-1.5 transition-all active:scale-95 ${
          activeTab === 'logs' ? 'text-purple-400 font-medium' : 'text-slate-500 hover:text-slate-400'
        }`}
      >
        <History className="w-5 h-5" />
        <span className="text-[10px]">Logs & Mgmt</span>
      </button>
    </div>
  );
}
