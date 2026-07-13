'use client';

import React, { useState } from 'react';
import { Plus, Trash2, MapPin, ListTodo, Gift, History, CalendarDays, Search, HelpCircle, HeartPulse, Clock } from 'lucide-react';

interface ParentLogsProps {
  destinations: any[];
  tasks: any[];
  rewardsCatalog: any[];
  activityLogs: any[];
  sickDays: any[];
  onAddDestination: (name: string, postalCode: string, radius: number) => Promise<boolean>;
  onDeleteDestination: (id: string) => void;
  onAddTask: (title: string, points: number, description: string) => void;
  onDeleteTask: (id: string) => void;
  onAddRewardCatalog: (title: string, pointsCost: number, description: string, icon: string) => void;
  onDeleteRewardCatalog: (id: string) => void;
  onAddSickDay: (startDate: string, endDate: string, reason: string) => void;
}

export function ParentLogs({
  destinations = [],
  tasks = [],
  rewardsCatalog = [],
  activityLogs = [],
  sickDays = [],
  onAddDestination,
  onDeleteDestination,
  onAddTask,
  onDeleteTask,
  onAddRewardCatalog,
  onDeleteRewardCatalog,
  onAddSickDay,
}: ParentLogsProps) {
  const [activeSection, setActiveSection] = useState<'destinations' | 'tasks' | 'rewards' | 'sickdays' | 'logs'>('destinations');

  // Destination Form Local States
  const [destName, setDestName] = useState('');
  const [destPostal, setDestPostal] = useState('');
  const [destRadius, setDestRadius] = useState(100);
  const [destLoading, setDestLoading] = useState(false);
  const [destError, setDestError] = useState('');

  // Task Form Local States
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPoints, setTaskPoints] = useState(20);
  const [taskDesc, setTaskDesc] = useState('');

  // Reward Form Local States
  const [rewTitle, setRewTitle] = useState('');
  const [rewPoints, setRewPoints] = useState(100);
  const [rewDesc, setRewDesc] = useState('');
  const [rewIcon, setRewIcon] = useState('📱');

  // Sick Day Form Local States
  const [sickStart, setSickStart] = useState('');
  const [sickEnd, setSickEnd] = useState('');
  const [sickReason, setSickReason] = useState('');

  // Submit Destination
  const handleDestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destName || !destPostal) {
      setDestError('Name and postal code are required.');
      return;
    }
    setDestError('');
    setDestLoading(true);
    const success = await onAddDestination(destName, destPostal, Number(destRadius));
    setDestLoading(false);
    if (success) {
      setDestName('');
      setDestPostal('');
      setDestRadius(100);
    } else {
      setDestError('Failed to resolve Singapore postal code. Check and try again.');
    }
  };

  // Submit Task
  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle) return;
    onAddTask(taskTitle, Number(taskPoints), taskDesc);
    setTaskTitle('');
    setTaskDesc('');
    setTaskPoints(20);
  };

  // Submit Reward Catalog
  const handleRewardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rewTitle) return;
    onAddRewardCatalog(rewTitle, Number(rewPoints), rewDesc, rewIcon);
    setRewTitle('');
    setRewDesc('');
    setRewPoints(100);
    setRewIcon('📱');
  };

  // Submit Sick Day
  const handleSickDaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sickStart || !sickEnd) return;
    onAddSickDay(sickStart, sickEnd, sickReason);
    setSickStart('');
    setSickEnd('');
    setSickReason('');
  };

  return (
    <div className="flex-1 flex flex-col gap-4 p-5 overflow-y-auto scrollbar-none pb-20 animate-fade-in text-slate-100">
      
      {/* Tab Selectors Stack */}
      <div className="flex bg-slate-900/60 p-1 rounded-2xl border border-slate-800 scrollbar-none overflow-x-auto gap-1">
        <button
          onClick={() => setActiveSection('destinations')}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeSection === 'destinations' ? 'bg-purple-900/80 text-purple-200 shadow-sm' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          Destinations
        </button>
        <button
          onClick={() => setActiveSection('tasks')}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeSection === 'tasks' ? 'bg-purple-900/80 text-purple-200 shadow-sm' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          Tasks
        </button>
        <button
          onClick={() => setActiveSection('rewards')}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeSection === 'rewards' ? 'bg-purple-900/80 text-purple-200 shadow-sm' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          Rewards Catalog
        </button>
        <button
          onClick={() => setActiveSection('sickdays')}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeSection === 'sickdays' ? 'bg-purple-900/80 text-purple-200 shadow-sm' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          Sick Days
        </button>
        <button
          onClick={() => setActiveSection('logs')}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeSection === 'logs' ? 'bg-purple-900/80 text-purple-200 shadow-sm' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          Activity Logs
        </button>
      </div>

      {/* SECTION 1: DESTINATIONS MANAGER */}
      {activeSection === 'destinations' && (
        <div className="flex flex-col gap-4">
          {/* Add Form */}
          <form onSubmit={handleDestSubmit} className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col gap-3 shadow-sm">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-purple-400" /> Add GPS Destination
            </h3>
            
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Destination Name</label>
              <input
                type="text"
                value={destName}
                onChange={(e) => setDestName(e.target.value)}
                placeholder="e.g. School, Home, Tuition"
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">SG Postal Code</label>
                <input
                  type="text"
                  maxLength={6}
                  value={destPostal}
                  onChange={(e) => setDestPostal(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 569830"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Radius (Meters)</label>
                <select
                  value={destRadius}
                  onChange={(e) => setDestRadius(Number(e.target.value))}
                  className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-purple-600"
                >
                  <option value={50}>50m (Tight)</option>
                  <option value={100}>100m (Standard)</option>
                  <option value={150}>150m (Medium)</option>
                  <option value={200}>200m (Wide)</option>
                </select>
              </div>
            </div>

            {destError && <span className="text-[10px] text-red-400 font-bold px-1">{destError}</span>}

            <button
              type="submit"
              disabled={destLoading}
              className="py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 active:scale-95 text-xs font-black uppercase text-white transition-all mt-1 disabled:opacity-50"
            >
              {destLoading ? 'Resolving Coordinates...' : 'Create Destination'}
            </button>
          </form>

          {/* List */}
          <div className="flex flex-col gap-2">
            {destinations.map((dest) => (
              <div key={dest.id} className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-xl bg-purple-950/40 border border-purple-500/20 text-purple-400 shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-xs font-bold text-slate-200">{dest.name}</span>
                    <span className="text-[9px] text-slate-500 font-mono truncate">
                      Postal: {dest.postal_code} | Radius: {dest.radius_meters}m
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => onDeleteDestination(dest.id)}
                  className="p-2 rounded-lg border border-slate-800 text-slate-500 hover:text-red-400 active:scale-90 transition-all shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {destinations.length === 0 && (
              <div className="py-8 border border-dashed border-slate-800 rounded-3xl text-center text-xs text-slate-500">
                No GPS destinations defined. Add one above using a Singapore postal code.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: TASKS EDITOR */}
      {activeSection === 'tasks' && (
        <div className="flex flex-col gap-4">
          <form onSubmit={handleTaskSubmit} className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col gap-3 shadow-sm">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-purple-400" /> Create Assigned Task
            </h3>
            
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Task Title</label>
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="e.g. Wash your dishes, Clean your room"
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1 col-span-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Description</label>
                <input
                  type="text"
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="e.g. Put plates in the rack and wipe counter"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600"
                />
              </div>

              <div className="flex flex-col gap-1 col-span-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Points Reward Value</label>
                <input
                  type="number"
                  value={taskPoints}
                  onChange={(e) => setTaskPoints(Number(e.target.value))}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-600"
                />
              </div>
            </div>

            <button
              type="submit"
              className="py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 active:scale-95 text-xs font-black uppercase text-white transition-all mt-1"
            >
              Add Task
            </button>
          </form>

          {/* List */}
          <div className="flex flex-col gap-2">
            {tasks.map((task) => (
              <div key={task.id} className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-xl bg-purple-950/40 border border-purple-500/20 text-purple-400 shrink-0">
                    <ListTodo className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-xs font-bold text-slate-200">{task.title}</span>
                    <span className="text-[9px] text-slate-500 font-semibold uppercase">
                      Reward: {task.points} pts | Status: {task.approval_status}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => onDeleteTask(task.id)}
                  className="p-2 rounded-lg border border-slate-800 text-slate-500 hover:text-red-400 active:scale-90 transition-all shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {tasks.length === 0 && (
              <div className="py-8 border border-dashed border-slate-800 rounded-3xl text-center text-xs text-slate-500">
                No active tasks created. Create tasks for your child to complete.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: REWARDS CATALOG */}
      {activeSection === 'rewards' && (
        <div className="flex flex-col gap-4">
          <form onSubmit={handleRewardSubmit} className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col gap-3 shadow-sm">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-purple-400" /> Add Catalog Reward
            </h3>

            <div className="grid grid-cols-4 gap-3">
              <div className="flex flex-col gap-1 col-span-3">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Reward Title</label>
                <input
                  type="text"
                  value={rewTitle}
                  onChange={(e) => setRewTitle(e.target.value)}
                  placeholder="e.g. extra tablet playtime"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Emoji</label>
                <input
                  type="text"
                  maxLength={2}
                  value={rewIcon}
                  onChange={(e) => setRewIcon(e.target.value)}
                  placeholder="📱"
                  className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-center text-slate-200 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Description</label>
              <input
                type="text"
                value={rewDesc}
                onChange={(e) => setRewDesc(e.target.value)}
                placeholder="Brief catalog description detail"
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Points Cost</label>
              <input
                type="number"
                value={rewPoints}
                onChange={(e) => setRewPoints(Number(e.target.value))}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 active:scale-95 text-xs font-black uppercase text-white transition-all mt-1"
            >
              Add Reward Item
            </button>
          </form>

          {/* List */}
          <div className="flex flex-col gap-2">
            {rewardsCatalog.map((rew) => (
              <div key={rew.id} className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl filter drop-shadow-sm select-none">{rew.icon || '🎁'}</span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-xs font-bold text-slate-200 truncate">{rew.title}</span>
                    <span className="text-[9px] text-slate-500 font-semibold uppercase">
                      Cost: {rew.points_cost} pts
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => onDeleteRewardCatalog(rew.id)}
                  className="p-2 rounded-lg border border-slate-800 text-slate-500 hover:text-red-400 active:scale-90 transition-all shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 4: SICK DAYS */}
      {activeSection === 'sickdays' && (
        <div className="flex flex-col gap-4">
          <form onSubmit={handleSickDaySubmit} className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col gap-3 shadow-sm">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <HeartPulse className="w-4 h-4 text-purple-400" /> Setup Sick Day Period
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Start Date</label>
                <input
                  type="date"
                  value={sickStart}
                  onChange={(e) => setSickStart(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">End Date</label>
                <input
                  type="date"
                  value={sickEnd}
                  onChange={(e) => setSickEnd(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Reason / Notes</label>
              <input
                type="text"
                value={sickReason}
                onChange={(e) => setSickReason(e.target.value)}
                placeholder="e.g. Catching flu, fever (excuses habits)"
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 active:scale-95 text-xs font-black uppercase text-white transition-all mt-1"
            >
              Add Excused Period
            </button>
          </form>

          {/* List */}
          <div className="flex flex-col gap-2">
            {sickDays.map((day) => (
              <div key={day.id} className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col gap-1">
                <div className="flex justify-between items-center text-xs font-bold text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="w-4 h-4 text-purple-400" />
                    Excused Sick Days
                  </span>
                  <span className="text-[9px] text-slate-500 font-mono">
                    {day.start_date} to {day.end_date}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 italic pl-5">
                  &ldquo;{day.reason || 'Sick/Flu'}&rdquo;
                </span>
              </div>
            ))}

            {sickDays.length === 0 && (
              <div className="py-8 border border-dashed border-slate-800 rounded-3xl text-center text-xs text-slate-500">
                No sick days logged. Child is healthy!
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 5: ACTIVITY TIMELINE LOGS */}
      {activeSection === 'logs' && (
        <div className="flex flex-col gap-3">
          <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase pl-1">Activity Log History</h3>
          <div className="flex flex-col gap-2 bg-slate-900/40 border border-slate-800 rounded-3xl p-4 min-h-[200px]">
            {activityLogs.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-600 gap-2 py-10 text-center text-xs">
                <History className="w-6 h-6 text-slate-700" />
                <span>No check-in logs or activity history recorded yet.</span>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {activityLogs.map((log) => {
                  const isPoints = log.pointsGained !== 0;

                  return (
                    <div
                      key={log.id}
                      className="flex items-start justify-between gap-3 text-xs pb-3 border-b border-slate-800/40 last:border-0 last:pb-0"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="font-bold text-slate-200 leading-snug">
                          {log.text}
                        </span>
                        <span className="text-[9px] text-slate-500 font-medium flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-600" />
                          {log.timestamp}
                        </span>
                      </div>

                      {isPoints && (
                        <span
                          className={`text-[10px] font-black tracking-tight whitespace-nowrap pl-2 ${
                            log.pointsGained > 0 ? 'text-green-400' : 'text-red-400'
                          }`}
                        >
                          {log.pointsGained > 0 ? `+${log.pointsGained}` : log.pointsGained} pts
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
