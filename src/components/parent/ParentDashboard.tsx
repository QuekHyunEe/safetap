'use client';

import React, { useState } from 'react';
import { ShieldCheck, Zap, Award, Flame, Bell, Check, X, AlertTriangle, UserCheck, VolumeX, ShieldAlert, Sparkles, Share2 } from 'lucide-react';

interface ParentDashboardProps {
  session: any;
  childStats: any;
  latestCheckIn: any;
  pendingApprovals: any[]; // tasks & reward requests
  alerts: any[];
  onApproveChild: (childId: string) => void;
  onApproveRequest: (id: string, type: 'task' | 'reward', status: 'approved' | 'rejected') => void;
  onResolveSOS: () => void;
  isSosTriggered: boolean;
  toastMessage?: any;
}

export function ParentDashboard({
  session,
  childStats = {},
  latestCheckIn = null,
  pendingApprovals = [],
  alerts = [],
  onApproveChild,
  onApproveRequest,
  onResolveSOS,
  isSosTriggered,
}: ParentDashboardProps) {
  const [copyCodeSuccess, setCopyCodeSuccess] = useState(false);

  const inviteCode = session.inviteCode || 'SAFETAP123';

  const handleCopyCode = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(inviteCode);
      setCopyCodeSuccess(true);
      setTimeout(() => setCopyCodeSuccess(false), 2000);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-5 p-5 overflow-y-auto scrollbar-none pb-20 animate-fade-in text-slate-100 relative">
      
      {/* 🚨 SOS SCREEN SIREN TAKEOVER OVERLAY */}
      {isSosTriggered && (
        <div className="absolute inset-0 bg-red-950/95 z-50 flex flex-col items-center justify-center p-6 text-center animate-pulse gap-6">
          <div className="p-6 rounded-full bg-red-900 border border-red-500 text-white animate-bounce shadow-[0_0_50px_rgba(239,68,68,0.7)]">
            <ShieldAlert className="w-16 h-16" />
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-black tracking-widest text-red-200 uppercase">🚨 SOS EMERGENCY 🚨</h2>
            <p className="text-sm text-red-300 font-medium">Child has triggered emergency distress beacon!</p>
          </div>

          <div className="w-full p-4 rounded-2xl bg-black/40 border border-red-500/20 text-xs text-red-300 text-left flex flex-col gap-2">
            <div className="flex justify-between font-bold">
              <span>Latest Coordinates:</span>
              <span className="font-mono">1.3801, 103.8489</span>
            </div>
            <div className="flex justify-between">
              <span>Location:</span>
              <span>Near Nanyang Polytechnic</span>
            </div>
            <div className="flex justify-between">
              <span>Time:</span>
              <span>Just now</span>
            </div>
          </div>

          <button
            onClick={onResolveSOS}
            className="w-full py-4 rounded-2xl bg-white text-red-900 hover:bg-slate-100 active:scale-95 text-sm font-black uppercase tracking-widest transition-all shadow-2xl"
          >
            RESOLVE & CLEAR ALARM
          </button>
        </div>
      )}

      {/* Invite Code Pairing Banner */}
      <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex items-center justify-between shadow-sm">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Family Invite Code</span>
          <span className="text-lg font-black tracking-tight text-purple-400 font-mono select-all">
            {inviteCode}
          </span>
        </div>
        <button
          onClick={handleCopyCode}
          className="p-2 rounded-xl bg-purple-950/40 text-purple-400 border border-purple-500/20 active:scale-90 hover:bg-purple-900/30 transition-all flex items-center gap-1.5 text-xs font-bold"
        >
          <Share2 className="w-3.5 h-3.5" />
          {copyCodeSuccess ? 'Copied' : 'Share'}
        </button>
      </div>

      {/* Child Overview Status Card */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-900/40 border border-slate-800 shadow-md flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-purple-950/60 text-purple-400 flex items-center justify-center font-black border border-purple-500/10">
            C
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-xs text-slate-400 font-bold uppercase">Child Status Overview</span>
            <span className="text-sm font-black text-slate-100 truncate">
              {childStats.name || 'Child Member'}
            </span>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-green-950/60 border border-green-500/20 text-green-400 text-[10px] font-bold">
            Active
          </span>
        </div>

        {/* Dynamic Metric Grid */}
        <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-800/40">
          <div className="flex flex-col items-center">
            <Zap className="w-4 h-4 text-purple-400 fill-purple-400 mb-0.5" />
            <span className="text-[10px] text-slate-500 font-semibold uppercase">Trust</span>
            <span className="text-sm font-black text-slate-200">{childStats.trustScore ?? 98}%</span>
          </div>
          <div className="flex flex-col items-center">
            <Award className="w-4 h-4 text-yellow-500 mb-0.5" />
            <span className="text-[10px] text-slate-500 font-semibold uppercase">Points</span>
            <span className="text-sm font-black text-slate-200">{childStats.points ?? 150}</span>
          </div>
          <div className="flex flex-col items-center">
            <Flame className="w-4 h-4 text-orange-500 fill-orange-500 mb-0.5" />
            <span className="text-[10px] text-slate-500 font-semibold uppercase">Streak</span>
            <span className="text-sm font-black text-slate-200">{childStats.streakCount ?? 5}d</span>
          </div>
        </div>

        {/* Latest Activity Summary */}
        <div className="mt-2 p-3 rounded-2xl bg-slate-950/60 border border-slate-800/60 flex flex-col gap-1 text-[11px]">
          <span className="text-slate-500 font-bold uppercase tracking-wider text-[9px]">Latest check-in:</span>
          {latestCheckIn ? (
            <div className="flex justify-between items-start gap-3">
              <span className="text-slate-300 font-medium leading-relaxed leading-snug">
                {latestCheckIn.text}
              </span>
              <span className="text-slate-500 whitespace-nowrap">{latestCheckIn.timestamp}</span>
            </div>
          ) : (
            <span className="text-slate-600">No check-in recorded for this session.</span>
          )}
        </div>
      </div>

      {/* Pending Approval Requests */}
      <div className="flex flex-col gap-3">
        <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase pl-1">Pending Approvals</h3>
        <div className="flex flex-col gap-3">
          {pendingApprovals.map((req) => (
            <div
              key={req.id}
              className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-4 shadow-sm"
            >
              <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">
                  {req.type === 'child_onboarding' ? 'New Onboarding' : req.type === 'reward' ? 'Redeem request' : 'Goal Approval'}
                </span>
                <span className="text-xs font-bold text-slate-200 truncate">{req.title}</span>
                {req.cost && (
                  <span className="text-[10px] text-yellow-500 font-bold flex items-center gap-1 mt-0.5">
                    <Sparkles className="w-3.5 h-3.5" /> {req.cost} Points cost
                  </span>
                )}
              </div>

              {/* Approval controls */}
              <div className="flex gap-1.5 shrink-0">
                {req.type === 'child_onboarding' ? (
                  <button
                    onClick={() => onApproveChild(req.id)}
                    className="p-2 rounded-xl bg-purple-600 hover:bg-purple-500 active:scale-90 text-white transition-all flex items-center gap-1 text-[10px] font-bold shadow-md shadow-purple-900/30"
                  >
                    <UserCheck className="w-4 h-4" /> Approve
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => onApproveRequest(req.id, req.type, 'approved')}
                      className="p-2 rounded-xl bg-green-950/60 border border-green-500/20 text-green-400 hover:bg-green-900/20 active:scale-90 transition-all"
                      aria-label="Approve"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onApproveRequest(req.id, req.type, 'rejected')}
                      className="p-2 rounded-xl bg-red-950/60 border border-red-500/20 text-red-400 hover:bg-red-900/20 active:scale-90 transition-all"
                      aria-label="Reject"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}

          {pendingApprovals.length === 0 && (
            <div className="py-6 border border-dashed border-slate-800 rounded-3xl text-center text-xs text-slate-500">
              No pending tasks, reward requests, or accounts awaiting approval.
            </div>
          )}
        </div>
      </div>

      {/* Safety Alerts Feed */}
      <div className="flex flex-col gap-3">
        <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase pl-1">Safety Alerts</h3>
        <div className="flex flex-col gap-2">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-3.5 rounded-2xl border flex gap-3 text-xs shadow-sm ${
                alert.severity === 'critical'
                  ? 'bg-red-950/20 border-red-500/20 text-red-300'
                  : alert.severity === 'high'
                  ? 'bg-amber-950/20 border-amber-500/20 text-amber-300'
                  : 'bg-slate-900/60 border-slate-800 text-slate-300'
              }`}
            >
              <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${
                alert.severity === 'critical' ? 'text-red-400' : alert.severity === 'high' ? 'text-amber-400' : 'text-slate-400'
              }`} />
              <div className="flex flex-col gap-0.5">
                <span className="font-bold text-slate-200">{alert.title}</span>
                <span className="text-[10px] leading-relaxed text-slate-400">{alert.message}</span>
                <span className="text-[9px] text-slate-500 mt-1">{alert.timestamp || 'Just now'}</span>
              </div>
            </div>
          ))}

          {alerts.length === 0 && (
            <div className="py-6 border border-dashed border-slate-800 rounded-3xl text-center text-xs text-slate-500">
              No alerts logged. All family members are safe.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
