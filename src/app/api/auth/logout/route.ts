import { SESSION_COOKIE, cookieOptions, origin } from "@/lib/auth";
import { endSession, teamMode } from "@/lib/teamStore";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
	if (!teamMode() || request.headers.get("origin") !== origin()) return new Response(null, { status: 403 });
	const token = request.cookies.get(SESSION_COOKIE)?.value;
	if (token) await endSession(token);
	const response = NextResponse.redirect(origin() + "/", 303);
	response.cookies.set(SESSION_COOKIE, "", { ...cookieOptions, maxAge: 0 });
	return response;
}
