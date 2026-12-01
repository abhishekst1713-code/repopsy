import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // If environment variables are missing or placeholders, pass through to avoid breaking development
  if (!url || !anonKey || url.includes("placeholder")) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // getUser safely validates token on the Supabase server
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // /report/preview and /result/preview are the dev-only layout QA routes.
  // They read no database and no session, and each returns 404 outside
  // development, so they are exempted here only in development. Production
  // access is unchanged.
  const isDevPreview =
    process.env.NODE_ENV !== "production" &&
    (pathname.startsWith("/report/preview") || pathname.startsWith("/result/preview"));

  const isProtectedPath =
    !isDevPreview &&
    (pathname.startsWith("/onboarding") ||
      pathname.startsWith("/dashboard") ||
      (pathname.startsWith("/terms") && !pathname.startsWith("/terms-and-conditions")) ||
      pathname.startsWith("/test") ||
      pathname.startsWith("/result") ||
      pathname.startsWith("/report"));

  if (isProtectedPath) {
    if (!user) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/";
      return NextResponse.redirect(redirectUrl);
    }

    // Check if profile exists
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (pathname.startsWith("/onboarding")) {
      if (profile) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/dashboard";
        return NextResponse.redirect(redirectUrl);
      }
    } else {
      if (!profile) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/onboarding";
        return NextResponse.redirect(redirectUrl);
      }
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
