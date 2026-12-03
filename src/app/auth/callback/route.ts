import { NextResponse, type NextRequest } from "next/server";
import {
  getSiteUrl,
  hasSupabasePublicConfig,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const allowedDestinations = new Set([
  "/invite/complete",
  "/owner/reset-password",
]);

export async function GET(request: NextRequest) {
  if (!hasSupabasePublicConfig() || !process.env.NEXT_PUBLIC_SITE_URL) {
    return NextResponse.json(
      { error: "Authentication is not configured for this deployment." },
      { status: 503 },
    );
  }

  const code = request.nextUrl.searchParams.get("code");
  const requestedDestination = request.nextUrl.searchParams.get("next");
  const destination =
    requestedDestination && allowedDestinations.has(requestedDestination)
      ? requestedDestination
      : "/owner";

  if (!code) {
    return NextResponse.redirect(
      new URL("/owner/login?error=link", getSiteUrl()),
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    const failurePath =
      destination === "/invite/complete"
        ? "/login?error=link"
        : "/owner/login?error=link";
    return NextResponse.redirect(new URL(failurePath, getSiteUrl()));
  }

  return NextResponse.redirect(new URL(destination, getSiteUrl()));
}
