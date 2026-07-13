'use client';

import React from 'react';
import { Award, Lock, Sparkles, Send, Clock, CheckCircle, XCircle } from 'lucide-react';

interface ChildRewardsProps {
  session: any;
  rewardsCatalog: any[];
  rewardRequests: any[];
  onRequestReward: (rewardId: string, title: string, cost: number) => void;
}

export function ChildRewards({
  session,
  rewardsCatalog = [],
  rewardRequests = [],
  onRequestReward,
}: ChildRewardsProps) {
  // Default mocks if none exists in catalog
  const defaultCatalog = [
    { id: 'r1', title: 'Extra 15m Screen Time', description: 'Get 15 extra minutes on your tablet or computer.', points_cost: 100, icon: '📱' },
    { id: 'r2', title: 'Choose Dinner Menu', description: 'Choose whatever you want to eat for dinner tonight.', points_cost: 150, icon: '🍕' },
    { id: 'r3', title: 'Ice Cream Cup Treat', description: 'Redeem points for an ice cream cone at the parlor.', points_cost: 50, icon: '🍦' },
    { id: 'r4', title: '30m Late Bedtime', description: 'Stay up 30 minutes past your normal sleep schedule.', points_cost: 200, icon: '🌙' },
  ];

  const catalog = rewardsCatalog.length > 0 ? rewardsCatalog : defaultCatalog;
  const childPoints = session.points ?? 120;

  return (
    <div className="flex-1 flex flex-col gap-5 p-5 overflow-y-auto scrollbar-none pb-20 animate-fade-in text-slate-100">
      {/* Wallet Balance Display */}
      <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-yellow-950/60 border border-yellow-500/30 text-yellow-400">
            <Award className="w-5 h-5 fill-yellow-500" />
          </div>
          <div>
            <h4 className="text-xs text-slate-400 font-bold uppercase tracking-wider">Points Wallet</h4>
            <span className="text-lg font-black text-slate-200">{childPoints} Accumulated Points</span>
          </div>
        </div>
      </div>

      {/* Rewards Catalog */}
      <div className="flex flex-col gap-3">
        <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase pl-1">Rewards Shop</h3>
        <div className="flex flex-col gap-3.5">
          {catalog.map((item) => {
            const hasEnough = childPoints >= item.points_cost;
            const hasRequested = rewardRequests.some(
              (req) => req.reward_id === item.id && req.status === 'pending'
            );

            return (
              <div
                key={item.id}
                className="p-4 rounded-3xl bg-slate-900/50 border border-slate-800 flex items-center gap-4 transition-all shadow-sm"
              >
                {/* Icon Emoji */}
                <div className="w-12 h-12 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-2xl shadow-inner select-none">
                  {item.icon || '🎁'}
                </div>

                {/* Info */}
                <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                  <span className="text-xs font-bold text-slate-200 truncate">{item.title}</span>
                  <span className="text-[10px] text-slate-400 truncate w-full">{item.description}</span>
                  <div className="flex items-center gap-1 mt-1">
                    <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                    <span className="text-xs font-black text-yellow-400">{item.points_cost} Points</span>
                  </div>
                </div>

                {/* Redeem Trigger */}
                {hasRequested ? (
                  <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[10px] font-bold text-amber-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Pending
                  </div>
                ) : (
                  <button
                    onClick={() => onRequestReward(item.id, item.title, item.points_cost)}
                    disabled={!hasEnough}
                    className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 active:scale-95 transition-all select-none ${
                      hasEnough
                        ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-[0_4px_12px_rgba(147,51,234,0.3)]'
                        : 'bg-slate-950 border border-slate-900 text-slate-600 cursor-not-allowed active:scale-100'
                    }`}
                  >
                    {!hasEnough && <Lock className="w-3 h-3 text-slate-700" />}
                    Redeem
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Requests list */}
      {rewardRequests.length > 0 && (
        <div className="flex flex-col gap-3 pt-4">
          <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase pl-1">Recent Requests</h3>
          <div className="flex flex-col gap-2">
            {rewardRequests.map((req) => (
              <div
                key={req.id}
                className="p-3 rounded-2xl bg-slate-900/30 border border-slate-800/60 flex items-center justify-between text-xs"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold text-slate-300">
                    {req.reward_catalog?.title || req.title || 'Reward Request'}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Cost: {req.points_cost} points
                  </span>
                </div>

                {/* Status badges */}
                {req.status === 'pending' && (
                  <span className="px-2 py-1 rounded-lg bg-amber-950/40 text-amber-400 border border-amber-500/20 text-[9px] font-bold uppercase">
                    Pending
                  </span>
                )}
                {req.status === 'approved' && (
                  <span className="px-2 py-1 rounded-lg bg-green-950/40 text-green-400 border border-green-500/20 text-[9px] font-bold uppercase flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Approved
                  </span>
                )}
                {req.status === 'rejected' && (
                  <span className="px-2 py-1 rounded-lg bg-red-950/40 text-red-400 border border-red-500/20 text-[9px] font-bold uppercase flex items-center gap-1">
                    <XCircle className="w-3 h-3" /> Rejected
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
