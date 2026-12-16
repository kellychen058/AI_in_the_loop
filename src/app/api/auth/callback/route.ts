import { cookieOptions, FLOW_COOKIE, githubAccount, origin, SESSION_COOKIE } from "@/lib/auth";
import { createSession, SESSION_SECONDS, teamMode } from "@/lib/teamStore";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
	if (!teamMode()) return new Response(null, { status: 404 });
	const app = origin();
	function finish(error?: string) {
		const response = NextResponse.redirect(app + (error ? "/?auth=" + error : "/"));
		response.headers.set("Cache-Control", "no-store");
		response.headers.set("Referrer-Policy", "no-referrer");
		response.cookies.set(FLOW_COOKIE, "", { ...cookieOptions, maxAge: 0 });
		return response;
	}
	const [state, verifier] = request.cookies.get(FLOW_COOKIE)?.value.split(".") ?? [];
	const params = request.nextUrl.searchParams;
	const code = params.get("code");
	if (!code || !state || !verifier || state !== params.get("state")) return finish("failed");
	try {
		const exchange = await fetch("https://github.com/login/oauth/access_token", {
			method: "POST",
			headers: { Accept: "application/json" },
			body: new URLSearchParams({
				client_id: process.env.GITHUB_CLIENT_ID!,
				client_secret: process.env.GITHUB_CLIENT_SECRET!,
				code,
				code_verifier: verifier,
				redirect_uri: app + "/api/auth/callback"
			}),
			cache: "no-store",
			signal: AbortSignal.timeout(10000)
		});
		if (!exchange.ok) return finish("failed");
		const { access_token } = await exchange.json();
		if (typeof access_token !== "string" || !access_token) return finish("failed");
		const account = await githubAccount(undefined, access_token);
		if (!account) return finish("failed");
		const token = await createSession(account);
		if (!token) return finish("denied");
		const response = finish();
		response.cookies.set(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_SECONDS });
		return response;
	} catch {
		return finish("failed");
	}
}
