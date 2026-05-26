import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;

  // Protect dashboard routes
  if (!user && (path.startsWith('/parent') || path.startsWith('/child'))) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (user) {
    // Perform a quick role lookup in the public.profiles database table
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const role = profile?.role || user.user_metadata?.role || 'parent';

    // Redirect authenticated users trying to access landing/auth routes
    if (path === '/' || path === '/login' || path === '/register') {
      if (role === 'parent') {
        return NextResponse.redirect(new URL('/parent', request.url));
      } else if (role === 'child') {
        return NextResponse.redirect(new URL('/child', request.url));
      }
    }

    // Block cross-role routing
    if (path.startsWith('/parent') && role !== 'parent') {
      return NextResponse.redirect(new URL('/child', request.url));
    }

    if (path.startsWith('/child') && role !== 'child') {
      return NextResponse.redirect(new URL('/parent', request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
