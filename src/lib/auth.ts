import { cookies } from "next/headers";
import { isAdmin, sessionMember, teamMode, type GitHubAccount } from "./teamStore";

export const SESSION_COOKIE = "__Host-handshake";
export const FLOW_COOKIE = "__Host-handshake-oauth";
export const cookieOptions = { httpOnly: true, secure: true, path: "/", sameSite: "lax" } as const;

export function origin() {
	const value = process.env.APP_ORIGIN;
	if (!value || !value.startsWith("https://") || new URL(value).origin !== value) throw new Error("Set APP_ORIGIN to the public HTTPS origin.");
	return value;
}

export async function getSession() {
	const token = (await cookies()).get(SESSION_COOKIE)?.value;
	const id = token && (await sessionMember(token));
	return id ? { id, admin: isAdmin(id) } : null;
}

export async function authorize(request: Request): Promise<{ id?: string; admin?: boolean } | Response> {
	if (!teamMode()) return {};
	if (request.method !== "GET" && request.headers.get("origin") !== origin()) return Response.json({ error: "Invalid origin." }, { status: 403 });
	return (await getSession()) ?? Response.json({ error: "Sign in required." }, { status: 401 });
}

export async function githubAccount(login?: string, token?: string): Promise<GitHubAccount | null> {
	const response = await fetch(login ? "https://api.github.com/users/" + encodeURIComponent(login) : "https://api.github.com/user", {
		headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: "Bearer " + token } : {}) },
		cache: "no-store",
		signal: AbortSignal.timeout(10000)
	});
	if (response.status === 404) return null;
	if (!response.ok) throw new Error("GitHub unavailable.");
	const account = await response.json();
	if (account.type !== "User" || !Number.isSafeInteger(account.id) || typeof account.login !== "string" || !account.login) return null;
	return { id: account.id, login: account.login };
}
