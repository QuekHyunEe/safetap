'use client';

import React, { useState } from 'react';
import { CalendarRange, Sparkles, Check, Flame, Trophy } from 'lucide-react';

interface ChildHabitsProps {
  session: any;
  habits: any[];
  onLogHabit: (habitId: string, title: string, points: number) => void;
  loggedHabitsToday: string[]; // habitIds completed today
}

export function ChildHabits({ session, habits = [], onLogHabit, loggedHabitsToday = [] }: ChildHabitsProps) {
  // Mock fallback list if none exists in database
  const defaultHabits = [
    { id: 'h1', title: 'Pack School Bag', description: 'Pack books, water bottle, and pencil case before bed.', points: 5 },
    { id: 'h2', title: 'Brush Teeth Twice', description: 'Brush thoroughly morning and night.', points: 3 },
    { id: 'h3', title: 'Read a Book for 20m', description: 'Read a book of your choice to cultivate habits.', points: 10 },
  ];

  const activeHabits = habits.length > 0 ? habits : defaultHabits;

  // Render weekdays helper
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  
  // Simulated completed days matching week days for visual delight
  const mockWeeklyStreak: Record<string, string[]> = {
    h1: ['Mon', 'Tue', 'Wed'],
    h2: ['Mon', 'Tue', 'Wed', 'Thu'],
    h3: ['Tue', 'Wed'],
  };

  return (
    <div className="flex-1 flex flex-col gap-5 p-5 overflow-y-auto scrollbar-none pb-20 animate-fade-in text-slate-100">
      {/* Habit Streak Metric */}
      <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-orange-950/60 border border-orange-500/30 text-orange-400">
            <Flame className="w-5 h-5 fill-orange-500" />
          </div>
          <div>
            <h4 className="text-xs text-slate-400 font-bold uppercase tracking-wider">Habits Habit Streak</h4>
            <span className="text-lg font-black text-slate-200">5-Day Active Streak</span>
          </div>
        </div>
        <div className="p-2 bg-slate-950 border border-slate-800 rounded-xl flex items-center gap-1">
          <Trophy className="w-4 h-4 text-yellow-400" />
          <span className="text-xs font-bold text-slate-300">+25 Streak Bonus</span>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase pl-1">Daily Habit Checklist</h3>

        {activeHabits.map((habit) => {
          const isCompletedToday = loggedHabitsToday.includes(habit.id);
          const historyDays = mockWeeklyStreak[habit.id] || ['Mon'];
          
          return (
            <div
              key={habit.id}
              className={`p-4 rounded-3xl border transition-all flex flex-col gap-4 shadow-sm ${
                isCompletedToday
                  ? 'bg-purple-950/20 border-purple-500/20'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-800/80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5 flex-1">
                  <span className="text-[13px] font-bold text-slate-200">{habit.title}</span>
                  <span className="text-xs text-slate-400 leading-relaxed">{habit.description}</span>
                </div>
                
                {/* Completed Checkbox */}
                <button
                  onClick={() => !isCompletedToday && onLogHabit(habit.id, habit.title, habit.points)}
                  disabled={isCompletedToday}
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center border transition-all active:scale-90 ${
                    isCompletedToday
                      ? 'bg-purple-600 border-purple-500 text-white'
                      : 'border-slate-800 bg-slate-950 text-transparent hover:border-purple-500/50 hover:text-purple-500/20'
                  }`}
                >
                  <Check className="w-5 h-5" strokeWidth={3} />
                </button>
              </div>

              {/* Weekly Progress indicator */}
              <div className="flex flex-col gap-2 pt-3 border-t border-slate-800/60">
                <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  <span>Weekly Logs</span>
                  <span className="text-purple-400 font-bold">+{habit.points} pts / completion</span>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {weekdays.map((day) => {
                    const todayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
                    const isCompleted = historyDays.includes(day) || (day === todayName && isCompletedToday);
                    const isToday = day === todayName;

                    return (
                      <div
                        key={day}
                        className={`flex flex-col items-center py-1.5 rounded-lg border text-[9px] font-bold ${
                          isCompleted
                            ? 'bg-purple-950/30 border-purple-500/30 text-purple-400'
                            : isToday
                            ? 'bg-slate-950 border-slate-700 text-slate-400'
                            : 'bg-slate-950/20 border-slate-900/60 text-slate-600'
                        }`}
                      >
                        <span>{day}</span>
                        <div
                          className={`w-1.5 h-1.5 rounded-full mt-1 ${
                            isCompleted ? 'bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.6)]' : 'bg-transparent'
                          }`}
                        ></div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
