import { cookieOptions, FLOW_COOKIE, origin } from "@/lib/auth";
import { teamMode } from "@/lib/teamStore";
import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";

export async function GET() {
	if (!teamMode()) return new Response(null, { status: 404 });
	const clientId = process.env.GITHUB_CLIENT_ID;
	if (!clientId || !process.env.GITHUB_CLIENT_SECRET || !/^[1-9]\d*$/.test(process.env.GITHUB_ADMIN_ID ?? "")) return new Response("GitHub sign-in is not configured.", { status: 503 });
	const state = randomBytes(32).toString("base64url");
	const verifier = randomBytes(32).toString("base64url");
	const params = new URLSearchParams({
		client_id: clientId,
		redirect_uri: origin() + "/api/auth/callback",
		state,
		code_challenge: createHash("sha256").update(verifier).digest("base64url"),
		code_challenge_method: "S256"
	});
	const response = NextResponse.redirect("https://github.com/login/oauth/authorize?" + params);
	response.cookies.set(FLOW_COOKIE, state + "." + verifier, { ...cookieOptions, maxAge: 600 });
	response.headers.set("Cache-Control", "no-store");
	return response;
}
