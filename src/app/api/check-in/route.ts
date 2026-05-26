import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { calculateHaversineDistance } from '@/utils/geo';
import { sendPushNotification } from '@/utils/firebase/admin';
import { CheckInType, SafeZoneStatus } from '@/types';

// Cooldown constants
const COOLDOWN_30_MINS_MS = 30 * 60 * 1000;

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const adminSupabase = createAdminClient();

    // 1. Authenticate Child User
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized user session.' }, { status: 401 });
    }

    // Verify user profile role is 'child'
    const { data: profile, error: profError } = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', user.id)
      .single();

    if (profError || profile?.role !== 'child') {
      return NextResponse.json({ error: 'Access forbidden. Only child accounts can submit check-ins.' }, { status: 403 });
    }

    // 2. Fetch Family Link ID
    const { data: membership, error: memError } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', user.id)
      .single();

    if (memError || !membership) {
      return NextResponse.json({ error: 'Child is not registered inside a family group.' }, { status: 400 });
    }
    const familyId = membership.family_id;

    // Parse request body
    const body = await req.json();
    const { checkInType, latitude, longitude, destinationId, message } = body as {
      checkInType: CheckInType;
      latitude: number;
      longitude: number;
      destinationId?: string;
      message?: string;
    };

    if (!checkInType || latitude === undefined || longitude === undefined) {
      return NextResponse.json({ error: 'Missing mandatory fields: checkInType, latitude, longitude.' }, { status: 400 });
    }

    // 3. SPAM PROTECTION / COOLDOWN ENFORCEMENT
    const now = new Date();
    
    // Query recent check-ins of the same type by this child
    const { data: recentCheckIns } = await adminSupabase
      .from('check_ins')
      .select('id, created_at, destination_id')
      .eq('child_id', user.id)
      .eq('check_in_type', checkInType)
      .order('created_at', { ascending: false });

    if (recentCheckIns && recentCheckIns.length > 0) {
      const lastCheck = recentCheckIns[0];
      const lastCheckTime = new Date(lastCheck.created_at);

      // Rule A: Daily limit checks (Home / School)
      if (checkInType === 'home' || checkInType === 'school') {
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (lastCheckTime >= startOfToday) {
          // Cooldown violated, save rejected record and return
          await adminSupabase.from('check_ins').insert({
            child_id: user.id,
            family_id: familyId,
            destination_id: destinationId || null,
            check_in_type: checkInType,
            latitude,
            longitude,
            verification_status: 'rejected',
            message: 'Check-in blocked: Cooldown active (Once per day).',
            points_awarded: 0,
          });

          return NextResponse.json({
            status: 'cooldown_violated',
            message: 'You have already checked in for this destination today! Try again tomorrow.',
          }, { status: 429 });
        }
      }

      // Rule B: Daily limit per tuition/generic venue check
      if (checkInType === 'checkin' && destinationId && lastCheck.destination_id === destinationId) {
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (lastCheckTime >= startOfToday) {
          await adminSupabase.from('check_ins').insert({
            child_id: user.id,
            family_id: familyId,
            destination_id: destinationId,
            check_in_type: checkInType,
            latitude,
            longitude,
            verification_status: 'rejected',
            message: 'Check-in blocked: Cooldown active (Once per day per venue).',
            points_awarded: 0,
          });

          return NextResponse.json({
            status: 'cooldown_violated',
            message: 'You have already checked in at this tuition/venue today!',
          }, { status: 429 });
        }
      }

      // Rule C: 30-minute limits for transit status tags (Way / Late / Quick Check-In)
      if (checkInType === 'way' || checkInType === 'late' || (checkInType === 'checkin' && !destinationId)) {
        const timeDiff = now.getTime() - lastCheckTime.getTime();
        if (timeDiff < COOLDOWN_30_MINS_MS) {
          const minutesLeft = Math.ceil((COOLDOWN_30_MINS_MS - timeDiff) / (60 * 1000));
          await adminSupabase.from('check_ins').insert({
            child_id: user.id,
            family_id: familyId,
            destination_id: null,
            check_in_type: checkInType,
            latitude,
            longitude,
            verification_status: 'rejected',
            message: `Check-in blocked: Cooldown active (${minutesLeft} mins left).`,
            points_awarded: 0,
          });

          return NextResponse.json({
            status: 'cooldown_violated',
            message: `Please wait ${minutesLeft} more minutes before broadcasting this status check again.`,
          }, { status: 429 });
        }
      }
    }

    // 4. GEOLOCATION GEOFENCE VERIFICATION
    let verificationStatus: 'verified' | 'rejected' | 'unverified' = 'unverified';
    let targetDestId: string | null = null;
    let distanceMeters: number | null = null;
    let pointsAwarded = 0;
    
    // Resolve matching destination target
    let activeDest: any = null;
    if (checkInType === 'home' || checkInType === 'school' || destinationId) {
      // Find destination config
      let destQuery = adminSupabase
        .from('destinations')
        .select('*')
        .eq('child_id', user.id);

      if (destinationId) {
        destQuery = destQuery.eq('id', destinationId);
      } else {
        destQuery = destQuery.eq('type', checkInType);
      }

      const { data: dests } = await destQuery;
      if (dests && dests.length > 0) {
        activeDest = dests[0];
        targetDestId = activeDest.id;
      }
    }

    // Calculate geofence bounds
    if (activeDest) {
      distanceMeters = calculateHaversineDistance(
        { latitude, longitude },
        { latitude: activeDest.latitude, longitude: activeDest.longitude }
      );

      if (distanceMeters <= activeDest.radius_meters) {
        verificationStatus = 'verified';
        pointsAwarded = checkInType === 'home' || checkInType === 'school' ? 10 : 5;
      } else {
        verificationStatus = 'rejected';
      }
    } else {
      // For general status tags not linked to geofenced locations (e.g. On The Way, Running Late)
      verificationStatus = 'verified'; // general check-ins are auto-verified
      pointsAwarded = 5;
    }

    // 5. UPDATE DB & BLUFFING COUNTERS (Service role)
    const { data: stats } = await adminSupabase
      .from('child_stats')
      .select('*')
      .eq('child_id', user.id)
      .single();

    let currentPoints = stats?.points || 0;
    let currentStreak = stats?.streak_count || 0;
    let currentTrust = stats?.trust_score || 100;
    let currentFalseCount = stats?.false_attempt_count || 0;

    let responseMsg = '';
    let warningMsg = '';

    if (verificationStatus === 'verified') {
      currentPoints += pointsAwarded;
      currentFalseCount = 0; // reset bluff count on successful verification
      
      // Trust score slowly recovers by 1 point per verified check-in, cap at 100
      if (currentTrust < 100) currentTrust = Math.min(100, currentTrust + 1);

      // Evaluate active streak count
      if (recentCheckIns && recentCheckIns.length > 0) {
        const lastCheck = recentCheckIns[0];
        const lastCheckTime = new Date(lastCheck.created_at);
        const diffMs = now.getTime() - lastCheckTime.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);
        
        if (diffDays > 1 && diffDays <= 2) {
          currentStreak += 1; // checked in next consecutive day
        } else if (diffDays > 2) {
          currentStreak = 1; // streak broke, reset to 1
        }
      } else {
        currentStreak = 1; // first check-in ever
      }

      responseMsg = `Great job! You checked in successfully. Earned +${pointsAwarded} points.`;
    } else if (verificationStatus === 'rejected') {
      currentFalseCount += 1;
      pointsAwarded = 0; // no points awarded for bluffs

      if (currentFalseCount === 1) {
        warningMsg = 'Bluff Warning: You are not at the designated destination. Try checking in again when you arrive!';
        
        // Log moderate alert to parent
        await adminSupabase.from('alerts').insert({
          family_id: familyId,
          child_id: user.id,
          alert_type: 'false_attempt',
          severity: 'medium',
          title: 'Incorrect Location Checked In',
          message: `${profile.full_name} attempted to check in for "${activeDest.name}" but GPS coordinates showed they are ${Math.round(distanceMeters || 0)}m away.`,
        });

      } else if (currentFalseCount === 2) {
        warningMsg = 'Strong Warning: Second incorrect check-in recorded. Further false attempts will cause point deductions.';
        
        // Log high alert to parent
        await adminSupabase.from('alerts').insert({
          family_id: familyId,
          child_id: user.id,
          alert_type: 'false_attempt',
          severity: 'high',
          title: 'Repeated Location Verification Failures',
          message: `${profile.full_name} failed coordinate validation twice. Discrepancy: ${Math.round(distanceMeters || 0)}m.`,
        });

      } else {
        // Severe penalty (3+ bluffs)
        currentPoints = Math.max(0, currentPoints - 5);
        currentTrust = Math.max(0, currentTrust - 5);
        warningMsg = 'Safety Penalty Applied: 5 points and 5 trust score units have been deducted due to persistent coordinate verification mismatches.';

        // Log critical alarm to parent
        await adminSupabase.from('alerts').insert({
          family_id: familyId,
          child_id: user.id,
          alert_type: 'trust_penalty',
          severity: 'critical',
          title: 'Trust Score Penalty Applied',
          message: `${profile.full_name} repeatedly failed geofence verification. Trust score reduced. Parental review requested.`,
        });
      }
    }

    // 6. SAVE LOGS & STATS
    // Create check-in log
    const { data: loggedCheckIn } = await adminSupabase
      .from('check_ins')
      .insert({
        child_id: user.id,
        family_id: familyId,
        destination_id: targetDestId,
        check_in_type: checkInType,
        latitude,
        longitude,
        distance_meters: distanceMeters,
        verification_status: verificationStatus,
        message: message || (verificationStatus === 'verified' ? 'Arrived safely.' : 'Verification mismatch.'),
        points_awarded: pointsAwarded,
      })
      .select()
      .single();

    // Update child stats
    await adminSupabase
      .from('child_stats')
      .update({
        points: currentPoints,
        streak_count: currentStreak,
        trust_score: currentTrust,
        false_attempt_count: currentFalseCount,
        updated_at: now.toISOString(),
      })
      .eq('child_id', user.id);

    // 7. FIREBASE NOTIFICATIONS BROADCAST
    // Fetch parents' registered push tokens from push_tokens table
    // and invoke FCM Admin SDK to transmit immediate notifications.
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
          let title = `SafeTap Alert: ${profile.full_name}`;
          let body = message || '';

          if (checkInType === 'sos') {
            title = `🆘 SOS EMERGENCY ALERT`;
            body = `${profile.full_name} triggered an SOS emergency panic!`;
          } else if (verificationStatus === 'verified') {
            title = `SafeTap Check-in: ${profile.full_name} is safe`;
            body = `${profile.full_name} safely reached ${activeDest ? activeDest.name : checkInType}.`;
          } else if (verificationStatus === 'rejected') {
            title = `⚠️ SafeTap Warning: ${profile.full_name}`;
            body = `${profile.full_name} failed geofence check-in at ${activeDest ? activeDest.name : checkInType}. Discrepancy: ${Math.round(distanceMeters || 0)}m.`;
          }

          await sendPushNotification(tokens, title, body);
        }
      }
    } catch (err) {
      console.error('FCM Broadcast error:', err);
    }

    return NextResponse.json({
      status: verificationStatus,
      pointsEarned: pointsAwarded,
      streakCount: currentStreak,
      trustScore: currentTrust,
      distance: distanceMeters ? Math.round(distanceMeters) : null,
      message: verificationStatus === 'verified' ? responseMsg : warningMsg,
    });

  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal check-in handler failure.' }, { status: 500 });
  }
}
