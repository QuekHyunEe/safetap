"use client";

import React from "react";
import { Check, Calendar, Trophy, Lock, ShieldCheck, Flame, Compass } from "lucide-react";

interface WeeklyCheckIn {
  day: string;
  checkedIn: boolean;
  label: string;
}

interface HabitTrackerProps {
  weeklyCheckIns: WeeklyCheckIn[];
  streak: number;
  points: number;
  badges: string[];
}

export default function HabitTracker({
  weeklyCheckIns,
  streak,
  points,
  badges,
}: HabitTrackerProps) {
  const completedCount = weeklyCheckIns.filter((d) => d.checkedIn).length;
  const progressPercent = Math.round((completedCount / weeklyCheckIns.length) * 100);

  // Badge list with unlock rules matching our gamification state
  const badgeList = [
    {
      id: "Safety Starter",
      title: "Safety Starter",
      desc: "Earned by making your first check-in.",
      icon: ShieldCheck,
      color: "text-emerald-400 border-emerald-500/20 bg-emerald-500/5",
      iconBg: "bg-emerald-500/20",
      rule: "Check in 1 time",
      isUnlocked: badges.includes("Safety Starter"),
    },
    {
      id: "3-Day Streak",
      title: "3-Day Streak",
      desc: "Maintain a safety check-in streak of 3 days.",
      icon: Flame,
      color: "text-orange-400 border-orange-500/20 bg-orange-500/5",
      iconBg: "bg-orange-500/20",
      rule: "Reach a 3-day streak",
      isUnlocked: badges.includes("3-Day Streak") || streak >= 3,
    },
    {
      id: "Responsible Explorer",
      title: "Responsible Explorer",
      desc: "Accumulate 100 points by practicing safety.",
      icon: Compass,
      color: "text-indigo-400 border-indigo-500/20 bg-indigo-500/5",
      iconBg: "bg-indigo-500/20",
      rule: "Earn 100 points total",
      isUnlocked: badges.includes("Responsible Explorer") || points >= 100,
    },
  ];

  return (
    <div className="flex-1 flex flex-col p-5 overflow-y-auto pb-24 select-none">
      {/* Title */}
      <div className="mb-5">
        <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">Streaks & Badges</span>
        <h1 className="text-2xl font-extrabold text-slate-100 mt-0.5">Habit Tracker</h1>
      </div>

      {/* Week Progress Tracker */}
      <div className="glass-panel rounded-2xl p-4.5 border border-slate-800 shadow-md mb-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-extrabold text-slate-200 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-indigo-400" /> Weekly Check-In
          </h2>
          <span className="text-xs font-extrabold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-md">
            {completedCount}/{weeklyCheckIns.length} Days
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-900 rounded-full h-2.5 mb-4.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-indigo-500 to-violet-500 h-2.5 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {weeklyCheckIns.map((dayData) => (
            <div key={dayData.day} className="flex flex-col items-center">
              <span className="text-[10px] text-slate-400 font-bold mb-1.5">{dayData.label}</span>
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-300 ${
                  dayData.checkedIn
                    ? "bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border-indigo-500 text-indigo-400 shadow-md shadow-indigo-950/30 scale-105"
                    : "bg-slate-900/50 border-slate-800 text-slate-600"
                }`}
              >
                {dayData.checkedIn ? (
                  <Check className="w-4 h-4 stroke-[3px]" />
                ) : (
                  <span className="text-[10px] font-bold text-slate-500">{dayData.day}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats Summary Panel */}
      <div className="glass-card rounded-2xl p-4 flex items-center justify-between border border-slate-800/60 shadow-sm mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-400 border border-amber-500/20">
            <Flame className="w-5 h-5 fill-amber-500/10" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Current Streak</span>
            <span className="text-sm font-extrabold text-slate-200 mt-0.5 block">{streak} Days Row</span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Badges Unlocked</span>
          <span className="text-sm font-extrabold text-amber-400 mt-0.5 block">
            {badgeList.filter((b) => b.isUnlocked).length} / {badgeList.length}
          </span>
        </div>
      </div>

      {/* Badges Section */}
      <div className="flex-1">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 pl-1 flex items-center gap-1.5">
          <Trophy className="w-3.5 h-3.5 text-amber-400" /> Earned Badges
        </h2>

        <div className="flex flex-col gap-3">
          {badgeList.map((badge) => {
            const BadgeIcon = badge.icon;
            return (
              <div
                key={badge.title}
                className={`glass-panel border rounded-2xl p-4 flex items-start gap-4 transition-all duration-300 relative overflow-hidden ${
                  badge.isUnlocked
                    ? badge.color
                    : "opacity-40 border-slate-800 bg-slate-950/20 text-slate-500"
                }`}
              >
                {/* Visual indicator for lock state */}
                {!badge.isUnlocked && (
                  <div className="absolute top-3 right-3 text-slate-600 bg-slate-900 border border-slate-800 p-1 rounded-md">
                    <Lock className="w-3 h-3" />
                  </div>
                )}

                {/* Badge Icon */}
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 border ${
                    badge.isUnlocked
                      ? `${badge.iconBg} border-white/5`
                      : "bg-slate-900 border-slate-800"
                  }`}
                >
                  <BadgeIcon className={`w-6 h-6 stroke-[2px] ${badge.isUnlocked ? "" : "text-slate-600"}`} />
                </div>

                {/* Badge details */}
                <div className="text-left pr-4">
                  <h3
                    className={`text-sm font-extrabold tracking-wide ${
                      badge.isUnlocked ? "text-slate-100" : "text-slate-500"
                    }`}
                  >
                    {badge.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{badge.desc}</p>
                  <div className="mt-2.5 inline-flex items-center gap-1 bg-slate-950/40 border border-white/5 px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wide uppercase text-slate-400">
                    Requirement: {badge.rule}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
