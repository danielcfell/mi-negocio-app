import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// App de una sola usuaria: si no hay sesión, entra sola con la cuenta del negocio
// (APP_EMAIL y APP_PASSWORD, guardadas en el servidor). Si esas variables no existen
// o fallan, se muestra la pantalla de /login como antes.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  let haySesion = Boolean(data?.claims);

  if (!haySesion && process.env.APP_EMAIL && process.env.APP_PASSWORD) {
    const { error } = await supabase.auth.signInWithPassword({
      email: process.env.APP_EMAIL,
      password: process.env.APP_PASSWORD,
    });
    haySesion = !error;
  }
  const enLogin = request.nextUrl.pathname.startsWith("/login");

  if (!haySesion && !enLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
  if (haySesion && enLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
