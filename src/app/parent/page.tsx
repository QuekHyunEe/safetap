'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import Link from 'next/link';
import ParentHeader from '@/components/ParentHeader';

interface ChildStats {
  child_id: string;
  full_name: string;
  points: number;
  streak_count: number;
  trust_score: number;
  false_attempt_count: number;
  latest_status?: string;
  last_check_in_time?: string;
}

interface Alert {
  id: string;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface ActivityLog {
  id: string;
  created_at: string;
  status: string;
  check_in_type: string;
  verification_status: 'verified' | 'rejected' | 'unverified';
  points_awarded: number;
  distance_meters?: number;
  child_name: string;
}

interface PendingRequest {
  id: string;
  child_id: string;
  points_cost: number;
  requested_at: string;
  status: string;
  reward_catalog: {
    title: string;
  } | null;
  profiles: {
    full_name: string;
  } | null;
}

export default function ParentDashboard() {
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [children, setChildren] = useState<ChildStats[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [requests, setRequests] = useState<PendingRequest[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    try {
      // 1. Resolve Family and Invite Code
      const { data: membership } = await supabase
        .from('family_members')
        .select('family_id')
        .eq('user_id', user.id)
        .single();

      if (!membership) {
        setErrorMsg('No family group has been linked yet.');
        setIsLoading(false);
        return;
      }

      const { data: family } = await supabase
        .from('families')
        .select('family_name, invite_code')
        .eq('id', membership.family_id)
        .single();

      if (family) {
        setFamilyName(family.family_name);
        setInviteCode(family.invite_code);
      }

      // 2. Resolve Children & Stats
      const { data: childMembers } = await supabase
        .from('family_members')
        .select('user_id')
        .eq('family_id', membership.family_id)
        .eq('role', 'child');

      const childrenList: ChildStats[] = [];

      if (childMembers && childMembers.length > 0) {
        const childIds = childMembers.map((m) => m.user_id);
        
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', childIds);

        const { data: stats } = await supabase
          .from('child_stats')
          .select('*')
          .in('child_id', childIds);

        if (profiles) {
          profiles.forEach((p) => {
            const s = stats?.find((st) => st.child_id === p.id);
            childrenList.push({
              child_id: p.id,
              full_name: p.full_name,
              points: s?.points || 0,
              streak_count: s?.streak_count || 0,
              trust_score: s?.trust_score || 100,
              false_attempt_count: s?.false_attempt_count || 0,
            });
          });
        }
      }

      // 3. Resolve Recent Activity logs
      const { data: rawLogs } = await supabase
        .from('check_ins')
        .select('id, created_at, check_in_type, verification_status, points_awarded, distance_meters, message, child_id')
        .eq('family_id', membership.family_id)
        .order('created_at', { ascending: false })
        .limit(10);

      const mappedLogs: ActivityLog[] = [];
      if (rawLogs) {
        rawLogs.forEach((l) => {
          const c = childrenList.find((ch) => ch.child_id === l.child_id);
          mappedLogs.push({
            id: l.id,
            created_at: l.created_at,
            status: l.message || l.check_in_type,
            check_in_type: l.check_in_type,
            verification_status: l.verification_status as any,
            points_awarded: l.points_awarded,
            distance_meters: l.distance_meters,
            child_name: c?.full_name || 'Child',
          });

          // Set latest status on ChildStats metadata
          const childStatIdx = childrenList.findIndex((ch) => ch.child_id === l.child_id);
          if (childStatIdx !== -1 && !childrenList[childStatIdx].latest_status) {
            childrenList[childStatIdx].latest_status = l.message || l.check_in_type;
            childrenList[childStatIdx].last_check_in_time = new Date(l.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          }
        });
      }

      setChildren(childrenList);
      setLogs(mappedLogs);

      // 4. Resolve Active Alerts
      const { data: rawAlerts } = await supabase
        .from('alerts')
        .select('*')
        .eq('family_id', membership.family_id)
        .eq('is_read', false)
        .order('created_at', { ascending: false });

      if (rawAlerts) {
        setAlerts(rawAlerts as Alert[]);
      }

      // 5. Resolve Pending Reward Requests
      const { data: reqData } = await supabase
        .from('reward_requests')
        .select('id, child_id, points_cost, requested_at, status, reward_catalog(title), profiles:child_id(full_name)')
        .eq('family_id', membership.family_id)
        .eq('status', 'pending')
        .order('requested_at', { ascending: false });
      if (reqData) {
        setRequests(reqData as any);
      }

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to refresh dashboard stats.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResolveAlert = async (alertId: string) => {
    const { error } = await supabase
      .from('alerts')
      .update({ is_read: true })
      .eq('id', alertId);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  };

  const handleReviewRequest = async (requestId: string, action: 'approve' | 'reject') => {
    setIsActionLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/rewards/approve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requestId, action }),
      });

      const data = await res.json();

      if (data.error) {
        throw new Error(data.error);
      }

      setRequests((prev) => prev.filter((r) => r.id !== requestId));
      fetchDashboardData(); // Refresh children stats (points balance)

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to review request.');
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto flex flex-col gap-6">
        
        {/* Navigation Header */}
        <ParentHeader activePage="dashboard" />

        {errorMsg && (
          <div className="bg-rose-500/10 border border-rose-500/35 p-3 rounded-2xl text-xs text-rose-400 font-medium text-center">
            ⚠️ {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Children and Invite Code (Left) */}
          <div className="lg:col-span-1 flex flex-col gap-6">
            
            {/* Child Profile Cards Summary */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-4">
              <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider pl-1">
                Children Status
              </h2>

              {isLoading ? (
                <div className="flex items-center justify-center py-10">
                  <span className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : children.length === 0 ? (
                <div className="text-center text-xs text-slate-500 py-6 border border-dashed border-slate-800 rounded-2xl">
                  No children accounts linked. Share the invite code below to get started!
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {children.map((child) => (
                    <div
                      key={child.child_id}
                      className="bg-slate-950 border border-slate-850 p-3.5 rounded-2xl flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-100">{child.full_name}</span>
                        <span
                          className={`text-[9px] font-bold border px-2 py-0.5 rounded-md ${
                            child.trust_score >= 80
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                              : child.trust_score >= 50
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                              : 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                          }`}
                        >
                          Trust: {child.trust_score}%
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400">
                        <div className="bg-slate-900 p-2 rounded-xl text-left">
                          <span className="block text-[8px] text-slate-500 font-bold uppercase">Points Balance</span>
                          <span className="font-extrabold text-amber-300 mt-0.5 block">🪙 {child.points} Pts</span>
                        </div>
                        <div className="bg-slate-900 p-2 rounded-xl text-left">
                          <span className="block text-[8px] text-slate-500 font-bold uppercase">Active Streak</span>
                          <span className="font-extrabold text-emerald-400 mt-0.5 block">⚡ {child.streak_count} Days</span>
                        </div>
                      </div>

                      {child.latest_status && (
                        <div className="border-t border-slate-900 pt-2 flex items-center justify-between text-[9px] text-slate-500">
                          <span className="truncate max-w-[140px]">Last: {child.latest_status}</span>
                          <span>{child.last_check_in_time}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Safety Map Preview Widget */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-3 text-left">
              <div className="flex items-center justify-between pl-1">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Safety Map Preview
                </span>
                <Link href="/parent/map" className="text-xs text-indigo-400 font-bold hover:underline">
                  Open Map →
                </Link>
              </div>
              <div className="h-36 bg-slate-950 border border-slate-850 rounded-2xl overflow-hidden flex items-center justify-center relative">
                <div className="absolute inset-0 bg-indigo-950/10 backdrop-blur-2xs flex flex-col items-center justify-center p-3 text-center">
                  <span className="text-xl mb-1">🗺️</span>
                  <span className="text-[10px] font-bold text-slate-300">Live Coordinate Monitoring</span>
                  <span className="text-[8px] text-slate-500 mt-0.5">Click upper right link to view live geo overlays.</span>
                </div>
              </div>
            </div>

            {/* Invite Code display */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-3 text-left">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block font-mono">Invite Code</span>
              <div className="bg-slate-950 border border-slate-850 p-2.5 rounded-xl flex items-center justify-between">
                <span className="text-base font-extrabold tracking-widest text-indigo-400">{inviteCode || '------'}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(inviteCode);
                    alert('Invite code copied!');
                  }}
                  className="text-[9px] bg-indigo-900/30 text-indigo-300 border border-indigo-500/25 px-2.5 py-1 rounded transition"
                >
                  Copy
                </button>
              </div>
            </div>

          </div>

          {/* Active Alerts & Activity logs & Pending rewards (Right) */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            
            {/* Safety Alerts Area */}
            {alerts.length > 0 && (
              <div className="bg-slate-900 border border-rose-950 rounded-3xl p-5 shadow flex flex-col gap-3">
                <h3 className="text-xs font-bold text-rose-400 uppercase tracking-wider pl-1 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                  <span>Unresolved Safety Alerts ({alerts.length})</span>
                </h3>

                <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto pr-1">
                  {alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="bg-rose-500/5 border border-rose-500/25 p-3 rounded-2xl flex items-start justify-between gap-3 text-left animate-fade-in"
                    >
                      <div className="flex-1">
                        <span className="text-[9px] bg-rose-900/40 text-rose-300 border border-rose-500/20 px-1.5 py-0.5 rounded font-black uppercase">
                          {alert.severity} • {alert.alert_type}
                        </span>
                        <h4 className="text-xs font-extrabold text-slate-200 mt-1.5">{alert.title}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">{alert.message}</p>
                      </div>

                      <button
                        onClick={() => handleResolveAlert(alert.id)}
                        className="text-[9px] bg-rose-950/60 hover:bg-rose-900/60 text-rose-300 border border-rose-500/25 py-1 px-2 rounded-lg transition shrink-0"
                      >
                        Acknowledge
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Pending Reward Claims Dashboard section */}
            {requests.length > 0 && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-3">
                <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider pl-1">
                  Pending Reward Claims ({requests.length})
                </h3>

                <div className="flex flex-col gap-2.5 max-h-48 overflow-y-auto pr-1">
                  {requests.map((req) => (
                    <div
                      key={req.id}
                      className="bg-slate-950 border border-slate-850 p-3 rounded-2xl flex items-center justify-between text-xs"
                    >
                      <div className="flex flex-col text-left">
                        <span className="font-extrabold text-slate-100">{req.profiles?.full_name}</span>
                        <span className="font-bold text-indigo-300 mt-0.5">
                          {req.reward_catalog?.title || 'Reward claim'}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-amber-300 font-extrabold">🪙 {req.points_cost} Pts</span>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleReviewRequest(req.id, 'reject')}
                            disabled={isActionLoading}
                            className="bg-slate-900 border border-slate-800 hover:bg-slate-800 px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition text-slate-400"
                          >
                            Reject
                          </button>
                          <button
                            onClick={() => handleReviewRequest(req.id, 'approve')}
                            disabled={isActionLoading}
                            className="bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition text-white shadow"
                          >
                            Approve
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Activity History Logs */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-4">
              <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider pl-1">
                Recent Check-In Activity Log
              </h2>

              {isLoading ? (
                <div className="flex items-center justify-center py-20">
                  <span className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : logs.length === 0 ? (
                <div className="text-center text-xs text-slate-500 py-16 border border-dashed border-slate-850 rounded-2xl">
                  No activity has been logged in this family group yet.
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {logs.map((log) => {
                    let badgeColor = 'bg-slate-950 text-slate-400 border-slate-900';
                    let badgeLabel = 'Unverified Check';

                    if (log.verification_status === 'verified') {
                      badgeColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                      badgeLabel = 'Verified Safe';
                    } else if (log.verification_status === 'rejected') {
                      badgeColor = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
                      badgeLabel = 'Rejected / Failed';
                    }

                    return (
                      <div
                        key={log.id}
                        className="bg-slate-950 border border-slate-850 p-3.5 rounded-2xl flex items-center justify-between gap-4 text-left shadow-2xs animate-fade-in"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="text-lg mt-0.5">
                            {log.check_in_type === 'home' && '🏡'}
                            {log.check_in_type === 'school' && '🏫'}
                            {log.check_in_type === 'way' && '🚲'}
                            {log.check_in_type === 'late' && '🏃‍♂️'}
                            {log.check_in_type === 'checkin' && '✨'}
                            {log.check_in_type === 'sos' && '⚠️'}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-100">{log.child_name}</span>
                              <span className="text-[9px] text-slate-500">
                                • {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 mt-1 leading-snug">{log.status}</p>
                            {log.distance_meters !== undefined && log.distance_meters !== null && (
                              <span className="text-[8px] text-slate-500 mt-0.5 block">
                                GPS Distance Mismatch: {Math.round(log.distance_meters)}m from geofence center
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className={`text-[8px] border font-black px-1.5 py-0.5 rounded uppercase ${badgeColor}`}>
                            {badgeLabel}
                          </span>
                          {log.points_awarded > 0 ? (
                            <span className="text-[10px] text-emerald-400 font-extrabold">+{log.points_awarded}🪙</span>
                          ) : log.points_awarded < 0 ? (
                            <span className="text-[10px] text-rose-400 font-extrabold">{log.points_awarded}🪙</span>
                          ) : (
                            <span className="text-[10px] text-slate-500">-- Pts</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
