'use client';

import React, { useState } from 'react';
import { Reward } from '@/types';

interface RewardsShopProps {
  points: number;
  rewards: Reward[];
  onRedeemReward: (rewardId: string) => void;
}

export default function RewardsShop({ points, rewards, onRedeemReward }: RewardsShopProps) {
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const handleRedeem = (reward: Reward) => {
    if (points >= reward.pointsCost) {
      onRedeemReward(reward.id);
      setSuccessToast(`Redeemed: "${reward.title}"! Enjoy! 🎉`);
      setTimeout(() => {
        setSuccessToast(null);
      }, 3000);
    }
  };

  return (
    <div className="flex flex-col gap-5 flex-1 pb-4">
      
      {/* Success Banner */}
      {successToast && (
        <div className="absolute top-14 left-4 right-4 bg-amber-500 text-white rounded-2xl p-3.5 shadow-lg border border-amber-400 z-50 animate-bounce flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎁</span>
            <div className="flex flex-col">
              <span className="text-xs font-semibold leading-tight">{successToast}</span>
              <span className="text-[10px] text-amber-100 font-medium">Points deducted successfully!</span>
            </div>
          </div>
        </div>
      )}

      {/* Page Title */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-800 dark:text-zinc-100 flex items-center gap-1.5">
          <span>🎁</span> Rewards Shop
        </h2>
        <p className="text-xs text-slate-400 dark:text-zinc-500">
          Redeem your hard-earned points for screen time, dinners, and treats!
        </p>
      </div>

      {/* Points Showcase Card */}
      <div className="bg-gradient-to-tr from-amber-400 to-amber-500 rounded-3xl p-5 text-zinc-950 shadow-xl shadow-amber-500/10 flex flex-col items-center justify-center text-center relative overflow-hidden">
        {/* Decorative background grids */}
        <div className="absolute -left-10 -bottom-10 w-28 h-28 bg-white/10 rounded-full" />
        <div className="absolute -right-10 -top-10 w-28 h-28 bg-white/10 rounded-full" />

        <span className="text-[10px] font-bold text-amber-950 uppercase tracking-widest bg-white/30 px-3 py-1 rounded-full border border-white/20">
          Available Balance
        </span>
        
        <div className="flex items-center gap-1.5 mt-3">
          <span className="text-4xl">🪙</span>
          <h3 className="text-4xl font-black tracking-tight">{points}</h3>
          <span className="text-lg font-bold text-amber-950/80">Pts</span>
        </div>

        <p className="text-xs text-amber-950/70 font-semibold mt-2.5 max-w-[200px]">
          Tap &quot;Redeem&quot; on any rewards card below to claim it instantly.
        </p>
      </div>

      {/* Rewards List */}
      <div className="flex flex-col gap-3">
        <h3 className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider pl-1">
          Available Rewards
        </h3>

        <div className="flex flex-col gap-3">
          {rewards.map((reward) => {
            const canAfford = points >= reward.pointsCost;
            const pointsNeeded = reward.pointsCost - points;

            return (
              <div
                key={reward.id}
                className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 flex items-center justify-between shadow-xs hover:shadow-sm transition-all duration-200"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/40 rounded-xl flex items-center justify-center text-2xl border border-amber-100 dark:border-amber-950">
                    {reward.icon}
                  </div>
                  <div className="flex flex-col items-start text-left">
                    <span className="text-sm font-bold text-slate-800 dark:text-zinc-100">
                      {reward.title}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-zinc-500">
                      {reward.description}
                    </span>
                    {reward.redeemedCount > 0 && (
                      <span className="text-[10px] text-indigo-500 dark:text-indigo-400 font-bold mt-1">
                        Claimed {reward.redeemedCount} times!
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                    {reward.pointsCost} Pts
                  </span>
                  
                  <button
                    onClick={() => handleRedeem(reward)}
                    disabled={!canAfford}
                    className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all duration-200 ${
                      canAfford
                        ? 'bg-amber-500 hover:bg-amber-600 text-zinc-950 cursor-pointer shadow-xs active:scale-95'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed border border-slate-200/50 dark:border-zinc-700/50'
                    }`}
                  >
                    {canAfford ? 'Redeem' : `Need ${pointsNeeded}🪙`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
