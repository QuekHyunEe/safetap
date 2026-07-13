'use client';

import React, { useState, useEffect } from 'react';
import { ShieldAlert, Zap, Award, Sparkles, MapPin, AlertTriangle, HelpCircle } from 'lucide-react';

interface ChildHomeProps {
  session: any;
  onCheckIn: (btnKey: string, btnLabel: string, points: number, destinationId?: string | null) => void;
  onSOS: () => void;
  destinations: any[];
  simulatedZone: 'inside' | 'outside';
  onChangeSimulatedZone: (zone: 'inside' | 'outside') => void;
  buttonLockouts: Record<string, number>;
}

export function ChildHome({
  session,
  onCheckIn,
  onSOS,
  destinations = [],
  simulatedZone,
  onChangeSimulatedZone,
  buttonLockouts,
}: ChildHomeProps) {
  const [sosConfirm, setSosConfirm] = useState(false);
  const [timeLeft, setTimeLeft] = useState<Record<string, number>>({});

  // Countdown timer for lockout buttons
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const updated: Record<string, number> = {};
      let hasChange = false;

      Object.entries(buttonLockouts).forEach(([key, expiry]) => {
        const remaining = Math.max(0, Math.ceil((expiry - now) / 1000));
        if (remaining > 0) {
          updated[key] = remaining;
          hasChange = true;
        }
      });

      if (hasChange || Object.keys(timeLeft).length > 0) {
        setTimeLeft(updated);
      }
    }, 500);

    return () => clearInterval(timer);
  }, [buttonLockouts, timeLeft]);

  // Default locations if parent hasn't created any
  const defaultCheckIns = [
    { key: 'way', label: 'On The Way', points: 5, destId: null },
    { key: 'late', label: 'Running Late', points: 5, destId: null },
    { key: 'quick', label: 'Quick Check-In', points: 2, destId: null },
  ];

  return (
    <div className="flex-1 flex flex-col gap-5 p-5 overflow-y-auto scrollbar-none pb-20 animate-fade-in text-slate-100">
      {/* Pending Approval Gatekeeper Banner */}
      {session.approvalStatus === 'pending' && (
        <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/20 text-amber-300 flex flex-col gap-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Account Pending Approval
          </div>
          <p className="text-xs leading-relaxed text-amber-400/80">
            Tell your parent to approve your account in their SafeTap dashboard so you can unlock check-ins and start earning points!
          </p>
        </div>
      )}

      {/* Trust & Wallet Banner Card */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-purple-900/60 to-indigo-900/60 border border-purple-500/20 shadow-lg flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs text-purple-300 font-medium tracking-wide uppercase">Points Balance</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Award className="w-6 h-6 text-yellow-400" />
              <span className="text-2xl font-black tracking-tight text-white">{session.points ?? 120}</span>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-xs text-purple-300 font-medium tracking-wide uppercase">Trust Score</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Zap className="w-5 h-5 text-purple-400 fill-purple-400" />
              <span className="text-2xl font-black tracking-tight text-white">{session.trustScore ?? 100}%</span>
            </div>
          </div>
        </div>

        {/* Streak Bar */}
        <div className="pt-3 border-t border-purple-500/10 flex items-center justify-between text-xs text-purple-200">
          <div className="flex items-center gap-1">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>Active Check-In Streak</span>
          </div>
          <span className="font-bold text-purple-300">{session.streakCount ?? 5} Days</span>
        </div>
      </div>

      {/* Geofence Testing Sandbox Switcher */}
      <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-slate-400">
          <HelpCircle className="w-4 h-4" />
          <span>GPS Sandbox Simulation</span>
        </div>
        <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => onChangeSimulatedZone('inside')}
            disabled={session.approvalStatus === 'pending'}
            className={`px-2.5 py-1 rounded-md transition-all font-semibold ${
              simulatedZone === 'inside' ? 'bg-purple-900/80 text-purple-200' : 'text-slate-500 hover:text-slate-400'
            }`}
          >
            Inside
          </button>
          <button
            onClick={() => onChangeSimulatedZone('outside')}
            disabled={session.approvalStatus === 'pending'}
            className={`px-2.5 py-1 rounded-md transition-all font-semibold ${
              simulatedZone === 'outside' ? 'bg-purple-900/80 text-purple-200' : 'text-slate-500 hover:text-slate-400'
            }`}
          >
            Outside
          </button>
        </div>
      </div>

      {/* Check In Action Grid */}
      <div className="flex flex-col gap-3">
        <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase pl-1">Verify Arrivals</h3>
        
        {/* Parent-created destinations */}
        <div className="grid grid-cols-2 gap-3">
          {destinations.map((dest) => {
            const lockout = timeLeft[dest.id];
            const isPending = session.approvalStatus === 'pending';
            
            return (
              <button
                key={dest.id}
                onClick={() => onCheckIn(dest.id, dest.name, 10, dest.id)}
                disabled={lockout > 0 || isPending}
                className="h-28 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-purple-900/50 active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-2 p-3 text-center disabled:opacity-40 disabled:scale-100"
              >
                <div className="p-2.5 rounded-full bg-purple-950/40 text-purple-400 border border-purple-900/30">
                  <MapPin className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-200 truncate w-full">{dest.name}</span>
                {lockout > 0 && <span className="text-[10px] text-purple-400 font-medium">Wait {lockout}s</span>}
              </button>
            );
          })}

          {destinations.length === 0 && (
            <div className="col-span-2 py-6 rounded-2xl border border-dashed border-slate-800 text-center text-xs text-slate-500 leading-relaxed px-4">
              Parents haven&apos;t added safe destinations (Home/School) yet. Tap quick check-ins below.
            </div>
          )}
        </div>

        {/* Quick Check-ins / Status updates */}
        <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase pl-1 mt-2">Quick Status Updates</h3>
        <div className="grid grid-cols-3 gap-2">
          {defaultCheckIns.map((btn) => {
            const lockout = timeLeft[btn.key];
            const isPending = session.approvalStatus === 'pending';

            return (
              <button
                key={btn.key}
                onClick={() => onCheckIn(btn.key, btn.label, btn.points, null)}
                disabled={lockout > 0 || isPending}
                className="py-3.5 rounded-xl bg-slate-900/40 border border-slate-800 hover:border-purple-900/20 active:scale-95 transition-all text-center flex flex-col items-center gap-1 disabled:opacity-40"
              >
                <span className="text-xs font-bold text-slate-300">{btn.label}</span>
                <span className="text-[9px] text-purple-400 font-semibold">+{btn.points} PTS</span>
                {lockout > 0 && <span className="text-[9px] text-slate-500 font-medium">{lockout}s</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* SOS Danger Block */}
      <div className="mt-auto pt-6 flex flex-col items-center">
        {sosConfirm ? (
          <div className="w-full flex flex-col gap-3 p-4 rounded-3xl bg-red-950/40 border border-red-500/20 animate-pulse text-center">
            <h4 className="text-sm font-black text-red-200 uppercase tracking-wider">Confirm SOS Alert?</h4>
            <p className="text-xs text-red-300">This will notify parents and set off full siren immediately.</p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  onSOS();
                  setSosConfirm(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 active:scale-95 text-white text-xs font-black transition-all shadow-[0_4px_12px_rgba(220,38,38,0.4)]"
              >
                SEND SOS
              </button>
              <button
                onClick={() => setSosConfirm(false)}
                className="px-4 py-2.5 rounded-xl border border-red-900 hover:bg-red-950/60 active:scale-95 text-slate-300 text-xs font-bold transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setSosConfirm(true)}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-700 to-red-900 border border-red-600 hover:from-red-600 active:scale-95 transition-all text-center font-black text-[15px] uppercase tracking-widest text-white shadow-[0_8px_24px_rgba(185,28,28,0.3)]"
          >
            🚨 SEND SOS SIGNAL
          </button>
        )}
      </div>
    </div>
  );
}
