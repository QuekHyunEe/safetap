'use client';

import React from 'react';
import { ActivityLogEntry } from '@/types';

interface ParentDashboardProps {
  childName: string;
  points: number;
  streak: number;
  latestStatus: string;
  lastCheckInTime: string;
  logs: ActivityLogEntry[];
  isSosTriggered: boolean;
  missedCheckInAlert: boolean;
  onClearAlert: (type: 'sos' | 'missed') => void;
}

export default function ParentDashboard({
  childName,
  points,
  streak,
  latestStatus,
  lastCheckInTime,
  logs,
  isSosTriggered,
  missedCheckInAlert,
  onClearAlert,
}: ParentDashboardProps) {
  return (
    <div className="flex flex-col gap-5 flex-1 pb-4">
      
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-800 dark:text-zinc-100 flex items-center gap-1.5">
          <span>🛡️</span> Parent Portal
        </h2>
        <p className="text-xs text-slate-400 dark:text-zinc-500">
          Monitor your child&apos;s real-time safety logs, streaks, and safety zones.
        </p>
      </div>

      {/* Critical Alert Area (Pulsing Alarm Panels) */}
      {isSosTriggered && (
        <div className="bg-rose-500/10 border border-rose-500/35 p-4 rounded-2xl flex flex-col gap-3 animate-pulse shadow-md shadow-rose-500/5">
          <div className="flex items-start gap-2.5">
            <span className="text-2xl mt-0.5">🚨</span>
            <div className="flex-1 text-left">
              <span className="text-xs font-bold text-rose-500 uppercase tracking-wider block">Critical Safety Alarm</span>
              <h4 className="text-sm font-extrabold text-slate-800 dark:text-rose-100 mt-0.5">
                {childName} triggered an SOS!
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                Emergency signal was received. Check in immediately. GPS coordinates are being transmitted.
              </p>
            </div>
          </div>
          <button
            onClick={() => onClearAlert('sos')}
            className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            Clear SOS Emergency State
          </button>
        </div>
      )}

      {missedCheckInAlert && !isSosTriggered && (
        <div className="bg-amber-500/10 border border-amber-500/35 p-4 rounded-2xl flex flex-col gap-3 shadow-md shadow-amber-500/5">
          <div className="flex items-start gap-2.5">
            <span className="text-2xl mt-0.5">⏰</span>
            <div className="flex-1 text-left">
              <span className="text-xs font-bold text-amber-500 uppercase tracking-wider block">Missing Activity Check</span>
              <h4 className="text-sm font-extrabold text-slate-800 dark:text-amber-100 mt-0.5">
                Check-in window missed!
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                {childName} was expected to check in for &quot;Reached School&quot; 15 minutes ago.
              </p>
            </div>
          </div>
          <button
            onClick={() => onClearAlert('missed')}
            className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            Acknowledge Check-In Alert
          </button>
        </div>
      )}

      {/* Child Summary Overview */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/40 rounded-full flex items-center justify-center text-xl font-bold border border-indigo-100 dark:border-indigo-950 text-indigo-600 dark:text-indigo-400">
            A
          </div>
          <div className="flex flex-col items-start text-left">
            <h3 className="text-base font-extrabold text-slate-800 dark:text-zinc-100">{childName}&apos;s Profile</h3>
            <span className="text-[11px] text-slate-400 dark:text-zinc-500 font-semibold uppercase tracking-wide">
              Active tracking enabled
            </span>
          </div>
        </div>

        <hr className="border-slate-100 dark:border-zinc-800" />

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col items-start text-left bg-slate-50 dark:bg-zinc-850 p-3 rounded-2xl">
            <span className="text-[9px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider">Latest Status</span>
            <span className="text-xs font-black text-slate-800 dark:text-zinc-200 mt-0.5 truncate max-w-[120px]">
              {latestStatus || 'No Check-In Yet'}
            </span>
            <span className="text-[9px] text-slate-400 dark:text-zinc-500 mt-1">
              Time: {lastCheckInTime || '--:--'}
            </span>
          </div>

          <div className="flex flex-col items-start text-left bg-slate-50 dark:bg-zinc-850 p-3 rounded-2xl">
            <span className="text-[9px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider">Streaks & Pts</span>
            <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
              ⚡ {streak} Days Active
            </span>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold mt-1">
              🪙 {points} Pts Earned
            </span>
          </div>
        </div>
      </div>

      {/* Activity Log Header */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between pl-1">
          <h3 className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
            Recent Activity Log
          </h3>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500 italic">
            Prototype Simulation
          </span>
        </div>

        {/* Activity Logs */}
        <div className="flex flex-col gap-2.5">
          {logs.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl p-6 text-center text-slate-400 text-xs">
              😴 No recent activity logged. Use the Home Screen check-ins to populate this log.
            </div>
          ) : (
            logs.map((log) => {
              // Styling helper based on safe zone verification
              let zoneStyle = 'bg-slate-50 text-slate-500 border-slate-200';
              let zoneText = 'No Zone Check';

              if (log.safeZoneCheck === 'verified') {
                zoneStyle = 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/40';
                zoneText = 'Verified Safe Zone';
              } else if (log.safeZoneCheck === 'needs_review') {
                zoneStyle = 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/40';
                zoneText = 'Parent Review Needed';
              }

              return (
                <div
                  key={log.id}
                  className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-2xs hover:shadow-xs transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      {/* Emoji Icon */}
                      <span className="text-xl">
                        {log.type === 'home' && '🏡'}
                        {log.type === 'school' && '🏫'}
                        {log.type === 'way' && '🚲'}
                        {log.type === 'late' && '🏃‍♂️'}
                        {log.type === 'checkin' && '✨'}
                        {log.type === 'sos' && '🚨'}
                      </span>
                      <div className="flex flex-col items-start text-left">
                        <span className="text-xs font-bold text-slate-800 dark:text-zinc-100">
                          {log.status}
                        </span>
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500">
                          {log.date} • {log.timestamp}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end">
                      {log.pointsGained > 0 ? (
                        <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 px-1.5 py-0.5 rounded font-black">
                          +{log.pointsGained}🪙
                        </span>
                      ) : (
                        <span className="text-[10px] bg-rose-500/10 text-rose-500 border border-rose-500/25 px-1.5 py-0.5 rounded font-black">
                          ALERT!
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Geofence Check Area */}
                  {log.safeZoneCheck !== 'none' && (
                    <div className={`text-[10px] font-bold border rounded-lg py-1 px-2.5 flex items-center justify-between ${zoneStyle}`}>
                      <span>🛰️ Geofence: {zoneText}</span>
                      <span className="text-[9px] font-normal text-slate-400 dark:text-zinc-500">
                        {log.safeZoneCheck === 'verified' ? 'verified home/school zone' : 'outside safe zone bounds'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

    </div>
  );
}
