import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { sendPushNotification } from '@/utils/firebase/admin';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const adminSupabase = createAdminClient();

    // 1. Authenticate Child User
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized user session.' }, { status: 401 });
    }

    // Verify user role is child
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'child') {
      return NextResponse.json({ error: 'Only children can request rewards.' }, { status: 403 });
    }

    // Resolve Family Link ID
    const { data: membership } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', user.id)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'Child is not linked to a family.' }, { status: 400 });
    }
    const familyId = membership.family_id;

    // Parse Body
    const { rewardId } = await req.json();
    if (!rewardId) {
      return NextResponse.json({ error: 'Missing rewardId parameter.' }, { status: 400 });
    }

    // 2. Fetch Catalog Reward Details
    const { data: reward } = await adminSupabase
      .from('reward_catalog')
      .select('*')
      .eq('id', rewardId)
      .single();

    if (!reward) {
      return NextResponse.json({ error: 'Catalog reward not found.' }, { status: 404 });
    }

    // Ensure child has sufficient points to request it (pre-flight check)
    const { data: stats } = await adminSupabase
      .from('child_stats')
      .select('points')
      .eq('child_id', user.id)
      .single();

    if (!stats || stats.points < reward.points_cost) {
      return NextResponse.json({ error: 'Sufficient points balance required to request this reward.' }, { status: 400 });
    }

    // 3. ENFORCE REWARD LIMITS (Server-Side)
    const { data: pastRequests } = await adminSupabase
      .from('reward_requests')
      .select('requested_at')
      .eq('child_id', user.id)
      .eq('reward_id', rewardId)
      .eq('status', 'approved');

    const now = new Date();

    if (pastRequests && pastRequests.length > 0) {
      if (reward.limit_type === 'once') {
        return NextResponse.json({ error: 'You can only claim this reward once.' }, { status: 400 });
      }

      const recentClaim = new Date(pastRequests[0].requested_at);

      if (reward.limit_type === 'daily') {
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (recentClaim >= startOfToday) {
          return NextResponse.json({ error: 'You have already claimed this reward today!' }, { status: 400 });
        }
      }

      if (reward.limit_type === 'weekly') {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        if (recentClaim >= sevenDaysAgo) {
          return NextResponse.json({ error: 'You have already claimed this reward this week!' }, { status: 400 });
        }
      }
    }

    // 4. Create Pending Request
    const { data: request } = await adminSupabase
      .from('reward_requests')
      .insert({
        family_id: familyId,
        child_id: user.id,
        reward_id: rewardId,
        status: 'pending',
        points_cost: reward.points_cost,
      })
      .select()
      .single();

    // Trigger parent push notification
    try {
      const { data: parentMembers } = await adminSupabase
        .from('family_members')
        .select('user_id')
        .eq('family_id', familyId)
        .eq('role', 'parent');

      if (parentMembers && parentMembers.length > 0) {
        const parentIds = parentMembers.map((p) => p.user_id);
        const { data: parentTokens } = await adminSupabase
          .from('push_tokens')
          .select('token')
          .in('user_id', parentIds);

        if (parentTokens && parentTokens.length > 0) {
          const tokens = parentTokens.map((t) => t.token);
          const title = `🎁 Reward Request: ${profile?.full_name}`;
          const body = `${profile?.full_name} is requesting "${reward.title}" for ${reward.points_cost} points.`;
          await sendPushNotification(tokens, title, body);
        }
      }
    } catch (err) {
      console.error('FCM Rewards Request Notification error:', err);
    }

    return NextResponse.json({
      success: true,
      message: 'Reward request successfully submitted to parent for review!',
      request,
    });

  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal request failure.' }, { status: 500 });
  }
}
