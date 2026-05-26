'use client';

import React from 'react';
import { ZoneType } from '@/types';

interface SimulatorControlsProps {
  simulatedZone: ZoneType;
  onToggleZone: () => void;
  onTriggerMissedCheckIn: () => void;
  onResetState: () => void;
  isSosTriggered: boolean;
  missedCheckInAlert: boolean;
  onClearAlert: (type: 'sos' | 'missed') => void;
}

export default function SimulatorControls({
  simulatedZone,
  onToggleZone,
  onTriggerMissedCheckIn,
  onResetState,
  isSosTriggered,
  missedCheckInAlert,
  onClearAlert,
}: SimulatorControlsProps) {
  return (
    <div className="w-full lg:w-80 bg-slate-900 border border-slate-800 text-white rounded-3xl p-6 shadow-2xl flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-indigo-400 flex items-center gap-2">
          <span>🛠️</span> SafeTap Simulator
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Use these developer tools to test different real-life scenarios for the school presentation.
        </p>
      </div>

      <hr className="border-slate-800" />

      {/* GPS Simulation */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          GPS Zone Simulator
        </label>
        <p className="text-xs text-slate-400 leading-relaxed">
          Influences the &quot;Safe Zone Check&quot; when child taps &quot;I&apos;m Home&quot; or &quot;Reached School&quot;.
        </p>
        <button
          onClick={onToggleZone}
          className={`w-full py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-between border ${
            simulatedZone === 'inside'
              ? 'bg-emerald-950/40 border-emerald-500 text-emerald-300 hover:bg-emerald-950/60'
              : 'bg-amber-950/40 border-amber-500 text-amber-300 hover:bg-amber-950/60'
          }`}
        >
          <div className="flex flex-col items-start text-left">
            <span className="text-xs text-slate-400 font-normal">Alex is currently:</span>
            <span className="font-bold">
              {simulatedZone === 'inside' ? '📍 Inside Safe Zone' : '📍 Outside Safe Zone'}
            </span>
          </div>
          <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-300 font-medium border border-slate-700">
            Toggle
          </span>
        </button>
      </div>

      {/* Alert Simulation */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Trigger Parent Alerts
        </label>
        <p className="text-xs text-slate-400 leading-relaxed">
          Simulate a delayed check-in warning to see how the Parent Dashboard notifies.
        </p>
        <button
          onClick={onTriggerMissedCheckIn}
          disabled={missedCheckInAlert}
          className={`w-full py-2.5 px-4 rounded-xl font-medium text-xs transition-all duration-200 border ${
            missedCheckInAlert
              ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
              : 'bg-rose-950/30 border-rose-800/80 text-rose-300 hover:bg-rose-950/50'
          }`}
        >
          🚨 Simulate Missed Check-In
        </button>
      </div>

      {/* Active Alerts Panel */}
      {(isSosTriggered || missedCheckInAlert) && (
        <div className="flex flex-col gap-2 bg-slate-950 p-4 rounded-2xl border border-rose-950/60">
          <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">
            Active Simulator Alerts
          </span>
          <div className="flex flex-col gap-2 mt-1">
            {isSosTriggered && (
              <div className="flex items-center justify-between bg-rose-500/10 p-2 rounded-lg border border-rose-500/25">
                <span className="text-xs text-rose-300 font-medium">🆘 SOS Alarm Active</span>
                <button
                  onClick={() => onClearAlert('sos')}
                  className="text-[10px] bg-rose-900/50 hover:bg-rose-900 border border-rose-500/35 px-2 py-0.5 rounded text-white"
                >
                  Clear
                </button>
              </div>
            )}
            {missedCheckInAlert && (
              <div className="flex items-center justify-between bg-amber-500/10 p-2 rounded-lg border border-amber-500/25">
                <span className="text-xs text-amber-300 font-medium">⏰ Missed Check-In Alert</span>
                <button
                  onClick={() => onClearAlert('missed')}
                  className="text-[10px] bg-amber-900/50 hover:bg-amber-900 border border-amber-500/35 px-2 py-0.5 rounded text-white"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-auto pt-4 border-t border-slate-800 flex flex-col gap-2">
        <button
          onClick={onResetState}
          className="w-full py-2 px-4 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all duration-200"
        >
          🔄 Reset Simulation Data
        </button>
        <p className="text-[10px] text-center text-slate-500 italic mt-1">
          SafeTap Safety Systems Prototype v1.0
        </p>
      </div>
    </div>
  );
}
