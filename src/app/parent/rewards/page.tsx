'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import ParentHeader from '@/components/ParentHeader';

interface CatalogReward {
  id: string;
  title: string;
  description: string;
  points_cost: number;
  limit_type: 'daily' | 'weekly' | 'once';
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

export default function ParentRewardsPage() {
  const [catalog, setCatalog] = useState<CatalogReward[]>([]);
  const [requests, setRequests] = useState<PendingRequest[]>([]);
  const [familyId, setFamilyId] = useState<string | null>(null);

  // Add Reward Form States
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pointsCost, setPointsCost] = useState(50);
  const [limitType, setLimitType] = useState<'daily' | 'weekly' | 'once'>('once');

  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    fetchRewardsData();
  }, []);

  const fetchRewardsData = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Resolve Family ID
      const { data: membership } = await supabase
        .from('family_members')
        .select('family_id')
        .eq('user_id', user.id)
        .single();

      if (!membership) {
        setErrorMsg('No family group is linked.');
        setIsLoading(false);
        return;
      }
      const famId = membership.family_id;
      setFamilyId(famId);

      // Fetch Reward Catalog
      const { data: catData } = await supabase
        .from('reward_catalog')
        .select('*')
        .eq('family_id', famId)
        .order('created_at', { ascending: false });
      if (catData) setCatalog(catData as CatalogReward[]);

      // Fetch Pending Reward Requests
      const { data: reqData } = await supabase
        .from('reward_requests')
        .select('id, child_id, points_cost, requested_at, status, reward_catalog(title), profiles:child_id(full_name)')
        .eq('family_id', famId)
        .eq('status', 'pending')
        .order('requested_at', { ascending: false });
      
      if (reqData) {
        setRequests(reqData as any);
      }

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load rewards data.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReviewRequest = async (requestId: string, action: 'approve' | 'reject') => {
    setIsActionLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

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

      setSuccessMsg(`Reward request successfully ${action}d!`);
      // Update UI state
      setRequests((prev) => prev.filter((r) => r.id !== requestId));
      setTimeout(() => setSuccessMsg(null), 3000);

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to complete review action.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleAddReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId) return;

    setIsActionLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from('reward_catalog')
        .insert({
          family_id: familyId,
          title: title.trim(),
          description: description.trim(),
          points_cost: pointsCost,
          limit_type: limitType,
          created_by: user!.id,
        })
        .select()
        .single();

      if (error) throw error;

      setCatalog((prev) => [data as CatalogReward, ...prev]);
      setTitle('');
      setDescription('');
      setPointsCost(50);
      setLimitType('once');
      setSuccessMsg('Catalog item added successfully!');
      setTimeout(() => setSuccessMsg(null), 3000);

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create reward item.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleDeleteReward = async (rewardId: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const { error } = await supabase
        .from('reward_catalog')
        .delete()
        .eq('id', rewardId);

      if (error) throw error;

      setCatalog((prev) => prev.filter((r) => r.id !== rewardId));
      setSuccessMsg('Catalog item deleted successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete reward.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto flex flex-col gap-6">
        
        {/* Navigation Header */}
        <ParentHeader activePage="rewards" />

        {errorMsg && (
          <div className="bg-rose-500/10 border border-rose-500/35 p-3 rounded-2xl text-xs text-rose-400 font-medium text-center">
            ⚠️ {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/35 p-3 rounded-2xl text-xs text-emerald-400 font-medium text-center">
            ✅ {successMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Pending Approval Requests Panel (Left/Center) */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-4">
              <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider pl-1">
                Pending Reward Claims ({requests.length})
              </h2>

              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <span className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : requests.length === 0 ? (
                <div className="text-center text-xs text-slate-500 py-16 border border-dashed border-slate-800 rounded-2xl">
                  🎁 No pending reward requests from your children.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {requests.map((req) => (
                    <div
                      key={req.id}
                      className="bg-slate-950 border border-slate-850 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-100">{req.profiles?.full_name}</span>
                          <span className="text-[9px] text-slate-500">
                            • {new Date(req.requested_at).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-indigo-300 mt-1">
                          {req.reward_catalog?.title || 'Reward claim'}
                        </h3>
                        <span className="text-[10px] text-slate-400 mt-0.5 block">
                          Cost: <strong className="text-amber-300">🪙 {req.points_cost} Points</strong>
                        </span>
                      </div>

                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => handleReviewRequest(req.id, 'reject')}
                          disabled={isActionLoading}
                          className="bg-slate-905 hover:bg-slate-800 border border-slate-800 text-slate-350 text-xs font-bold py-2 px-3.5 rounded-xl transition"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() => handleReviewRequest(req.id, 'approve')}
                          disabled={isActionLoading}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 px-3.5 rounded-xl transition shadow"
                        >
                          Approve
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Catalog Items list */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-4">
              <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider pl-1">
                Active Catalog Rewards
              </h2>

              {isLoading ? (
                <div className="flex items-center justify-center py-10">
                  <span className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : catalog.length === 0 ? (
                <div className="text-center text-xs text-slate-500 py-10">
                  Create rewards in the right editor to list items in your child's shop.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {catalog.map((reward) => (
                    <div
                      key={reward.id}
                      className="bg-slate-950 border border-slate-850 p-4 rounded-2xl flex flex-col justify-between gap-3 text-left"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-extrabold text-slate-100">{reward.title}</h4>
                          <button
                            onClick={() => handleDeleteReward(reward.id)}
                            className="text-[9px] bg-rose-950/40 hover:bg-rose-900 text-rose-450 border border-rose-900/30 px-1.5 py-0.5 rounded transition"
                          >
                            Delete
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 leading-snug">{reward.description}</p>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-900 pt-2 text-[10px]">
                        <span className="text-slate-500 capitalize">Limit: {reward.limit_type}</span>
                        <span className="font-extrabold text-amber-300">🪙 {reward.points_cost} Pts</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Add New Catalog Item Panel (Right) */}
          <div className="lg:col-span-1">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-4">
              <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider pl-1">
                Add Catalog Item
              </h2>

              <form onSubmit={handleAddReward} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-300 uppercase pl-0.5">Reward Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. 1 hour Nintendo Switch"
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-white"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-300 uppercase pl-0.5">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe child guidelines to claim"
                    rows={2}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-white resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-300 uppercase pl-0.5">Points Cost</label>
                    <input
                      type="number"
                      min={1}
                      value={pointsCost}
                      onChange={(e) => setPointsCost(parseInt(e.target.value))}
                      required
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-white"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-300 uppercase pl-0.5">Claim Limit</label>
                    <select
                      value={limitType}
                      onChange={(e) => setLimitType(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-xs focus:outline-none focus:border-indigo-500 text-white"
                    >
                      <option value="once">Once Only</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isActionLoading}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow"
                >
                  {isActionLoading ? 'Saving...' : 'Add Reward to Catalog'}
                </button>
              </form>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
