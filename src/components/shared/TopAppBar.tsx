'use client';

import React from 'react';
import { LogOut, Volume2, VolumeX, ShieldCheck } from 'lucide-react';

interface TopAppBarProps {
  title: string;
  role?: 'parent' | 'child' | null;
  onLogout?: () => void;
  isSoundEnabled?: boolean;
  onToggleSound?: () => void;
}

export function TopAppBar({ title, role, onLogout, isSoundEnabled = true, onToggleSound }: TopAppBarProps) {
  return (
    <div className="w-full h-14 px-6 flex items-center justify-between border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30 select-none">
      {/* Brand Icon & Name */}
      <div className="flex items-center gap-1.5">
        <div className="p-1.5 rounded-lg bg-purple-900/60 border border-purple-500/30 text-purple-400">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <span className="text-[14px] font-bold tracking-tight bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">
          SafeTap
        </span>
      </div>

      {/* Screen Title */}
      <span className="text-[15px] font-semibold text-slate-200 truncate max-w-[120px]">
        {title}
      </span>

      {/* Action Controls */}
      <div className="flex items-center gap-2">
        {/* Audio Toggle */}
        {onToggleSound && (
          <button
            onClick={onToggleSound}
            className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 active:scale-95 transition-all"
            aria-label={isSoundEnabled ? 'Disable Sounds' : 'Enable Sounds'}
          >
            {isSoundEnabled ? <Volume2 className="w-4 h-4 text-purple-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>
        )}

        {/* Logout Button */}
        {onLogout && (
          <button
            onClick={onLogout}
            className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-red-400 active:scale-95 transition-all"
            aria-label="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
