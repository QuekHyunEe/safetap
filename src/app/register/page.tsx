'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import Link from 'next/link';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'parent' | 'child'>('parent');
  const [inviteCode, setInviteCode] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    // 1. Validation for Child Invite Code
    let targetFamilyId: string | null = null;
    if (role === 'child') {
      if (!inviteCode.trim()) {
        setErrorMsg('Child account requires a family invite code from your parent.');
        setIsLoading(false);
        return;
      }

      // Look up family by invite code
      const { data: family, error: famError } = await supabase
        .from('families')
        .select('id')
        .eq('invite_code', inviteCode.trim().toUpperCase())
        .single();

      if (famError || !family) {
        setErrorMsg('Invalid invite code. Please verify the code with your parent.');
        setIsLoading(false);
        return;
      }
      targetFamilyId = family.id;
    } else {
      if (!familyName.trim()) {
        setErrorMsg('Parent account requires a Family Name.');
        setIsLoading(false);
        return;
      }
    }

    // 2. Supabase Sign Up
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: role,
        },
      },
    });

    if (authError) {
      setErrorMsg(authError.message);
      setIsLoading(false);
      return;
    }

    const userId = authData.user?.id;
    if (!userId) {
      setErrorMsg('Signup failed. Please try again.');
      setIsLoading(false);
      return;
    }

    // 3. Post-Signup DB Linking
    try {
      if (role === 'parent') {
        // Parent creates a family
        const generatedCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        
        const { data: family, error: famInsertError } = await supabase
          .from('families')
          .insert({
            family_name: familyName.trim(),
            created_by: userId,
            invite_code: generatedCode,
          })
          .select()
          .single();

        if (famInsertError || !family) throw new Error(famInsertError?.message || 'Family creation failed');

        // Link parent in family members
        await supabase.from('family_members').insert({
          family_id: family.id,
          user_id: userId,
          role: 'parent',
        });

      } else if (role === 'child' && targetFamilyId) {
        // Link child in family members
        await supabase.from('family_members').insert({
          family_id: targetFamilyId,
          user_id: userId,
          role: 'child',
        });

        // Initialize child stats
        await supabase.from('child_stats').insert({
          child_id: userId,
          family_id: targetFamilyId,
          points: 0,
          streak_count: 0,
          trust_score: 100,
          false_attempt_count: 0,
        });
      }

      setIsLoading(false);
      if (role === 'parent') {
        router.push('/parent');
      } else {
        router.push('/child');
      }
      router.refresh();

    } catch (dbErr: any) {
      setErrorMsg(dbErr.message || 'Database linkage failed. Please contact support.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">
        
        {/* App Logo & Heading */}
        <div className="text-center mb-6">
          <span className="inline-block bg-indigo-600 text-white font-extrabold px-3 py-1.5 rounded-2xl shadow-lg border border-indigo-400 text-lg">
            SafeTap
          </span>
          <h2 className="text-xl font-bold text-white mt-3">Create Family Account</h2>
          <p className="text-xs text-slate-400 mt-1">Real-time geofence tracking and safety checks.</p>
        </div>

        {errorMsg && (
          <div className="bg-rose-500/10 border border-rose-500/35 p-3 rounded-2xl text-xs text-rose-400 font-medium mb-4 text-center leading-normal">
            ⚠️ {errorMsg}
          </div>
        )}

        {/* Role Toggle Selector */}
        <div className="flex bg-slate-950 border border-slate-850 p-1.5 rounded-2xl mb-5">
          <button
            type="button"
            onClick={() => setRole('parent')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              role === 'parent'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            👨‍👩‍👧‍👦 I am a Parent
          </button>
          <button
            type="button"
            onClick={() => setRole('child')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              role === 'child'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            👦 I am a Child
          </button>
        </div>

        <form onSubmit={handleRegister} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider pl-1">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={role === 'parent' ? 'Elaine Lim' : 'Alex Lim'}
              required
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider pl-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="elaine@safetap.sg"
              required
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider pl-1">
              Password (6+ chars)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Conditional Input based on Role Selector */}
          {role === 'parent' ? (
            <div className="flex flex-col gap-1.5 animate-fade-in">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider pl-1">
                Family Name
              </label>
              <input
                type="text"
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                placeholder="The Lim Family"
                required={role === 'parent'}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 animate-fade-in">
              <label className="text-xs font-bold text-indigo-400 uppercase tracking-wider pl-1 flex items-center justify-between">
                <span>Family Invite Code</span>
                <span className="text-[9px] text-slate-500 normal-case font-medium">Get this from parent portal</span>
              </label>
              <input
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="ABCDEF"
                required={role === 'child'}
                maxLength={8}
                className="w-full bg-slate-950 border border-indigo-950 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-indigo-300 font-bold placeholder-slate-600 focus:outline-none transition-colors uppercase"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/10 transition-colors mt-2 active:scale-98 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              'Create Family Account'
            )}
          </button>
        </form>

        <div className="text-center mt-6 pt-4 border-t border-slate-800/60">
          <p className="text-xs text-slate-400">
            Already have an account?{' '}
            <Link href="/login" className="text-indigo-400 font-bold hover:underline">
              Log In
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
}
