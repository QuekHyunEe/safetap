'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';

interface ParentHeaderProps {
  activePage: 'dashboard' | 'map' | 'destinations' | 'rewards' | 'settings';
}

export default function ParentHeader({ activePage }: ParentHeaderProps) {
  const [familyName, setFamilyName] = useState('Family Portal');
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    fetchFamilyName();
  }, []);

  const fetchFamilyName = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: membership } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', user.id)
      .single();

    if (membership) {
      const { data: family } = await supabase
        .from('families')
        .select('family_name')
        .eq('id', membership.family_id)
        .single();
      if (family) {
        setFamilyName(family.family_name);
      }
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <header className="flex flex-col md:flex-row items-center justify-between border-b border-slate-900 pb-5 gap-4">
      <div>
        <h1 className="text-2xl font-black text-white tracking-tight flex items-center justify-center md:justify-start gap-2">
          <span className="bg-indigo-600 px-3 py-1 rounded-xl text-sm border border-indigo-400">SafeTap</span>
          <span>{familyName}</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">Real-time geofence tracking and family milestones.</p>
      </div>

      <nav className="flex flex-wrap items-center justify-center gap-2">
        <Link
          href="/parent"
          className={`text-xs px-3 py-2 rounded-xl font-semibold transition ${
            activePage === 'dashboard'
              ? 'bg-indigo-600 text-white shadow'
              : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          📊 Dashboard
        </Link>
        
        <Link
          href="/parent/map"
          className={`text-xs px-3 py-2 rounded-xl font-semibold transition ${
            activePage === 'map'
              ? 'bg-indigo-600 text-white shadow'
              : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          🗺️ Live Map
        </Link>

        <Link
          href="/parent/destinations"
          className={`text-xs px-3 py-2 rounded-xl font-semibold transition ${
            activePage === 'destinations'
              ? 'bg-indigo-600 text-white shadow'
              : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          📍 Geofences
        </Link>

        <Link
          href="/parent/rewards"
          className={`text-xs px-3 py-2 rounded-xl font-semibold transition ${
            activePage === 'rewards'
              ? 'bg-indigo-600 text-white shadow'
              : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          🎁 Rewards
        </Link>

        <Link
          href="/parent/settings"
          className={`text-xs px-3 py-2 rounded-xl font-semibold transition ${
            activePage === 'settings'
              ? 'bg-indigo-600 text-white shadow'
              : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          ⚙️ Settings
        </Link>

        <button
          onClick={handleLogout}
          className="text-xs border border-slate-800 bg-slate-900 hover:bg-slate-850 px-3 py-2 rounded-xl transition font-semibold text-slate-400 hover:text-slate-200"
        >
          Log Out
        </button>
      </nav>
    </header>
  );
}
