'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { requestNotificationPermission } from '@/utils/firebase/client';
import ParentHeader from '@/components/ParentHeader';

export default function ParentSettingsPage() {
  const [profileName, setProfileName] = useState('');
  const [email, setEmail] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  
  const [isLoading, setIsLoading] = useState(true);
  const [isNotificationLoading, setIsNotificationLoading] = useState(false);
  const [hasNotificationPermission, setHasNotificationPermission] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    fetchSettingsData();
    checkNotificationPermission();
  }, []);

  const checkNotificationPermission = () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setHasNotificationPermission(Notification.permission === 'granted');
    }
  };

  const fetchSettingsData = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setEmail(user.email || '');

      // Resolve profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single();
      if (profile) setProfileName(profile.full_name);

      // Resolve family details
      const { data: membership } = await supabase
        .from('family_members')
        .select('family_id')
        .eq('user_id', user.id)
        .single();

      if (membership) {
        const { data: family } = await supabase
          .from('families')
          .select('family_name, invite_code')
          .eq('id', membership.family_id)
          .single();
        if (family) {
          setFamilyName(family.family_name);
          setInviteCode(family.invite_code);
        }
      }

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to fetch settings details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnableNotifications = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setIsNotificationLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const token = await requestNotificationPermission(user.id);
    if (token) {
      setHasNotificationPermission(true);
      setSuccessMsg('Browser push notifications enabled successfully!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setErrorMsg('Failed to enable notifications. Please verify browser notification settings.');
    }
    setIsNotificationLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        
        {/* Navigation Header */}
        <ParentHeader activePage="settings" />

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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Account Profile Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-4 text-left">
            <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider pl-1">
              My Profile
            </h2>

            {isLoading ? (
              <div className="flex items-center justify-center py-6">
                <span className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-slate-500 uppercase">Full Name</span>
                  <span className="text-sm font-bold text-slate-200">{profileName || 'Parent Account'}</span>
                </div>

                <div className="flex flex-col gap-1 border-t border-slate-800 pt-3">
                  <span className="text-[10px] text-slate-500 uppercase">Email Address</span>
                  <span className="text-sm font-bold text-slate-200">{email}</span>
                </div>

                <div className="flex flex-col gap-1 border-t border-slate-800 pt-3">
                  <span className="text-[10px] text-slate-500 uppercase">Family Link Name</span>
                  <span className="text-sm font-bold text-indigo-300">{familyName}</span>
                </div>
              </div>
            )}
          </div>

          {/* Alerts and Invite links */}
          <div className="flex flex-col gap-6">
            
            {/* Invite code reminder */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-3 text-left">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Link Family Invite Code
              </span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Provide this family invite code during child registration to link accounts securely.
              </p>
              <div className="bg-slate-950 border border-indigo-950/60 p-3.5 rounded-2xl flex items-center justify-between mt-1">
                <span className="text-lg font-black tracking-widest text-indigo-400">{inviteCode || '------'}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(inviteCode);
                    alert('Invite code copied!');
                  }}
                  className="text-[10px] font-bold bg-indigo-900/30 hover:bg-indigo-900/50 text-indigo-300 border border-indigo-500/25 px-2.5 py-1.5 rounded-lg transition"
                >
                  Copy
                </button>
              </div>
            </div>

            {/* FCM Browser Push Permission Setup */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow flex flex-col gap-4 text-left">
              <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider pl-1">
                Notification Alerts Setup
              </h2>

              {!hasNotificationPermission ? (
                <div className="bg-indigo-950/40 border border-indigo-900/60 rounded-2xl p-4 flex flex-col gap-3">
                  <p className="text-[10px] text-slate-400 leading-normal">
                    SafeTap sends safety alerts and reward updates to your family.
                  </p>
                  <button
                    onClick={handleEnableNotifications}
                    disabled={isNotificationLoading}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow"
                  >
                    {isNotificationLoading ? (
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      'Enable Alerts'
                    )}
                  </button>
                </div>
              ) : (
                <div className="bg-emerald-950/20 border border-emerald-900/40 rounded-2xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base text-emerald-400">🔔</span>
                    <span className="text-[10px] font-bold text-emerald-400">Notifications Active</span>
                  </div>
                  <span className="text-[8px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-black uppercase">
                    ON
                  </span>
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
