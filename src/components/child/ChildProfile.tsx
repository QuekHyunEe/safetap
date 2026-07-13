'use client';

import React from 'react';
import { User, Shield, Award, Calendar, CircleUser, ChevronRight, Activity } from 'lucide-react';

interface ChildProfileProps {
  session: any;
  activityLogs: any[];
}

export function ChildProfile({ session, activityLogs = [] }: ChildProfileProps) {
  // Mock gamification badges list
  const badges = [
    { id: 'b1', title: 'First Steps', desc: 'Log your first verified check-in.', icon: '🎒', unlocked: true },
    { id: 'b2', title: 'Streak Master', desc: 'Maintain a 5-day active streak.', icon: '🔥', unlocked: true },
    { id: 'b3', title: 'Loyal Guardian', desc: 'Accumulate 100 total safety points.', icon: '🛡️', unlocked: true },
    { id: 'b4', title: 'Perfect Habit', desc: 'Complete habits for 7 consecutive days.', icon: '👑', unlocked: false },
  ];

  return (
    <div className="flex-1 flex flex-col gap-5 p-5 overflow-y-auto scrollbar-none pb-20 animate-fade-in text-slate-100">
      {/* Header Profile Meta */}
      <div className="flex items-center gap-4 p-4 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
        <div className="w-14 h-14 rounded-full bg-purple-950/60 border border-purple-500/20 text-purple-400 flex items-center justify-center">
          <CircleUser className="w-10 h-10" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-black text-slate-100 truncate">{session.fullName}</span>
          <span className="text-xs text-purple-400 font-bold tracking-wide uppercase">Child Member</span>
          <span className="text-[10px] text-slate-500 font-medium mt-0.5">Family Code: {session.inviteCode}</span>
        </div>
      </div>

      {/* Gamification Achievements Grid */}
      <div className="flex flex-col gap-3">
        <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase pl-1">Unlocked Achievements</h3>
        <div className="grid grid-cols-2 gap-3">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 text-center transition-all ${
                badge.unlocked
                  ? 'bg-slate-900/60 border-slate-800/80 shadow-sm'
                  : 'bg-slate-950/40 border-slate-900/40 opacity-45'
              }`}
            >
              <span className="text-3xl filter drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)] select-none">
                {badge.icon}
              </span>
              <span className="text-xs font-black text-slate-200">{badge.title}</span>
              <span className="text-[9px] text-slate-500 leading-tight w-full truncate">{badge.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Activity Logs ledger list */}
      <div className="flex flex-col gap-3">
        <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase pl-1">Activity Log Ledger</h3>
        <div className="flex flex-col gap-2 bg-slate-900/40 border border-slate-800 rounded-3xl p-4 min-h-[140px] shadow-inner">
          {activityLogs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-600 gap-2 py-8 text-center text-xs">
              <Activity className="w-6 h-6 text-slate-700" />
              <span>No activity logs generated for this session yet. Taps home check-ins.</span>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {activityLogs.slice(0, 8).map((log) => {
                const isPositive = log.pointsGained > 0;
                const isNegative = log.pointsGained < 0;

                return (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-3 text-xs pb-2.5 border-b border-slate-800/40 last:border-0 last:pb-0"
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-bold text-slate-300 leading-relaxed text-[11px] truncate">
                        {log.text}
                      </span>
                      <span className="text-[9px] text-slate-500 font-medium">
                        {log.timestamp}
                      </span>
                    </div>

                    {/* Points ledger change badge */}
                    {log.pointsGained !== 0 && (
                      <span
                        className={`text-[10px] font-black tracking-tight whitespace-nowrap pl-2 ${
                          isPositive
                            ? 'text-green-400'
                            : isNegative
                            ? 'text-red-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {isPositive ? `+${log.pointsGained}` : log.pointsGained} pts
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
