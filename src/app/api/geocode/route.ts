import { NextRequest, NextResponse } from 'next/server';
import { geocodePostalCode } from '@/utils/onemap';
import { createClient } from '@/utils/supabase/server';

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    // Secure endpoint: enforce authentication
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized user session.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const postal = searchParams.get('postal');

    if (!postal) {
      return NextResponse.json({ error: 'Missing "postal" query parameter.' }, { status: 400 });
    }

    const result = await geocodePostalCode(postal);
    return NextResponse.json(result);

  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Geocoding request failed.' }, { status: 400 });
  }
}
