import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { auth as firebaseAuth, isFirebaseConfigured } from '@/lib/firebase';
import { signInAnonymously } from 'firebase/auth';

export interface UserSession {
  id: string;
  fullName: string;
  role: 'parent' | 'child';
  familyId: string | null;
  inviteCode: string | null;
  familyName: string | null;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  points?: number;
  streakCount?: number;
  trustScore?: number;
}

export function useAuth() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSandbox, setIsSandbox] = useState(false);

  // Sync state initially
  useEffect(() => {
    async function loadSession() {
      try {
        // 1. Try to fetch Supabase session first
        const { data: { user }, error: authErr } = await supabase.auth.getUser();

        if (user && !authErr) {
          // Fetch profile
          const { data: profile, error: profErr } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

          if (profile && !profErr) {
            // Fetch membership
            const { data: member } = await supabase
              .from('family_members')
              .select('family_id, families(family_name, invite_code)')
              .eq('user_id', user.id)
              .single();

            const familyData = member?.families as any;

            let stats: any = {};
            if (profile.role === 'child') {
              const { data: childStats } = await supabase
                .from('child_stats')
                .select('*')
                .eq('child_id', user.id)
                .single();
              stats = childStats || {};
            }

            setSession({
              id: user.id,
              fullName: profile.full_name,
              role: profile.role,
              familyId: member?.family_id || null,
              familyName: familyData?.family_name || null,
              inviteCode: familyData?.invite_code || null,
              approvalStatus: profile.approval_status || 'approved',
              points: stats.points,
              streakCount: stats.streak_count,
              trustScore: stats.trust_score,
            });
            setIsLoading(false);
            return;
          }
        }
      } catch (err) {
        console.warn('Supabase session load failed. Checking local storage sandbox:', err);
      }

      // 2. Local Storage Sandbox Fallback
      try {
        const savedSession = localStorage.getItem('safetap_session');
        if (savedSession) {
          const parsed = JSON.parse(savedSession);
          setSession(parsed);
          setIsSandbox(true);
        }
      } catch (err) {
        console.error('Sandbox load failed:', err);
      }
      setIsLoading(false);
    }

    loadSession();
  }, []);

  // Save sandbox session to local storage
  const saveSandboxSession = (newSession: UserSession | null) => {
    setSession(newSession);
    setIsSandbox(true);
    if (newSession) {
      localStorage.setItem('safetap_session', JSON.stringify(newSession));
    } else {
      localStorage.removeItem('safetap_session');
    }
  };

  // Onboard parent
  const loginParent = async (fullName: string, phoneNumber: string) => {
    setIsLoading(true);
    // Standard sandbox fallback check
    const useRealDb = process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');
    
    if (useRealDb) {
      try {
        // Sign in or register via Supabase Auth
        // For production, this is paired with Firebase Phone login.
        // We simulate this by checking/creating the user profile in Supabase
        const mockEmail = `${phoneNumber.replace(/\s+/g, '')}@safetap.parent`;
        const mockPassword = `ParentAuth123!`;
        
        let userId = '';
        
        // Try sign in
        const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
          email: mockEmail,
          password: mockPassword,
        });

        if (signInErr) {
          // If user doesn't exist, sign up
          const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
            email: mockEmail,
            password: mockPassword,
            options: {
              data: {
                full_name: fullName,
                role: 'parent',
              },
            },
          });

          if (signUpErr) throw signUpErr;
          userId = signUpData.user?.id || '';
        } else {
          userId = signInData.user?.id || '';
        }

        // Generate dynamic invite code
        const inviteCode = `ST-${Math.floor(100000 + Math.random() * 900000)}`;
        const familyName = `${fullName}'s Family`;

        // Check if family exists
        const { data: existingMember } = await supabase
          .from('family_members')
          .select('family_id, families(family_name, invite_code)')
          .eq('user_id', userId)
          .single();

        let familyId = existingMember?.family_id;
        let finalInvite = (existingMember?.families as any)?.invite_code;

        if (!familyId) {
          // Create family
          const { data: family, error: famErr } = await supabase
            .from('families')
            .insert({
              family_name: familyName,
              invite_code: inviteCode,
              created_by: userId,
            })
            .select()
            .single();

          if (famErr) throw famErr;
          familyId = family.id;
          finalInvite = inviteCode;

          // Insert membership
          await supabase.from('family_members').insert({
            family_id: familyId,
            user_id: userId,
            role: 'parent',
          });
        }

        setSession({
          id: userId,
          fullName,
          role: 'parent',
          familyId: familyId || null,
          familyName: familyName,
          inviteCode: finalInvite || null,
          approvalStatus: 'approved',
        });
        setIsLoading(false);
        return { success: true };
      } catch (err: any) {
        console.warn('Supabase Parent login failed. Falling back to Sandbox Mode:', err);
      }
    }

    // Sandbox Fallback Code:
    const mockId = `mock-parent-${Math.random().toString(36).substr(2, 9)}`;
    const mockSession: UserSession = {
      id: mockId,
      fullName,
      role: 'parent',
      familyId: `mock-family-${Math.random().toString(36).substr(2, 9)}`,
      familyName: `${fullName}'s Family`,
      inviteCode: 'SAFETAP123',
      approvalStatus: 'approved',
    };
    saveSandboxSession(mockSession);
    setIsLoading(false);
    return { success: true, sandbox: true };
  };

  // Onboard child
  const joinChild = async (fullName: string, inviteCode: string) => {
    setIsLoading(true);
    const useRealDb = process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

    if (useRealDb) {
      try {
        // Find family by invite code
        const { data: family, error: famErr } = await supabase
          .from('families')
          .select('id, family_name')
          .eq('invite_code', inviteCode.trim().toUpperCase())
          .single();

        if (famErr || !family) {
          throw new Error('Invalid invite code. Family not found.');
        }

        // Create anonymous auth user
        // We'll simulate this by signing in with a deterministic email based on name and invite code
        const cleanName = fullName.toLowerCase().replace(/[^a-z0-9]/g, '');
        const childEmail = `${cleanName}-${inviteCode.toLowerCase()}@safetap.child`;
        const childPassword = `ChildAuth123!`;

        let userId = '';
        
        // Try sign in
        const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
          email: childEmail,
          password: childPassword,
        });

        if (signInErr) {
          // Create sign up
          const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
            email: childEmail,
            password: childPassword,
            options: {
              data: {
                full_name: fullName,
                role: 'child',
              },
            },
          });

          if (signUpErr) throw signUpErr;
          userId = signUpData.user?.id || '';

          // Wait a small delay for profile trigger to run
          await new Promise((r) => setTimeout(r, 1000));

          // Set profile status to pending, role = child
          await supabase
            .from('profiles')
            .update({
              role: 'child',
              approval_status: 'pending',
            })
            .eq('id', userId);

          // Add family member
          await supabase.from('family_members').insert({
            family_id: family.id,
            user_id: userId,
            role: 'child',
          });

          // Insert default child stats
          await supabase.from('child_stats').insert({
            child_id: userId,
            family_id: family.id,
            points: 150,
            streak_count: 5,
            trust_score: 98,
          });
        } else {
          userId = signInData.user?.id || '';
        }

        // Check profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();

        const { data: stats } = await supabase
          .from('child_stats')
          .select('*')
          .eq('child_id', userId)
          .single();

        setSession({
          id: userId,
          fullName,
          role: 'child',
          familyId: family.id,
          familyName: family.family_name,
          inviteCode: inviteCode.trim().toUpperCase(),
          approvalStatus: profile?.approval_status || 'pending',
          points: stats?.points || 150,
          streakCount: stats?.streak_count || 5,
          trustScore: stats?.trust_score || 98,
        });
        setIsLoading(false);
        return { success: true };
      } catch (err: any) {
        console.warn('Supabase Child join failed. Falling back to Sandbox Mode:', err);
      }
    }

    // Sandbox Fallback Code
    if (inviteCode.trim().toUpperCase() !== 'SAFETAP123') {
      setIsLoading(false);
      return { success: false, error: 'Invalid invite code. Try SAFETAP123' };
    }

    const mockId = `mock-child-${Math.random().toString(36).substr(2, 9)}`;
    const mockSession: UserSession = {
      id: mockId,
      fullName,
      role: 'child',
      familyId: 'mock-family-sandbox',
      familyName: 'Sandbox Family',
      inviteCode: 'SAFETAP123',
      approvalStatus: 'pending', // Starts pending on local sandbox as well
      points: 150,
      streakCount: 5,
      trustScore: 98,
    };
    saveSandboxSession(mockSession);
    setIsLoading(false);
    return { success: true, sandbox: true };
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn(e);
    }
    saveSandboxSession(null);
    setIsLoading(false);
  };

  return {
    session,
    isLoading,
    isSandbox,
    loginParent,
    joinChild,
    logout,
    setSession,
  };
}
