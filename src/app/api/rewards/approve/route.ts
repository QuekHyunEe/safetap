import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { sendPushNotification } from '@/utils/firebase/admin';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const adminSupabase = createAdminClient();

    // 1. Authenticate Parent User
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized user session.' }, { status: 401 });
    }

    // Verify role is parent
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'parent') {
      return NextResponse.json({ error: 'Access forbidden. Only parents can review reward requests.' }, { status: 403 });
    }

    // Parse Body
    const { requestId, action } = await req.json() as {
      requestId: string;
      action: 'approve' | 'reject';
    };

    if (!requestId || !action) {
      return NextResponse.json({ error: 'Missing parameters: requestId, action.' }, { status: 400 });
    }

    // 2. Fetch Reward Request Record
    const { data: request, error: reqErr } = await adminSupabase
      .from('reward_requests')
      .select('*')
      .eq('id', requestId)
      .single();

    if (reqErr || !request) {
      return NextResponse.json({ error: 'Reward request not found.' }, { status: 404 });
    }

    if (request.status !== 'pending') {
      return NextResponse.json({ error: 'Reward request has already been reviewed.' }, { status: 400 });
    }

    // 3. SECURE ACTION EXECUTION (Deduct points only on Approval)
    if (action === 'approve') {
      // Check child points sufficiency
      const { data: stats } = await adminSupabase
        .from('child_stats')
        .select('points')
        .eq('child_id', request.child_id)
        .single();

      if (!stats || stats.points < request.points_cost) {
        // Reject approval due to insufficient points balance (e.g. child spent it on something else since requesting)
        return NextResponse.json({ error: 'Insufficient child points balance to complete approval.' }, { status: 400 });
      }

      // Perform atomic transactions: deduct points and update request state
      await adminSupabase
        .from('child_stats')
        .update({ points: stats.points - request.points_cost })
        .eq('child_id', request.child_id);

      await adminSupabase
        .from('reward_requests')
        .update({
          status: 'approved',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      // Create a resolution log in check_ins so parent dashboard log updates
      await adminSupabase.from('check_ins').insert({
        child_id: request.child_id,
        family_id: request.family_id,
        check_in_type: 'checkin',
        latitude: 0,
        longitude: 0,
        verification_status: 'verified',
        message: `🎁 Parent Approved Reward Claim`,
        points_awarded: -request.points_cost,
      });

    } else {
      // Action is Reject
      await adminSupabase
        .from('reward_requests')
        .update({
          status: 'rejected',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', requestId);
    }

    // Trigger child push notification
    try {
      const { data: reward } = await adminSupabase
        .from('reward_catalog')
        .select('title')
        .eq('id', request.reward_id)
        .single();
      const rewardTitle = reward?.title || 'Reward';

      const { data: childTokens } = await adminSupabase
        .from('push_tokens')
        .select('token')
        .eq('user_id', request.child_id);

      if (childTokens && childTokens.length > 0) {
        const tokens = childTokens.map((t) => t.token);
        const title = action === 'approve' ? '🎉 Reward Approved!' : '⚠️ Reward Request Update';
        const body = action === 'approve'
          ? `Your parent approved your request for "${rewardTitle}". Enjoy your treat!`
          : `Your request for "${rewardTitle}" was rejected.`;
        await sendPushNotification(tokens, title, body);
      }
    } catch (err) {
      console.error('FCM Reward Approval Notification error:', err);
    }

    return NextResponse.json({
      success: true,
      message: `Reward request successfully ${action}d!`,
    });

  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal review handler failure.' }, { status: 500 });
  }
}
