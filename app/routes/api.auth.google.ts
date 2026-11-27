import { data, redirect } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { findOrCreateGoogleUser } from "~/lib/auth/auth.server";
import { createUserSession } from "~/lib/auth/session.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) {
    // Redirect to Google OAuth Consent screen if initialized directly
    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
      new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID || "",
        redirect_uri: `${url.origin}/api/auth/google`,
        response_type: "code",
        scope: "openid profile email",
        access_type: "offline",
      }).toString();

    return redirect(googleAuthUrl);
  }

  try {
    // Exchange auth code for Google OAuth Tokens
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID || "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
        redirect_uri: `${url.origin}/api/auth/google`,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenResponse.json();
    if (!tokenData.access_token) {
      return redirect("/login?error=GoogleAuthFailed");
    }

    // Fetch user profile from Google
    const userResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const googleUser = await userResponse.json();

    // Find or create account in DB
    const user = await findOrCreateGoogleUser({
      googleId: googleUser.id,
      email: googleUser.email,
      name: googleUser.name || "Developer User",
      avatarUrl: googleUser.picture,
    });

    return createUserSession(user.id, "/jobs");
  } catch (error) {
    console.error("Google Auth Callback Error:", error);
    return redirect("/login?error=OAuthError");
  }
}

export async function action() {
  return data({ error: "Method not allowed" }, { status: 405 });
}